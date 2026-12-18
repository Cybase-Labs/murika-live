'use client';

import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import PersonalInfoStep from '@/components/PersonalInfoStep';
import CreativeArtistPersonalInfo, { TitleCategory } from '@/components/ProfileSteps/CreativeArtistPersonalInfo';
import ClientPersonalInfo from '@/components/ProfileSteps/ClientPersonalInfo';
import CreativeHubPersonalInfo from '@/components/ProfileSteps/CreativeHubPersonalInfo';
import CreativeSupporterPersonalInfo from '@/components/ProfileSteps/CreativeSupporterPersonalInfo';
import CreativeSupporterCompanyDetails from '@/components/ProfileSteps/CreativeSupporterCompanyDetails';
import CompanyDetailsMoreInfo from '@/components/ProfileSteps/CompanyDetailsMoreInfo';
import { getPersonalInfoComponent, getFirstStepForUserType, getStepsForUserType } from '@/utils/personalInfoComponentSelector';
import { CreativeArtistProfileData, CreativeHubProfileData, ClientProfileData, CreativeSupporterProfileData, CreativeSupporterCompanyData, UserProfileData } from '@/types/userProfileForms';
import SkillsStep from '@/components/SkillsStep';
import EducationStep, { FormalEducation, InformalEducation, Certificate } from '@/components/EducationStep';
// import LegalDocumentsStep from '@/components/LegalDocumentsStep';
import CategoriesStep, { CategoriesStepRef } from '@/components/CategoriesStep';
import CompanyDetailsStep from '@/components/CompanyDetailsStep';
import FormalEducationSection from '@/components/FormalEducation';
import CertificatesStep from '@/components/CertificatesStep';
import TagsStep from '@/components/TagsStep';
import ProfileImagesStep from '@/components/ProfileImagesStep';
import SocialLinksStep from '@/components/SocialLinksStep';
import StepHeader from '@/components/StepHeader';
import ProgressBar from '@/components/ProgressBar';
import ErrorMessage from '@/components/ErrorMessage';
import NavigationButtons from '@/components/NavigationButtons';
import ProfilePreviewModal from '@/components/ProfilePreviewModal';
import ProfileTypeSelectionModal from '@/components/ProfileTypeSelectionModal';
import AuthArtworkImage from '@/components/auth/AuthArtworkImage';
import { useProfileData } from '@/hooks/useProfileData';
import { withAuth } from '@/hoc/withAuth';
import { getProfileData, storeAuthToken } from '@/services/auth';
import {
  createProfile,
  updateProfile,
  getCurrentUserProfile,
  getProfileCompleteness,
  validateUsername,
  validatePhone,
  deleteProfileTag,
  addSkillsBulk,
  addTagsBulk,
  uploadFile,
  deleteFile,
  uploadResume,
  deleteResume,
  updateFormalEducation,
  deleteFormalEducation,
  addInformalEducation,
  deleteInformalEducation,
  addInformalEducationBulk,
  addCertificate,
  updateCertificate,
  deleteCertificate,
  addCertificatesBulk,
  UserType,
  FileType,
  getProfileSkills,
  getProfileCategories,
  getProfileTags,
  getProfilePortfolioItems,
  isProfileCompletionComplete,
} from '@/services/profile';

import { CompleteProfileStep as Step } from '@/types/complete-profile';
import WorkExperienceStep from '@/components/WorkExperienceStep';
import { WorkExperienceDto } from '@/services/profile';
import { isCreativeProfileType } from '@/lib/dashboard/auth';
import Loading from '@/components/Loading';
import { Lightbulb } from 'lucide-react';

// ProfileType alias removed; using enum UserType across the app.

