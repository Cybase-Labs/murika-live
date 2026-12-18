import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { useTranslations } from 'next-intl';
import { ClientProfileData } from '@/types/userProfileForms';
import {
  validateUsername,
  validatePhone,
  normalizePhone,
  isValidPhone,
  createProfile,
  updateProfile,
  UserType,
  uploadFile,
  deleteFile,
  FileType,
} from '@/services/profile';
import { BaseInput, BaseTextArea, CheckboxField, PhoneInputWithCountry } from './FormComponents';
import { useDebounce } from '@/hooks/useDebounce';
import { Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';
import ImagePlaceholder from '../ImagePlaceholder';
import BannerImageCropModal from '../BannerImageCropModal';
import ProfileImageCropModal from '../ProfileImageCropModal';
import { getStreamUrl } from '@/utils/fileStreaming';

interface ClientPersonalInfoProps {
  data: ClientProfileData;
  onChange: (data: ClientProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  onSuccess: (newProfileId: string) => void;
  onError: (error: string | null) => void;
  profileId: string | null;
  profileCreated: boolean;
  userEmail: string | null;
  originalPersonalInfo?: ClientProfileData | null;
  isAudience?: boolean;
}

const ClientPersonalInfo = forwardRef((
  {
    data,
    onChange,
    onValidationChange,
    onSuccess,
    onError,
    profileId,
    profileCreated,
    userEmail,
    originalPersonalInfo,
    isAudience = false,
  }: ClientPersonalInfoProps,
  ref
) => {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [localIsSubmitting, setLocalIsSubmitting] = useState(false);
  const [localSubmitError, setLocalSubmitError] = useState<string | null>(null);

  // Image upload states
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [profilePreviewUrl, setProfilePreviewUrl] = useState<string | null>(null);
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const [showProfileCropModal, setShowProfileCropModal] = useState(false);
  const [profileImageToCrop, setProfileImageToCrop] = useState<string | null>(null);
  const [showBannerCropModal, setShowBannerCropModal] = useState(false);
  const [bannerImageToCrop, setBannerImageToCrop] = useState<string | null>(null);
  const profileInputRef = React.useRef<HTMLInputElement>(null);
  const bannerInputRef = React.useRef<HTMLInputElement>(null);

  // Validation enhancement states
  const [validatingFields, setValidatingFields] = useState<Record<string, boolean>>({});
  const debouncedUsername = useDebounce(data.username, 800);
  const debouncedPhone = useDebounce(data.phoneNumber, 800);
  const dataRef = React.useRef(data);
  dataRef.current = data;

  const emitChange = (nextData: ClientProfileData) => {
    dataRef.current = nextData;
    onChange(nextData);
  };

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  useImperativeHandle(ref, () => ({
    handleSubmit,
    isSubmitting: localIsSubmitting
  }));

  const requiredFields: (keyof ClientProfileData)[] = isAudience
    ? ['username', 'name', 'bio', 'phoneNumber']
    : [
        'username',
        'name',
        'bio',
        'company_name',
        'company_website',
        'phoneNumber',
        'profileImageFileId',
        'bannerImageFileId',
      ];

  const validateFieldSync = (field: string, value: string): string | undefined => {
    switch (field) {
      case 'username':
        if (!value.trim()) return 'Username is required';
        if (value.length < 3) return 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9._-]+$/.test(value)) return 'Username can only contain letters, numbers, dots, hyphens, and underscores';
        return undefined;

      case 'email':
        if (!value.trim()) return 'Email is required';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Please enter a valid email address';
        return undefined;

      case 'name':
        if (!value.trim()) return 'Full name is required';
        if (value.length < 2) return 'Full name must be at least 2 characters';
        return undefined;

      case 'bio':
        if (!value.trim()) return 'Bio is required';
        if (value.length < 10) return 'Bio must be at least 10 characters';
        if (value.length > 500) return 'Bio must not exceed 500 characters';
        return undefined;

      case 'company_name':
        if (!value.trim()) return 'Company name is required';
        if (value.length < 2) return 'Company name must be at least 2 characters';
        return undefined;

      case 'company_website':
        if (!value.trim()) return 'Company website is required';
        const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
        if (!urlRegex.test(value.trim())) return 'Please enter a valid website URL (e.g., https://example.com)';
        return undefined;

      case 'phoneNumber':
        if (!value.trim()) return 'Phone number is required';
        const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
        if (!isValidPhone(cleanedPhone)) return 'Please enter a valid phone number';
        return undefined;

      case 'profileImageFileId':
        if (!value) return 'Profile image is mandatory';
        return undefined;

      case 'bannerImageFileId':
        if (!value) return 'Banner image is mandatory';
        return undefined;

      default:
        return undefined;
    }
  };

  const handleFieldChange = (field: keyof ClientProfileData, value: string) => {
    emitChange({ ...dataRef.current, [field]: value });
    setTouched({ ...touched, [field]: true });

    const error = validateFieldSync(field, value);
    if (error) {
      setErrors({ ...errors, [field]: error });
    } else {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  // Async Validation Effects
  useEffect(() => {
    const username = debouncedUsername?.trim().toLowerCase();
    if (!username || username.length < 3 || username === originalPersonalInfo?.username || errors.username) return;

    let isCancelled = false;
    const checkUsername = async () => {
      setValidatingFields(prev => ({ ...prev, username: true }));
      try {
        const response = await validateUsername(username);
        if (isCancelled) return;
        if (response.data?.available === false) {
          setErrors(prev => ({ ...prev, username: 'Username is already taken' }));
        }
      } catch (error) {
        console.error('Username validation error:', error);
      } finally {
        if (!isCancelled) {
          setValidatingFields(prev => ({ ...prev, username: false }));
        }
      }
    };

    checkUsername();
    return () => { isCancelled = true; };
  }, [debouncedUsername, originalPersonalInfo?.username]);

  useEffect(() => {
    const phone = debouncedPhone?.trim();
    if (!phone || errors.phoneNumber) return;

    const cleanedPhone = phone.replace(/\s|-|\(|\)/g, '');
    if (!isValidPhone(cleanedPhone) || normalizePhone(cleanedPhone) === normalizePhone(originalPersonalInfo?.phoneNumber ?? '')) return;

    let isCancelled = false;
    const checkPhone = async () => {
      setValidatingFields(prev => ({ ...prev, phoneNumber: true }));
      try {
        const response = await validatePhone(cleanedPhone);
        if (isCancelled) return;
        if (response.data?.available === false) {
          setErrors(prev => ({ ...prev, phoneNumber: 'This phone number is already registered' }));
        }
      } catch (error) {
        console.error('Phone validation error:', error);
      } finally {
        if (!isCancelled) {
          setValidatingFields(prev => ({ ...prev, phoneNumber: false }));
        }
      }
    };

    checkPhone();
    return () => { isCancelled = true; };
  }, [debouncedPhone, originalPersonalInfo?.phoneNumber]);

  useEffect(() => {
    const isValid =
      requiredFields.every((field) => data[field]?.toString().trim()) &&
      Object.keys(errors).length === 0;
    onValidationChange(isValid);
  }, [data, errors]);

  const handleSubmit = async () => {
    const submissionErrors: Record<string, string> = {};
    for (const field of requiredFields) {
      const value = data[field]?.toString() ?? '';
      const fieldError = validateFieldSync(field, value);
      if (fieldError) {
        submissionErrors[field] = fieldError;
      } else if (errors[field]) {
        submissionErrors[field] = errors[field];
      }
    }

    setTouched((prev) => ({
      ...prev,
      ...Object.fromEntries(requiredFields.map((field) => [field, true])),
    }));

    if (Object.keys(submissionErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...submissionErrors }));
      onValidationChange(false);
      return;
    }

    setLocalIsSubmitting(true);
    setLocalSubmitError(null);
    onError(null);

    try {
      // Always check localStorage for profileId before deciding PUT vs POST
      let effectiveProfileId = profileId;
      if (typeof window !== 'undefined') {
        const storedProfileId = localStorage.getItem('profileId');
        if (storedProfileId) {
          effectiveProfileId = storedProfileId;
        }
      }

      if (effectiveProfileId) {
        // Update logic
        const updateData: any = {
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          isPhonePublic: data.isPhonePublic ?? false,
        };

        if (!isAudience) {
          updateData.company_name = data.company_name?.trim();
          updateData.company_website = data.company_website?.trim();
        }

        // Only include image file IDs if they have values
        if (data.profileImageFileId) {
          updateData.profile_image_file_id = data.profileImageFileId;
        }
        if (data.bannerImageFileId) {
          updateData.banner_image_file_id = data.bannerImageFileId;
        }

        if (data.phoneNumber?.trim()) {
          updateData.phone = normalizePhone(data.phoneNumber);
        }

        await updateProfile(effectiveProfileId, updateData);
        onSuccess(effectiveProfileId);
      } else {
        // Creation logic
        const profilePayload: any = {
          user_type: isAudience ? UserType.GUEST_USER : UserType.CLIENT,
          username: data.username.trim().toLowerCase(),
          email: userEmail!,
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          phone: normalizePhone(data.phoneNumber || ''),
          isPhonePublic: data.isPhonePublic ?? false,
        };

        if (!isAudience) {
          profilePayload.company_name = data.company_name?.trim();
          profilePayload.company_website = data.company_website?.trim();
        }

        // Only include image file IDs if they have values
        if (data.profileImageFileId) {
          profilePayload.profile_image_file_id = data.profileImageFileId;
        }
        if (data.bannerImageFileId) {
          profilePayload.banner_image_file_id = data.bannerImageFileId;
        }

        const response = await createProfile(profilePayload);
        const newId = response.id || response.data?.id;
        if (!newId) throw new Error('Failed to get profile ID');
        if (typeof window !== 'undefined') {
          localStorage.setItem('profileId', newId);
        }
        onSuccess(newId);
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || 'Failed to save profile';
      setLocalSubmitError(msg);
      onError(msg);
    } finally {
      setLocalIsSubmitting(false);
    }
  };

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size exceeds maximum allowed size of 10MB');
      if (profileInputRef.current) profileInputRef.current.value = '';
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setProfileImageToCrop(objectUrl);
    setShowProfileCropModal(true);

    if (profileInputRef.current) profileInputRef.current.value = '';
  };

  const handleProfileCropComplete = async (croppedFile: File) => {
    if (profileImageToCrop) {
      URL.revokeObjectURL(profileImageToCrop);
      setProfileImageToCrop(null);
    }

    setUploadingProfile(true);
    try {
      const response = await uploadFile(croppedFile, FileType.PROFILE_IMAGE, 'Profile Image');
      const fileId = response.id || response.data?.id || '';
      if (!fileId) throw new Error('Upload finished without a file id');

      const previousProfileImageId = dataRef.current.profileImageFileId;
      setProfilePreviewUrl(URL.createObjectURL(croppedFile));
      handleFieldChange('profileImageFileId', fileId);
      if (previousProfileImageId && previousProfileImageId !== fileId) {
        try {
          await deleteFile(previousProfileImageId);
        } catch (error) {
          console.error('Error deleting existing profile image:', error);
        }
      }
      toast.success('Profile image uploaded successfully');
    } catch (error) {
      console.error('Error uploading profile image:', error);
      toast.error('Failed to upload profile image');
    } finally {
      setUploadingProfile(false);
    }
  };

  const handleProfileCropClose = () => {
    if (profileImageToCrop) {
      URL.revokeObjectURL(profileImageToCrop);
      setProfileImageToCrop(null);
    }
    setShowProfileCropModal(false);
  };

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      toast.error('File size exceeds maximum allowed size of 10MB');
      if (bannerInputRef.current) bannerInputRef.current.value = '';
      return;
    }

    // Create object URL for the crop modal
    const objectUrl = URL.createObjectURL(file);
    setBannerImageToCrop(objectUrl);
    setShowBannerCropModal(true);
    
    // Reset input
    if (bannerInputRef.current) bannerInputRef.current.value = '';
  };

  const handleBannerCropComplete = async (croppedFile: File) => {
    // Clean up the crop modal image URL
    if (bannerImageToCrop) {
      URL.revokeObjectURL(bannerImageToCrop);
      setBannerImageToCrop(null);
    }

    setUploadingBanner(true);
    try {
      const response = await uploadFile(croppedFile, FileType.BANNER_IMAGE, 'Banner Image');
      const fileId = response.id || response.data?.id || '';
      if (!fileId) throw new Error('Upload finished without a file id');

      const previousBannerImageId = dataRef.current.bannerImageFileId;
      setBannerPreviewUrl(URL.createObjectURL(croppedFile));
      handleFieldChange('bannerImageFileId', fileId);
      if (previousBannerImageId && previousBannerImageId !== fileId) {
        try {
          await deleteFile(previousBannerImageId);
        } catch (error) {
          console.error('Error deleting existing banner image:', error);
        }
      }
      toast.success('Banner image uploaded successfully');
    } catch (error) {
      console.error('Error uploading banner image:', error);
      toast.error('Failed to upload banner image');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleBannerCropClose = () => {
    // Clean up the object URL when modal is closed
    if (bannerImageToCrop) {
      URL.revokeObjectURL(bannerImageToCrop);
      setBannerImageToCrop(null);
    }
    setShowBannerCropModal(false);
  };

  const handleDeleteProfile = async () => {
    const fileId = dataRef.current.profileImageFileId;
    if (fileId) {
      try {
        await deleteFile(fileId);
        handleFieldChange('profileImageFileId', '');
        setProfilePreviewUrl(null);
      } catch (error) {
        console.error('Error deleting profile image:', error);
      }
    }
  };

  const handleDeleteBanner = async () => {
    const fileId = dataRef.current.bannerImageFileId;
    if (fileId) {
      try {
        await deleteFile(fileId);
        handleFieldChange('bannerImageFileId', '');
        setBannerPreviewUrl(null);
      } catch (error) {
        console.error('Error deleting banner image:', error);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (profilePreviewUrl) URL.revokeObjectURL(profilePreviewUrl);
      if (bannerPreviewUrl) URL.revokeObjectURL(bannerPreviewUrl);
      if (profileImageToCrop) URL.revokeObjectURL(profileImageToCrop);
      if (bannerImageToCrop) URL.revokeObjectURL(bannerImageToCrop);
    };
  }, [profilePreviewUrl, bannerPreviewUrl, profileImageToCrop, bannerImageToCrop]);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {/* Profile and Banner Images */}
      <div className="flex flex-col md:flex-row items-start gap-6 w-full p-4 bg-gray-50/50 rounded-2xl border border-gray-100 mb-6">
        {/* Profile Image */}
        <div className="flex-shrink-0">
          <label className="block text-sm font-medium text-gray-700 mb-2 pl-1">
            Profile Image <span className="text-red-500">*</span>
          </label>
          <div className="relative w-32 h-32 mx-auto md:mx-0">
            <input
              ref={profileInputRef}
              type="file"
              accept="image/*"
              onChange={handleProfileImageUpload}
              className="hidden"
              id="profile-image-input-client"
              disabled={uploadingProfile}
            />

            {(profilePreviewUrl || data.profileImageFileId) ? (
              <>
                <label
                  htmlFor="profile-image-input-client"
                  className="block w-32 h-32 rounded-full overflow-hidden border-2 border-primary/20 cursor-pointer group relative bg-white"
                >
                  <Image
                    src={profilePreviewUrl || getStreamUrl(data.profileImageFileId) || ''}
                    alt="Profile"
                    fill
                    className="object-cover group-hover:opacity-90 transition-opacity"
                    unoptimized
                  />
                  {!uploadingProfile && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="bg-white/90 rounded-full p-2">
                        <Upload className="w-5 h-5 text-primary" />
                      </div>
                    </div>
                  )}
                </label>
                {!uploadingProfile && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleDeleteProfile();
                    }}
                    className="absolute -top-1 -right-1 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-sm z-10 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </>
            ) : (
              <label
                htmlFor="profile-image-input-client"
                className="block w-32 h-32 rounded-full overflow-hidden border-2 border-dashed border-gray-300 cursor-pointer hover:border-primary/50 transition-colors relative group"
              >
                <ImagePlaceholder className="w-full h-full" size="lg" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Upload className="w-8 h-8 text-white opacity-60 group-hover:opacity-100 transition-opacity" />
                </div>
              </label>
            )}

            {uploadingProfile && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30 rounded-full">
                <div className="w-8 h-8 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          {errors.profileImageFileId && touched.profileImageFileId && (
            <p className="mt-1 text-xs text-red-500 text-center md:text-left pl-1">{errors.profileImageFileId}</p>
          )}
        </div>

        {/* Banner Image */}
        <div className="flex-1 w-full">
          <label className="block text-sm font-medium text-gray-700 mb-2 pl-1">
            Banner Image <span className="text-red-500">*</span>
          </label>
          <div className="relative w-full h-32 rounded-2xl overflow-hidden border-2 border-dashed border-gray-300 bg-gray-100 group">
            <input
              ref={bannerInputRef}
              type="file"
              accept="image/*"
              onChange={handleBannerImageUpload}
              className="hidden"
              id="banner-image-input-client"
              disabled={uploadingBanner}
            />

            {(bannerPreviewUrl || data.bannerImageFileId) ? (
              <>
                <label
                  htmlFor="banner-image-input-client"
                  className="block w-full h-full cursor-pointer group relative"
                >
                  <Image
                    src={bannerPreviewUrl || getStreamUrl(data.bannerImageFileId) || ''}
                    alt="Banner"
                    fill
                    className="object-cover group-hover:opacity-95 transition-opacity"
                    unoptimized
                  />
                  {!uploadingBanner && (
                    <div className="absolute inset-0 bg-black/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="bg-white/90 rounded-full p-3 shadow-md">
                        <Upload className="w-6 h-6 text-primary" />
                      </div>
                    </div>
                  )}
                </label>
                {!uploadingBanner && (
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      handleDeleteBanner();
                    }}
                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-lg hover:bg-red-600 shadow-md z-10 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </>
            ) : (
              <label
                htmlFor="banner-image-input-client"
                className="block w-full h-full cursor-pointer hover:bg-gray-200 transition-colors relative overflow-hidden"
              >
                <ImagePlaceholder className="w-full h-full" size="lg" clipped />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-2">
                    <Upload className="w-10 h-10 text-white opacity-60 group-hover:opacity-100 transition-opacity" />
                    <span className="text-xs text-white/60 font-medium">Click to upload banner</span>
                  </div>
                </div>
              </label>
            )}

            {uploadingBanner && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-30">
                <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
          </div>
          <div className="flex justify-between items-center mt-1 px-1">
            <p className="text-[10px] text-gray-500">Recommended: 1920x480px</p>
            {errors.bannerImageFileId && touched.bannerImageFileId && (
              <p className="text-xs text-red-500">{errors.bannerImageFileId}</p>
            )}
          </div>
        </div>
      </div>
      {localSubmitError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl animate-shake">
          <p className="text-red-700 text-sm font-medium">{localSubmitError}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <BaseInput
          value={data.username || ''}
          onChange={(e) => handleFieldChange('username', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, username: true })}
          placeholder="Enter your username"
          error={errors.username}
          touched={touched.username}
          isValidating={validatingFields.username}
        />

        <BaseInput
          type="email"
          disabled
          value={data.email || userEmail || ''}
          onChange={(e) => handleFieldChange('email', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, email: true })}
          placeholder="Enter your email"
          error={errors.email}
          touched={touched.email}
        />

        <BaseInput
          value={data.name || ''}
          onChange={(e) => handleFieldChange('name', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, name: true })}
          placeholder="Enter your full name"
          error={errors.name}
          touched={touched.name}
        />

        <PhoneInputWithCountry
          value={data.phoneNumber || ''}
          onChange={(value) => handleFieldChange('phoneNumber', value)}
          onBlur={() => setTouched({ ...touched, phoneNumber: true })}
          placeholder="Phone number"
          error={errors.phoneNumber}
          touched={touched.phoneNumber}
          isValidating={validatingFields.phoneNumber}
        />

        {!isAudience && (
          <BaseInput
            value={data.company_name || ''}
            onChange={(e) => handleFieldChange('company_name', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, company_name: true })}
            placeholder="Enter your company name"
            error={errors.company_name}
            touched={touched.company_name}
          />
        )}

        {!isAudience && (
          <BaseInput
            type="url"
            value={data.company_website || ''}
            onChange={(e) => handleFieldChange('company_website', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, company_website: true })}
            placeholder="https://example.com/company-website"
            error={errors.company_website}
            touched={touched.company_website}
          />
        )}
      </div>

      <BaseTextArea
        value={data.bio || ''}
        onChange={(e) => handleFieldChange('bio', (e.target as HTMLTextAreaElement).value)}
        onBlur={() => setTouched({ ...touched, bio: true })}
        placeholder={isAudience ? 'Tell us a little about yourself' : 'Tell us about your company and hiring needs'}
        error={errors.bio}
        touched={touched.bio}
        maxLength={500}
      />

      <div>
        <CheckboxField
          label="Make my phone number public"
          id="isPhonePublic"
          checked={data.isPhonePublic || false}
          onChange={(e) => emitChange({ ...dataRef.current, isPhonePublic: e.target.checked })}
        />
      </div>

      {/* Profile Image Crop Modal */}
      {showProfileCropModal && profileImageToCrop && (
        <ProfileImageCropModal
          imageSrc={profileImageToCrop}
          onClose={handleProfileCropClose}
          onCropComplete={handleProfileCropComplete}
        />
      )}

      {/* Banner Image Crop Modal */}
      {showBannerCropModal && bannerImageToCrop && (
        <BannerImageCropModal
          imageSrc={bannerImageToCrop}
          onClose={handleBannerCropClose}
          onCropComplete={handleBannerCropComplete}
        />
      )}
    </div>
  );
});

ClientPersonalInfo.displayName = 'ClientPersonalInfo';
export default ClientPersonalInfo;
