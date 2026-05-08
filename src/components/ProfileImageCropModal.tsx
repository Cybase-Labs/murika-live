'use client';

import React, { useState, useCallback, useEffect, useRef } from 'react';
import Cropper from 'react-easy-crop';
import { X, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

interface ProfileImageCropModalProps {
  imageSrc: string;
  onClose: () => void;
  onCropComplete: (croppedFile: File) => void;
  aspectRatio?: number;
  onPreviewUpdate?: (previewUrl: string | null) => void;
}

export const MAX_PROFILE_SIZE = 512;

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

const ProfileImageCropModal: React.FC<ProfileImageCropModalProps> = ({
  imageSrc,
  onClose,
  onCropComplete,
  aspectRatio = 1,
  onPreviewUpdate,
}) => {
  const t = useTranslations('profileCrop');
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [dimensionError, setDimensionError] = useState<string | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  const onCropChange = useCallback((crop: { x: number; y: number }) => {
    setCrop(crop);
    if (dimensionError) setDimensionError(null);
  }, [dimensionError]);

  const onZoomChange = useCallback((zoom: number) => {
    setZoom(zoom);
  }, []);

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
    if (!ctx) throw new Error('No 2d context');
    canvas.width = pixelCrop.width;
    canvas.height = pixelCrop.height;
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
      if (!dimensionError) setDimensionError(t('noCropArea'));
      return;
    }
    setIsProcessing(true);
    try {
      const croppedBlob = await getCroppedImg(imageSrc, croppedAreaPixels);
      const croppedFile = new File([croppedBlob], 'profile-image.jpg', {
        type: 'image/jpeg',
      });
      onCropComplete(croppedFile);
      onClose();
    } catch (error) {
      setDimensionError(t('cropError'));
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-md bg-white rounded-lg sm:rounded-2xl shadow-2xl overflow-hidden my-auto">
        <div className="flex items-center justify-between p-3 sm:p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900 uppercase tracking-wider">{t('title') || 'Crop Profile Image'}</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors flex-shrink-0" aria-label={t('closeAriaLabel') || 'Close'}>
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>
        <div ref={containerRef} className="relative w-full h-[350px]">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={aspectRatio}
            onCropChange={onCropChange}
            onZoomChange={onZoomChange}
            onCropComplete={(_, croppedAreaPixels) => setCroppedAreaPixels(croppedAreaPixels)}
            cropShape="round"
            showGrid={false}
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
        {dimensionError && (
          <div className="px-3 sm:px-4 py-2 bg-red-50 border-b border-red-200">
            <p className="text-xs sm:text-sm text-red-600">{dimensionError}</p>
          </div>
        )}
        <div className="p-3 sm:p-4 border-t border-gray-200 bg-gray-50">
          <div className="flex flex-col gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-4">
              <label className="text-xs sm:text-sm font-medium text-gray-700 min-w-[50px] sm:min-w-[60px]">{t('zoom') || 'Zoom'}:</label>
              <input
                type="range"
                min={0.5}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary"
              />
              <span className="text-xs sm:text-sm text-gray-600 min-w-[35px] sm:min-w-[40px] text-right">{zoom.toFixed(1)}x</span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                disabled={isProcessing}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                onClick={handleSave}
                disabled={isProcessing || !croppedAreaPixels}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-white bg-primary rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    {t('processing') || 'Processing'}
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {t('saveCroppedImage') || 'Save'}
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

export default ProfileImageCropModal;
