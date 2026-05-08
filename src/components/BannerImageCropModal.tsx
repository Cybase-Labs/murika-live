'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import Cropper from 'react-easy-crop';
import { X, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface BannerImageCropModalProps {
  imageSrc: string;
  onClose: () => void;
  onCropComplete: (croppedFile: File) => void;
  aspectRatio?: number;
  onPreviewUpdate?: (previewUrl: string | null) => void; // Optional callback for real-time preview
}

export const MAX_WIDTH = 1920;
export const MAX_HEIGHT = 480;

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

const BannerImageCropModal: React.FC<BannerImageCropModalProps> = ({
  imageSrc,
  onClose,
  onCropComplete,
  aspectRatio, // Optional - if not provided, crop area is flexible
  onPreviewUpdate, // Optional callback for real-time preview
}) => {
  const t = useTranslations('bannerCrop');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dimensionError, setDimensionError] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [containerSize, setContainerSize] = useState<{ width: number; height: number } | null>(null);
  const [currentCropArea, setCurrentCropArea] = useState<Area | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load image dimensions
  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Get container size
  useEffect(() => {
    const updateContainerSize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };

    // Use a small delay to ensure the container is rendered
    const timeoutId = setTimeout(updateContainerSize, 100);
    updateContainerSize();

    window.addEventListener('resize', updateContainerSize);
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', updateContainerSize);
    };
  }, []);

  // Calculate initial zoom to make crop area fill container
  useEffect(() => {
    if (!imageSize || !containerSize) return;
    const imageAspect = imageSize.width / imageSize.height;
    const containerAspect = containerSize.width / containerSize.height;

    // Calculate zoom so the image FILLS the container (no empty space)
    let initialZoom: number;
    if (imageAspect > containerAspect) {
      // Image is wider → fit by height, image will overflow horizontally
      initialZoom = containerSize.height / imageSize.height;
    } else {
      // Image is taller → fit by width, image will overflow vertically
      initialZoom = containerSize.width / imageSize.width;
    }

    // react-easy-crop's zoom=1 means the image fits the container
    // So we need zoom relative to that baseline
    const baseScale = Math.min(
      containerSize.width / imageSize.width,
      containerSize.height / imageSize.height
    );



    setZoom(1);
    setCrop({ x: 0, y: 0 });
  }, [imageSize, containerSize]);

  // Add custom styles to make resize handles more visible
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      /* Make crop area border more visible */
      .reactEasyCrop_CropArea {
        border: 2px solid #FC6013 !important;
        box-shadow: 0 0 0 9999em rgba(0, 0, 0, 0.5) !important;
      }
      
      /* Make resize handles more visible - corners */
      .reactEasyCrop_CropAreaGrid::before,
      .reactEasyCrop_CropAreaGrid::after {
        border-color: rgba(255, 255, 255, 0.8) !important;
        border-width: 1px !important;
      }
      
      /* Ensure the crop area is interactive */
      .reactEasyCrop_CropAreaGrid {
        cursor: move !important;
      }
      
      /* Make sure resize handles are clickable */
      .reactEasyCrop_CropAreaGrid:hover {
        border-color: #FC6013 !important;
      }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const onCropChange = useCallback((crop: { x: number; y: number }) => {
    setCrop(crop);
    // Clear error when user adjusts crop area
    if (dimensionError) {
      setDimensionError(null);
    }
  }, [dimensionError]);

  const onZoomChange = useCallback((zoom: number) => {
    setZoom(zoom);
  }, []);

  // Function to fit crop area to image dimensions
  // This calculates the zoom needed so that when the crop area is resized, it can match image dimensions
  const fitToImage = useCallback(() => {
    if (!imageSize || !containerSize) return;

    // Calculate zoom so that a container-sized crop area would match image dimensions in pixels
    // The crop area in react-easy-crop is relative to container size
    // We want: when crop area = container size, the pixel dimensions = image dimensions

    // Calculate the scale factor between container and image
    const containerAspect = containerSize.width / containerSize.height;
    const imageAspect = imageSize.width / imageSize.height;

    let targetZoom = 1;

    // Calculate zoom to make container-sized crop area match image dimensions
    if (imageAspect > containerAspect) {
      // Image is wider than container aspect ratio
      // Fit by width: make container width in pixels = image width
      targetZoom = imageSize.width / containerSize.width;
    } else {
      // Image is taller than container aspect ratio
      // Fit by height: make container height in pixels = image height
      targetZoom = imageSize.height / containerSize.height;
    }

    // Ensure zoom is reasonable
    const clampedZoom = Math.max(0.1, Math.min(targetZoom, 3));

    setZoom(clampedZoom);
    setCrop({ x: 0, y: 0 });
    setDimensionError(null);
  }, [imageSize, containerSize]);

  // Generate preview image
  const generatePreview = useCallback(
    async (pixelCrop: Area) => {
      if (!onPreviewUpdate || !imageSize) return;

      try {
        // Clean up previous preview URL
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }

        const previewBlob = await getCroppedImg(imageSrc, pixelCrop);
        const newPreviewUrl = URL.createObjectURL(previewBlob);
        setPreviewUrl(newPreviewUrl);
        onPreviewUpdate(newPreviewUrl);
      } catch (error) {
        console.error('Error generating preview:', error);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
        onPreviewUpdate(null);
      }
    },
    [imageSrc, onPreviewUpdate, imageSize, previewUrl]
  );

  // Cleanup preview URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (onPreviewUpdate) {
        onPreviewUpdate(null);
      }
    };
  }, [previewUrl, onPreviewUpdate]);

  const onCropCompleteCallback = useCallback(
    async (croppedArea: Area, croppedAreaPixels: Area) => {
      // Store both relative and pixel crop areas
      setCurrentCropArea(croppedArea);
      setCroppedAreaPixels(croppedAreaPixels);

      // Generate preview for real-time updates
      if (onPreviewUpdate) {
        await generatePreview(croppedAreaPixels);
      }
    },
    [onPreviewUpdate, generatePreview]
  );

  const computedAspect = 1012 / 540;
  // aspectRatio ?? (imageSize
  //   ? imageSize.width / imageSize.height
  //   : undefined);


  const createImage = (url: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => resolve(image));
      image.addEventListener('error', (error) => reject(error));
      image.src = url;
    });

  const getCroppedImg = async (
    imageSrc: string,
    pixelCrop: Area
  ): Promise<Blob> => {
    const image = await createImage(imageSrc);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    // Set canvas size to match cropped area
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;

    // Draw the cropped image
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      pixelCrop.width,
      pixelCrop.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas is empty'));
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        0.95
      );
    });
  };

  const handleSave = async () => {
    if (!croppedAreaPixels) {
      if (!dimensionError) {
        setDimensionError(t('noCropArea'));
      }
      return;
    }

    // Double-check dimensions before saving
    // if (croppedAreaPixels.width > MAX_WIDTH || croppedAreaPixels.height > MAX_HEIGHT) {
    //   setDimensionError(t('dimensionError', { maxWidth: MAX_WIDTH, maxHeight: MAX_HEIGHT }));
    //   return;
    // }

    setIsProcessing(true);
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const croppedFile = new File([croppedBlob], 'banner-image.jpg', {
        type: 'image/jpeg',
      });
      onCropComplete(croppedFile);
      onClose();
    } catch (error) {
      console.error('Error cropping image:', error);
      setDimensionError(t('cropError'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-lg sm:rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 uppercase tracking-wider">{t('title')}</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0"
            aria-label={t('closeAriaLabel')}
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        {/* Cropper Container */}
        <div
          ref={containerRef}
          className="relative w-full h-[250px] sm:h-[350px] md:h-[500px]"
        >
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={computedAspect} // undefined = flexible aspect ratio (allows resizing)
            onCropChange={onCropChange}
            onZoomChange={onZoomChange}
            onCropComplete={onCropCompleteCallback}
            cropShape="rect"
            showGrid={true}
            restrictPosition={false}
            style={{
              containerStyle: {
                width: '100%',
                height: '100%',
                position: 'relative',
              },
            }}
          />
        </div>

        {/* Resize Hint */}
        <div className="px-3 sm:px-4 py-1.5 bg-gray-100 border-b border-gray-200">
          <p className="text-xs text-gray-500 text-center">
            💡 {t('resizeHint') || 'Drag the corners or edges to resize the crop area'}
          </p>
        </div>

        {/* Dimension Error */}
        {dimensionError && (
          <div className="px-3 sm:px-4 py-2 bg-red-50 border-b border-red-200">
            <p className="text-xs sm:text-sm text-red-600">{dimensionError}</p>
          </div>
        )}

        {/* Controls */}
        <div className="p-3 sm:p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex flex-col gap-3 sm:gap-4">
            {/* Zoom Control */}
            <div className="flex items-center gap-2 sm:gap-4">
              <label className="text-xs sm:text-sm font-medium text-gray-700 min-w-[50px] sm:min-w-[60px]">
                {t('zoom')}:
              </label>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <span className="text-xs sm:text-sm text-gray-600 min-w-[35px] sm:min-w-[40px] text-right">
                {zoom.toFixed(1)}x
              </span>
            </div>

            {/* Image and Crop Area Info */}
            {imageSize && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <div className="text-xs sm:text-sm text-gray-600">
                    Image: {imageSize.width} × {imageSize.height}px
                  </div>
                  {croppedAreaPixels && (
                    <div className="text-xs sm:text-sm text-gray-500">
                      Crop Area: {Math.round(croppedAreaPixels.width)} × {Math.round(croppedAreaPixels.height)}px
                    </div>
                  )}
                </div>
                <button
                  onClick={fitToImage}
                  className="px-3 py-1.5 text-xs sm:text-sm font-medium text-primary bg-primary/10 border border-primary/20 rounded-lg hover:bg-primary/20 transition-colors whitespace-nowrap"
                  type="button"
                >
                  Fit to Image Dimensions
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                disabled={isProcessing}
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSave}
                disabled={isProcessing || !croppedAreaPixels}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {t('processing')}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {t('saveCroppedImage')}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BannerImageCropModal;

