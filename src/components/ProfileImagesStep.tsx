'use client';

import { useState, useRef, SetStateAction, Dispatch, useEffect } from 'react';
import { MAX_WIDTH, MAX_HEIGHT } from './BannerImageCropModal';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { Upload, X, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import ImagePlaceholder from './ImagePlaceholder';
import UploadIndicator from './UploadIndicator';
import { getStreamUrl } from '@/utils/fileStreaming';

export interface ProfileImagesStepProps {
  profileImageFileId: string | null;
  bannerImageFileId: string | null;
  onProfileImageChange: (id: string | null) => void;
  onBannerImageChange: (id: string | null) => void;
  onUploadProfileImage: (file: File) => Promise<string>;
  onUploadBannerImage: (file: File) => Promise<string>;
  onDeleteProfileImage: (fileId: string) => Promise<void>;
  onDeleteBannerImage: (fileId: string) => Promise<void>;
  onShowPreview?: () => void; // Add this line
}

export default function ProfileImagesStep({
  profileImageFileId,
  bannerImageFileId,
  onProfileImageChange,
  onBannerImageChange,
  onUploadProfileImage,
  onUploadBannerImage,
  onDeleteProfileImage,
  onDeleteBannerImage,
  onShowPreview,
}: ProfileImagesStepProps) {
  const t = useTranslations('personalInfo');
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState<string | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const profileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size exceeds maximum allowed size of 10MB');
      if (profileInputRef.current) profileInputRef.current.value = '';
      return;
    }

    // Create local preview immediately
    const objectUrl = URL.createObjectURL(file);
    setProfilePreviewUrl(objectUrl);

    // Delete existing image if any
    if (profileImageFileId) {
      try {
        await onDeleteProfileImage(profileImageFileId);
        onProfileImageChange(null);
      } catch (error) {
        console.error('Error deleting existing profile image:', error);
      }
    }

    setUploadingProfile(true);
    try {
      const fileId = await onUploadProfileImage(file);
      onProfileImageChange(fileId);
    } catch (error) {
      console.error('Error uploading profile image:', error);
    } finally {
      setUploadingProfile(false);
      if (profileInputRef.current) {
        profileInputRef.current.value = '';
      }
    }
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size exceeds maximum allowed size of 10MB');
      if (bannerInputRef.current) bannerInputRef.current.value = '';
      return;
    }

    // Create local preview immediately
    const objectUrl = URL.createObjectURL(file);
    setBannerPreviewUrl(objectUrl);

    // Delete existing image if any
    if (bannerImageFileId) {
      try {
        await onDeleteBannerImage(bannerImageFileId);
        onBannerImageChange(null);
      } catch (error) {
        console.error('Error deleting existing banner image:', error);
      }
    }

    setUploadingBanner(true);
    try {
      const fileId = await onUploadBannerImage(file);
      onBannerImageChange(fileId);
    } catch (error) {
      console.error('Error uploading banner image:', error);
    } finally {
      setUploadingBanner(false);
      if (bannerInputRef.current) {
        bannerInputRef.current.value = '';
      }
    }
  };

  const handleDeleteProfile = async () => {
    if (profileImageFileId) {
      try {
        await onDeleteProfileImage(profileImageFileId);
        onProfileImageChange(null);
        setProfilePreviewUrl(null);
      } catch (error) {
        console.error('Error deleting profile image:', error);
      }
    }
  };

  const handleDeleteBanner = async () => {
    if (bannerImageFileId) {
      try {
        await onDeleteBannerImage(bannerImageFileId);
        onBannerImageChange(null);
        setBannerPreviewUrl(null);
      } catch (error) {
        console.error('Error deleting banner image:', error);
      }
    }
  };

  // Cleanup object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      if (profilePreviewUrl) URL.revokeObjectURL(profilePreviewUrl);
      if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
    };
  }, [profilePreviewUrl, bannerPreviewUrl]);

  return (
    <div className="space-y-6 mb-12 w-full">
      {/* Preview Button */}
      {onShowPreview && (
        <div className="flex justify-end mb-4">
          <button
            onClick={onShowPreview}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span>Preview Profile</span>
          </button>
        </div>
      )}

      {/* Profile and Banner Images in Same Row */}
      <div className="flex flex-col md:flex-row items-start gap-6 w-full">
        {/* Profile Image */}
        <div className="flex-shrink-0">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Profile Image
          </label>
          <div className="relative w-32 h-32 mx-auto md:mx-0">
            <input
              ref={profileInputRef}
              type="file"
              accept="image/*"
              onChange={handleProfileImageUpload}
              className="hidden"
              id="profile-image-input"
              disabled={uploadingProfile}
            />

            {(profilePreviewUrl || profileImageFileId) ? (
              <>
                <label
                  htmlFor="profile-image-input"
                  className="block w-32 h-32 rounded-full overflow-hidden border-2 border-gray-200 cursor-pointer group relative"
                >
                  <Image
                    src={profilePreviewUrl || getStreamUrl(profileImageFileId) || ''}
                    alt="Profile"
                    fill
                    className="object-cover group-hover:opacity-90 transition-opacity rounded-full"
                    unoptimized
                  />
                  {!uploadingProfile && (
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-30 rounded-full">
                      <div className="bg-white rounded-full p-2">
                        <Upload className="w-5 h-5 text-gray-600" />
                      </div>
                    </div>
                  )}
                </label>
                {!uploadingProfile && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteProfile();
                    }}
                    className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors z-10"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </>
            ) : (
              <label
                htmlFor="profile-image-input"
                className="block w-32 h-32 rounded-full overflow-hidden border-2 border-gray-300 bg-black cursor-pointer hover:border-primary transition-colors relative"
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <Upload className="w-8 h-8 text-white opacity-50" />
                </div>
              </label>
            )}

            {/* Upload Indicator with great UI */}
            {uploadingProfile && (
              <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center z-30 rounded-full">
                <div className="text-center">
                  <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-white text-xs font-medium">Uploading...</p>
                  <p className="text-white text-[10px] mt-1">Please wait</p>
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center md:text-left">
            Recommended: Square image, at least 400x400px
          </p>
        </div>

        {/* Banner Image */}
        <div className="flex-1 w-full">
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Banner Image
          </label>
          <div className="relative w-full h-32 rounded-lg overflow-hidden border-2 border-gray-200 bg-black">
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              onChange={handleBannerImageUpload}
              className="hidden"
              id="banner-image-input"
              disabled={uploadingBanner}
            />

            {(bannerPreviewUrl || bannerImageFileId) ? (
              <>
                <label
                  htmlFor="banner-image-input"
                  className="block w-full h-full cursor-pointer group relative"
                >
                  <Image
                    src={bannerPreviewUrl || getStreamUrl(bannerImageFileId) || ''}
                    alt="Banner"
                    fill
                    className="object-cover group-hover:opacity-90 transition-opacity"
                    unoptimized
                  />
                  {!uploadingBanner && (
                    <div
                      className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-25"
                    >
                      <div className="bg-white rounded-full p-3">
                        <Upload className="w-6 h-6 text-gray-600" />
                      </div>
                    </div>
                  )}
                </label>
                {!uploadingBanner && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteBanner();
                    }}
                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors z-10"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <label
                htmlFor="banner-image-input"
                className="block w-full h-full bg-black cursor-pointer hover:bg-opacity-90 transition-colors relative"
                style={{
                  clipPath: "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <Upload className="w-12 h-12 text-white opacity-50" />
                </div>
              </label>
            )}

            {/* Upload Indicator with great UI */}
            {uploadingBanner && (
              <div className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center z-30 rounded-lg">
                <div className="text-center">
                  <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-white text-xs font-medium">Uploading...</p>
                  <p className="text-white text-[10px] mt-1">Please wait</p>
                </div>
              </div>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-2 text-center md:text-left">
            Recommended: {MAX_WIDTH}x{MAX_HEIGHT}px (16:4) or larger
          </p>
        </div>
      </div>
    </div>
  );
}

