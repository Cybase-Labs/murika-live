'use client';

import React, { useCallback, useEffect, useState, useImperativeHandle, forwardRef, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { CreativeArtistProfileData } from '@/types/userProfileForms';
import {
  validateUsername,
  validatePhone,
  normalizePhone,
  isValidPhone,
  createProfile,
  updateProfile,
  UserType,
  getProfessionalTitles,
  ProfessionalTitle,
  ProfessionalCategory,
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
import BannerImageCropModal, { MAX_WIDTH, MAX_HEIGHT } from '../BannerImageCropModal';
import ProfileImageCropModal from '../ProfileImageCropModal';
import { getStreamUrl } from '@/utils/fileStreaming';

export interface TitleCategory {
  categoryId: string;
  category: ProfessionalCategory;
}

interface CreativeArtistPersonalInfoProps {
  data: CreativeArtistProfileData;
  onChange: (data: CreativeArtistProfileData) => void;
  onValidationChange: (isValid: boolean) => void;
  onSuccess: (newProfileId: string) => void;
  onError: (error: string | null) => void;
  profileId: string | null;
  profileCreated: boolean;
  userEmail: string | null;
  originalPersonalInfo?: CreativeArtistProfileData | null;
  onTitleCategoriesChange?: (categories: TitleCategory[]) => void;
  missingFields?: string[];
}

const missingFieldToFormField: Record<string, keyof CreativeArtistProfileData> = {
  official_name: 'name',
  username: 'username',
  email: 'email',
  short_bio: 'bio',
  profile_image: 'profileImageFileId',
  location: 'location',
  years_active: 'yearsActive',
};

const CreativeArtistPersonalInfo = forwardRef((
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
    onTitleCategoriesChange,
    missingFields,
  }: CreativeArtistPersonalInfoProps,
  ref
) => {
  const t = useTranslations('personalInfo');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [localIsSubmitting, setLocalIsSubmitting] = useState(false);
  const [localSubmitError, setLocalSubmitError] = useState<string | null>(null);

  // Title dropdown states
  const [titleSearchQuery, setTitleSearchQuery] = useState('');
  const debouncedTitleSearchQuery = useDebounce(titleSearchQuery, 300);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);
  const [allTitles, setAllTitles] = useState<ProfessionalTitle[]>([]);
  const [filteredTitles, setFilteredTitles] = useState<ProfessionalTitle[]>([]);
  const [selectedTitleIds, setSelectedTitleIds] = useState<string[]>([]);
  const [selectedTitleData, setSelectedTitleData] = useState<Map<string, string>>(new Map());
  const [selectedTitleObjects, setSelectedTitleObjects] = useState<Map<string, ProfessionalTitle>>(new Map());
  const [isLoadingTitles, setIsLoadingTitles] = useState(false);
  const [titlesLoaded, setTitlesLoaded] = useState(false);
  const titleDropdownRef = React.useRef<HTMLDivElement>(null);
  const titleSearchInputRef = React.useRef<HTMLInputElement>(null);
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

  const emitChange = (nextData: CreativeArtistProfileData) => {
    dataRef.current = nextData;
    onChange(nextData);
  };

  // Once titles are initialized from profile data (or user interacts), prevent re-initialization
  const titlesInitializedRef = React.useRef(false);

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  useImperativeHandle(ref, () => ({
    handleSubmit,
    isSubmitting: localIsSubmitting
  }));

  // For an existing profile, follow the backend's missing-field list so the
  // wizard blocks only on requirements that still need attention.
  const requiredFields = useMemo<(keyof CreativeArtistProfileData)[]>(
    () =>
      profileCreated || profileId
        ? missingFields
          ? Array.from(
              new Set(
                missingFields
                  .map((field) => missingFieldToFormField[field])
                  .filter((field): field is keyof CreativeArtistProfileData => !!field),
              ),
            )
          : ['profileImageFileId', 'bannerImageFileId']
        : [
            'username',
            'email',
            'name',
            'title',
            'bio',
            'location',
            'yearsActive',
            'phoneNumber',
            'profileImageFileId',
            'bannerImageFileId',
          ],
    [missingFields, profileCreated, profileId],
  );

  // Auto-sync stage name with username
  useEffect(() => {
    if (data.username && data.stageName !== data.username) {
      const nextData = { ...dataRef.current, stageName: data.username };
      dataRef.current = nextData;
      onChange(nextData);
    }
  }, [data.username]);

  const validateFieldSync = useCallback((field: string, value: string): string | undefined => {
    switch (field) {
      case 'username':
        if (!value.trim()) return t('usernameRequired');
        if (value.length < 3) return t('validationUsernameMinLength') || 'Username must be at least 3 characters';
        if (!/^[a-zA-Z0-9._-]+$/.test(value)) return t('validationUsernameFormat') || 'Username can only contain letters, numbers, dots, hyphens, and underscores';
        return undefined;

      case 'email':
        if (!value.trim()) return t('emailRequired');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return t('validationEmailFormat') || 'Please enter a valid email address';
        return undefined;

      case 'name':
        if (!value.trim()) return t('fullNameRequired');
        if (value.length < 2) return t('validationNameMinLength') || 'Full name must be at least 2 characters';
        return undefined;

      case 'stageName':
        if (!value.trim()) return t('stageNameRequired');
        if (value.length < 2) return t('validationNameMinLength') || 'Stage name must be at least 2 characters';
        return undefined;

      case 'title':
        if (!value.trim()) return t('professionalTitleRequired') || 'Please select at least one professional title';
        return undefined;

      case 'bio':
        if (!value.trim()) return t('bioRequired');
        if (value.length < 350) return 'Bio must be at least 350 characters';
        if (value.length > 2000) return 'Bio must not exceed 2,000 characters';
        return undefined;

      case 'location':
        if (!value.trim()) return 'Location is required';
        return undefined;

      case 'yearsActive':
        if (value === '') return 'Years active is required';
        if (!Number.isInteger(Number(value)) || Number(value) < 0 || Number(value) > 100) return 'Years active must be between 0 and 100';
        return undefined;

      case 'phoneNumber':
        if (!value || !value.trim()) return t('phoneRequired') || 'Phone number is required';
        const phoneRegex = /^(\+?250|0)?[0-9]{9}$/;
        const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
        if (!phoneRegex.test(cleanedPhone)) return t('validationPhoneFormat') || 'Please enter a valid phone number';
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
  }, [t]);

  const handleFieldChange = (field: keyof CreativeArtistProfileData, value: string) => {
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
          setErrors(prev => ({ ...prev, username: t('alreadyTaken') || 'Username is already taken' }));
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
          setErrors(prev => ({ ...prev, phoneNumber: t('phoneAlreadyRegistered') || 'This phone number is already registered' }));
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
    // Only require images for progression if profile exists, otherwise require all fields
    const isValid =
      requiredFields.every((field) => {
        const value = data[field]?.toString() ?? '';
        return value.trim() !== '' && !validateFieldSync(field, value);
      }) &&
      Object.keys(errors).filter(
        (key) => requiredFields.includes(key as keyof CreativeArtistProfileData)
      ).length === 0;
    onValidationChange(isValid);
  }, [data, errors, onValidationChange, requiredFields, validateFieldSync]);

  // Fetch all professional titles once (non-paginated API includes category data)
  useEffect(() => {
    if (titlesLoaded) return;
    const fetchAllTitles = async () => {
      setIsLoadingTitles(true);
      try {
        const response = await getProfessionalTitles(undefined, true);
        const titles = (response.data || []).filter((t: ProfessionalTitle) => t.is_active);
        setAllTitles(titles);
        setFilteredTitles(titles);
        setTitlesLoaded(true);
      } catch (error) {
        console.error('Error fetching professional titles:', error);
      } finally {
        setIsLoadingTitles(false);
      }
    };
    fetchAllTitles();
  }, [titlesLoaded]);

  // API search when search query changes
  useEffect(() => {
    const search = debouncedTitleSearchQuery.trim();
    if (!search) {
      setFilteredTitles(allTitles);
      setIsLoadingTitles(false);
      return;
    }

    let isCancelled = false;

    const fetchSearchResults = async () => {
      setIsLoadingTitles(true);
      try {
        const response = await getProfessionalTitles(search, true);
        if (isCancelled) return;
        const titles = (response.data || []).filter((t: ProfessionalTitle) => t.is_active);
        setFilteredTitles(titles);
      } catch (error) {
        if (!isCancelled) {
          console.error('Error searching professional titles:', error);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingTitles(false);
        }
      }
    };

    fetchSearchResults();

    return () => {
      isCancelled = true;
    };
  }, [debouncedTitleSearchQuery, allTitles]);

  // Initialize selectedTitleIds from existing profile data (runs only ONCE on mount)
  useEffect(() => {
    // Once initialized (or user has interacted), never re-run
    if (titlesInitializedRef.current) return;

    const tryInitFromObjects = (arr: any[]) => {
      if (!Array.isArray(arr) || arr.length === 0) return null;
      const ids: string[] = [];
      const dataMap = new Map<string, string>();
      const objMap = new Map<string, ProfessionalTitle>();
      arr.forEach((t: any) => {
        const id = t?.id;
        const name = t?.title_name || t?.name || t?.title;
        if (id) {
          ids.push(id);
          if (name) dataMap.set(id, name);
          objMap.set(id, t as ProfessionalTitle);
        }
      });
      if (ids.length > 0) return { ids, dataMap, objMap };
      return null;
    };

    // 1) professional_titles (from profile payload)
    const profTitles = (data as any).professional_titles || (data as any).professionalTitles as ProfessionalTitle[];
    const fromProf = tryInitFromObjects(profTitles);
    if (fromProf) {
      setSelectedTitleIds(fromProf.ids);
      setSelectedTitleData(fromProf.dataMap);
      setSelectedTitleObjects(fromProf.objMap);
      handleFieldChange('title', fromProf.ids.join(','));
      titlesInitializedRef.current = true;
      return;
    }

    // 2) titleObjects (existing code path)
    const titleObjects = (data as any).titleObjects;
    const fromObjs = tryInitFromObjects(titleObjects);
    if (fromObjs) {
      setSelectedTitleIds(fromObjs.ids);
      setSelectedTitleData(fromObjs.dataMap);
      setSelectedTitleObjects(fromObjs.objMap);
      handleFieldChange('title', fromObjs.ids.join(','));
      titlesInitializedRef.current = true;
      return;
    }

    // 3) Fallback: if data.title is a comma-separated string of IDs
    if (data.title && typeof data.title === 'string') {
      const ids = data.title.split(',').map((s: string) => s.trim()).filter(Boolean);
      if (ids.length > 0) {
        setSelectedTitleIds(ids);
        titlesInitializedRef.current = true;
      }
    }
  }, [data.title, (data as any).titleObjects, (data as any).professional_titles]);

  // Resolve title names and category data from allTitles for IDs that don't have names yet
  useEffect(() => {
    if (selectedTitleIds.length === 0 || allTitles.length === 0) return;

    const missingIds = selectedTitleIds.filter(id => !selectedTitleData.has(id));
    if (missingIds.length === 0) return;

    const newDataMap = new Map(selectedTitleData);
    const newObjMap = new Map(selectedTitleObjects);
    missingIds.forEach(id => {
      const title = allTitles.find((t: ProfessionalTitle) => t.id === id);
      if (title) {
        if (title.title_name) newDataMap.set(id, title.title_name);
        newObjMap.set(id, title);
      }
    });

    setSelectedTitleData(newDataMap);
    setSelectedTitleObjects(newObjMap);
  }, [selectedTitleIds, allTitles]);

  // Notify parent about categories derived from selected titles
  useEffect(() => {
    if (!onTitleCategoriesChange) return;

    const categories: TitleCategory[] = [];
    const seenCategoryIds = new Set<string>();

    selectedTitleIds.forEach(titleId => {
      const titleObj = selectedTitleObjects.get(titleId);
      const resolvedTitle = titleObj || allTitles.find(t => t.id === titleId);
      if (resolvedTitle?.category_id && resolvedTitle?.category && !seenCategoryIds.has(resolvedTitle.category_id)) {
        seenCategoryIds.add(resolvedTitle.category_id);
        categories.push({
          categoryId: resolvedTitle.category_id,
          category: resolvedTitle.category,
        });
      }
    });

    onTitleCategoriesChange(categories);
  }, [selectedTitleIds, selectedTitleObjects, allTitles, onTitleCategoriesChange]);

  // Click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (titleDropdownRef.current && !titleDropdownRef.current.contains(event.target as Node)) {
        setShowTitleSuggestions(false);
      }
    };

    if (showTitleSuggestions) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTitleSuggestions]);

  const addTitle = (titleId: string, titleName: string, titleObj?: ProfessionalTitle) => {
    // Mark as initialized so init effect never re-runs
    titlesInitializedRef.current = true;

    if (!selectedTitleIds.includes(titleId)) {
      const newIds = [...selectedTitleIds, titleId];
      setSelectedTitleIds(newIds);
      setSelectedTitleData(prev => {
        const newMap = new Map(prev);
        newMap.set(titleId, titleName);
        return newMap;
      });
      if (titleObj) {
        setSelectedTitleObjects(prev => {
          const newMap = new Map(prev);
          newMap.set(titleId, titleObj);
          return newMap;
        });
      }
      handleFieldChange('title', newIds.join(','));
    }
    setTitleSearchQuery('');
    setShowTitleSuggestions(true);
  };

  const removeTitle = (titleId: string) => {
    // Mark as initialized so init effect never re-runs
    titlesInitializedRef.current = true;

    const newIds = selectedTitleIds.filter(id => id !== titleId);
    setSelectedTitleIds(newIds);
    setSelectedTitleData(prev => {
      const newMap = new Map(prev);
      newMap.delete(titleId);
      return newMap;
    });
    setSelectedTitleObjects(prev => {
      const newMap = new Map(prev);
      newMap.delete(titleId);
      return newMap;
    });
    // Update data.title - empty string if no titles left (will trigger validation error)
    handleFieldChange('title', newIds.join(','));
  };

  const handleTitleFocus = () => {
    setShowTitleSuggestions(true);
  };

  const handleSubmit = async () => {
    const submissionErrors: Record<string, string> = {};
    for (const field of requiredFields) {
      const value = data[field]?.toString() ?? '';
      const hasSelectedTitle = field === 'title' && selectedTitleIds.length > 0;
      const fieldError = hasSelectedTitle ? undefined : validateFieldSync(field, value);
      if (fieldError) {
        submissionErrors[field] = fieldError;
      } else if (errors[field] && !hasSelectedTitle) {
        submissionErrors[field] = errors[field];
      }
    }

    if (selectedTitleIds.length === 0) {
      submissionErrors.title = t('professionalTitleRequired') || 'Please select at least one professional title';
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
        // Update logic - stage_name is always the username
        const updateData: any = {
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          stage_name: data.username.trim(),
          title: selectedTitleIds,
          location: data.location?.trim(),
          years_active: Number(data.yearsActive),
          availability_status: data.availabilityStatus || 'OPEN_TO_WORK',
        };

        // Only include image file IDs if they have values
        if (data.profileImageFileId) {
          updateData.profile_image_file_id = data.profileImageFileId;
        }
        if (data.bannerImageFileId) {
          updateData.banner_image_file_id = data.bannerImageFileId;
        }

        if (data.phoneNumber?.trim()) {
          updateData.phone = data.phoneNumber.replace(/\s|-|\(|\)/g, '');
        }
        if (data.isPhonePublic !== undefined) {
          updateData.isPhonePublic = data.isPhonePublic;
        }

        await updateProfile(effectiveProfileId, updateData);
        onSuccess(effectiveProfileId);
      } else {
        // Creation logic - stage_name is always the username
        const profilePayload: any = {
          user_type: UserType.CREATIVE_ARTIST,
          username: data.username.trim().toLowerCase(),
          email: userEmail!,
          official_name: data.name.trim(),
          short_bio: data.bio.trim(),
          stage_name: data.username.trim(),
          title: selectedTitleIds,
          phone: data.phoneNumber?.replace(/\s|-|\(|\)/g, '') || undefined,
          location: data.location?.trim(),
          years_active: Number(data.yearsActive),
          availability_status: data.availabilityStatus || 'OPEN_TO_WORK',
        };

        // Only include image file IDs if they have values
        if (data.profileImageFileId) {
          profilePayload.profile_image_file_id = data.profileImageFileId;
        }
        if (data.bannerImageFileId) {
          profilePayload.banner_image_file_id = data.bannerImageFileId;
        }
        if (data.isPhonePublic !== undefined) {
          profilePayload.isPhonePublic = data.isPhonePublic;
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
      const msg = error.response?.data?.message || error.message || t('failedToSaveProfile') || 'Failed to save profile';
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
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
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
              id="profile-image-input-artist"
              disabled={uploadingProfile}
            />

            {(profilePreviewUrl || data.profileImageFileId) ? (
              <>
                <label
                  htmlFor="profile-image-input-artist"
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
                htmlFor="profile-image-input-artist"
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
              id="banner-image-input-artist"
              disabled={uploadingBanner}
            />

            {(bannerPreviewUrl || data.bannerImageFileId) ? (
              <>
                <label
                  htmlFor="banner-image-input-artist"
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
                htmlFor="banner-image-input-artist"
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
            <p className="text-[10px] text-gray-500">Recommended: {MAX_WIDTH}x{MAX_HEIGHT}px</p>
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
        <div>
          <BaseInput
            id="creative-username"
            label={t('usernameLabel')}
            value={data.username || ''}
            onChange={(e) => handleFieldChange('username', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, username: true })}
            placeholder={t('usernamePlaceholder')}
            error={errors.username}
            touched={touched.username}
            isValidating={validatingFields.username}
          />
          <p className="mt-1 px-1 text-xs text-gray-600">{t('usernameHelper')}</p>
        </div>
        <BaseInput
          id="creative-email"
          label={t('emailLabel')}
          type="email"
          value={data.email || ''}
          disabled
          onChange={(e) => handleFieldChange('email', e.target.value)}
          onBlur={() => setTouched({ ...touched, email: true })}
          placeholder={t('emailPlaceholder')}
          error={errors.email}
          touched={touched.email}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <BaseInput
          id="creative-location"
          label="Location *"
          value={data.location || ''}
          onChange={(e) => handleFieldChange('location', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, location: true })}
          placeholder="e.g., Kigali, Rwanda"
          maxLength={100}
          error={errors.location}
          touched={touched.location}
        />
        <BaseInput
          id="creative-years-active"
          label="Years active *"
          type="number"
          min={0}
          max={100}
          step={1}
          value={data.yearsActive || ''}
          onChange={(e) => handleFieldChange('yearsActive', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, yearsActive: true })}
          placeholder="e.g., 5"
          error={errors.yearsActive}
          touched={touched.yearsActive}
        />
      </div>
      <div>
        <label htmlFor="availabilityStatus" className="block text-xs font-semibold text-gray-700 mb-1.5 uppercase tracking-wider">Availability</label>
        <select
          id="availabilityStatus"
          value={data.availabilityStatus || 'OPEN_TO_WORK'}
          onChange={(e) => emitChange({ ...dataRef.current, availabilityStatus: e.target.value as CreativeArtistProfileData['availabilityStatus'] })}
          className="w-full px-4 py-3 text-sm text-gray-900 border border-gray-200 rounded-full bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-[#F71749]"
        >
          <option value="OPEN_TO_WORK">Open to work</option>
          <option value="BOOKED">Booked</option>
          <option value="NOT_AVAILABLE">Not available</option>
        </select>
      </div>
      <BaseInput
        id="creative-full-name"
        label={t('fullNameLabel')}
        value={data.name || ''}
        onChange={(e) => handleFieldChange('name', (e.target as HTMLInputElement).value)}
        onBlur={() => setTouched({ ...touched, name: true })}
        placeholder={t('fullNamePlaceholder')}
        error={errors.name}
        touched={touched.name}
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className='flex flex-col space-y-2'>
          <BaseInput
            id="creative-public-name"
            label={t('publicNameLabel')}
            value={data.username || ''}
            onChange={() => { }}
            placeholder={t('publicNamePlaceholder')}
            disabled
          />
          <p className="px-1 text-xs text-gray-600">{t('publicNameHelper')}</p>
        </div>

        <div className='flex flex-col gap-y-2'>
          <PhoneInputWithCountry
            label={t('phoneLabel')}
            value={data.phoneNumber || ''}
            onChange={(value) => handleFieldChange('phoneNumber', value)}
            onBlur={() => setTouched({ ...touched, phoneNumber: true })}
            placeholder={t('phonePlaceholder') || 'Phone number'}
            error={errors.phoneNumber}
            touched={touched.phoneNumber}
            isValidating={validatingFields.phoneNumber}
          />
          {data.phoneNumber && (
            <div>
              <CheckboxField
                label={t('makePhonePublic')}
                id="isPhonePublic"
                checked={data.isPhonePublic || false}
                onChange={(e) =>
                  emitChange({ ...dataRef.current, isPhonePublic: e.target.checked })
                }
              />
            </div>
          )}
        </div>
      </div>

      {/* Professional Title - Multi-Select Searchable Dropdown */}
      <div className="relative" ref={titleDropdownRef}>
        <label
          htmlFor="creative-professional-title"
          className="mb-1.5 block text-xs font-semibold uppercase tracking-widest text-gray-500"
        >
          {t('professionalTitleLabel')}
        </label>
        <div className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center z-10 pointer-events-none">
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            id="creative-professional-title"
            ref={titleSearchInputRef}
            type="text"
            value={titleSearchQuery}
            onChange={(e) => {
              setTitleSearchQuery(e.target.value);
            }}
            onFocus={handleTitleFocus}
            onBlur={() => setTouched({ ...touched, title: true })}
            onClick={() => setShowTitleSuggestions(true)}
            placeholder={t('professionalTitlePlaceholder')}
            className={`w-full pl-12 pr-12 py-3 text-gray-900 border rounded-full placeholder:text-gray-500 focus:outline-none focus:ring-2 transition-shadow ${errors.title && touched.title
              ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
              : 'border-gray-200 focus:border-primary focus:ring-[#fff0f4]'
              }`}
          />
        </div>

        <p className="mt-1 px-1 text-xs text-gray-600">{t('professionalTitleHelp')}</p>

        {/* Error Message */}
        {errors.title && touched.title && (
          <p className="mt-1 text-sm text-red-600 pl-4">{errors.title}</p>
        )}

        {/* Suggestions Dropdown - opens upward */}
        {showTitleSuggestions && (
          <div className="absolute z-20 w-full bottom-full mb-2 bg-white rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {filteredTitles.length > 0 ? (
              <>
                {filteredTitles.map((title) => {
                  const label = title.title_name || '';
                  const titleId = title.id;
                  if (!label || !titleId) return null;
                  const isSelected = selectedTitleIds.includes(titleId);
                  const categoryName = title.category?.category_name;
                  return (
                    <button
                      key={titleId}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        if (!isSelected) {
                          addTitle(titleId, label, title);
                        }
                      }}
                      className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none ${isSelected ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'cursor-pointer'
                        }`}
                      disabled={isSelected}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <span className="font-medium text-black text-sm">{label}</span>
                          {categoryName && (
                            <span className="text-xs text-gray-500 ml-2">({categoryName})</span>
                          )}
                        </div>
                        {isSelected && (
                          <div className="ml-3 w-5 h-5 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </>
            ) : (
              <div className="p-8 text-center text-gray-500">
                {isLoadingTitles ? (
                  <div className="flex flex-col items-center justify-center gap-2">
                    <svg className="w-6 h-6 animate-spin text-gray-300" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span className="text-xs">Loading...</span>
                  </div>
                ) : titleSearchQuery ? (
                  <div className="text-center">
                    <div className="text-gray-600 text-sm">No matching titles found for &ldquo;{titleSearchQuery}&rdquo;</div>
                  </div>
                ) : (
                  <span className="text-sm">Start typing to search...</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>


      {/* Selected Titles Tags (matches category chip UI) */}
      {selectedTitleIds.length > 0 && (
        <div>
          <div className="flex flex-wrap gap-2">
            {selectedTitleIds.map((titleId) => {
              const titleName = selectedTitleData.get(titleId) || titleId;
              return (
                <div
                  key={titleId}
                  className="flex items-center gap-2 bg-primary rounded-full px-4 py-2 shadow-sm"
                >
                  <span className="text-sm font-medium text-white">{titleName}</span>
                  <button
                    type="button"
                    onClick={() => removeTitle(titleId)}
                    className="text-white hover:text-white/80 ml-1 rounded-full p-0.5 hover:bg-white/10"
                    aria-label={`Remove ${titleName}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <BaseTextArea
        id="creative-bio"
        label={t('bioLabel')}
        value={data.bio || ''}
        onChange={(e) => handleFieldChange('bio', (e.target as HTMLTextAreaElement).value)}
        onBlur={() => setTouched({ ...touched, bio: true })}
        placeholder={t('creativeBioPlaceholder')}
        error={errors.bio}
        touched={touched.bio}
        maxLength={2000}
      />
      <p className={`-mt-4 text-right text-xs ${(data.bio?.length || 0) < 350 ? 'text-amber-700' : 'text-gray-500'}`}>
        {data.bio?.length || 0}/2,000 characters · 350 minimum
      </p>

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

CreativeArtistPersonalInfo.displayName = 'CreativeArtistPersonalInfo';
export default CreativeArtistPersonalInfo;