function CompleteProfilePage() {
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState<Step>('personal-info');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isCreativeSupport, setIsCreativeSupport] = useState(false);

  

  // Use custom hook for profile data management
  const profileData = useProfileData();
  const {
    profileId,
    existingProfile,
    profileLoaded,
    profileCreated,
    selectedProfileType,
    personalInfo,
    originalPersonalInfo,
    tags,
    existingTags,
    newTags,
    skills,
    originalSkills,
    existingResumeFileId,
    resumeFileInfo,
    education,
    originalEducation,
    completionScore,
    setProfileId,
    setProfileCreated,
    setSelectedProfileType,
    setPersonalInfo,
    setTags,
    setExistingTags,
    setNewTags,
    setSkills,
    setEducation,
    setOriginalEducation,
    setExistingResumeFileId,
    setResumeFileInfo,
    setOriginalSkills,
    setCompletionScore,
    mapApiToProfileType,
    profileImageFileId,
    bannerImageFileId,
    setProfileImageFileId,
    setBannerImageFileId,
  } = profileData;

  const syncProfileImageIds = (data: {
    profileImageFileId?: string | null;
    bannerImageFileId?: string | null;
  }) => {
    if (data.profileImageFileId !== undefined) {
      setProfileImageFileId(data.profileImageFileId || null);
    }
    if (data.bannerImageFileId !== undefined) {
      setBannerImageFileId(data.bannerImageFileId || null);
    }
  };

  // Load profile type from sessionStorage on mount (fallback before API loads)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedProfileType = sessionStorage.getItem('selectedProfileType') as UserType | null;
      if (storedProfileType) {
        setSelectedProfileType(storedProfileType as UserType);
        const support =
          storedProfileType === UserType.CREATIVE_SUPPORTER ||
          storedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY;
        setIsCreativeSupport(support);

        // Set initial step based on profile type
        setCurrentStep('personal-info');
      }
    }
  }, [setSelectedProfileType]);

  // Use cached profile type to avoid showing selector while profile loads
  useEffect(() => {
    if (selectedProfileType || existingProfile) return;
    if (typeof window === 'undefined') return;

    const cachedProfile = getProfileData();
    if (cachedProfile?.user_type) {
      const mappedType = mapApiToProfileType(cachedProfile.user_type as any);
      if (mappedType) {
        setSelectedProfileType(mappedType as any);
        setIsCreativeSupport(
          cachedProfile.user_type === 'CREATIVE_SUPPORTER' ||
          cachedProfile.user_type === 'CREATIVE_SUPPORTER_COMPANY'
        );
        setCurrentStep('personal-info');
      }
    }
  }, [existingProfile, mapApiToProfileType, selectedProfileType, setSelectedProfileType]);

  // Load profile ID from localStorage on mount (withAuth HOC handles authentication)
  useEffect(() => {
    if (typeof window === 'undefined' || !profileId) return;
    const savedProfileId = localStorage.getItem('profileId');
    if (savedProfileId && !profileId) {
      setProfileId(savedProfileId);
    }
  }, [profileId, setProfileId]);

  // Sync profileId to localStorage and sessionStorage whenever it changes
  useEffect(() => {
    if (typeof window === 'undefined' || !profileId) return;
    localStorage.setItem('profileId', profileId);
    sessionStorage.setItem('profileId', profileId);
  }, [profileId]);

  // Sync profileImageFileId and bannerImageFileId into personalInfo for validation
  useEffect(() => {
    setPersonalInfo(prev => ({
      ...prev,
      profileImageFileId: profileImageFileId || '',
      bannerImageFileId: bannerImageFileId || '',
    }));
  }, [profileImageFileId, bannerImageFileId, setPersonalInfo]);

  // Verify auth token on page mount (original call - placed after the new useEffect)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      verifyAuthToken();
    } catch (error: any) {

    }
  }, []);

  // Local component state
  const [removedTagIds, setRemovedTagIds] = useState<string[]>([]);
  const removedTagIdsRef = useRef<string[]>([]);
  const categoriesStepRef = useRef<CategoriesStepRef>(null);
  const [educationErrors, setEducationErrors] = useState<{ formal?: string; informal?: string }>({});
  const [workExperiences, setWorkExperiences] = useState<WorkExperienceDto[]>([]);
  const [removedWorkExperienceIds, setRemovedWorkExperienceIds] = useState<string[]>([]);
  const [workExperienceErrors, setWorkExperienceErrors] = useState<{ workExperience?: string }>({});
  const [isPersonalInfoValid, setIsPersonalInfoValid] = useState(false);
  const [selectedCategoriesCount, setSelectedCategoriesCount] = useState(0);
  const [titleCategories, setTitleCategories] = useState<TitleCategory[]>([]);

  // Debug: Log when titleCategories changes
  useEffect(() => {
    console.log('🔄 [CompleteProfile] titleCategories updated:', titleCategories);
  }, [titleCategories]);

  useEffect(() => {
    if (titleCategories.length > 0) {
      setSelectedCategoriesCount((prev) => Math.max(prev, titleCategories.length));
    }
  }, [titleCategories.length]);

  useEffect(() => {
    console.log('📊 [CompleteProfile] selectedCategoriesCount:', selectedCategoriesCount);
  }, [selectedCategoriesCount]);


  // Refs for decentralized step components
  const artistPersonalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const artistProfessionalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const hubPersonalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const clientPersonalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const supporterPersonalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const supporterCompanyPersonalInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const companyDetailsMoreInfoRef = useRef<{ handleSubmit: () => Promise<boolean>; isSubmitting: boolean }>(null);
  const companyDetailsRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);
  const clientCompanyInfoRef = useRef<{ handleSubmit: () => Promise<void>; isSubmitting: boolean }>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<Step, boolean>>({
    'personal-info': false,
    'profile-images': false,
    'social-links': false,
    tags: false,
    categories: false,
    skills: false,
    education: false,
    'work-experience': false,
    certificates: false,
    // 'legal-documents': false,
    // Legacy steps kept for type compatibility if needed, but unused
    'basic-info': false,
    'professional-info': false,
    'company-info': false,
    'additional-details': false,
    'company-details': false,
  });

  // Image upload state
  // Image upload state removed from here as it is now managed by useProfileData
  const [isSocialLinksValid, setIsSocialLinksValid] = useState(false);
  const [showProfilePreview, setShowProfilePreview] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);

  // Sync ref with state (only when removedTagIds changes)
  removedTagIdsRef.current = removedTagIds;

  // Translations
  const tComplete = useTranslations('completeProfile');
  const tPersonal = useTranslations('personalInfo');
  const tSkills = useTranslations('skills');
  const tEducation = useTranslations('education');
  // const tLegal = useTranslations('legalDocuments');
  const tProfile = useTranslations('profile');

  const isClientUser = selectedProfileType === UserType.CLIENT;
  const isAudienceUser = selectedProfileType === UserType.GUEST_USER;
  const isCreativeHub = selectedProfileType === UserType.CREATIVE_HUB;
  const isCreativeArtist = selectedProfileType === UserType.CREATIVE_ARTIST;

  const {
    data: completenessData,
    isFetching: isFetchingCompleteness,
    error: completenessError,
    refetch: refetchCompleteness,
  } = useQuery({
    queryKey: ['profileCompleteness', profileId],
    queryFn: async () => {
      if (!profileId) return null;
      const response = await getProfileCompleteness(profileId);
      return response.data;
    },
    enabled: !!profileId,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });

  const allSteps: Step[] = useMemo(
    () => getStepsForUserType(selectedProfileType),
    [selectedProfileType]
  );

  const steps: Step[] = useMemo(() => {
    if (!profileId || !completenessData) return allSteps;

    if (Array.isArray(completenessData.missingSteps)) {
      if (completenessData.missingSteps.length === 0) return [];

      const missingSteps = new Set(completenessData.missingSteps);
      const incompleteSteps = allSteps.filter((step) => missingSteps.has(step));
      return incompleteSteps.length > 0 ? incompleteSteps : allSteps;
    }

    return Number(completenessData.score ?? 0) >= 100 ? [] : allSteps;
  }, [allSteps, completenessData, profileId]);

  const isExistingProfileComplete =
    !!existingProfile &&
    !!completenessData &&
    !isFetchingCompleteness &&
    !completenessError &&
    isProfileCompletionComplete(completenessData);

  useEffect(() => {
    if (!isExistingProfileComplete) return;

    const applyJobRedirectUrl = localStorage.getItem('applyJobRedirect');
    if (applyJobRedirectUrl) {
      localStorage.removeItem('applyJobRedirect');
      router.replace(applyJobRedirectUrl);
      return;
    }

    const profilePath =
      existingProfile?.user_type === UserType.CREATIVE_HUB ||
      existingProfile?.user_type === UserType.CREATIVE_ARTIST
        ? `/${locale}/dashboard/creative`
        : `/${locale}/dashboard`;
    router.replace(profilePath);
  }, [existingProfile, isExistingProfileComplete, locale, router]);

  useEffect(() => {
    if (completenessData?.score !== undefined) {
      setCompletionScore(completenessData.score);
    }
  }, [completenessData, setCompletionScore]);

  useEffect(() => {
    if (steps.length > 0 && !steps.includes(currentStep)) {
      setCurrentStep(steps[0]);
    }
  }, [steps, currentStep]);

  useEffect(() => {
    // Ensure submit state does not remain stuck between steps.
    setIsSubmitting(false);
  }, [currentStep]);

  const getEducationValidationErrors = () => {
    const newErrors: { formal?: string; informal?: string } = {};
    const formalEdu = education.formalEducation;
    if (!formalEdu || !formalEdu.institution.trim() || !formalEdu.degree.trim() || !formalEdu.period.trim()) {
      newErrors.formal = tEducation('validationFormalRequired');
    }
    // Informal education is now optional, so no validation needed
    return newErrors;
  };

  const isStepComplete = (step: Step) => completedSteps[step];

  const progress = useMemo(() => {
    const total = steps.length;
    if (total === 0) return 0;
    const done = steps.filter((step) => completedSteps[step]).length;
    return (done / total) * 100;
  }, [steps, completedSteps]);

  // Helper function to extract error message from API response
  const extractErrorMessage = useCallback((error: any): string => {
    if (error.response?.data) {
      if (error.response.data.message) {
        return error.response.data.message;
      } else if (error.response.data.error) {
        return error.response.data.error;
      } else if (typeof error.response.data === 'string') {
        return error.response.data;
      } else if (Array.isArray(error.response.data)) {
        return error.response.data.map((err: any) =>
          err.message || err.msg || JSON.stringify(err)
        ).join(', ');
      } else if (error.response.data.detail) {
        return error.response.data.detail;
      }
    }
    return error.message || tComplete('unexpectedError');
  }, []);

  // Reset removedTagIds ref when existing tags are loaded
  if (existingTags.length > 0 && removedTagIdsRef.current.length > 0) {
    removedTagIdsRef.current = [];
  }

  // Get current step title and subtitle based on user type
  const getStepInfo = () => {
    // Get user type - prioritize selectedProfileType from state (session storage), fallback to existingProfile
    const userType = selectedProfileType || existingProfile?.user_type;

    switch (currentStep) {
      case 'basic-info':
        if (userType === UserType.CREATIVE_ARTIST) {
          return { title: 'Basic Information', subtitle: 'Let\'s start with your basic details', image: '/images/info.png' };
        } else if (userType === UserType.CLIENT) {
          return { title: 'Basic Information', subtitle: 'Tell us about yourself', image: '/images/info.png' };
        } else if (userType === UserType.CREATIVE_SUPPORTER_COMPANY) {
          return { title: 'Company Basic Information', subtitle: 'Essential company details', image: '/images/info.png' };
        }
        return { title: 'Basic Information', subtitle: 'Your essential details', image: '/images/info.png' };
      case 'professional-info':
        return { title: 'Professional Information', subtitle: 'Tell us about your creative work', image: '/images/info.png' };
      case 'company-info':
        return { title: 'Company Information', subtitle: 'Your company details', image: '/images/profile.png' };
      case 'additional-details':
        return { title: 'Additional Details', subtitle: 'Optional company information', image: '/images/profile.png' };
      case 'personal-info':
        // Customize title based on user type
        if (userType === UserType.CREATIVE_ARTIST) {
          return { title: tPersonal('title'), subtitle: tPersonal('subtitle'), image: '/images/info.png' };
        } else if (userType === UserType.CREATIVE_HUB) {
          return { title: tComplete('creativeHubPersonalInfoTitle') || tPersonal('title'), subtitle: tComplete('creativeHubPersonalInfoSubtitle') || tPersonal('subtitle'), image: '/images/info.png' };
        } else if (userType === UserType.CLIENT) {
          return { title: tComplete('clientPersonalInfoTitle') || tPersonal('title'), subtitle: tComplete('clientPersonalInfoSubtitle') || tPersonal('subtitle'), image: '/images/info.png' };
        } else if (userType === UserType.CREATIVE_SUPPORTER) {
          return { title: tComplete('creativeSupporterPersonalInfoTitle') || tPersonal('title'), subtitle: tComplete('creativeSupporterPersonalInfoSubtitle') || tPersonal('subtitle'), image: '/images/info.png' };
        } else if (userType === UserType.CREATIVE_SUPPORTER_COMPANY) {
          return { title: tComplete('creativeSupporterCompanyTitle') || 'Company Information', subtitle: tComplete('creativeSupporterCompanySubtitle') || 'Tell us about your company', image: '/images/info.png' };
        }
        return { title: tPersonal('title'), subtitle: tPersonal('subtitle'), image: '/images/info.png' };
      case 'profile-images':
        return { title: tComplete('profileImagesTitle'), subtitle: tComplete('profileImagesSubtitle'), image: '/images/profile.png' };
      case 'company-details':
        return { title: 'Company Details', subtitle: 'Additional company information', image: '/images/profile.png' };
      case 'social-links':
        return { title: tComplete('socialLinksTitle'), subtitle: tComplete('socialLinksSubtitle'), image: '/images/profile.png' };
      case 'skills':
        return { title: tComplete('skillsTitle'), subtitle: tComplete('skillsSubtitle'), image: '/images/skills.png' };
      case 'education':
        return { title: tComplete('educationTitle'), subtitle: tComplete('educationSubtitle'), image: '/images/info.png' };
      case 'certificates':
        return { title: tComplete('certificatesTitle') || 'Certificates & Informal Education', subtitle: tComplete('certificatesSubtitle') || 'Add your certificates and informal education', image: '/images/info.png' };
      case 'categories':
        return { title: tComplete('categoriesTitle'), subtitle: tComplete('categoriesSubtitle'), image: '/images/profile.png' };
      case 'tags':
        return { title: tComplete('tagsTitle'), subtitle: tComplete('tagsSubtitle'), image: '/images/profile.png' };
      case 'work-experience':
        return { title: tComplete('workExperience'), subtitle: tComplete('addYourWorkExperienceHistory'), image: '/images/profile.png' };
      default:
        return { title: '', subtitle: '', image: '/images/profile.png' };
    }
  };

  const getMenuLabelForStep = (step: Step) => {
    switch (step) {
      case 'basic-info':
        return 'Basic Info';
      case 'professional-info':
        return 'Professional Info';
      case 'company-info':
        return 'Company Info';
      case 'additional-details':
        return 'Additional Details';
      case 'personal-info':
        return tComplete('menuPersonalInfo');
      case 'profile-images':
        return tComplete('menuProfileImages');
      case 'company-details':
        return tComplete('menuCompanyDetails');
      case 'social-links':
        return tComplete('menuSocialLinks');
      case 'categories':
        return tComplete('menuCategories');
      case 'skills':
        return tComplete('menuSkills');
      case 'education':
        return tComplete('menuEducation');
      case 'tags':
        return tComplete('menuTags');
      case 'work-experience':
        return tComplete('workExperience');
      default:
        return '';
    }
  };

  const getDropdownLabel = () => getMenuLabelForStep(currentStep) || getStepInfo().title || 'Select step';

  const [isStepTipOpen, setIsStepTipOpen] = useState(true);
  const [dismissedTipSteps, setDismissedTipSteps] = useState<Set<Step>>(new Set());

  const shouldShowStepTip = currentStep !== 'social-links';
  const getStepTipContent = () => {
    // Get user type for context
    const userType = selectedProfileType || existingProfile?.user_type;
    
    switch (currentStep) {
      case 'personal-info':
        if (userType === UserType.CREATIVE_ARTIST) {
          return {
            badge: tComplete('stepTip.personalInfo.badge') || 'Quick Tip',
            priority: tComplete('stepTip.personalInfo.priority') || 'Important',
            section: tComplete('stepTip.personalInfo.section') || 'Personal Information',
            title: tComplete('stepTip.personalInfo.title') || 'Make a Great First Impression',
            description: tComplete('stepTip.personalInfo.description') || 'Your bio and profile details help clients and collaborators understand who you are and what you do.',
            tips: [
              tComplete('stepTip.personalInfo.tip1') || 'Choose a unique username that represents your creative identity',
              tComplete('stepTip.personalInfo.tip2') || 'Write a compelling bio that highlights your expertise (150-300 characters works best)',
              tComplete('stepTip.personalInfo.tip3') || 'Use your stage name if you have one for better recognition',
            ],
          };
        } else if (userType === UserType.CLIENT) {
          return {
            badge: tComplete('stepTip.clientInfo.badge') || 'Quick Tip',
            priority: tComplete('stepTip.clientInfo.priority') || 'Important',
            section: tComplete('stepTip.clientInfo.section') || 'Client Information',
            title: tComplete('stepTip.clientInfo.title') || 'Build Trust with Creatives',
            description: tComplete('stepTip.clientInfo.description') || 'A complete profile helps creatives understand your needs and builds credibility.',
            tips: [
              tComplete('stepTip.clientInfo.tip1') || 'Provide your company name if you\'re hiring for a business',
              tComplete('stepTip.clientInfo.tip2') || 'Write a clear bio about what kind of creative work you need',
              tComplete('stepTip.clientInfo.tip3') || 'Add a professional profile image to build trust',
              tComplete('stepTip.clientInfo.tip4') || 'Include your company website if applicable',
            ],
          };
        } else if (userType === UserType.CREATIVE_HUB) {
          return {
            badge: tComplete('stepTip.hubInfo.badge') || 'Quick Tip',
            priority: tComplete('stepTip.hubInfo.priority') || 'Important',
            section: tComplete('stepTip.hubInfo.section') || 'Hub Information',
            title: tComplete('stepTip.hubInfo.title') || 'Showcase Your Creative Space',
            description: tComplete('stepTip.hubInfo.description') || 'Help creatives discover your hub and understand what services you offer.',
            tips: [
              tComplete('stepTip.hubInfo.tip1') || 'Use your hub\'s official name for easy recognition',
              tComplete('stepTip.hubInfo.tip2') || 'Describe the facilities and services you provide',
              tComplete('stepTip.hubInfo.tip3') || 'Include your location for creatives to find you',
              tComplete('stepTip.hubInfo.tip4') || 'Add contact details for booking inquiries',
            ],
          };
        }
        // Default for other user types
        return {
          badge: tComplete('stepTip.default.badge') || 'Quick Tip',
          priority: tComplete('stepTip.default.priority') || 'Important',
          section: tComplete('stepTip.default.section') || 'Profile Setup',
          title: tComplete('stepTip.default.title') || 'Complete Your Profile',
          description: tComplete('stepTip.default.description') || 'Fill in your details to get started.',
          tips: [
            tComplete('stepTip.default.tip1') || 'Be thorough and accurate with your information',
            tComplete('stepTip.default.tip2') || 'All fields marked with * are required',
          ],
        };

      case 'profile-images':
        return {
          badge: tComplete('stepTip.images.badge') || 'Quick Tip',
          priority: tComplete('stepTip.images.priority') || 'Recommended',
          section: tComplete('stepTip.images.section') || 'Profile Images',
          title: tComplete('stepTip.images.title') || 'Visual Identity Matters',
          description: tComplete('stepTip.images.description') || 'Profiles with images get significantly more views and engagement.',
          tips: [
            tComplete('stepTip.images.tip1') || 'Use a clear, professional profile photo (headshot or logo)',
            tComplete('stepTip.images.tip2') || 'Banner images should be 1200x300px for best quality',
            tComplete('stepTip.images.tip3') || 'Choose images that represent your creative style',
            tComplete('stepTip.images.tip4') || 'You can always update these later from your profile page',
          ],
        };

      case 'categories':
        return {
          badge: tComplete('stepTip.categories.badge') || 'Quick Tip',
          priority: tComplete('stepTip.categories.priority') || 'Essential',
          section: tComplete('stepTip.categories.section') || 'Categories',
          title: tComplete('stepTip.categories.title') || 'Help People Find You',
          description: tComplete('stepTip.categories.description') || 'Categories help clients discover you when searching for specific creative services.',
          tips: [
            tComplete('stepTip.categories.tip1') || 'Select all categories that match your skills and services',
            tComplete('stepTip.categories.tip2') || 'Your primary category appears first on your profile',
            tComplete('stepTip.categories.tip3') || 'Choose categories you can realistically deliver work in',
            tComplete('stepTip.categories.tip4') || 'More categories = more visibility in search results',
          ],
        };

      case 'skills':
        return {
          badge: tComplete('stepTip.skills.badge') || 'Quick Tip',
          priority: tComplete('stepTip.skills.priority') || 'Important',
          section: tComplete('stepTip.skills.section') || 'Skills & Resume',
          title: tComplete('stepTip.skills.title') || 'Showcase Your Expertise',
          description: tComplete('stepTip.skills.description') || 'Skills and your CV help clients understand your capabilities and experience.',
          tips: [
            tComplete('stepTip.skills.tip1') || 'Add both technical skills (e.g., Photoshop) and soft skills (e.g., Communication)',
            tComplete('stepTip.skills.tip2') || 'Upload a current CV/resume to increase credibility',
            tComplete('stepTip.skills.tip3') || 'Select from suggested skills for better search matching',
            tComplete('stepTip.skills.tip4') || 'Keep your skills list focused on what you do best',
          ],
        };

      case 'education':
        return {
          badge: tComplete('stepTip.education.badge') || 'Quick Tip',
          priority: tComplete('stepTip.education.priority') || 'Optional',
          section: tComplete('stepTip.education.section') || 'Education',
          title: tComplete('stepTip.education.title') || 'Build Professional Credibility',
          description: tComplete('stepTip.education.description') || 'Your educational background helps establish trust and expertise.',
          tips: [
            tComplete('stepTip.education.tip1') || 'Include your highest level of formal education',
            tComplete('stepTip.education.tip2') || 'Add relevant degree details and institution name',
            tComplete('stepTip.education.tip3') || 'This section is optional but recommended for professionals',
            tComplete('stepTip.education.tip4') || 'You\'ll add certificates and courses in the next step',
          ],
        };

      case 'certificates':
        return {
          badge: tComplete('stepTip.certificates.badge') || 'Quick Tip',
          priority: tComplete('stepTip.certificates.priority') || 'Optional',
          section: tComplete('stepTip.certificates.section') || 'Certificates',
          title: tComplete('stepTip.certificates.title') || 'Highlight Your Achievements',
          description: tComplete('stepTip.certificates.description') || 'Certificates and courses demonstrate ongoing learning and specialization.',
          tips: [
            tComplete('stepTip.certificates.tip1') || 'Add online courses, workshops, and certifications',
            tComplete('stepTip.certificates.tip2') || 'Include issuing organization for credibility',
            tComplete('stepTip.certificates.tip3') || 'Add credential IDs if available (e.g., from Coursera, Udemy)',
            tComplete('stepTip.certificates.tip4') || 'This section is optional - skip if not applicable',
          ],
        };

      case 'work-experience':
        return {
          badge: tComplete('stepTip.workExperience.badge') || 'Quick Tip',
          priority: tComplete('stepTip.workExperience.priority') || 'Recommended',
          section: tComplete('stepTip.workExperience.section') || 'Work Experience',
          title: tComplete('stepTip.workExperience.title') || 'Show Your Track Record',
          description: tComplete('stepTip.workExperience.description') || 'Work history helps clients see your experience and reliability.',
          tips: [
            tComplete('stepTip.workExperience.tip1') || 'List your most relevant and recent positions',
            tComplete('stepTip.workExperience.tip2') || 'Include job title, company name, and dates',
            tComplete('stepTip.workExperience.tip3') || 'Describe key responsibilities and achievements',
            tComplete('stepTip.workExperience.tip4') || 'Leave end date blank if you\'re currently working there',
          ],
        };

      case 'tags':
        return {
          badge: tComplete('stepTip.tags.badge') || 'Quick Tip',
          priority: tComplete('stepTip.tags.priority') || 'Optional',
          section: tComplete('stepTip.tags.section') || 'Tags',
          title: tComplete('stepTip.tags.title') || 'Improve Discoverability',
          description: tComplete('stepTip.tags.description') || 'Tags make it easier for clients to find you through search.',
          tips: [
            tComplete('stepTip.tags.tip1') || 'Add keywords that describe your work style or niche',
            tComplete('stepTip.tags.tip2') || 'Include both broad and specific terms (e.g., "design" and "logo design")',
            tComplete('stepTip.tags.tip3') || 'Think about what clients might search for',
            tComplete('stepTip.tags.tip4') || 'This section is optional - you can skip it for now',
          ],
        };

      case 'social-links':
        return {
          badge: tComplete('stepTip.socialLinks.badge') || 'Quick Tip',
          priority: tComplete('stepTip.socialLinks.priority') || 'Optional',
          section: tComplete('stepTip.socialLinks.section') || 'Social Links',
          title: tComplete('stepTip.socialLinks.title') || 'Connect Your Social Presence',
          description: tComplete('stepTip.socialLinks.description') || 'Social links let clients see your broader creative presence and portfolio.',
          tips: [
            tComplete('stepTip.socialLinks.tip1') || 'Add links to your Instagram, Behance, LinkedIn, etc.',
            tComplete('stepTip.socialLinks.tip2') || 'Only include active, professional accounts',
            tComplete('stepTip.socialLinks.tip3') || 'Social proof helps build trust with potential clients',
            tComplete('stepTip.socialLinks.tip4') || 'This section is optional - you can skip it and add links later',
          ],
        };

      case 'company-details':
        return {
          badge: tComplete('stepTip.companyDetails.badge') || 'Quick Tip',
          priority: tComplete('stepTip.companyDetails.priority') || 'Important',
          section: tComplete('stepTip.companyDetails.section') || 'Company Details',
          title: tComplete('stepTip.companyDetails.title') || 'Complete Your Company Profile',
          description: tComplete('stepTip.companyDetails.description') || 'Company information builds trust with creatives you want to support.',
          tips: [
            tComplete('stepTip.companyDetails.tip1') || 'Provide accurate company registration details',
            tComplete('stepTip.companyDetails.tip2') || 'Add your company website for verification',
            tComplete('stepTip.companyDetails.tip3') || 'Describe what kind of creative support you offer',
            tComplete('stepTip.companyDetails.tip4') || 'Complete profiles get more engagement from creatives',
          ],
        };

      default:
        return {
          badge: tComplete('stepTip.default.badge') || 'Quick Tip',
          priority: tComplete('stepTip.default.priority') || 'Important',
          section: tComplete('stepTip.default.section') || 'Profile Setup',
          title: tComplete('stepTip.default.title') || 'Complete This Step',
          description: tComplete('stepTip.default.description') || 'Fill in the required information to continue.',
          tips: [
            tComplete('stepTip.default.tip1') || 'Provide accurate information',
            tComplete('stepTip.default.tip2') || 'You can always update this later',
          ],
        };
    }
  };

  const finishAndRedirect = (completedProfileId = profileId) => {
    if (completedProfileId) {
      void queryClient.invalidateQueries({
        queryKey: ['profileCompleteness', completedProfileId],
      });
    }
    void queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });

    // Check for applyJobRedirect in localStorage
    const applyJobRedirectUrl = localStorage.getItem('applyJobRedirect');
    if (applyJobRedirectUrl) {
      // Clear it before redirecting
      localStorage.removeItem('applyJobRedirect');
      router.push(applyJobRedirectUrl);
      return;
    }

    const isCreativeUser = isCreativeProfileType(
      selectedProfileType || existingProfile?.user_type,
    );

    router.push(isCreativeUser ? `/${locale}/dashboard/creative` : `/${locale}/dashboard`);
  };

  // Navigation handlers
  const handleStepChange = (step: Step) => {
    setCurrentStep(step);
    setShowDropdown(false);
  };

  useEffect(() => {
    if (!shouldShowStepTip) {
      setIsStepTipOpen(false);
      return;
    }
    if (dismissedTipSteps.has(currentStep)) {
      setIsStepTipOpen(false);
      return;
    }
    setIsStepTipOpen(true);
  }, [currentStep, dismissedTipSteps, shouldShowStepTip]);

  const handleNext = async () => {
    // Check for decentralized step components that handle their own submission
    let decentralizedRef = null;
    if (selectedProfileType === UserType.CREATIVE_ARTIST) {
      if (currentStep === 'personal-info') decentralizedRef = artistPersonalInfoRef;
      if (currentStep === 'professional-info') decentralizedRef = artistProfessionalInfoRef;
    }
    if (selectedProfileType === UserType.CREATIVE_HUB && currentStep === 'personal-info') {
      decentralizedRef = hubPersonalInfoRef;
    }
    if (selectedProfileType === UserType.CLIENT) {
      if (currentStep === 'personal-info') decentralizedRef = clientPersonalInfoRef;
    }
    if (selectedProfileType === UserType.CREATIVE_SUPPORTER) decentralizedRef = supporterPersonalInfoRef;
    if (selectedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY) {
      if (currentStep === 'personal-info') decentralizedRef = supporterCompanyPersonalInfoRef;
    }

    if (decentralizedRef?.current) {
      setIsSubmitting(true);
      try {
        await decentralizedRef.current.handleSubmit();
        // Reset submitting state as handleNextTransition will take over
        setIsSubmitting(false);
        return;
      } catch (error: any) {
        console.error('Error in step submission:', error);
        setIsSubmitting(false);
        return;
      }
    }

    // NEW: Handle transition from profile-images step which doesn't have a ref but might be stuck
    if (currentStep === 'profile-images') {
      await handleUpdateProfileImages();
      return;
    }

    // Handle company-details step for CREATIVE_SUPPORTER_COMPANY
    if (currentStep === 'company-details') {
      if (companyDetailsMoreInfoRef.current) {
        setIsSubmitting(true);
        try {
          const success = await companyDetailsMoreInfoRef.current.handleSubmit();
          if (success) {
            setIsSubmitting(false);
            handleNextTransition();
          }
          return;
        } catch (error: any) {
          console.error('Error saving company details:', error);
          setIsSubmitting(false);
          return;
        }
      }
    }

    // Handle specific steps API calls
    if (currentStep === 'tags') {
      await handleAddTags();
      return;
    }

    if (currentStep === 'skills') {
      await handleAddSkills();
      return;
    }

    if (currentStep === 'categories') {
      setIsSubmitting(true);
      try {
        if (categoriesStepRef.current) {
          await categoriesStepRef.current.saveCategories();
        }
        setIsSubmitting(false);
        handleNextTransition();
      } catch (error: any) {
        setSubmitError(extractErrorMessage(error));
        setIsSubmitting(false);
      }
      return;
    }

    if (currentStep === 'education') {
      setIsSubmitting(true);
      try {
        console.log('🚀 [Education] handleNext START');
        if (categoriesStepRef.current) {
          console.log('🚀 [Education] Saving categories...');
          await categoriesStepRef.current.saveCategories();
          console.log('✅ [Education] Categories saved successfully');
        }
        console.log('🚀 [Education] Saving formal education...');
        await handleSaveEducation();
        console.log('✅ [Education] Education saved successfully');
        setIsSubmitting(false);
        console.log('🚀 [Education] Calling handleNextTransition');
        handleNextTransition();
      } catch (error: any) {
        console.error('❌ [Education] Error:', error);
        setSubmitError(extractErrorMessage(error));
        setIsSubmitting(false);
      }
      return;
    }

    if (currentStep === 'certificates') {
      await handleSaveCertificates();
      return;
    }

    if (currentStep === 'work-experience') {
      await handleSaveWorkExperience();
      return;
    }

    // Default step transition logic for other steps (social-links, etc.)
    const currentIndex = steps.indexOf(currentStep);
    const isLastStep = currentIndex === steps.length - 1;

    // Handle completion for the very last step if it's not a decentralized component
    if (isLastStep) {
      setIsCompleting(true);
      // Special handling for legacy steps that might be the last step
      if (currentStep === 'social-links') {
        // Social links step usually handles its own "Complete Profile" click via handleNext Transition
        // but if it's the last step and static, we might need a dedicated final handler
        finishAndRedirect();
        return;
      }

      // If profile is already created, redirecting to profile is the safe bet for completion
      if (profileId) {
        finishAndRedirect();
      }
      return;
    }

    if (currentIndex < steps.length - 1) {
      // Mark current step as completed for progress bar
      setCompletedSteps((prev) => ({ ...prev, [currentStep]: true }));

      const nextStep = steps[currentIndex + 1];
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };



  // Separate transition logic for decentralized components
  const handleNextTransition = async (profileIdOverride?: string) => {
    // Update completed steps state to reflect progress in the UI
    setCompletedSteps((prev) => ({ ...prev, [currentStep]: true }));

    const currentIndex = steps.indexOf(currentStep);
    const isLastStep = currentIndex === steps.length - 1;

    // Use the override ID if provided (e.g., immediately after creation), otherwise fall back to state
    const activeProfileId = profileIdOverride || profileId;

    // If it's the last step, prefetch profile data before redirecting for instant load
    if (isLastStep && activeProfileId) {
      setIsCompleting(true);
      try {
        // Prefetch main profile query
        await queryClient.prefetchQuery({
          queryKey: ["currentUserProfile"],
          queryFn: async () => {
            const response = await getCurrentUserProfile();
            return response.data;
          },
          staleTime: 1000 * 60 * 10,
        });

        // Prefetch profile-related data in parallel for faster perceived load
        const prefetchPromises = [];

        // Prefetch skills if applicable
        if (selectedProfileType === UserType.CLIENT || selectedProfileType === UserType.CREATIVE_ARTIST) {
          prefetchPromises.push(
            queryClient.prefetchQuery({
              queryKey: ["profileSkills", activeProfileId],
              queryFn: async () => {
                const response = await getProfileSkills(activeProfileId);
                return response.data;
              },
              staleTime: 1000 * 60 * 5,
            })
          );
        }

        // Prefetch categories
        prefetchPromises.push(
          queryClient.prefetchQuery({
            queryKey: ["profileCategories", activeProfileId],
            queryFn: async () => {
              const response = await getProfileCategories(activeProfileId);
              return response.data;
            },
            staleTime: 1000 * 60 * 5,
          })
        );

        // Prefetch tags
        prefetchPromises.push(
          queryClient.prefetchQuery({
            queryKey: ['profileTags', activeProfileId],
            queryFn: async () => {
              const response = await getProfileTags(activeProfileId);
              return response.data || [];
            },
            staleTime: 1000 * 60 * 5,
          })
        );

        // Prefetch portfolio items
        prefetchPromises.push(
          queryClient.prefetchQuery({
            queryKey: ['profilePortfolioItems', activeProfileId],
            queryFn: async () => {
              return await getProfilePortfolioItems(activeProfileId);
            },
            staleTime: 1000 * 60 * 5,
          })
        );

        // Wait for all prefetch operations (but don't block navigation if they fail)
        await Promise.allSettled(prefetchPromises);
      } catch (error) {
        console.warn('Failed to prefetch profile data, but continuing with navigation:', error);
      }

      // Check for applyJobRedirect in localStorage
      finishAndRedirect(activeProfileId);
      return;
    }

    if (currentIndex < steps.length - 1) {
      const nextStep = steps[currentIndex + 1];
      setCurrentStep(nextStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    const index = steps.indexOf(currentStep);
    if (index > 0) {
      setCurrentStep(steps[index - 1]);
    }
  };

  // Education handlers
  const handleFormalChange = (field: keyof FormalEducation, value: string) => {
    setEducation(prev => ({
      ...prev,
      formalEducation: prev.formalEducation
        ? { ...prev.formalEducation, [field]: value }
        : { id: Date.now().toString(), institution: '', degree: '', period: '', [field]: value },
    }));
    setEducationErrors({});
  };

  const handleInformalChange = (id: string, field: keyof InformalEducation, value: string) => {
    setEducation(prev => ({
      ...prev,
      informalEducations: prev.informalEducations.map(edu =>
        edu.id === id ? { ...edu, [field]: value } : edu
      ),
    }));
    setEducationErrors({});
  };

  const handleCertificateChange = (id: string, field: keyof Certificate, value: string) => {
    setEducation(prev => ({
      ...prev,
      certificates: prev.certificates.map(cert =>
        cert.id === id ? { ...cert, [field]: value } : cert
      ),
    }));
  };

  const handleAddInformal = () => {
    setEducation(prev => ({
      ...prev,
      informalEducations: [
        ...prev.informalEducations,
        { id: Date.now().toString() + Math.random(), name: '', provider: '', completionDate: '' },
      ],
    }));
  };

  const handleAddCertificate = () => {
    setEducation(prev => ({
      ...prev,
      certificates: [
        ...prev.certificates,
        { id: Date.now().toString() + Math.random(), name: '', organization: '', issueDate: '', expiryDate: '', credentialId: '' },
      ],
    }));
  };

  const handleRemoveFormal = async () => {
    if (!profileId || !education.formalEducation?.apiId) {
      // Just clear the fields if no API ID
      setEducation(prev => ({
        ...prev,
        formalEducation: {
          id: prev.formalEducation?.id || Date.now().toString(),
          institution: '',
          degree: '',
          period: '',
        }
      }));
      return;
    }

    try {
      await deleteFormalEducation(profileId);
      setEducation(prev => ({
        ...prev,
        formalEducation: {
          id: prev.formalEducation?.id || Date.now().toString(),
          institution: '',
          degree: '',
          period: '',
        }
      }));
    } catch (error: any) {
      console.error('Error deleting formal education:', error);
      alert(tEducation('failedToDeleteFormalEducation'));
    }
  };

  const handleRemoveInformal = async (id: string) => {
    const informal = education.informalEducations.find(edu => edu.id === id);

    if (profileId && informal?.apiId) {
      try {
        await deleteInformalEducation(profileId, informal.apiId);
        setEducation(prev => {
          const filtered = prev.informalEducations.filter(edu => edu.id !== id);
          return {
            ...prev,
            informalEducations: filtered.length === 0
              ? [{ id: Date.now().toString() + Math.random(), name: '', provider: '', completionDate: '' }]
              : filtered,
          };
        });
      } catch (error: any) {
        console.error('Error deleting informal education:', error);
        alert(tEducation('failedToDeleteInformalEducation'));
      }
    } else {
      // Just remove from UI if no API ID, but keep at least one empty field
      setEducation(prev => {
        const filtered = prev.informalEducations.filter(edu => edu.id !== id);
        return {
          ...prev,
          informalEducations: filtered.length === 0
            ? [{ id: Date.now().toString() + Math.random(), name: '', provider: '', completionDate: '' }]
            : filtered,
        };
      });
    }
  };

  const handleRemoveCertificate = async (id: string) => {
    const certificate = education.certificates.find(cert => cert.id === id);

    if (profileId && certificate?.apiId) {
      try {
        await deleteCertificate(profileId, certificate.apiId);
        setEducation(prev => {
          const filtered = prev.certificates.filter(cert => cert.id !== id);
          return {
            ...prev,
            certificates: filtered.length === 0
              ? [{ id: Date.now().toString() + Math.random(), name: '', organization: '', issueDate: '', expiryDate: '', credentialId: '' }]
              : filtered,
          };
        });
      } catch (error: any) {
        console.error('Error deleting certificate:', error);
        alert(tEducation('failedToDeleteCertificate'));
      }
    } else {
      // Just remove from UI if no API ID, but keep at least one empty field
      setEducation(prev => {
        const filtered = prev.certificates.filter(cert => cert.id !== id);
        return {
          ...prev,
          certificates: filtered.length === 0
            ? [{ id: Date.now().toString() + Math.random(), name: '', organization: '', issueDate: '', expiryDate: '', credentialId: '' }]
            : filtered,
        };
      });
    }
  };

  // Work Experience handlers
  const handleWorkExperienceChange = (index: number, field: keyof WorkExperienceDto, value: string) => {
    setWorkExperiences(prev =>
      prev.map((exp, i) =>
        i === index ? { ...exp, [field]: value } : exp
      )
    );
    setWorkExperienceErrors({});
  };

  const handleAddWorkExperience = () => {
    setWorkExperiences(prev => [
      ...prev,
      {
        job_title: '',
        company: '',
        start_date: '',
        end_date: '',
        description: '',
      },
    ]);
  };

  const handleRemoveWorkExperience = (index: number) => {
    setWorkExperiences(prev => {
      const experienceToRemove = prev[index];
      if (experienceToRemove?.id) {
        setRemovedWorkExperienceIds((existing) =>
          existing.includes(experienceToRemove.id as string)
            ? existing
            : [...existing, experienceToRemove.id as string]
        );
      }
      return prev.filter((_, i) => i !== index);
    });
  };

  // Trust server profile type over sessionStorage to avoid tampering
  // Once user has a profile, always use the backend value as source of truth
  useEffect(() => {
    if (existingProfile?.user_type) {
      const mappedType = mapApiToProfileType(existingProfile.user_type as any);
      if (mappedType) {
        setSelectedProfileType(mappedType as any);
        // Clear sessionStorage once we have server data - server is source of truth
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem('selectedProfileType');
        }
      }
      setIsCreativeSupport(existingProfile.user_type === 'CREATIVE_SUPPORTER' || existingProfile.user_type === 'CREATIVE_SUPPORTER_COMPANY');

      // CREATIVE_SUPPORTER_COMPANY uses a single personal-info step with all fields
      // CREATIVE_SUPPORTER (individual) starts with personal-info like artist
      // CREATIVE_HUB starts with personal-info
      if (existingProfile.user_type === 'CREATIVE_SUPPORTER_COMPANY') {
        setCurrentStep('personal-info');
      }
    }
  }, [existingProfile?.user_type, mapApiToProfileType, setSelectedProfileType]);

  useEffect(() => {
    if (selectedProfileType) {
      setIsCreativeSupport(
        selectedProfileType === UserType.CREATIVE_SUPPORTER ||
        selectedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY
      );
    }
  }, [selectedProfileType]);

  // Load work experience from existing profile
  useEffect(() => {
    if (existingProfile?.work_experience && existingProfile.work_experience.length > 0) {
      const loadedWorkExperiences = existingProfile.work_experience.map((exp: any, index: number) => ({
        id: exp.id || `exp-${index}-${Date.now()}`,
        job_title: exp.job_title || '',
        company: exp.company || '',
        start_date: exp.start_date || '',
        end_date: exp.end_date || '',
        description: exp.description || '',
        apiId: exp.id,
      }));
      setWorkExperiences(loadedWorkExperiences);
    }
  }, [existingProfile]);

  // Load existing profile and banner images from profile
  useEffect(() => {
    if (existingProfile) {
      if (existingProfile.profile_image_file_id) {
        setProfileImageFileId(existingProfile.profile_image_file_id);
      }
      if (existingProfile.banner_image_file_id) {
        setBannerImageFileId(existingProfile.banner_image_file_id);
      }
    }
  }, [existingProfile, setProfileImageFileId, setBannerImageFileId]);

  // Helper: get email from sessionStorage first (signup flow), then localStorage, then personalInfo
  const getStoredEmail = useCallback(() => {
    if (typeof window === 'undefined') return null;
    const fromSession = sessionStorage.getItem('signupEmail') || sessionStorage.getItem('userEmail');
    if (fromSession) return fromSession;
    const fromLocal = localStorage.getItem('signupEmail') || localStorage.getItem('userEmail');
    if (fromLocal) return fromLocal;
    return personalInfo.email || null;
  }, [personalInfo.email]);

  // Ensure email is loaded from sessionStorage/localStorage if missing (safety check)
  useEffect(() => {
    if (typeof window !== 'undefined' && !personalInfo.email) {
      const storedEmail = getStoredEmail();
      if (storedEmail) {
        setPersonalInfo(prev => ({
          ...prev,
          email: storedEmail,
        }));
      }
    }
  }, [personalInfo.email, getStoredEmail]);

  // Fetch and update completion score (legacy function for backward compatibility)
  const fetchCompletionScore = async (profileIdToUse: string) => {
    try {
      const completenessResponse = await getProfileCompleteness(profileIdToUse);
      setCompletionScore(completenessResponse.data.score);
    } catch (error) {
    }
  };

  const getEmailOrThrow = () => {
    const emailToUse = getStoredEmail()?.trim();
    if (!emailToUse) {
      throw new Error('Email is required. Please ensure you are logged in.');
    }
    return emailToUse;
  };

  // Verify auth token exists before making API calls
  const verifyAuthToken = () => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');

    if (!token) {
      // Check if token might be in a different location (debugging)
      const allKeys = Object.keys(localStorage);
      const tokenInOtherKey = allKeys.find(key => {
        const value = localStorage.getItem(key);
        return value && value.startsWith('eyJ') && value.length > 100;
      });

      if (tokenInOtherKey) {
        const tokenValue = localStorage.getItem(tokenInOtherKey);
        if (tokenValue) {
          // Use storeAuthToken to properly store the recovered token
          storeAuthToken(tokenValue);
          console.log('✅ [CompleteProfile] Token restored from alternate key!');
          return tokenValue;
        }
      }

      throw new Error('Authentication token is missing. Please log in again.');
    }

    return token;
  };

  const persistImageUpdate = async (fileId: string, type: 'profile' | 'banner') => {
    if (!profileId) return;
    const emailToUse = getEmailOrThrow();
    const updateData: any = { email: emailToUse };
    if (type === 'profile') {
      updateData.profile_image_file_id = fileId;
    } else {
      updateData.banner_image_file_id = fileId;
    }
    await updateProfile(profileId, updateData);
  };

  /**
   * Update Profile Images
   * Called when moving from Profile Images step
   */
  const handleUpdateProfileImages = async () => {
    if (!profileId) {
      setSubmitError('Profile ID is missing. Please go back and complete previous steps.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const updateData: any = {};

      // Send file IDs to align with backend fields
      if (profileImageFileId) {
        updateData.profile_image_file_id = profileImageFileId;
      }
      if (bannerImageFileId) {
        updateData.banner_image_file_id = bannerImageFileId;
      }

      if (Object.keys(updateData).length > 0) {
        const emailToUse = getStoredEmail()?.trim();
        if (!emailToUse) {
          throw new Error('Email is required. Please ensure you are logged in.');
        }
        updateData.email = emailToUse;

        await updateProfile(profileId, updateData);
      }

      setCompletedSteps((prev) => ({ ...prev, 'profile-images': true }));
      await handleNextTransition();
    } catch (error: any) {
      console.error('Error updating profile images:', error);
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };


  /**
   * Step 2: Add Tags API call
   * Called when moving from Tags to Skills step (for artist and creative hub)
   * Tags are optional - can proceed even if no tags are provided
   */
  const handleAddTags = async () => {
    if (!profileId) {
      setSubmitError('Profile ID is missing. Please go back and complete previous steps.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Use ref to get the latest removedTagIds (avoids stale closure issue)
      // Note: Tags are now deleted immediately when removed, so this is mainly for tags
      // that were removed before profileId was available
      const currentRemovedTagIds = removedTagIdsRef.current;
      // Delete any remaining removed tags (only if profileId wasn't available when tag was removed)
      if (currentRemovedTagIds.length > 0) {
        for (const tagId of currentRemovedTagIds) {
          try {
            await deleteProfileTag(profileId, tagId);
          } catch (error: any) {
            // Continue with other deletions even if one fails
          }
        }
        // Clear the removedTagIds after successful deletion
        setRemovedTagIds([]);
        removedTagIdsRef.current = [];
      } else {

      }

      // Only send newly added tags (not existing ones from API)
      if (newTags.length > 0) {
        const tagItems = newTags.map(tag => ({ tag_name: tag.trim().toLowerCase() }));

        await addTagsBulk(profileId, tagItems);
      } else {
      }

      localStorage.setItem('tags', JSON.stringify(tags));
      localStorage.setItem('newTags', JSON.stringify(newTags));

      setCompletedSteps((prev) => ({ ...prev, tags: true }));

      // Update completion score after adding tags
      await fetchCompletionScore(profileId);

      handleNextTransition();
    } catch (error: any) {
      console.error('Error adding tags:', error);
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Step 3: Add Skills and Resume API call
   * Called when moving from Skills to Education step
   */
  const handleAddSkills = async () => {
    if (!profileId) {
      setSubmitError('Profile ID is missing. Please go back and complete personal info.');
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Normalize skills for comparison (trim and lowercase)
      const normalizeSkill = (skill: string) => skill.trim().toLowerCase();
      const normalizedOriginalSkills = originalSkills.map(normalizeSkill);

      const newSkills = skills.selectedSkills.filter(skill => {
        const normalizedSkill = normalizeSkill(skill);
        return !normalizedOriginalSkills.includes(normalizedSkill);
      });
      console.log('New skills to add:', newSkills);

      // Early return if no new skills to add - don't call bulk API
      if (newSkills.length === 0) {
        console.log('No new skills to add, skipping bulk skills API');

        // If skills didn't change but resume exists, use resume API separately
        if (skills.cvFileId) {
          try {
            await uploadResume(profileId, skills.cvFileId);
            console.log('Resume uploaded/updated successfully');
          } catch (resumeError: any) {
            console.error('Error uploading resume:', resumeError);
            // Don't block the flow if resume upload fails
          }
        } else {
          console.log('No skills or resume changes, skipping API calls');
        }
      } else {
        // There are new skills to add - use bulk API
        const skillItems = newSkills.map(skill => ({ skill_name: skill.trim().toLowerCase() }));

        // If resume exists, use bulk API with resume_file_id
        if (skills.cvFileId) {
          await addSkillsBulk(profileId, skillItems, skills.cvFileId);
        } else {

          await addSkillsBulk(profileId, skillItems);
        }

        // Update originalSkills to include the newly saved skills
        // This ensures that if the user comes back to this step, we don't think these are "new" skills
        setOriginalSkills(prev => [...new Set([...prev, ...newSkills])]);
        console.log('Updated originalSkills to:', [...new Set([...originalSkills, ...newSkills])]);
      }

      localStorage.setItem('skills', JSON.stringify({
        selectedSkills: skills.selectedSkills,
        cvFileName: skills.cvFileName,
        cvFileId: skills.cvFileId,
      }));

      setCompletedSteps((prev) => ({ ...prev, skills: true }));

      // Update completion score after adding skills
      await fetchCompletionScore(profileId);

      handleNextTransition();
    } catch (error: any) {
      console.error('Error adding skills:', error);
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Step 4: Add/Update Education and Certificates API call
   * Called when completing the Education step
   */
  /**
   * Save Work Experience via updateProfile
   */
  const handleSaveWorkExperience = async () => {
    if (!profileId) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      type NormalizedWorkExperience = {
        id?: string;
        job_title: string;
        company: string;
        start_date: string;
        end_date?: string;
        description?: string;
      };

      const normalizeExperience = (exp: WorkExperienceDto): NormalizedWorkExperience => ({
        id: exp.id,
        job_title: exp.job_title?.trim() || '',
        company: exp.company?.trim() || '',
        start_date: exp.start_date?.trim() || '',
        end_date: exp.end_date?.trim() || undefined,
        description: exp.description?.trim() || undefined,
      });

      // Keep only complete entries from the current UI state
      const validCurrentExperiences = workExperiences
        .map(normalizeExperience)
        .filter((exp: NormalizedWorkExperience) => exp.job_title && exp.company && exp.start_date);

      // Preserve server entries unless user explicitly removed them.
      const existingServerExperiences = (existingProfile?.work_experience || [])
        .map((exp: any) => normalizeExperience(exp))
        .filter((exp: NormalizedWorkExperience) => exp.job_title && exp.company && exp.start_date)
        .filter((exp: NormalizedWorkExperience) => !exp.id || !removedWorkExperienceIds.includes(exp.id));

      const currentWithId = validCurrentExperiences.filter((exp) => exp.id);
      const currentWithoutId = validCurrentExperiences.filter((exp) => !exp.id);
      const currentIds = new Set(currentWithId.map((exp) => exp.id).filter(Boolean) as string[]);

      const preservedFromServer = existingServerExperiences.filter(
        (exp: NormalizedWorkExperience) => !exp.id || !currentIds.has(exp.id)
      );

      const mergedExperiences = [...preservedFromServer, ...currentWithId, ...currentWithoutId];

      // De-duplicate merged payload by stable fingerprint.
      const dedupedExperiences = mergedExperiences.filter((exp, index, arr) => {
        const fingerprint = `${exp.id || ''}|${exp.job_title}|${exp.company}|${exp.start_date}|${exp.end_date || ''}|${exp.description || ''}`;
        return (
          arr.findIndex((candidate) => {
            const candidateFingerprint = `${candidate.id || ''}|${candidate.job_title}|${candidate.company}|${candidate.start_date}|${candidate.end_date || ''}|${candidate.description || ''}`;
            return candidateFingerprint === fingerprint;
          }) === index
        );
      });

      const updateData: any = {
        email: getEmailOrThrow(),
        work_experience: dedupedExperiences
      };

      await updateProfile(profileId, updateData);
      setRemovedWorkExperienceIds([]);

      setCompletedSteps((prev) => ({ ...prev, 'work-experience': true }));
      await fetchCompletionScore(profileId);

      await handleNextTransition();

    } catch (error: any) {
      console.error("Error saving work experience:", error);
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  /**
   * Save Formal Education
   */
  const handleSaveEducation = async () => {
    if (!profileId) {
      setSubmitError('Profile ID is missing.');
      return;
    }

    // Note: setIsSubmitting is already true from handleNext when this is called

    try {
      // Handle formal education (limit to 1)
      if (education.formalEducation) {
        const formal = education.formalEducation;
        const hasFormalData = !!(
          formal.institution.trim() &&
          formal.degree.trim() &&
          formal.period.trim()
        );
        // Parse period to extract dates
        const periodMatch = formal.period.match(/(\d{4})\s*-\s*(\d{4})/);
        const startDate = periodMatch ? `${periodMatch[1]}-09-01` : formal.period.split('-')[0]?.trim() || '';
        const endDate = periodMatch ? `${periodMatch[2]}-06-30` : formal.period.split('-')[1]?.trim() || '';

        // Parse degree and field of study
        // Logic might need adjustment if users put commas in degree name
        const degreeParts = formal.degree.split(',');
        const degreeType = degreeParts[0]?.trim() || formal.degree; // fallback
        const fieldOfStudy = degreeParts.length > 1 ? degreeParts.slice(1).join(', ').trim() : '';

        if (hasFormalData) {
          // Check if formal education has changed
          const originalFormal = originalEducation?.formalEducation;
          const hasChanged = !originalFormal ||
            originalFormal.institution !== formal.institution ||
            originalFormal.degree !== formal.degree ||
            originalFormal.period !== formal.period;

          if (hasChanged) {
            await updateFormalEducation(profileId, {
              institution_name: formal.institution,
              degree_type: degreeType,
              field_of_study: fieldOfStudy || 'General',
              start_date: startDate || new Date().toISOString().split('T')[0],
              end_date: endDate || new Date().toISOString().split('T')[0],
              is_public: true,
            });
            console.log('Formal education updated');
          }
        }
      }

      setCompletedSteps((prev) => ({ ...prev, education: true }));
      await fetchCompletionScore(profileId);
    } catch (error: any) {
      console.error('Error saving formal education:', error);
      throw error; // Re-throw to handleNext
    }
  };

  /**
   * Save Certificates & Informal Education
   */
  const handleSaveCertificates = async () => {
    if (!profileId) return;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Handle informal education
      const newInformal = education.informalEducations.filter(edu => !edu.apiId && edu.name.trim());
      if (newInformal.length > 0) {
        const informalData = newInformal.map(edu => ({
          course_name: edu.name,
          provider: edu.provider || '',
          completion_date: edu.completionDate || new Date().toISOString().split('T')[0],
          is_public: true,
        }));

        if (informalData.length === 1) {
          await addInformalEducation(profileId, informalData[0]);
        } else if (informalData.length > 1) {
          await addInformalEducationBulk(profileId, informalData);
        }

        // Refetch to update IDs? ideally we should but for now proceeding is fine
      }

      // Handle certificates
      const originalCerts = originalEducation?.certificates || [];

      // Update existing certificates
      for (const cert of education.certificates) {
        if (!cert.name.trim()) continue;

        if (cert.apiId) {
          const originalCert = originalCerts.find(oc => oc.apiId === cert.apiId);
          const hasChanged = !originalCert ||
            originalCert.name !== cert.name ||
            originalCert.organization !== cert.organization ||
            originalCert.credentialId !== cert.credentialId;

          if (hasChanged) {
            await updateCertificate(profileId, cert.apiId, {
              certificate_name: cert.name,
              issuing_organization: cert.organization || '',
              credential_id: cert.credentialId || undefined,
              is_public: true,
            });
          }
        }
      }

      // Add new certificates
      const newCertificates = education.certificates.filter(cert => !cert.apiId && cert.name.trim());
      if (newCertificates.length > 0) {
        const certificateData = newCertificates.map(cert => ({
          certificate_name: cert.name,
          issuing_organization: cert.organization || '',
          credential_id: cert.credentialId || undefined,
          is_public: true,
        }));

        if (certificateData.length === 1) {
          await addCertificate(profileId, certificateData[0]);
        } else if (certificateData.length > 1) {
          await addCertificatesBulk(profileId, certificateData);
        }
      }

      setCompletedSteps((prev) => ({ ...prev, certificates: true }));
      await fetchCompletionScore(profileId);

      handleNextTransition();
    } catch (error: any) {
      console.error('Error saving certificates:', error);
      setSubmitError(extractErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  // Extract CV upload handler
  const handleCvUpload = useCallback(async (fileName: string, file: File | null, isPortfolio: boolean) => {
    if (file && profileId) {
      try {
        // Delete existing resume if present
        if (existingResumeFileId) {
          try {
            await deleteResume(profileId);
            await deleteFile(existingResumeFileId);
            setExistingResumeFileId(null);
            setResumeFileInfo(null);
          } catch (deleteError: any) {
            console.warn('Error deleting existing resume (continuing anyway):', deleteError);
          }
        }

        const fileUploadResponse = await uploadFile(
          file,
          FileType.RESUME,
          'Resume/CV file'
        );

        let fileId: string | null = null;
        if (fileUploadResponse.id) {
          fileId = fileUploadResponse.id;
        } else if (fileUploadResponse.data?.id) {
          fileId = fileUploadResponse.data.id;
        }

        if (!fileId) {
          throw new Error('Invalid response from file upload service. Missing file ID.');
        }

        // Send isPortfolio to uploadResume
        await uploadResume(profileId, fileId, isPortfolio);

        setSkills(prev => ({
          ...prev,
          cvFileName: fileName,
          cvFile: file,
          cvFileId: fileId
        }));

        setResumeFileInfo({
          originalName: fileName,
          fileSize: file.size,
        });
      } catch (error: any) {
        setSubmitError(
          error.response?.data?.message ||
          error.message ||
          'Failed to upload CV file. Please try again.'
        );
      }
    } else if (file && !profileId) {
      setSkills(prev => ({
        ...prev,
        cvFileName: fileName,
        cvFile: file,
      }));
    } else {
      setSkills(prev => ({
        ...prev,
        cvFileName: '',
        cvFile: null,
        cvFileId: null
      }));
    }
  }, [profileId, existingResumeFileId]);

  // Extract CV delete handler
  const handleCvDelete = useCallback(async () => {
    if (!profileId) {
      // Just clear from UI if no profileId
      setSkills(prev => ({
        ...prev,
        cvFileName: '',
        cvFile: null,
        cvFileId: null
      }));
      return;
    }

    try {
      const fileIdToDelete = skills.cvFileId || existingResumeFileId;

      // Delete file from file service first
      if (fileIdToDelete) {
        try {
          console.log('Deleting resume file from file service:', fileIdToDelete);
          await deleteFile(fileIdToDelete);
          console.log('Resume file deleted from file service successfully');
        } catch (fileDeleteError: any) {
          console.warn('Error deleting file from file service (continuing with profile deletion):', fileDeleteError);
        }
      }

      // Delete resume from profile
      console.log('Deleting resume from profile...');
      await deleteResume(profileId);
      console.log('Resume deleted from profile successfully');

      // Clear from UI and state
      setSkills(prev => ({
        ...prev,
        cvFileName: '',
        cvFile: null,
        cvFileId: null
      }));
      setExistingResumeFileId(null);
      setResumeFileInfo(null);
    } catch (error: any) {
      console.error('Error deleting resume:', error);
      setSubmitError(
        error.response?.data?.message ||
        error.message ||
        'Failed to delete resume. Please try again.'
      );
    }
  }, [profileId, skills.cvFileId, existingResumeFileId]);

  // Image Handlers
  const handleUploadProfileImage = async (file: File): Promise<string> => {
    if (!profileId) throw new Error('No profile ID');
    const response = await uploadFile(file, FileType.PROFILE_IMAGE);
    return response.id;
  };

  const handleUploadBannerImage = async (file: File): Promise<string> => {
    if (!profileId) throw new Error('No profile ID');
    const response = await uploadFile(file, FileType.BANNER_IMAGE);
    return response.id;
  };

  const handleDeleteProfileImage = async (fileId: string) => {
    if (!profileId) return;
    await deleteFile(fileId);
  };

  const handleDeleteBannerImage = async (fileId: string) => {
    if (!profileId) return;
    await deleteFile(fileId);
  };

  // Render step content based on current step
  const renderStepContent = () => {
    switch (currentStep) {
      case 'personal-info': {
        // Use the new user-type-specific components
        if (selectedProfileType === UserType.CREATIVE_ARTIST) {
          return (
            <CreativeArtistPersonalInfo
              ref={artistPersonalInfoRef}
              data={personalInfo as CreativeArtistProfileData}
              onChange={(data) => {
                setPersonalInfo((prev) => ({
                  ...prev,
                  ...data,
                  profileImageFileId: data.profileImageFileId ?? prev.profileImageFileId,
                  bannerImageFileId: data.bannerImageFileId ?? prev.bannerImageFileId,
                }));
                syncProfileImageIds(data);
              }}
              onValidationChange={setIsPersonalInfoValid}
              onSuccess={(newId) => {
                setProfileId(newId);
                setProfileCreated(true);
                setIsSubmitting(false);
                handleNextTransition(newId);
              }}
              onError={(err) => {
                setSubmitError(err);
                setIsSubmitting(false);
              }}
              profileId={profileId}
              profileCreated={profileCreated}
              userEmail={localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail')}
              originalPersonalInfo={originalPersonalInfo as CreativeArtistProfileData | null}
              onTitleCategoriesChange={setTitleCategories}
              missingFields={completenessData?.missingFields}
            />
          );
        } else if (selectedProfileType === UserType.CREATIVE_HUB) {
          return (
            <CreativeHubPersonalInfo
              ref={hubPersonalInfoRef}
              data={personalInfo as CreativeHubProfileData}
              onChange={(data) => {
                setPersonalInfo(prev => ({
                  ...prev,
                  ...data,
                  profileImageFileId: data.profileImageFileId ?? prev.profileImageFileId,
                  bannerImageFileId: data.bannerImageFileId ?? prev.bannerImageFileId,
                  phoneNumber: data.phoneNumber || prev.phoneNumber,
                  isPhonePublic: data.isPhonePublic ?? prev.isPhonePublic
                }));
                syncProfileImageIds(data);
              }}
              onValidationChange={setIsPersonalInfoValid}
              onSuccess={(newId) => {
                setProfileId(newId);
                setProfileCreated(true);
                setIsSubmitting(false);
                handleNextTransition(newId);
              }}
              onError={(err) => {
                setSubmitError(err);
                setIsSubmitting(false);
              }}
              profileId={profileId}
              profileCreated={profileCreated}
              userEmail={localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail')}
              originalPersonalInfo={originalPersonalInfo as CreativeHubProfileData | null}
            />
          );
        } else if (selectedProfileType === UserType.CLIENT || selectedProfileType === UserType.GUEST_USER) {
          // Map PersonalInfo to ClientProfileData structure
          const clientData: ClientProfileData = {
            email: personalInfo.email,
            username: personalInfo.username,
            name: personalInfo.name,
            bio: personalInfo.bio,
            company_name: personalInfo.companyName || '',
            company_website: personalInfo.companyWebsite || '',
            phoneNumber: personalInfo.phoneNumber || '',
            isPhonePublic: personalInfo.isPhonePublic,
            profileImageFileId: profileImageFileId || undefined,
            bannerImageFileId: bannerImageFileId || undefined,
          };

          return (
            <ClientPersonalInfo
              ref={clientPersonalInfoRef}
              data={clientData}
              onChange={(data) => {
                // Map ClientProfileData back to PersonalInfo structure
                setPersonalInfo((prev) => ({
                  ...prev,
                  email: data.email,
                  username: data.username,
                  name: data.name,
                  bio: data.bio,
                  companyName: data.company_name,
                  companyWebsite: data.company_website,
                  phoneNumber: data.phoneNumber,
                  isPhonePublic: data.isPhonePublic,
                  profileImageFileId: data.profileImageFileId ?? prev.profileImageFileId,
                  bannerImageFileId: data.bannerImageFileId ?? prev.bannerImageFileId,
                }));
                syncProfileImageIds(data);
              }}
              onValidationChange={setIsPersonalInfoValid}
              onSuccess={(newId) => {
                setProfileId(newId);
                setProfileCreated(true);
                setIsSubmitting(false);
                handleNextTransition(newId);
              }}
              onError={(err) => {
                setSubmitError(err);
                setIsSubmitting(false);
              }}
              profileId={profileId}
              profileCreated={profileCreated}
              userEmail={localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail')}
              originalPersonalInfo={originalPersonalInfo as ClientProfileData | null}
              isAudience={isAudienceUser}
            />
          );
        } else if (selectedProfileType === UserType.CREATIVE_SUPPORTER) {
          return (
            <CreativeSupporterPersonalInfo
              ref={supporterPersonalInfoRef}
              data={personalInfo as CreativeSupporterProfileData}
              onChange={(data) => {
                setPersonalInfo((prev) => ({
                  ...prev,
                  ...data,
                  profileImageFileId: data.profileImageFileId ?? prev.profileImageFileId,
                  bannerImageFileId: data.bannerImageFileId ?? prev.bannerImageFileId,
                }));
                syncProfileImageIds(data);
              }}
              onValidationChange={setIsPersonalInfoValid}
              onSuccess={(newId) => {
                setProfileId(newId);
                setProfileCreated(true);
                setIsSubmitting(false);
                handleNextTransition(newId);
              }}
              onError={(err) => {
                setSubmitError(err);
                setIsSubmitting(false);
              }}
              profileId={profileId}
              profileCreated={profileCreated}
              userEmail={localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail')}
              originalPersonalInfo={originalPersonalInfo as CreativeSupporterProfileData | null}
              onTitleCategoriesChange={setTitleCategories}
            />
          );
        } else if (selectedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY) {
          return (
            <CreativeSupporterCompanyDetails
              ref={supporterCompanyPersonalInfoRef}
              data={personalInfo as CreativeSupporterCompanyData}
              onChange={(data) => {
                setPersonalInfo((prev) => ({
                  ...prev,
                  ...data,
                  profileImageFileId: data.profileImageFileId ?? prev.profileImageFileId,
                  bannerImageFileId: data.bannerImageFileId ?? prev.bannerImageFileId,
                }));
                syncProfileImageIds(data);
              }}
              onValidationChange={setIsPersonalInfoValid}
              onSuccess={(newId) => {
                setProfileId(newId);
                setProfileCreated(true);
                setIsSubmitting(false);
                handleNextTransition(newId);
              }}
              onError={(err) => {
                setSubmitError(err);
                setIsSubmitting(false);
              }}
              profileId={profileId}
              profileCreated={profileCreated}
              userEmail={localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail')}
              originalPersonalInfo={originalPersonalInfo as CreativeSupporterCompanyData | null}
              onTitleCategoriesChange={setTitleCategories}
            />
          );
        }
        // Fallback to old component if user type is not recognized
        return (
          <PersonalInfoStep
            data={personalInfo}
            onChange={(data) => {
              // Convert PersonalInfoData to PersonalInfo by ensuring title is a string
              setPersonalInfo({
                ...data,
                title: data.title || '', // Ensure title is never undefined
              });
            }}
            onValidationChange={setIsPersonalInfoValid}
            isCreativeHub={isCreativeHub}
            isCreativeSupport={
              (selectedProfileType as any) === UserType.CREATIVE_SUPPORTER ||
              (selectedProfileType as any) === UserType.CREATIVE_SUPPORTER_COMPANY ||
              isCreativeSupport
            }
            isClient={(selectedProfileType as any) === UserType.CLIENT}
            userType={(selectedProfileType as UserType | undefined) || (existingProfile?.user_type as UserType | undefined)}
            originalPersonalInfo={originalPersonalInfo}
          />
        );
      }

      case 'categories':
        return (
          <CategoriesStep
            ref={categoriesStepRef}
            profileId={profileId}
            onCategoryCountChange={setSelectedCategoriesCount}
            categoriesFromTitles={titleCategories}
            existingProfileCategories={existingProfile?.professional_categories}
            onNext={() => {
              setCompletedSteps((prev) => ({ ...prev, categories: true }));
              const index = steps.indexOf('categories');
              const isLastStep = index === steps.length - 1;
              if (isLastStep) {
                finishAndRedirect();
              } else {
                const nextStep = steps[index + 1];
                if (nextStep) setCurrentStep(nextStep);
              }
            }}
          />
        );

      case 'social-links':
        return profileId ? (
          <SocialLinksStep
            profileId={profileId}
            onValidationChange={setIsSocialLinksValid}
          />
        ) : null;

      case 'company-details': {
        // Use new component for CREATIVE_SUPPORTER_COMPANY
        if (selectedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY) {
          if (!profileId) {
            return (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
                <p className="text-red-700 text-sm font-medium">Profile ID is missing. Please complete the previous step first.</p>
              </div>
            );
          }
          return (
            <CompanyDetailsMoreInfo
              ref={companyDetailsMoreInfoRef}
              data={personalInfo as CreativeSupporterCompanyData}
              onChange={(data) => setPersonalInfo({ ...personalInfo, ...data })}
              onValidationChange={setIsPersonalInfoValid}
              profileId={profileId}
            />
          );
        }
      }


      case 'skills':
        return (
          <SkillsStep
            selectedSkills={skills.selectedSkills}
            cvFileName={skills.cvFileName}
            cvFile={skills.cvFile}
            resumeFileInfo={resumeFileInfo}
            profileId={profileId}
            onSkillsChange={(newSkills) => setSkills(prev => ({ ...prev, selectedSkills: newSkills }))}
            onCvChange={handleCvUpload}
            onCvDelete={handleCvDelete}
          // Work experiences have been moved to their own step
          />
        );

      case 'education':
        return (
          <div className="space-y-8">
            <div className="space-y-6">
              <div className="space-y-2">
                <p className="text-gray-600 text-sm mb-4">{tComplete('categoriesSubtitle')}</p>
                <CategoriesStep
                  ref={categoriesStepRef}
                  profileId={profileId}
                  hideHeader={true}
                  onCategoryCountChange={setSelectedCategoriesCount}
                  categoriesFromTitles={titleCategories}
                  existingProfileCategories={existingProfile?.professional_categories}
                />
              </div>
            </div>
            <FormalEducationSection
              formalEducation={education.formalEducation}
              error={educationErrors.formal}
              onChange={handleFormalChange}
              onRemove={handleRemoveFormal}
            />
          </div>
        );

      case 'certificates':
        return (
          <CertificatesStep
            informalEducations={education.informalEducations}
            certificates={education.certificates}
            profileId={profileId}
            errors={educationErrors}
            onInformalChange={handleInformalChange}
            onCertificateChange={handleCertificateChange}
            onAddInformal={handleAddInformal}
            onAddCertificate={handleAddCertificate}
            onRemoveInformal={handleRemoveInformal}
            onRemoveCertificate={handleRemoveCertificate}
          />
        );

      case 'social-links':

      case 'social-links':
        return (
          <SocialLinksStep
            profileId={profileId}
            onValidationChange={setIsSocialLinksValid}
          />
        );

      case 'work-experience':
        return (
          <WorkExperienceStep
            workExperiences={workExperiences}
            profileId={profileId}
            errors={workExperienceErrors}
            onChange={handleWorkExperienceChange}
            onAdd={handleAddWorkExperience}
            onRemove={handleRemoveWorkExperience}
          />
        );

      case 'work-experience':
        return (
          <WorkExperienceStep
            workExperiences={workExperiences}
            profileId={profileId}
            errors={workExperienceErrors}
            onChange={handleWorkExperienceChange}
            onAdd={handleAddWorkExperience}
            onRemove={handleRemoveWorkExperience}
          />
        );

      default:
        return null;
    }
  };

  const stepInfo = getStepInfo();
  const currentStepTip = getStepTipContent();
  const completenessErrorStatus = (completenessError as any)?.response?.status;

  if (profileId && (!profileLoaded || isFetchingCompleteness)) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white">
        <Loading message={tComplete('checkingProfileRequirements')} />
      </div>
    );
  }

  if (
    profileId &&
    completenessError &&
    completenessErrorStatus !== 404
  ) {
    return (
      <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-white p-6">
        <ErrorMessage message={tComplete('profileRequirementsCheckFailed')} />
        <button
          type="button"
          onClick={() => void refetchCompleteness()}
          className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white"
        >
          {tComplete('retry')}
        </button>
      </div>
    );
  }

  if (isExistingProfileComplete) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white">
        <Loading message={tComplete('profileCompleteRedirecting')} />
      </div>
    );
  }

  // Authentication is handled by withAuth HOC - no need for manual check here

  if (!selectedProfileType && !existingProfile) {
    if (!profileLoaded) {
      return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white">
          <Loading message="Loading your profile..." />
        </div>
      );
    }
    return (
      <ProfileTypeSelectionModal
        isLoading={isSubmitting}
        onSelect={(type) => {
          setSelectedProfileType(type);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('selectedProfileType', type);
          }
          setCurrentStep('personal-info');
        }}
      />
    );
  }

  return (
    <div className="h-screen flex flex-col bg-white overflow-hidden relative">
      {isCompleting && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-gray-100 animate-in fade-in duration-300">
          <Loading message="Setting up your profile..." />
        </div>
      )}
      {isStepTipOpen && shouldShowStepTip && (
        <div className="fixed inset-0 z-[190] bg-black/65 backdrop-blur-[1px] flex items-start justify-end p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#f6adc1] p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-300 antialiased">
            <div className="flex items-center gap-2 text-[#d81440]">
              <Lightbulb className="h-3.5 w-3.5" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em]">
                {currentStepTip.badge}
              </p>
              <span className="ml-auto rounded-full bg-[#fff0f4] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#d81440]">
                {currentStepTip.priority}
              </span>
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500">{currentStepTip.section}</p>
            <p className="mt-3 text-base font-semibold tracking-tight text-gray-900">{currentStepTip.title}</p>
            <p className="mt-1 text-[13px] leading-6 text-gray-600">{currentStepTip.description}</p>
            <div className="mt-4 space-y-2">
              {currentStepTip.tips.map((tip) => (
                <div key={tip} className="flex items-start gap-2 text-[13px] leading-6 text-gray-700">
                  <span className="mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#fff0f4] text-[#d81440]">
                    <Lightbulb className="h-3 w-3" />
                  </span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsStepTipOpen(false)}
                className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                {tComplete('guidedTipOverlayCancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDismissedTipSteps((prev) => {
                    const next = new Set(prev);
                    next.add(currentStep);
                    return next;
                  });
                  setIsStepTipOpen(false);
                }}
                className="rounded-full bg-[#d81440] px-4 py-2 text-sm font-semibold text-white hover:bg-primary"
              >
                {tComplete('guidedTipOverlayOkay')}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-col md:flex-row bg-white h-full">
        {/* Rounded container with #FAFAFA background */}
        <div className="w-full flex flex-col md:flex-row overflow-hidden h-full">
          {/* Left side - Image */}
          <div className="hidden md:flex md:w-[55%] relative items-center justify-center">
            <div className="w-full h-full overflow-hidden flex items-center justify-center bg-red-50">
              <AuthArtworkImage className="w-full h-full object-cover" />
            </div>
          </div>

          {/* Right side - Form Content */}
          <div className="w-full md:w-[45%] flex items-center justify-center p-2 sm:p-4 md:p-6 lg:p-6 relative overflow-hidden h-full">
            <div className="w-full h-full flex flex-col relative z-10 overflow-hidden">
              <div className='w-full max-w-5xl mx-auto'>
                <div className="flex-shrink-0 space-y-2 sm:space-y-3">
                  <StepHeader
                    title={stepInfo.title}
                    subtitle={stepInfo.subtitle}
                    currentStep={currentStep}
                    steps={steps}
                    showDropdown={showDropdown}
                    dropdownLabel={getDropdownLabel()}
                    onToggleDropdown={() => setShowDropdown(!showDropdown)}
                    onStepChange={handleStepChange}
                    isStepComplete={isStepComplete}
                    getMenuLabelForStep={getMenuLabelForStep}
                    hideDropdown={true}
                  />

                  {selectedProfileType && (
                    <ProgressBar
                      completionScore={(() => {
                        // For multi-step profiles, cap completeness based on completed steps
                        // to avoid showing 100% after only the first step
                        if (completionScore !== null && steps.length > 1) {
                          const completedCount = steps.filter((step) => completedSteps[step]).length;
                          const maxAllowed = ((completedCount + 1) / steps.length) * 100;
                          return Math.min(completionScore, Math.round(maxAllowed));
                        }
                        return completionScore;
                      })()}
                      progress={progress}
                      show={true}
                    />
                  )}
                </div>
              </div>

              {/* Step Content - Scrollable */}
              <div className="flex-1 overflow-y-auto form-scrollbar">
                <div className="w-full max-w-5xl mt-2 mx-auto">
                  <div
                    key={`step-content-${currentStep}`}
                    className="profile-completion-form animate-in fade-in-50 slide-in-from-right-1 duration-300"
                  >
                    {renderStepContent()}

              {/* Navigation Buttons */}
              <div className="w-full pt-4 sm:pt-6 pb-4">
                {(() => {
                  const currentStepIndex = steps.indexOf(currentStep);
                  const isLastStep = currentStepIndex === steps.length - 1;
                  const canGoBack = currentStepIndex > 0;

                  // Determine if user can proceed based on current step
                  let canProceed = true;
                  if (currentStep === 'personal-info') {
                    canProceed = isPersonalInfoValid;
                  }

                  // For CREATIVE_ARTIST: skills and resume are required
                  if (isCreativeArtist && currentStep === 'skills') {
                    const hasSkills = skills.selectedSkills.length >= 3;
                    // const hasResume = !!(skills.cvFileId || skills.cvFileName);
                    canProceed = hasSkills;
                  }

                  // Social links are optional profile-strength enhancements and
                  // must not block completion of required onboarding.

                  // For CREATIVE_ARTIST: categories are required in the education step
                  if (isCreativeArtist && currentStep === 'education') {
                    const hasCategories = selectedCategoriesCount > 0 || titleCategories.length > 0;
                    console.log('🔍 [Education Validation]', {
                      selectedCategoriesCount,
                      titleCategoriesLength: titleCategories.length,
                      hasCategories,
                      titleCategories,
                    });
                    canProceed = hasCategories;
                  }

                  // Get loading text based on current step
                  const getLoadingText = () => {
                    if (currentStep === 'personal-info') return tComplete('creatingProfile');
                    if (currentStep === 'profile-images') return tComplete('uploadingImages');
                    if (currentStep === 'categories') return tComplete('savingCategories');
                    if (currentStep === 'tags') return tComplete('addingTags');
                    if (currentStep === 'skills') return tComplete('addingSkills');
                    if (currentStep === 'education') return tComplete('addingEducation');
                    if (currentStep === 'work-experience') return tComplete('savingWorkExperience');
                    if (currentStep === 'social-links') return tComplete('savingSocialLinks');
                    return tComplete('submitting');
                  };

                  // Get next button text based on user type and step
                  const getNextText = () => {
                    if (isLastStep) return tComplete('completeProfile');

                    // CLIENT user
                    if (isClientUser) {
                      if (currentStep === 'personal-info') return tComplete('continue');
                      if (currentStep === 'profile-images') return tComplete('continue');
                      if (currentStep === 'categories') return tComplete('completeProfile');
                    }

                    // CREATIVE_ARTIST user
                    if (isCreativeArtist) {
                      if (currentStep === 'personal-info') return tComplete('continue');
                      if (currentStep === 'profile-images') return tComplete('continue');
                      if (currentStep === 'categories') return tComplete('continue');
                      if (currentStep === 'skills') return tComplete('continue');
                      if (currentStep === 'education') return tComplete('continue');
                      if (currentStep === 'social-links') return tComplete('completeProfile');
                    }

                    // CREATIVE_HUB user
                    if (isCreativeHub) {
                      if (currentStep === 'personal-info') return tComplete('continue');
                      if (currentStep === 'profile-images') return tComplete('continue');
                      if (currentStep === 'categories') return tComplete('completeProfile');
                    }

                    // CREATIVE_SUPPORTER_COMPANY user
                    if (selectedProfileType === UserType.CREATIVE_SUPPORTER_COMPANY) {
                      if (currentStep === 'personal-info') return tComplete('continue');
                      if (currentStep === 'profile-images') return tComplete('continue');
                      if (currentStep === 'categories') return tComplete('completeProfile');
                    }

                    // CREATIVE_SUPPORTER (individual) user
                    if (selectedProfileType === UserType.CREATIVE_SUPPORTER) {
                      if (currentStep === 'personal-info') return tComplete('continue');
                      if (currentStep === 'profile-images') return tComplete('continue');
                    }

                    return tComplete('next');
                  };

                  // Get validation message for current step
                  const getValidationMessage = () => {
                    const hasProfileImage = !!(personalInfo.profileImageFileId || profileImageFileId);
                    const hasBannerImage = !!(personalInfo.bannerImageFileId || bannerImageFileId);

                    if (currentStep === 'personal-info') {
                      if (!isPersonalInfoValid) {
                        if (!hasProfileImage && !hasBannerImage) {
                          return `${tComplete('profileImageRequired') || 'Profile image required'} & ${tComplete('bannerImageRequired') || 'Banner image required'}`;
                        }
                        if (!hasProfileImage) return tComplete('profileImageRequired') || 'Profile image required';
                        if (!hasBannerImage) return tComplete('bannerImageRequired') || 'Banner image required';
                        return tComplete('fillRequiredFields') || 'Please fill all required fields correctly';
                      }
                    }

                    if (!isCreativeArtist || canProceed) return null;

                    if (currentStep === 'skills') {
                      const hasSkills = skills.selectedSkills.length >= 3;
                      if (!hasSkills) {
                        return 'Add at least 3 skills to continue';
                      }
                      if (!hasSkills) return tComplete('skillsRequired');
                      // if (!hasResume) return tComplete('resumeRequired');
                    }

                    if (currentStep === 'education') {
                      if (selectedCategoriesCount === 0 && titleCategories.length === 0) {
                        return tComplete('categoriesRequired');
                      }
                    }

                    return null;
                  };

                  const validationMessage = getValidationMessage();

                  return (
                    <div className="space-y-3">
                      <div className="flex justify-between gap-4">
                        {canGoBack && (
                          <button
                            onClick={handleBack}
                            disabled={isSubmitting}
                            className="border border-gray-200 text-gray-700 font-semibold px-12 py-3 rounded-full transition duration-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                          >
                            {tComplete('back') || 'Back'}
                          </button>
                        )}
                        <button
                          onClick={handleNext}
                          disabled={isSubmitting || !canProceed}
                          className="bg-[#d81440] text-white font-semibold px-12 py-3 rounded-full transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary cursor-pointer ml-auto"
                        >
                          {isSubmitting ? getLoadingText() : getNextText()}
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Profile Preview Modal */}
      <ProfilePreviewModal
        isOpen={showProfilePreview}
        onClose={() => setShowProfilePreview(false)}
        profileImageFileId={profileImageFileId}
        bannerImageFileId={bannerImageFileId}
        name={personalInfo.name || ''}
        stageName={personalInfo.stageName || undefined}
        bio={personalInfo.bio || undefined}
        companyName={personalInfo.companyName || undefined}
        companyWebsite={personalInfo.companyWebsite || undefined}
        userType={selectedProfileType || undefined}
      />
    </div>
  );
}

// Wrap with authentication HOC - requires user to be logged in
// The complete-profile page should ONLY be accessible with a valid auth token
// Users coming from signup will have the token, but if they lose it or try to access directly, redirect to login
// Helper function to get locale from path (duplicate from service, but needed here if not exported)
const getLocaleFromPath = (): string => {
  if (typeof window === 'undefined') return 'en';
  const pathname = window.location.pathname;
  const match = pathname.match(/^\/([a-z]{2})/);
  return match ? match[1] : 'en';
};

export default withAuth(CompleteProfilePage, { requireAuth: true });
