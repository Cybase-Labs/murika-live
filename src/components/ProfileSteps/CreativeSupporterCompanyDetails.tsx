import React, { useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { useTranslations } from 'next-intl';
import { CreativeSupporterCompanyData } from '@/types/userProfileForms';
import {
  validateUsername,
  validatePhone,
  normalizePhone,
  isValidPhone,
  createProfile,
  updateProfile,
  UserType,
  getCreativeSupporterTitles,
  CreativeSupporterTitle,
  ProfessionalCategory,
  assignCategoriesBulk,
  getProfileCategories,
  removeCategoryFromProfile,
  uploadFile,
  deleteFile,
  FileType,
} from '@/services/profile';
import { BaseInput, BaseTextArea, CheckboxField, PhoneInputWithCountry } from './FormComponents';
import { Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Image from 'next/image';
import ImagePlaceholder from '../ImagePlaceholder';
import { useDebounce } from '@/hooks/useDebounce';
import { TitleCategory } from '@/components/ProfileSteps/CreativeArtistPersonalInfo';
import BannerImageCropModal, { MAX_WIDTH, MAX_HEIGHT } from '../BannerImageCropModal';
import ProfileImageCropModal from '../ProfileImageCropModal';
import { getStreamUrl } from '@/utils/fileStreaming';

interface CreativeSupporterCompanyDetailsProps {
  data: CreativeSupporterCompanyData;
  onChange: (data: CreativeSupporterCompanyData) => void;
  onValidationChange: (isValid: boolean) => void;
  onSuccess: (newProfileId: string) => void;
  onError: (error: string | null) => void;
  profileId: string | null;
  profileCreated: boolean;
  userEmail: string | null;
  originalPersonalInfo?: CreativeSupporterCompanyData | null;
  onTitleCategoriesChange?: (categories: TitleCategory[]) => void;
}

const CreativeSupporterCompanyDetails = forwardRef((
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
  }: CreativeSupporterCompanyDetailsProps,
  ref
) => {
  const t = useTranslations('personalInfo');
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

  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  const [titleSearchQuery, setTitleSearchQuery] = useState('');
  const debouncedTitleSearchQuery = useDebounce(titleSearchQuery, 300);
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false);
  const [allTitles, setAllTitles] = useState<CreativeSupporterTitle[]>([]);
  const [filteredTitles, setFilteredTitles] = useState<CreativeSupporterTitle[]>([]);
  const [selectedTitleIds, setSelectedTitleIds] = useState<string[]>([]);
  const [selectedTitleData, setSelectedTitleData] = useState<Map<string, string>>(new Map());
  const [selectedTitleObjects, setSelectedTitleObjects] = useState<Map<string, CreativeSupporterTitle>>(new Map());
  const [isLoadingTitles, setIsLoadingTitles] = useState(false);
  const [titlesLoaded, setTitlesLoaded] = useState(false);
  const titleDropdownRef = React.useRef<HTMLDivElement>(null);
  const titleSearchInputRef = React.useRef<HTMLInputElement>(null);
  const titlesInitializedRef = React.useRef(false);

  // Validation enhancement states
  const [validatingFields, setValidatingFields] = useState<Record<string, boolean>>({});
  const debouncedUsername = useDebounce(data.username, 800);
  const debouncedPhone = useDebounce(data.phoneNumber, 800);
  const dataRef = React.useRef(data);
  dataRef.current = data;

  const emitChange = (nextData: CreativeSupporterCompanyData) => {
    dataRef.current = nextData;
    onChange(nextData);
  };

  // Category selection state
  const [categories, setCategories] = useState<ProfessionalCategory[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [existingCategoryIds, setExistingCategoryIds] = useState<Set<string>>(new Set());
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const categoryDropdownRef = React.useRef<HTMLDivElement>(null);
  const [categorySearchQuery, setCategorySearchQuery] = useState('');
  const categorySearchInputRef = React.useRef<HTMLInputElement>(null);

  useImperativeHandle(ref, () => ({
    handleSubmit,
    isSubmitting: localIsSubmitting
  }));

  const requiredFields: (keyof CreativeSupporterCompanyData)[] = [
    'username',
    'companyName',
    'representativeName',
    'bio',
    'phoneNumber',
    'companyWebsite',
    'tinNumber',
    'companyAddress',
    'title',
    'profileImageFileId',
    'bannerImageFileId',
  ];

  const validateFieldSync = (field: string, value: string): string | undefined => {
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

      case 'companyName':
        if (!value.trim()) return t('companyNameRequired') || 'Company name is required';
        if (value.length < 2) return t('validationNameMinLength') || 'Company name must be at least 2 characters';
        return undefined;

      case 'bio':
        if (!value.trim()) return t('bioRequired');
        if (value.length < 10) return t('bioMinLengthError') || 'Bio must be at least 10 characters';
        if (value.length > 500) return t('bioMaxLengthError') || 'Bio must not exceed 500 characters';
        return undefined;

      case 'phoneNumber':
        if (!value.trim()) return t('phoneRequired') || 'Phone number is required';
        const cleanedPhone = value.replace(/\s|-|\(|\)/g, '');
        if (!isValidPhone(cleanedPhone)) return t('validationPhoneFormat') || 'Please enter a valid phone number';
        return undefined;

      case 'companyWebsite':
        if (!value.trim()) return t('companyWebsiteRequired') || 'Company website is required';
        const urlRegex = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
        if (!urlRegex.test(value.trim())) return t('companyWebsiteInvalid') || 'Please enter a valid website URL (e.g. https://example.com)';
        return undefined;

      case 'representativeName':
        if (!value.trim()) return t('representativeNameRequired') || 'Representative name is required';
        if (value.length < 2) return t('validationNameMinLength') || 'Representative name must be at least 2 characters';
        return undefined;

      case 'tinNumber':
        if (!value.trim()) return t('tinNumberRequired') || 'TIN number is required';
        if (value.length < 5) return t('tinNumberError') || 'TIN number must be at least 5 characters';
        return undefined;

      case 'companyAddress':
        if (!value.trim()) return t('companyAddressRequired') || 'Company address is required';
        if (value.length < 5) return t('validationNameMinLength') || 'Address must be at least 5 characters';
        return undefined;

      case 'title':
        if (!value.trim()) {
          if (selectedCategoryIds.length > 0) return undefined;
          return t('professionalTitleRequired') || 'Please select at least one professional title';
        }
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

  const handleFieldChange = (field: keyof CreativeSupporterCompanyData, value: string) => {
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
  }, [debouncedUsername, originalPersonalInfo?.username, t]);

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
  }, [debouncedPhone, originalPersonalInfo?.phoneNumber, t]);

  useEffect(() => {
    const hasTitleOrCategory =
      selectedTitleIds.length > 0 ||
      selectedCategoryIds.length > 0 ||
      !!data.title?.toString().trim();
    const isValid =
      requiredFields.every((field) => {
        if (field === 'title') return hasTitleOrCategory;
        return data[field]?.toString().trim();
      }) &&
      Object.keys(errors).length === 0;
    onValidationChange(isValid);
  }, [data, errors, selectedTitleIds, selectedCategoryIds]);

  // Fetch all titles on mount to extract unique categories
  useEffect(() => {
    if (titlesLoaded) return;
    const fetchAllTitles = async () => {
      setIsLoadingTitles(true);
      try {
        const response = await getCreativeSupporterTitles(undefined, undefined, true);
        const titles = (response.data || []).filter((t: CreativeSupporterTitle) => t.is_active);
        setAllTitles(titles);

        // Extract unique categories from titles
        const categoriesMap = new Map<string, ProfessionalCategory>();
        titles.forEach((title: CreativeSupporterTitle) => {
          if (title.category && title.category_id) {
            categoriesMap.set(title.category_id, title.category);
          }
        });
        setCategories((prev) => {
          const merged = new Map(prev.map((category) => [category.id, category]));
          categoriesMap.forEach((value, key) => {
            merged.set(key, value);
          });
          return Array.from(merged.values());
        });

        // Initially show all titles until a category is selected
        setFilteredTitles(titles);
        setTitlesLoaded(true);
      } catch (error) {
        console.error('Error fetching creative supporter titles:', error);
      } finally {
        setIsLoadingTitles(false);
      }
    };
    fetchAllTitles();
  }, [titlesLoaded]);

  // Filter titles when category changes
  useEffect(() => {
    if (selectedCategoryIds.length > 0) {
      const categoryTitles = allTitles.filter(t => selectedCategoryIds.includes(t.category_id));
      setFilteredTitles(categoryTitles);
    } else {
      setFilteredTitles([]);
    }
  }, [selectedCategoryIds, allTitles]);

  // Search within filtered titles
  useEffect(() => {
    const search = debouncedTitleSearchQuery.trim().toLowerCase();
    if (!search) {
      if (selectedCategoryIds.length > 0) {
        const categoryTitles = allTitles.filter(t => selectedCategoryIds.includes(t.category_id));
        setFilteredTitles(categoryTitles);
      } else {
        setFilteredTitles([]);
      }
      return;
    }

    // Search within category-filtered titles
    const baseTitles = selectedCategoryIds.length > 0
      ? allTitles.filter(t => selectedCategoryIds.includes(t.category_id))
      : [];

    const searchResults = baseTitles.filter(t =>
      t.title_name?.toLowerCase().includes(search)
    );
    setFilteredTitles(searchResults);
  }, [debouncedTitleSearchQuery, selectedCategoryIds, allTitles]);

  useEffect(() => {
    if (titlesInitializedRef.current) return;

    const tryInitFromObjects = (arr: any[]) => {
      if (!Array.isArray(arr) || arr.length === 0) return null;
      const ids: string[] = [];
      const dataMap = new Map<string, string>();
      const objMap = new Map<string, CreativeSupporterTitle>();
      arr.forEach((title: any) => {
        const id = title?.id;
        const name = title?.title_name || title?.name || title?.title;
        if (id) {
          ids.push(id);
          if (name) dataMap.set(id, name);
          objMap.set(id, title as CreativeSupporterTitle);
        }
      });
      if (ids.length > 0) return { ids, dataMap, objMap };
      return null;
    };

    const profTitles =
      (data as any).professional_titles ||
      (data as any).professionalTitles ||
      (data as any).creative_supporter_titles ||
      (data as any).creativeSupporterTitles as CreativeSupporterTitle[];
    const fromProf = tryInitFromObjects(profTitles);
    if (fromProf) {
      setSelectedTitleIds(fromProf.ids);
      setSelectedTitleData(fromProf.dataMap);
      setSelectedTitleObjects(fromProf.objMap);
      handleFieldChange('title', fromProf.ids.join(','));
      titlesInitializedRef.current = true;
      return;
    }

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

    if (data.title && typeof data.title === 'string') {
      const ids = data.title.split(',').map((s: string) => s.trim()).filter(Boolean);
      if (ids.length > 0) {
        setSelectedTitleIds(ids);
        titlesInitializedRef.current = true;
      }
    }
  }, [data.title, (data as any).titleObjects, (data as any).professional_titles]);

  useEffect(() => {
    if (selectedTitleIds.length === 0 || allTitles.length === 0) return;

    const missingIds = selectedTitleIds.filter(id => !selectedTitleData.has(id));
    if (missingIds.length === 0) return;

    const newDataMap = new Map(selectedTitleData);
    const newObjMap = new Map(selectedTitleObjects);
    missingIds.forEach(id => {
      const title = allTitles.find((titleItem: CreativeSupporterTitle) => titleItem.id === id);
      if (title) {
        if (title.title_name) newDataMap.set(id, title.title_name);
        newObjMap.set(id, title);
      }
    });

    setSelectedTitleData(newDataMap);
    setSelectedTitleObjects(newObjMap);
  }, [selectedTitleIds, allTitles]);

  useEffect(() => {
    if (selectedTitleIds.length === 0) return;
    setSelectedCategoryIds((prev) => {
      if (prev.length > 0) return prev;
      const derived = new Set<string>();
      selectedTitleIds.forEach((titleId) => {
        const titleObj = selectedTitleObjects.get(titleId) || allTitles.find(t => t.id === titleId);
        if (titleObj?.category_id) derived.add(titleObj.category_id);
      });
      return derived.size > 0 ? Array.from(derived) : prev;
    });
  }, [selectedTitleIds, selectedTitleObjects, allTitles]);

  useEffect(() => {
    if (!profileId) return;
    const loadProfileCategories = async () => {
      try {
        const response = await getProfileCategories(profileId);
        const ids = new Set<string>();

        const categoriesFromProfile = new Map<string, ProfessionalCategory>();
        const responseData: any = response.data;
        const categoryItems = Array.isArray(responseData)
          ? responseData
          : responseData?.creative_supporter_categories || responseData?.professional_categories || [];

        categoryItems.forEach((item: any) => {
          const categoryId = item.professional_category_id || item.id;
          if (!categoryId) return;
          ids.add(categoryId);

          if (item.category) {
            categoriesFromProfile.set(categoryId, item.category);
            return;
          }

          if (item.category_name || item.category_slug || item.description) {
            categoriesFromProfile.set(categoryId, {
              id: categoryId,
              category_name: item.category_name || '',
              category_slug: item.category_slug || '',
              description: item.description,
              display_order: item.display_order || 0,
              is_active: item.is_active ?? true,
              created_at: item.created_at || '',
              updated_at: item.updated_at || '',
            });
          }
        });

        setExistingCategoryIds(ids);
        setCategories((prev) => {
          const merged = new Map(prev.map((category) => [category.id, category]));
          categoriesFromProfile.forEach((value, key) => {
            merged.set(key, value);
          });
          return Array.from(merged.values());
        });
        setSelectedCategoryIds((prev) => {
          const merged = new Set([...prev, ...ids]);
          return Array.from(merged);
        });
      } catch (error) {
        console.error('Error loading supporter company categories:', error);
      }
    };

    loadProfileCategories();
  }, [profileId]);

  useEffect(() => {
    if (!onTitleCategoriesChange) return;

    const categories: TitleCategory[] = [];
    const seenCategoryIds = new Set<string>();

    selectedTitleIds.forEach(titleId => {
      const titleObj = selectedTitleObjects.get(titleId);
      const resolvedTitle = titleObj || allTitles.find(titleItem => titleItem.id === titleId);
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

  useEffect(() => {
    if (selectedCategoryIds.length === 0 || !errors.title) return;
    const newErrors = { ...errors };
    delete newErrors.title;
    setErrors(newErrors);
  }, [selectedCategoryIds, errors]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (titleDropdownRef.current && !titleDropdownRef.current.contains(event.target as Node)) {
        setShowTitleSuggestions(false);
      }
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
        setShowCategoryDropdown(false);
      }
    };

    if (showTitleSuggestions || showCategoryDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showTitleSuggestions, showCategoryDropdown]);

  const addTitle = (titleId: string, titleName: string, titleObj?: CreativeSupporterTitle) => {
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
    handleFieldChange('title', newIds.join(','));
  };

  const handleTitleFocus = () => {
    if (selectedCategoryIds.length === 0) return;
    setShowTitleSuggestions(true);
  };

  const addCategory = (categoryId: string) => {
    if (!selectedCategoryIds.includes(categoryId)) {
      setSelectedCategoryIds(prev => [...prev, categoryId]);
    }
    setCategorySearchQuery('');
  };

  const removeCategory = async (categoryId: string) => {
    setSelectedCategoryIds(prev => prev.filter(id => id !== categoryId));

    if (!profileId || !existingCategoryIds.has(categoryId)) return;

    try {
      await removeCategoryFromProfile(profileId, categoryId);
      setExistingCategoryIds(prev => {
        const next = new Set(prev);
        next.delete(categoryId);
        return next;
      });
    } catch (error) {
      console.error('Error removing supporter company category:', error);
      setSelectedCategoryIds(prev => [...prev, categoryId]);
    }
  };

  const handleCategoryFocus = () => {
    setShowCategoryDropdown(true);
  };

  const handleSubmit = async () => {
    const hasTitleOrCategory =
      selectedTitleIds.length > 0 ||
      selectedCategoryIds.length > 0 ||
      Boolean(data.title?.trim());
    const submissionErrors: Record<string, string> = {};
    for (const field of requiredFields) {
      const value = data[field]?.toString() ?? '';
      const fieldError =
        field === 'title' && hasTitleOrCategory
          ? undefined
          : validateFieldSync(field, value);
      if (fieldError) {
        submissionErrors[field] = fieldError;
      } else if (errors[field] && !(field === 'title' && hasTitleOrCategory)) {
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
      let finalProfileId = effectiveProfileId;

      if (effectiveProfileId) {
        // Update logic
        const updateData: any = {
          company_name: data.companyName.trim(),
          short_bio: data.bio?.trim(),
          tin_number: data.tinNumber?.trim(),
          official_name: data.companyName.trim(),
          company_address: data.companyAddress?.trim(),
          location: data.companyAddress?.trim(),
          company_website: data.companyWebsite?.trim(),
          representative_name: data.representativeName?.trim(),
          isPhonePublic: data.isPhonePublic ?? false,
          title: selectedTitleIds,
        };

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
        finalProfileId = effectiveProfileId;
      } else {
        // Creation logic - include all required fields
        const profilePayload: any = {
          user_type: UserType.CREATIVE_SUPPORTER_COMPANY,
          username: data.username.trim().toLowerCase(),
          email: userEmail!,
          official_name: data.companyName.trim(),
          company_name: data.companyName.trim(),
          short_bio: data.bio?.trim() || '',
          tin_number: data.tinNumber?.trim(),
          company_address: data.companyAddress?.trim(),
          location: data.companyAddress?.trim(),
          company_website: data.companyWebsite?.trim(),
          representative_name: data.representativeName?.trim(),
          isPhonePublic: data.isPhonePublic ?? false,
          title: selectedTitleIds,
        };

        // Only include image file IDs if they have values
        if (data.profileImageFileId) {
          profilePayload.profile_image_file_id = data.profileImageFileId;
        }
        if (data.bannerImageFileId) {
          profilePayload.banner_image_file_id = data.bannerImageFileId;
        }

        if (data.phoneNumber?.trim()) {
          profilePayload.phone = data.phoneNumber.replace(/\s|-|\(|\)/g, '');
        }

        const response = await createProfile(profilePayload);
        finalProfileId = response.id || response.data?.id;
        if (!finalProfileId) throw new Error('Failed to get profile ID');
        if (typeof window !== 'undefined') {
          localStorage.setItem('profileId', finalProfileId);
        }
      }

      const categoriesToRemove = Array.from(existingCategoryIds).filter(
        (categoryId) => !selectedCategoryIds.includes(categoryId)
      );
      if (categoriesToRemove.length > 0) {
        await Promise.all(
          categoriesToRemove.map((categoryId) =>
            removeCategoryFromProfile(finalProfileId, categoryId)
          )
        );
      }

      const categoriesToAdd = selectedCategoryIds.filter(
        (categoryId) => !existingCategoryIds.has(categoryId)
      );
      if (categoriesToAdd.length > 0) {
        await assignCategoriesBulk(finalProfileId, {
          categories: categoriesToAdd.map((categoryId) => ({
            professional_category_id: categoryId,
          })),
        });
      }

      onSuccess(finalProfileId);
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
              id="profile-image-input-company"
              disabled={uploadingProfile}
            />

            {(profilePreviewUrl || data.profileImageFileId) ? (
              <>
                <label
                  htmlFor="profile-image-input-company"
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
                htmlFor="profile-image-input-company"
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
              id="banner-image-input-company"
              disabled={uploadingBanner}
            />

            {(bannerPreviewUrl || data.bannerImageFileId) ? (
              <>
                <label
                  htmlFor="banner-image-input-company"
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
                htmlFor="banner-image-input-company"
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
        <BaseInput
          value={data.username || ''}
          onChange={(e) => handleFieldChange('username', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, username: true })}
          placeholder={t('usernamePlaceholder') || 'Username'}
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
          placeholder={t('emailPlaceholder') || 'Email'}
          error={errors.email}
          touched={touched.email}
        />

        <BaseInput
          value={data.companyName || ''}
          onChange={(e) => handleFieldChange('companyName', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, companyName: true })}
          placeholder={t('companyNamePlaceholder') || 'Company name'}
          error={errors.companyName}
          touched={touched.companyName}
        />

        <BaseInput
          value={data.representativeName || ''}
          onChange={(e) => handleFieldChange('representativeName', (e.target as HTMLInputElement).value)}
          onBlur={() => setTouched({ ...touched, representativeName: true })}
          placeholder={t('representativeNamePlaceholder') || 'Representative name'}
          error={errors.representativeName}
          touched={touched.representativeName}
        />
      </div>


      {/* Selected Categories Display */}
      {selectedCategoryIds.length > 0 && (
        <div>
          <div className="flex flex-wrap gap-2">
            {selectedCategoryIds.map((categoryId) => {
              const category = categories.find(c => c.id === categoryId);
              return (
                <div
                  key={categoryId}
                  className="flex items-center gap-2 bg-primary rounded-full px-4 py-2 shadow-sm"
                >
                  <span className="text-sm font-medium text-white">{category?.category_name || categoryId}</span>
                  <button
                    type="button"
                    onClick={() => removeCategory(categoryId)}
                    className="text-white hover:text-white/80 ml-1 rounded-full p-0.5 hover:bg-white/10"
                    aria-label={`Remove ${category?.category_name}`}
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

      {/* Category Selection - Multiple selection like title field */}
      <div className="relative" ref={categoryDropdownRef}>
        <label className="block text-sm font-semibold text-black mb-2">
          {t('selectCategory')}
        </label>
        <input
          ref={categorySearchInputRef}
          type="text"
          value={categorySearchQuery}
          onChange={(e) => setCategorySearchQuery(e.target.value)}
          onFocus={handleCategoryFocus}
          onClick={() => setShowCategoryDropdown(true)}
          placeholder={t('selectCategoryPlaceholder')}
          className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:border-primary focus:ring-[#fff0f4]"
        />


        {showCategoryDropdown && (
          <div className="absolute z-20 w-full mt-2 bg-white rounded-lg shadow-lg max-h-60 overflow-y-auto">
            {categories.filter(category =>
              !categorySearchQuery || category.category_name.toLowerCase().includes(categorySearchQuery.toLowerCase())
            ).map((category) => {
              const isSelected = selectedCategoryIds.includes(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    if (!isSelected) {
                      addCategory(category.id);
                    }
                  }}
                  className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-none ${isSelected ? 'opacity-50 cursor-not-allowed bg-gray-50' : 'cursor-pointer'
                    }`}
                  disabled={isSelected}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-black text-sm">{category.category_name}</span>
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
          </div>
        )}
      </div>

      {/* Title Selection Input */}
      <div className="relative" ref={titleDropdownRef}>
        <label className="block text-sm font-semibold text-black mb-2">
          {t('professionalTitleLabel')}
        </label>
        <input
          ref={titleSearchInputRef}
          type="text"
          value={titleSearchQuery}
          onChange={(e) => {
            setTitleSearchQuery(e.target.value);
          }}
          onFocus={handleTitleFocus}
          onBlur={() => setTouched({ ...touched, title: true })}
          onClick={() => setShowTitleSuggestions(selectedCategoryIds.length > 0)}
          placeholder={selectedCategoryIds.length > 0 ? t('professionalTitlePlaceholder') : t('selectCategoryPlaceholder')}
          disabled={selectedCategoryIds.length === 0}
          className={`w-full px-4 py-3 border rounded-full focus:outline-none focus:ring-2 transition-shadow disabled:cursor-not-allowed disabled:bg-gray-50 ${errors.title && touched.title
            ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
            : 'border-gray-200 focus:border-primary focus:ring-[#fff0f4]'
            }`}
        />

        {errors.title && touched.title && (
          <p className="mt-1 text-sm text-red-600 pl-4">{errors.title}</p>
        )}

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
                ) : selectedCategoryIds.length > 0 ? (
                  <div className="text-center">
                    <div className="text-gray-600 text-sm">No titles found in selected categories</div>
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryIds([])}
                      className="mt-2 text-primary text-sm hover:underline"
                    >
                      Clear category filter
                    </button>
                  </div>
                ) : titleSearchQuery ? (
                  <div className="text-center">
                    <div className="text-gray-600 text-sm">No matching titles found for &ldquo;{titleSearchQuery}&rdquo;</div>
                  </div>
                ) : (
                  <span className="text-sm">Select a category to see titles.</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {selectedTitleIds.length > 0 && (
        <div>
          <div className="flex flex-wrap gap-2 mt-4">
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
        value={data.bio || ''}
        onChange={(e) => handleFieldChange('bio', (e.target as HTMLTextAreaElement).value)}
        onBlur={() => setTouched({ ...touched, bio: true })}
        placeholder={t('bioPlaceholderLong') || 'Describe your company'}
        error={errors.bio}
        touched={touched.bio}
        maxLength={500}
      />

      <div className="space-y-2">
        <p className="text-lg font-semibold text-gray-900">Contact Information</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PhoneInputWithCountry
            value={data.phoneNumber || ''}
            onChange={(value) => handleFieldChange('phoneNumber', value)}
            onBlur={() => setTouched({ ...touched, phoneNumber: true })}
            placeholder={t('phonePlaceholder') || 'Phone number'}
            error={errors.phoneNumber}
            touched={touched.phoneNumber}
            isValidating={validatingFields.phoneNumber}
          />

          <BaseInput
            type="url"
            value={data.companyWebsite || ''}
            onChange={(e) => handleFieldChange('companyWebsite', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, companyWebsite: true })}
            placeholder={t('companyWebsitePlaceholder') || 'Company website'}
            error={errors.companyWebsite}
            touched={touched.companyWebsite}
          />
        </div>

        <div>
          <CheckboxField
            label="Make my phone number public"
            id="isPhonePublic"
            checked={data.isPhonePublic || false}
            onChange={(e) => emitChange({ ...dataRef.current, isPhonePublic: e.target.checked })}
          />
        </div>
      </div>

      <div className="space-y-4">
        {/* <h3 className="text-lg font-semibold text-gray-900">Company Details</h3> */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <BaseInput
            value={data.tinNumber || ''}
            onChange={(e) => handleFieldChange('tinNumber', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, tinNumber: true })}
            placeholder={t('tinNumberOptional') || 'TIN number'}
            error={errors.tinNumber}
            touched={touched.tinNumber}
          />

          <BaseInput
            value={data.companyAddress || ''}
            onChange={(e) => handleFieldChange('companyAddress', (e.target as HTMLInputElement).value)}
            onBlur={() => setTouched({ ...touched, companyAddress: true })}
            placeholder={t('addressPlaceholder') || 'Company address'}
            error={errors.companyAddress}
            touched={touched.companyAddress}
          />
        </div>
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

CreativeSupporterCompanyDetails.displayName = 'CreativeSupporterCompanyDetails';
export default CreativeSupporterCompanyDetails;
