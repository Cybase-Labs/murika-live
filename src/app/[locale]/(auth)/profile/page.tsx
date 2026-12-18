'use client';
import dynamic from 'next/dynamic';
import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations, useLocale } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  getCurrentUserProfile,
  updateProfile,
  uploadFile,
  FileType,
  getProfileSkills,
  getProfileEducation,
  getFileInfo,
  deleteFile,
  getProfileCategories,
  getMyApplications,
  getProfilePortfolioItems,
  getProfileTags,
  getProfileSocialLinks,
  getProfileServices,
  getPortfolioFavorites,
  uploadResume,
  deleteResume,
  updateFormalEducation,
  deleteFormalEducation,
  addCertificate,
  updateCertificate,
  deleteCertificate,
  FormalEducationDto,
  CertificateDto,
  WorkExperienceDto,
  PortfolioItem,
  PortfolioItemType,
  getProfileInbox,
} from '@/services/profile';
import { getOwnerProfileReviews, moderateProfileReview } from '@/services/profile-reviews';
import { getProfileData, storeProfileData } from '@/services/auth';
import PortfolioSection, { PortfolioSectionRef } from '@/components/PortfolioSection';
import { getExternalUrlPreview } from '@/components/PortfolioMediaPreview';
import SocialLinksEditor from '@/components/SocialLinksEditor';
import SocialProof from '@/components/profile/SocialProof';
import { toSocialProofAccounts } from '@/utils/social-proof';
import { getPublicProfileUrl } from '@/utils/profileUrl';
import Loading from '@/components/Loading';
import ImagePlaceholder from '@/components/ImagePlaceholder';
import UploadIndicator from '@/components/UploadIndicator';
import Link from 'next/link';
import {
  fetchOpportunities,
  fetchMyCreatedOpportunities,
  fetchMyEvents,
} from '@/services/opportunity';
import VerificationBanner from '@/components/VerificationBanner';
import VerificationRequestsModal from '@/components/profile/VerificationRequestsModal';
import AddSkillsModal from '@/components/AddSkillsModal';
import AddSocialLinksModal from '@/components/AddSocialLinksModal';
import WorkExperienceStep from '@/components/WorkExperienceStep';
import ServicesSection, { ServicesSectionRef } from '@/components/ServicesSection';
import {
  Wallet,
  Briefcase,
  Bookmark,
  Edit3,
  Plus,
  Trash2,
  X,
  Loader2,
  Upload,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
} from 'lucide-react';
import { useLocaleRouter } from '@/hooks/useLocaleRouter';
import { ProfilePageSkeleton } from '@/components/common/skeleton';
import { withAuth } from '@/hoc/withAuth';
import { getStreamUrl as getStreamUrlHelper } from '@/utils/portfolioHelpers';
import FeaturedJobsTab from '@/components/profile/FeaturedJobsTab';
import ApplicationsTab from '@/components/profile/ApplicationsTab';
import PortfolioItemViewModal from '@/components/PortfolioItemViewModal';
import BannerImageCropModal from '@/components/BannerImageCropModal';
import ProfileImageCropModal from '@/components/ProfileImageCropModal';
import Modal from '@/components/ui/Modal';
import MyEventsTab from '@/components/profile/MyEventsTab';
import { getVerificationRequests } from '@/services/verification';
import { refreshActiveProfileData } from '@/lib/profile-refresh';
import MyProductsTab from '@/components/marketplace/profile/MyProductsTab';
import WorkWithMeModal from '@/components/portfolio/WorkWithMeModal';
import ProfileTabEmptyState from '@/components/profile/ProfileTabEmptyState';
import MyVideosTab from '@/components/profile/MyVideosTab';
import { CvPortfolioRadioPrompt } from '@/components/SkillsStep';
import { ApiErrorState } from '@/components/dashboard/ApiErrorState';
import { isCreativeProfileType } from '@/lib/dashboard/auth';

type TabType =
  | 'posts'
  | 'favorites'
  | 'featured-jobs'
  | 'social-media'
  | 'projects'
  | 'applications'
  | 'applicants'
  | 'my-events'
  | 'my-videos'
  | 'services'
  | 'products'
  | 'testimonials'
  | 'messages';

type ProfileTabItem = {
  id: TabType;
  label: string;
};

const PROFILE_TAB_IDS: TabType[] = [
  'posts',
  'favorites',
  'featured-jobs',
  'social-media',
  'projects',
  'applications',
  'applicants',
  'my-events',
  'my-videos',
  'services',
  'products',
  'testimonials',
  'messages',
];

function isProfileTab(value: string | null): value is TabType {
  return Boolean(value && PROFILE_TAB_IDS.includes(value as TabType));
}

function getInitialProfileTab(): TabType {
  if (typeof window === 'undefined') return 'social-media';

  const urlTab = new URLSearchParams(window.location.search).get('tab');

  return isProfileTab(urlTab) ? urlTab : 'social-media';
}

function useSmoothProfileTabTransition<T extends string>(activeTab: T) {
  const tabContentRef = useRef<HTMLDivElement | null>(null);
  const [isSettling, setIsSettling] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setIsSettling(false);
      return;
    }

    setIsSettling(true);

    const frame = window.requestAnimationFrame(() => {
      setIsSettling(false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeTab]);

  return {
    renderedTab: activeTab,
    tabContentRef,
    tabContentStyle: undefined as React.CSSProperties | undefined,
    tabContentClassName: [
      'opacity-100 transition-opacity duration-150 ease-out will-change-[opacity]',
      isSettling ? 'motion-safe:opacity-95' : '',
    ].join(' '),
    isTabTransitioning: false,
  };
}

function ProfileTabsNavigation({
  tabs,
  activeTab,
  onChange,
  jobsCount = 0,
}: {
  tabs: ProfileTabItem[];
  activeTab: TabType;
  onChange: (tab: TabType) => void;
  jobsCount?: number;
}) {
  return (
    <div className="overflow-x-auto border-b border-[#e8eaf0] [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      <div className="flex min-w-max items-center gap-7 px-1">
        {tabs.map(tab => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`relative inline-flex h-12 items-center whitespace-nowrap px-1 text-[15px] font-semibold transition-colors ${active ? 'text-[#ff174e]' : 'text-[#667085] hover:text-[#344054]'}`}
            >
              {tab.label}
              {tab.id === 'featured-jobs' && (
                <span className="ml-2 rounded-full bg-[#f0f1f3] px-2 py-0.5 text-[11px] font-semibold text-[#667085]">
                  {jobsCount}
                </span>
              )}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#ff174e]" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const ResumePdfModal = dynamic(() => import('@/components/ResumePdfModal'), {
  ssr: false,
});

interface ArtworkItem {
  id: number;
  title: string;
  description?: string;
  image: string;
  category?: string;
}

function ProfilePage() {
  // ─── ALL HOOKS MUST BE DECLARED HERE, BEFORE ANY EARLY RETURNS ───

  const [showProfileCropModal, setShowProfileCropModal] = useState(false);
  const [profileImageToCrop, setProfileImageToCrop] = useState<string | null>(
    null,
  );
  const [cvPortfolioType, setCvPortfolioType] = useState("cv");
  const [showCvPortfolioPrompt, setShowCvPortfolioPrompt] = useState(false);
  const [pendingCvFile, setPendingCvFile] = useState<File | null>(null);
  const t = useTranslations('profile');
  const locale = useLocale();
  const router = useLocaleRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabType>(getInitialProfileTab);
  const {
    renderedTab,
    tabContentRef,
    tabContentStyle,
    tabContentClassName,
    isTabTransitioning,
  } = useSmoothProfileTabTransition(activeTab);
  const [expandedCertificates, setExpandedCertificates] = useState(true);
  const [expandedEducation, setExpandedEducation] = useState(true);
  const [expandedSkills, setExpandedSkills] = useState(true);
  const [expandedSocialLinks, setExpandedSocialLinks] = useState(true);
  const [expandedWorkExperience, setExpandedWorkExperience] = useState(true);
  const [copyToast, setCopyToast] = useState(false);
  const [isUrlCopied, setIsUrlCopied] = useState(false);
  const [selectedFavoriteItemId, setSelectedFavoriteItemId] = useState<string | null>(null);
  const portfolioSectionRef = useRef<PortfolioSectionRef>(null);
  const servicesSectionRef = useRef<ServicesSectionRef>(null);
  const profileTabsSectionRef = useRef<HTMLDivElement>(null);
  const [showAddSkillsModal, setShowAddSkillsModal] = useState(false);
  const [showAddSocialLinksModal, setShowAddSocialLinksModal] = useState(false);
  const [showAddWorkExperienceModal, setShowAddWorkExperienceModal] =
    useState(false);
  const [showFormalEducationModal, setShowFormalEducationModal] =
    useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);
  const [
    showDeleteFormalEducationConfirm,
    setShowDeleteFormalEducationConfirm,
  ] = useState(false);
  const [showDeleteCertificateConfirm, setShowDeleteCertificateConfirm] =
    useState<string | null>(null);
  const [editingCertificateId, setEditingCertificateId] = useState<
    string | null
  >(null);
  const [isSavingFormalEducation, setIsSavingFormalEducation] = useState(false);
  const [isDeletingFormalEducation, setIsDeletingFormalEducation] =
    useState(false);
  const [isSavingCertificate, setIsSavingCertificate] = useState(false);
  const [deletingCertificateId, setDeletingCertificateId] = useState<
    string | null
  >(null);
  const [formalEducationForm, setFormalEducationForm] =
    useState<FormalEducationDto>({
      institution_name: "",
      degree_type: "",
      field_of_study: "",
      start_date: "",
      end_date: "",
      is_public: true,
    });
  const [certificateForm, setCertificateForm] = useState<CertificateDto>({
    certificate_name: "",
    issuing_organization: "",
    issue_date: "",
    expiry_date: "",
    credential_id: "",
    is_public: true,
  });
  const [workExperiences, setWorkExperiences] = useState<WorkExperienceDto[]>(
    [],
  );
  const [profileVisibility, setProfileVisibility] = useState<
    "PUBLIC" | "HIDDEN"
  >("PUBLIC");
  const [isUpdatingProfileVisibility, setIsUpdatingProfileVisibility] =
    useState(false);
  const [isEditingCompanyInfo, setIsEditingCompanyInfo] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState<'basic' | 'professional' | 'contact'>('basic');
  const [accountSaveError, setAccountSaveError] = useState<string | null>(null);
  const [showVerificationRequestsModal, setShowVerificationRequestsModal] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showWorkWithMeModal, setShowWorkWithMeModal] = useState(false);
  const [workWithMeInitialTab, setWorkWithMeInitialTab] = useState<'message' | 'services'>('services');
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;
  const [profileData, setProfileData] = useState({
    name: '',
    username: '',
    stageName: '',
    bio: '',
    companyName: '',
    companyWebsite: '',
    skills: [] as string[],
    cvFileName: '',
    education: {
      formalEducations: [] as any[],
      informalEducations: [] as any[],
      certificates: [] as any[],
    },
  });
  const [profileType, setProfileType] = useState<string | null>(null);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [authSnapshot, setAuthSnapshot] = useState<{
    token: string | null;
    storedProfileId: string | null;
  }>({
    token: null,
    storedProfileId: null,
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(
    null,
  );
  const [bannerImageUrl, setBannerImageUrl] = useState<string | null>(null);
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(
    null,
  );
  const [showBannerCropModal, setShowBannerCropModal] = useState(false);
  const [bannerImageToCrop, setBannerImageToCrop] = useState<string | null>(
    null,
  );
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string | null>(null);
  const [redirectingToHub, setRedirectingToHub] = useState(false);
  const [profileImageError, setProfileImageError] = useState(false);
  const [bannerImageError, setBannerImageError] = useState(false);
  const profileImageErrorRef = useRef(false);
  const bannerImageErrorRef = useRef(false);
  const [forceProfileSkeleton, setForceProfileSkeleton] = useState(false);

  // ✅ FIXED: moved here from below the early returns
  const [redirectingToCompleteProfile, setRedirectingToCompleteProfile] = useState(false);

  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') {
        void refreshActiveProfileData(queryClient);
      }
    };
    const handleVisibilityChange = () => refresh();
    const interval = window.setInterval(refresh, 30_000);

    window.addEventListener('focus', refresh);
    window.addEventListener('murika:profile-updated', refresh);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('murika:profile-updated', refresh);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [queryClient]);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);
  const [resumeFileId, setResumeFileId] = useState<string | null>(null);
  const [resumeFileInfo, setResumeFileInfo] = useState<{
    originalName: string;
    url: string;
  } | null>(null);
  const [userType, setUserType] = useState<string>('');
  const { data: workWithMeServicesResponse, isLoading: isLoadingWorkWithMeServices } = useQuery({
    queryKey: ['profileServices', profileId],
    queryFn: async () => {
      if (!profileId) return [];
      const response = await getProfileServices(profileId);
      return Array.isArray(response?.data) ? response.data : [];
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 2,
  });
  const workWithMeServices = Array.isArray(workWithMeServicesResponse)
    ? workWithMeServicesResponse
    : [];
  const [editForm, setEditForm] = useState({
    official_name: '',
    stage_name: '',
    email: '',
    short_bio: '',
    phone: '',
    location: '',
    years_active: '',
    company_name: '',
    company_website: '',
  });
  const [profileFallback, setProfileFallback] = useState<any>(null);

  const emptyWorkExperienceEntry: WorkExperienceDto = {
    job_title: "",
    company: "",
    start_date: "",
    end_date: "",
    description: "",
  };

  const extractFileIdFromUrl = (url: string | null | undefined): string | null => {
    if (!url) return null;
    try {
      const match = url.match(/\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i);
      if (match && match[1]) {
        return match[1];
      }
      const urlParts = url.split('/');
      const lastPart = urlParts[urlParts.length - 1];
      if (lastPart && /^[a-f0-9-]{36}$/i.test(lastPart)) {
        return lastPart;
      }
    } catch (error) { }
    return null;
  };

  const getStreamUrl = getStreamUrlHelper;

  const getFavoriteExternalUrl = (item: PortfolioItem): string | undefined => {
    return (
      (item as any).external_url ||
      (item as any).external_link?.url ||
      (typeof (item as any).external_link === 'string' ? (item as any).external_link : undefined)
    );
  };

  const getFavoriteThumbnail = (item: PortfolioItem): string => {
    const externalLink = (item as any).external_link;
    const explicitCoverId =
      externalLink?.audio_cover_id ||
      item.media_files?.[0]?.audio_cover_id ||
      item.media_files?.find(mediaFile => !!mediaFile?.audio_cover_id)?.audio_cover_id;

    if (explicitCoverId) {
      const coverStreamUrl = getStreamUrl(explicitCoverId);
      if (coverStreamUrl) return coverStreamUrl;
    }

    const externalUrl = getFavoriteExternalUrl(item);

    if (
      externalUrl &&
      (item.item_type === PortfolioItemType.VIDEO_EMBED ||
        item.item_type === PortfolioItemType.EXTERNAL_LINK)
    ) {
      const preview = getExternalUrlPreview(externalUrl);
      if (preview) return preview;
    }

    if (
      item.item_type === PortfolioItemType.IMAGE &&
      item.media_files &&
      item.media_files.length > 0
    ) {
      const primaryFile = item.media_files.find(mf => mf.is_primary);
      const sorted = [...item.media_files].sort(
        (a, b) => (a.display_order ?? 999) - (b.display_order ?? 999)
      );
      const bestFile = primaryFile || sorted[0];
      if (bestFile?.file_id) {
        const streamUrl = getStreamUrl(bestFile.file_id);
        if (streamUrl) return streamUrl;
      }
    }

    return '/images/background.png';
  };

  // ─── ALL useEffects ───

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const checkAuth = () => {
      const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
      const storedProfileId =
        localStorage.getItem('profileId') || sessionStorage.getItem('profileId');

      setAuthSnapshot({ token, storedProfileId });
      setAuthChecked(true);

      if (storedProfileId && !token) {
        const personalInfo = localStorage.getItem('personalInfo');
        const userEmail = localStorage.getItem('userEmail');
        const profileType = localStorage.getItem('profileType');
        const data = personalInfo ? JSON.parse(personalInfo) : null;

        setProfileFallback({
          id: storedProfileId,
          official_name: data?.name || '',
          stage_name: data?.stageName || '',
          short_bio: data?.bio || '',
          email: userEmail || '',
          username: data?.username || '',
          user_type: profileType || '',
          company_name: data?.companyName || '',
          company_website: data?.companyWebsite || '',
        });
      }
    };
    checkAuth();
  }, [locale, router]);

  useEffect(() => {
    if (authChecked && !authSnapshot.token && !authSnapshot.storedProfileId) {
      router.replace(`/${locale}/signin`);
    }
  }, [authChecked, authSnapshot, locale, router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const showSkeleton = sessionStorage.getItem('showProfileSkeleton');
    if (showSkeleton === 'true') {
      setForceProfileSkeleton(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('authToken');
    if (!token) return;

    document.cookie = `authToken=${token}; path=/; max-age=86400; SameSite=Lax`;

    const savedProfileType = localStorage.getItem('profileType');
    if (savedProfileType) {
      if (savedProfileType !== profileType) {
        setProfileType(savedProfileType);
      }

      if (savedProfileType === 'creative-hub') {
        setRedirectingToHub(true);
        router.replace(`/${locale}/profile/creative-hub`);
        return;
      }
    }

    const personalInfo = localStorage.getItem('personalInfo');
    if (personalInfo) {
      const data = JSON.parse(personalInfo);
      setProfileData(prev => ({
        ...prev,
        name: data.name || '',
        username: data.username || '',
        stageName: data.stageName || '',
        bio: data.bio || '',
      }));
    }

    const profileTypeForSkills = savedProfileType || profileType;
    if (profileTypeForSkills && profileTypeForSkills !== 'client-user') {
      const skills = localStorage.getItem('skills');
      if (skills) {
        const data = JSON.parse(skills);
        setProfileData(prev => ({
          ...prev,
          skills: data.selectedSkills || [],
          cvFileName: data.cvFileName || '',
        }));
      }

      const education = localStorage.getItem('education');
      if (education) {
        const data = JSON.parse(education);
        setProfileData(prev => ({
          ...prev,
          education: {
            formalEducations: data.formalEducations || [],
            informalEducations: data.informalEducations || [],
            certificates: data.certificates || [],
          },
        }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── ALL useQuerys ───

  const {
    data: profile,
    isLoading: isLoadingProfile,
    error: profileError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      storeProfileData(response.data);
      return response.data;
    },
    enabled: !!authSnapshot.token,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: true,
    refetchOnReconnect: false,
  });

  const resolvedProfile = profile || profileFallback;

  useEffect(() => {
    if (!forceProfileSkeleton) return;
    if (!isLoadingProfile) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('showProfileSkeleton');
      }
      setForceProfileSkeleton(false);
    }
  }, [forceProfileSkeleton, isLoadingProfile]);

  useEffect(() => {
    if (!profileError) return;

    const error = profileError as any;
    const statusCode = error?.response?.status || error?.statusCode;
    const message = error?.response?.data?.message || error?.message || '';

    if (typeof window === 'undefined') return;

    const storedProfileId =
      localStorage.getItem('profileId') || sessionStorage.getItem('profileId');

    if (statusCode === 404 || message.toLowerCase().includes('profile not found')) {
      if (!storedProfileId) {
        router.replace(`/${locale}/complete-profile`);
      }
      return;
    }

    if (statusCode === 401 || message.toLowerCase().includes('unauthorized')) return;
  }, [profileError, locale, router]);

  useEffect(() => {
    if (resolvedProfile && resolvedProfile.user_type === 'CREATIVE_HUB') {
      setRedirectingToHub(true);
      router.replace(`/${locale}/profile/creative-hub`);
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedProfile, locale]);

  useEffect(() => {
    if (resolvedProfile && resolvedProfile.user_type !== 'CREATIVE_HUB') {
      setProfileId(resolvedProfile.id);
      setUserType(resolvedProfile.user_type || '');

      if (resolvedProfile.user_type === 'CLIENT' && activeTab === 'posts') {
        setActiveTab('featured-jobs');
      }

      setProfileData(prev => ({
        ...prev,
        name: resolvedProfile.official_name || prev.name,
        username: resolvedProfile.username || prev.username,
        stageName: resolvedProfile.stage_name || prev.stageName,
        bio: resolvedProfile.short_bio || prev.bio,
        companyName: resolvedProfile.company_name || (prev as any).companyName || '',
        companyWebsite: resolvedProfile.company_website || (prev as any).companyWebsite || '',
      }));

      // Do not overwrite fields while the account modal is open.
      // React Query/profile refreshes can otherwise reset a controlled input after
      // every keystroke, which makes the field appear to accept one character only.
      if (!showAccountModal) {
        setEditForm({
          official_name: resolvedProfile.official_name || '',
          stage_name: resolvedProfile.stage_name || '',
          email: resolvedProfile.email || '',
          short_bio: resolvedProfile.short_bio || '',
          phone: resolvedProfile.phone || '',
          location: resolvedProfile.location || '',
          years_active:
            resolvedProfile.years_active != null ? String(resolvedProfile.years_active) : '',
          company_name: resolvedProfile.company_name || '',
          company_website: resolvedProfile.company_website || '',
        });
      }

      if (resolvedProfile.user_type) {
        const mappedType = resolvedProfile.user_type.toLowerCase().replace('_', '-');
        setProfileType(mappedType);
      }
      setProfileVisibility((resolvedProfile as any).visibility === 'HIDDEN' ? 'HIDDEN' : 'PUBLIC');

      if (resolvedProfile.profile_image_file_id) {
        setProfileImageFileId(resolvedProfile.profile_image_file_id);
        setProfileImageUrl(getStreamUrl(resolvedProfile.profile_image_file_id));
        setProfileImageError(false);
        profileImageErrorRef.current = false;
      } else if (resolvedProfile.profile_image_url) {
        const profileFileId = extractFileIdFromUrl(resolvedProfile.profile_image_url);
        if (profileFileId) {
          setProfileImageFileId(profileFileId);
          setProfileImageUrl(getStreamUrl(profileFileId));
          setProfileImageError(false);
          profileImageErrorRef.current = false;
        } else {
          setProfileImageUrl(resolvedProfile.profile_image_url);
          setProfileImageError(false);
          profileImageErrorRef.current = false;
        }
      } else {
        setProfileImageUrl(null);
        setProfileImageFileId(null);
        setProfileImageError(false);
        profileImageErrorRef.current = false;
      }

      if (resolvedProfile.banner_image_file_id) {
        setBannerImageFileId(resolvedProfile.banner_image_file_id);
        setBannerImageUrl(getStreamUrl(resolvedProfile.banner_image_file_id));
        setBannerImageError(false);
        bannerImageErrorRef.current = false;
      } else if (resolvedProfile.banner_image_url) {
        const bannerFileId = extractFileIdFromUrl(resolvedProfile.banner_image_url);
        if (bannerFileId) {
          setBannerImageFileId(bannerFileId);
          setBannerImageUrl(getStreamUrl(bannerFileId));
          setBannerImageError(false);
          bannerImageErrorRef.current = false;
        } else {
          setBannerImageUrl(resolvedProfile.banner_image_url);
          setBannerImageError(false);
          bannerImageErrorRef.current = false;
        }
      } else {
        setBannerImageUrl(null);
        setBannerImageFileId(null);
        setBannerImageError(false);
        bannerImageErrorRef.current = false;
      }

      if (
        (resolvedProfile.user_type === "CLIENT" ||
          resolvedProfile.user_type === "CREATIVE_ARTIST") &&
        resolvedProfile.resume_file_id
      ) {
        setResumeFileId(resolvedProfile.resume_file_id);
      }

      if (
        resolvedProfile.work_experience &&
        resolvedProfile.work_experience.length > 0
      ) {
        setWorkExperiences(resolvedProfile.work_experience);
      }
    }
  }, [resolvedProfile, activeTab, showAccountModal]);

  const { data: resumeFileInfoData } = useQuery({
    queryKey: ["resumeFileInfo", resumeFileId],
    queryFn: async () => {
      if (!resumeFileId) return null;
      const fileInfo = await getFileInfo(resumeFileId);
      return {
        originalName: fileInfo.originalName || fileInfo.filename || "Resume",
        filename: fileInfo.filename || fileInfo.originalName || null,
        url: fileInfo.url || getStreamUrl(resumeFileId),
      };
    },
    enabled: !!resumeFileId,
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (resumeFileInfoData) {
      setProfileData((prev) => ({
        ...prev,
        cvFileName: resumeFileInfoData.originalName,
      }));
    }
  }, [resumeFileInfoData]);

  const userTypeForSkills = useMemo(() => {
    return (
      resolvedProfile?.user_type === "CLIENT" ||
      resolvedProfile?.user_type === "CREATIVE_ARTIST"
    );
  }, [resolvedProfile?.user_type]);

  const { data: skillsData } = useQuery({
    queryKey: ["profileSkills", profileId],
    queryFn: async () => {
      if (!profileId) return null;
      const response = await getProfileSkills(profileId);
      return response.data;
    },
    enabled: !!profileId && userTypeForSkills,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: tagsData } = useQuery({
    queryKey: ["profileTags", profileId],
    queryFn: async () => {
      if (!profileId) return [];
      const response = await getProfileTags(profileId);
      return response.data || [];
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: ownerReferences = [] } = useQuery({
    queryKey: ['ownerProfileReferences', profileId],
    queryFn: () => getOwnerProfileReviews(profileId!),
    enabled: !!profileId,
  });

  const { data: profileInbox = [] } = useQuery({
    queryKey: ['profileInbox', profileId],
    queryFn: () => getProfileInbox(profileId!),
    enabled: !!profileId,
  });

  const { data: socialLinksData, isLoading: isSocialLinksLoading } = useQuery({
    queryKey: ["profileSocialLinks", profileId],
    queryFn: async () => {
      if (!profileId) return [];
      const response = await getProfileSocialLinks(profileId);
      return response.data || [];
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const ta = useTranslations("portfolio");

  const computedSkills =
    skillsData && skillsData.length > 0
      ? skillsData
        .map((skill: any) => {
          return skill.skill?.skill_name || skill.skill_name || "";
        })
        .filter(Boolean)
      : [];

  const { data: educationData } = useQuery({
    queryKey: ["profileEducation", profileId],
    queryFn: async () => {
      if (!profileId) return null;
      if (
        resolvedProfile?.formal_education ||
        resolvedProfile?.informal_education ||
        resolvedProfile?.certificates
      ) {
        return {
          formal_education: resolvedProfile?.formal_education || null,
          informal_education: resolvedProfile?.informal_education || [],
          certificates: resolvedProfile?.certificates || [],
        };
      }
      const response = await getProfileEducation(profileId);
      return response.data;
    },
    enabled: !!profileId && userTypeForSkills,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const computedEducation = educationData
    ? {
      formal: educationData.formal_education || null,
      informal: educationData.informal_education || [],
      certificates: educationData.certificates || [],
    }
    : { formal: null, informal: [], certificates: [] };

  const { data: categoriesData } = useQuery({
    queryKey: ["profileCategories", profileId],
    queryFn: async () => {
      if (!profileId) return null;
      const response = await getProfileCategories(profileId);
      return response.data;
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const computedPrimaryCategory = useMemo(() => {
    if (categoriesData && categoriesData.length > 0) {
      const primary = categoriesData.find((cat: any) => {
        if (cat.display_order !== undefined && cat.display_order === 0)
          return true;
        if (
          cat.category?.display_order !== undefined &&
          cat.category.display_order === 0
        )
          return true;
        return false;
      });

      if (primary) {
        const categoryName =
          primary.category_name || primary.category?.category_name || "";
        const categoryDescription =
          primary.description || primary.category?.description || "";
        if (categoryName) {
          return { name: categoryName, description: categoryDescription };
        }
      }
    }
    return null;
  }, [categoriesData]);

  const displayName =
    userType === "CLIENT" || profileType === "client-user"
      ? profileData.name ||
      editForm.official_name ||
      resolvedProfile?.official_name ||
      ""
      : profileData.stageName ||
      profileData.name ||
      editForm.stage_name ||
      editForm.official_name ||
      resolvedProfile?.stage_name ||
      resolvedProfile?.official_name ||
      "";

  const normalizedUserType = useMemo(() => {
    return String(userType || "").toUpperCase();
  }, [userType]);

  const normalizedProfileType = useMemo(() => {
    return String(profileType || "")
      .toUpperCase()
      .replace(/-/g, "_");
  }, [profileType]);

  const isCreativeArtist = useMemo(() => {
    return (
      normalizedUserType === "CREATIVE_ARTIST" ||
      normalizedProfileType === "CREATIVE_ARTIST"
    );
  }, [normalizedUserType, normalizedProfileType]);

  const isClientUser = useMemo(() => {
    return (
      normalizedUserType === "CLIENT" || normalizedProfileType === "CLIENT_USER"
    );
  }, [normalizedUserType, normalizedProfileType]);

  const isCreativeSupporter = useMemo(() => {
    return (
      normalizedUserType === "CREATIVE_SUPPORTER" ||
      normalizedUserType === "CREATIVE_SUPPORTER_COMPANY" ||
      normalizedProfileType === "CREATIVE_SUPPORTER" ||
      normalizedProfileType === "CREATIVE_SUPPORTER_COMPANY"
    );
  }, [normalizedUserType, normalizedProfileType]);

  const canHostEvents = useMemo(
    () => isCreativeProfileType(userType) || isCreativeProfileType(profileType),
    [userType, profileType],
  );

  const canPostJobs = useMemo(() => {
    return isClientUser || isCreativeSupporter;
  }, [isClientUser, isCreativeSupporter]);

  const canViewJobTabs = useMemo(() => {
    return canPostJobs || isCreativeArtist;
  }, [canPostJobs, isCreativeArtist]);

  const openWorkWithMe = (tab: 'message' | 'services') => {
    setWorkWithMeInitialTab(tab);
    setShowWorkWithMeModal(true);
  };

  const canManageCreativeContent = useMemo(() => {
    return Boolean(profileId) && (isCreativeArtist || isCreativeSupporter);
  }, [profileId, isCreativeArtist, isCreativeSupporter]);

  const { data: applicationsStatsData } = useQuery({
    queryKey: ["myApplicationsStats"],
    queryFn: async () => {
      const response = await getMyApplications(1, 1);
      return response;
    },
    enabled:
      !!profileId && (userType === "CLIENT" || userType === "CREATIVE_ARTIST"),
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: jobsStatsData } = useQuery({
    queryKey: ["myCreatedJobsStats"],
    queryFn: async () => {
      const response = await fetchMyCreatedOpportunities(1, 1);
      return response;
    },
    enabled: !!profileId && canPostJobs,
    staleTime: 1000 * 60 * 3,
    gcTime: 1000 * 60 * 10,
    refetchOnWindowFocus: true,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: totalJobsData } = useQuery({
    queryKey: ["totalJobsCount"],
    queryFn: async () => {
      const response = await fetchOpportunities({ page: 1, limit: 1 });
      return response;
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: myEvents } = useQuery({
    queryKey: ["myEvents"],
    queryFn: async () => {
      if (!profileId) return { data: [] };
      return await fetchMyEvents(1, 6);
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const {
    data: verificationRequests = [],
    isLoading: isLoadingVerificationRequests,
    error: verificationRequestsError,
  } = useQuery({
    queryKey: ["verificationRequests", profileId],
    queryFn: async () => {
      if (!profileId) return [];
      return await getVerificationRequests(profileId);
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 2,
  });

  const hasSubmittedVerificationRequest =
    Array.isArray(verificationRequests) && verificationRequests.length > 0;

  const { data: portfolioItemsData } = useQuery({
    queryKey: ["profilePortfolioItems", profileId],
    queryFn: async () => {
      if (!profileId) return { data: [] };
      return await getProfilePortfolioItems(profileId, {
        page: 1,
        limit: 1,
        is_published: true,
      });
    },
    enabled: !!profileId,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  const { data: favoritesResponse, isLoading: isLoadingFavorites } = useQuery({
    queryKey: ["portfolioFavorites"],
    queryFn: () => getPortfolioFavorites(1, 50),
    enabled: !!profileId,
    staleTime: 1000 * 60 * 2,
  });

  const favoriteItems: PortfolioItem[] = useMemo(
    () => (favoritesResponse?.data || []) as PortfolioItem[],
    [favoritesResponse],
  );

  const portfolioItemsCount =
    resolvedProfile?.portfolio_items?.length ??
    portfolioItemsData?.total ??
    portfolioItemsData?.data?.length ??
    0;
  const applicationsCount = applicationsStatsData?.total || 0;
  const jobsCount = jobsStatsData?.total || 0;
  const pageVisitors = resolvedProfile?.views_count || 0;

  const stats = {
    highlights: portfolioItemsCount,
    jobs: applicationsCount,
  };

  const performanceStats = {
    applications: applicationsCount,
    jobs: canPostJobs ? jobsCount : 0,
    totalJobs: totalJobsData?.total || 0,
    visitors: pageVisitors,
    highlights: portfolioItemsCount,
  };

  const selectedFavoriteItem = useMemo(
    () => favoriteItems.find((item) => item.id === selectedFavoriteItemId),
    [favoriteItems, selectedFavoriteItemId],
  );

  const profileTabs = useMemo(() => {
    const tabs: { id: TabType; label: string }[] = [];

    if (isCreativeArtist || canManageCreativeContent) {
      tabs.push({ id: "posts", label: "Projects" });
      tabs.push({ id: "services", label: "Services" });
    }

    tabs.push({ id: "favorites", label: "Favorites" });

    if (canViewJobTabs) {
      tabs.push({ id: "featured-jobs", label: "Featured Jobs" });
    }

    if (!canPostJobs) {
      tabs.push({ id: "applications", label: "Applications" });
    }

    tabs.push({ id: "my-events", label: "My Events" });
    tabs.push({ id: "my-videos", label: "My Videos" });
    tabs.push({ id: "products", label: "Products" });

    return tabs;
  }, [isCreativeArtist, canManageCreativeContent, canViewJobTabs, canPostJobs]);

  const availableTabIds = useMemo(
    () => new Set<TabType>(profileTabs.map((tab) => tab.id)),
    [profileTabs],
  );

  const defaultAvailableTab = useMemo<TabType>(() => {
    if (availableTabIds.has("posts")) return "posts";
    if (availableTabIds.has("featured-jobs")) return "featured-jobs";
    return profileTabs[0]?.id || "favorites";
  }, [availableTabIds, profileTabs]);

  const updateTabUrl = useCallback(
    (tab: TabType, mode: "push" | "replace" = "push") => {
      if (typeof window === "undefined") return;

      const params = new URLSearchParams(window.location.search);
      params.set("tab", tab);

      const nextQuery = params.toString();
      const nextUrl = `${pathname}${nextQuery ? `?${nextQuery}` : ""}`;
      const currentUrl = `${window.location.pathname}${window.location.search}`;

      if (nextUrl === currentUrl) return;

      if (mode === "replace") {
        window.history.replaceState(null, "", nextUrl);
        return;
      }

      window.history.pushState(null, "", nextUrl);
    },
    [pathname],
  );

  const handleProfileTabChange = useCallback(
    (tab: TabType, shouldScroll = false) => {
      if (!availableTabIds.has(tab)) return;
      if (tab === activeTab) return;

      setActiveTab(tab);
      updateTabUrl(tab);

      if (shouldScroll) {
        window.setTimeout(() => {
          profileTabsSectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }, 80);
      }
    },
    [activeTab, availableTabIds, updateTabUrl],
  );

  const openProfileTabFromCard = useCallback(
    (tab: TabType) => {
      handleProfileTabChange(tab, true);
    },
    [handleProfileTabChange],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const params = new URLSearchParams(window.location.search);
    const tabFromUrl = params.get('tab');
    const requestedTab = isProfileTab(tabFromUrl) ? tabFromUrl : null;

    if (requestedTab && availableTabIds.has(requestedTab)) {
      if (activeTab !== requestedTab) {
        setActiveTab(requestedTab);
      }

      return;
    }

    if (!availableTabIds.has(activeTab)) {
      setActiveTab(defaultAvailableTab);
      updateTabUrl(defaultAvailableTab, 'replace');
      return;
    }

    if (!requestedTab) {
      updateTabUrl(activeTab, 'replace');
    }
  }, [
    availableTabIds,
    activeTab,
    defaultAvailableTab,
    updateTabUrl,
  ]);

  const formalEducation =
    computedEducation.formal || profileData.education.formalEducations[0];

  const informalEducation =
    computedEducation.informal[0] ||
    profileData.education.informalEducations[0];

  const certificates =
    computedEducation.certificates.length > 0
      ? computedEducation.certificates
      : profileData.education.certificates || [];

  const firstCertificate = certificates[0];

  // ✅ FIXED: this useEffect was previously below early returns — now safe here
  useEffect(() => {
    if (!resolvedProfile && authChecked && !authSnapshot.storedProfileId) {
      setRedirectingToCompleteProfile(true);
      router.replace(`/${locale}/complete-profile`);
    }
  }, [resolvedProfile, authChecked, authSnapshot, locale, router]);

  // ─── EARLY RETURNS — safe because all hooks are declared above ───

  if (forceProfileSkeleton && (isLoadingProfile || !profile)) {
    return <ProfilePageSkeleton />;
  }

  if (isLoadingProfile) {
    return <ProfilePageSkeleton />;
  }

  const profileToDisplay = resolvedProfile;

  if (!profileToDisplay) {
    if (!authChecked) {
      return <ProfilePageSkeleton />;
    }
    if (redirectingToCompleteProfile) {
      return null;
    }
    if (profileError) {
      return (
        <div className="min-h-screen bg-gray-100 px-4 py-12 md:px-8">
          <div className="mx-auto mt-16 max-w-3xl">
            <ApiErrorState
              error={profileError}
              resource="your profile"
              onRetry={() => void refetchProfile()}
              retrying={isLoadingProfile}
            />
          </div>
        </div>
      );
    }
    return <ProfilePageSkeleton />;
  }

  if (profileError) {
    const error = profileError as any;
    const statusCode = error?.response?.status || error?.statusCode;
    const message = error?.response?.data?.message || error?.message || "";

    if (
      statusCode === 404 ||
      statusCode === 401 ||
      message.toLowerCase().includes("profile not found") ||
      message.toLowerCase().includes("unauthorized")
    ) {

      return (
        <div className="min-h-screen bg-gray-100">
          <Loading
            message={
              statusCode === 404
                ? t("redirectingToCompleteProfile") ||
                "Redirecting to complete profile..."
                : t("redirectingToLogin") || "Logging you out..."
            }
          />
        </div>
      );
    }
  }

  // ─── EVENT HANDLERS ───

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    if (!profileId) {
      alert("Please wait for profile to load, or complete your profile first.");
      return;
    }
    const file = e.target.files[0];
    const imageUrl = URL.createObjectURL(file);
    setProfileImageToCrop(imageUrl);
    setShowProfileCropModal(true);
    if (e.target) e.target.value = "";
  };

  const handleProfileCropComplete = async (croppedFile: File) => {
    if (!profileId) return;
    setIsUploading(true);
    setShowProfileCropModal(false);
    try {
      const fileUploadResponse = await uploadFile(
        croppedFile,
        FileType.PROFILE_IMAGE,
        "Profile image",
      );
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
      if (!fileId)
        throw new Error(
          "Invalid file upload response. Could not find file ID.",
        );
      const imageUrl = getStreamUrl(fileId);
      await updateProfile(profileId, {
        profile_image_url: imageUrl || undefined,
        profile_image_file_id: fileId,
      });
      setProfileImageUrl(imageUrl || null);
      setProfileImageFileId(fileId);
      await queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      await queryClient.invalidateQueries({
        queryKey: ["profileSkills", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileCategories", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileTags", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileSocialLinks", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileCompleteness"],
      });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        t("failedToUploadProfileImage"),
      );
    } finally {
      setIsUploading(false);
      if (profileImageToCrop) {
        URL.revokeObjectURL(profileImageToCrop);
        setProfileImageToCrop(null);
      }
    }
  };

  const handleBannerImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    if (!profileId) {
      alert("Please wait for profile to load, or complete your profile first.");
      return;
    }
    const file = e.target.files[0];
    const imageUrl = URL.createObjectURL(file);
    setBannerImageToCrop(imageUrl);
    setShowBannerCropModal(true);
    if (e.target) e.target.value = "";
  };

  const handleBannerCropComplete = async (croppedFile: File) => {
    if (!profileId) return;
    setIsUploadingBanner(true);
    setShowBannerCropModal(false);
    try {
      const fileUploadResponse = await uploadFile(
        croppedFile,
        FileType.BANNER_IMAGE,
        "Banner image",
      );
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;
      if (!fileId)
        throw new Error(
          "Invalid file upload response. Could not find file ID.",
        );
      const imageUrl = getStreamUrl(fileId);
      await updateProfile(profileId, {
        banner_image_url: imageUrl || undefined,
        banner_image_file_id: fileId,
      });
      setBannerImageUrl(imageUrl || null);
      setBannerImageFileId(fileId);
      await queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      await queryClient.invalidateQueries({
        queryKey: ["profileSkills", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileCategories", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileTags", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileSocialLinks", profileId],
      });
      await queryClient.invalidateQueries({
        queryKey: ["profileCompleteness"],
      });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        t("failedToUploadBannerImage"),
      );
    } finally {
      setIsUploadingBanner(false);
      if (bannerImageToCrop) {
        URL.revokeObjectURL(bannerImageToCrop);
        setBannerImageToCrop(null);
      }
      if (bannerPreviewUrl) {
        URL.revokeObjectURL(bannerPreviewUrl);
        setBannerPreviewUrl(null);
      }
    }
  };

  const handleBannerCropClose = () => {
    setShowBannerCropModal(false);
    if (bannerImageToCrop) {
      URL.revokeObjectURL(bannerImageToCrop);
      setBannerImageToCrop(null);
    }
    if (bannerPreviewUrl) {
      URL.revokeObjectURL(bannerPreviewUrl);
      setBannerPreviewUrl(null);
    }
  };

  const handleProfileUpdate = async () => {
    if (!profileId) return;
    try {
      setIsUploading(true);
      await updateProfile(profileId, {
        official_name: editForm.official_name,
        ...(userType !== "CLIENT" && profileType !== "client-user"
          ? { stage_name: editForm.stage_name }
          : {}),
        short_bio: editForm.short_bio,
        phone: editForm.phone,
        location: editForm.location,
        banner_image_url: bannerImageUrl || undefined,
      });
      setProfileData((prev) => ({
        ...prev,
        name: editForm.official_name || prev.name,
        ...(userType !== "CLIENT" && profileType !== "client-user"
          ? { stageName: editForm.stage_name || prev.stageName }
          : {}),
        bio: editForm.short_bio || prev.bio,
      }));
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      queryClient.invalidateQueries({ queryKey: ["profileCompleteness"] });
    } catch (error) {
      alert(t("failedToUpdateProfile"));
    } finally {
      setIsUploading(false);
    }
  };

  const handleProfileVisibilityChange = async (
    nextVisibility: "PUBLIC" | "HIDDEN",
  ) => {
    if (!profileId || nextVisibility === profileVisibility) return;
    try {
      setIsUpdatingProfileVisibility(true);
      await updateProfile(profileId, { visibility: nextVisibility });
      setProfileVisibility(nextVisibility);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] }),
        queryClient.invalidateQueries({ queryKey: ["publicProfile"] }),
      ]);
    } catch (error: any) {
      alert(error?.response?.data?.message || t("failedToUpdateProfile"));
    } finally {
      setIsUpdatingProfileVisibility(false);
    }
  };

  const openFormalEducationModal = () => {
    const edu = computedEducation.formal || formalEducation;
    setFormalEducationForm({
      institution_name: edu?.institution_name || edu?.institution || "",
      degree_type: edu?.degree_type || "",
      field_of_study: edu?.field_of_study || "",
      start_date: edu?.start_date ? String(edu.start_date).slice(0, 10) : "",
      end_date: edu?.end_date ? String(edu.end_date).slice(0, 10) : "",
      is_public: edu?.is_public ?? true,
    });
    setShowFormalEducationModal(true);
  };

  const resetCertificateForm = () => {
    setCertificateForm({
      certificate_name: "",
      issuing_organization: "",
      issue_date: "",
      expiry_date: "",
      credential_id: "",
      is_public: true,
    });
  };

  const openCertificateModal = (certificate?: any) => {
    if (certificate?.id) {
      setEditingCertificateId(certificate.id);
      setCertificateForm({
        certificate_name:
          certificate.certificate_name || certificate.name || "",
        issuing_organization: certificate.issuing_organization || "",
        issue_date: certificate.issue_date
          ? String(certificate.issue_date).slice(0, 10)
          : "",
        expiry_date: certificate.expiry_date
          ? String(certificate.expiry_date).slice(0, 10)
          : "",
        credential_id: certificate.credential_id || "",
        is_public: certificate.is_public ?? true,
      });
    } else {
      setEditingCertificateId(null);
      resetCertificateForm();
    }
    setShowCertificateModal(true);
  };

  const handleSaveFormalEducation = async () => {
    if (!profileId) return;
    if (!formalEducationForm.institution_name?.trim()) {
      alert("Institution name is required");
      return;
    }
    try {
      setIsSavingFormalEducation(true);
      await updateFormalEducation(profileId, {
        institution_name: formalEducationForm.institution_name.trim(),
        degree_type: formalEducationForm.degree_type?.trim() || "",
        field_of_study: formalEducationForm.field_of_study?.trim() || "",
        start_date: formalEducationForm.start_date || "",
        end_date: formalEducationForm.end_date || "",
        is_public: formalEducationForm.is_public ?? true,
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["profileEducation", profileId],
        }),
        queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] }),
        queryClient.invalidateQueries({ queryKey: ["profileCompleteness"] }),
      ]);
      setShowFormalEducationModal(false);
    } catch (error: any) {
      alert(
        error?.response?.data?.message || "Failed to save formal education",
      );
    } finally {
      setIsSavingFormalEducation(false);
    }
  };

  const handleDeleteFormalEducation = async () => {
    if (!profileId) return;
    setShowDeleteFormalEducationConfirm(false);
    try {
      setIsDeletingFormalEducation(true);
      await deleteFormalEducation(profileId);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["profileEducation", profileId],
        }),
        queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] }),
        queryClient.invalidateQueries({ queryKey: ["profileCompleteness"] }),
      ]);
      setShowFormalEducationModal(false);
      setFormalEducationForm({
        institution_name: "",
        degree_type: "",
        field_of_study: "",
        start_date: "",
        end_date: "",
        is_public: true,
      });
    } catch (error: any) {
      alert(
        error?.response?.data?.message || "Failed to delete formal education",
      );
    } finally {
      setIsDeletingFormalEducation(false);
    }
  };

  const handleSaveCertificate = async () => {
    if (!profileId) return;
    if (!certificateForm.certificate_name?.trim()) {
      alert("Certificate name is required");
      return;
    }
    const payload: CertificateDto = {
      certificate_name: certificateForm.certificate_name.trim(),
      issuing_organization:
        certificateForm.issuing_organization?.trim() || undefined,
      issue_date: certificateForm.issue_date || undefined,
      expiry_date: certificateForm.expiry_date || undefined,
      credential_id: certificateForm.credential_id?.trim() || undefined,
      is_public: certificateForm.is_public ?? true,
    };
    try {
      setIsSavingCertificate(true);
      if (editingCertificateId) {
        await updateCertificate(profileId, editingCertificateId, payload);
      } else {
        await addCertificate(profileId, payload);
      }
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["profileEducation", profileId],
        }),
        queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] }),
        queryClient.invalidateQueries({ queryKey: ["profileCompleteness"] }),
      ]);
      setShowCertificateModal(false);
      setEditingCertificateId(null);
      resetCertificateForm();
    } catch (error: any) {
      alert(error?.response?.data?.message || "Failed to save certificate");
    } finally {
      setIsSavingCertificate(false);
    }
  };

  const handleDeleteCertificate = async (certificateId: string) => {
    if (!profileId || !certificateId) return;
    setShowDeleteCertificateConfirm(null);
    try {
      setDeletingCertificateId(certificateId);
      await deleteCertificate(profileId, certificateId);
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["profileEducation", profileId],
        }),
        queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] }),
        queryClient.invalidateQueries({ queryKey: ["profileCompleteness"] }),
      ]);
      if (editingCertificateId === certificateId) {
        setEditingCertificateId(null);
        resetCertificateForm();
      }
    } catch (error: any) {
      alert(error?.response?.data?.message || "Failed to delete certificate");
    } finally {
      setDeletingCertificateId(null);
    }
  };

  const openWorkExperienceModal = () => {
    const existingExperiences = (
      (resolvedProfile?.work_experience || []) as WorkExperienceDto[]
    )
      .filter((exp) => exp && (exp.job_title || exp.company || exp.start_date))
      .map((exp) => ({ ...exp }));

    setWorkExperiences(
      existingExperiences.length > 0
        ? [...existingExperiences, { ...emptyWorkExperienceEntry }]
        : [{ ...emptyWorkExperienceEntry }],
    );
    setShowAddWorkExperienceModal(true);
  };
  const renderTabManagerBar = (tab: TabType) => {
    const copy: Record<TabType, { title: string; description: string }> = {
      posts: {
        title: 'Showcase your projects',
        description: 'Share work samples that help clients understand your experience and style.',
      },
      services: {
        title: 'Manage your services',
        description: 'Describe what you offer so clients can quickly find the right service.',
      },
      testimonials: {
        title: 'Manage your testimonials',
        description: 'Review feedback from people who have worked with you.',
      },
      messages: {
        title: 'Profile messages',
        description: 'Read collaboration enquiries sent from your public profile.',
      },
      favorites: {
        title: 'Saved work',
        description: 'Keep inspiring projects and creative work together for easy access.',
      },
      'featured-jobs': {
        title: 'Manage your featured jobs',
        description: 'Publish opportunities and connect with the right creative talent.',
      },
      'social-media': {
        title: 'Manage your social media',
        description: 'Add public profile URLs and preview the latest posts shown on your profile.',
      },
      projects: {
        title: 'Manage your projects',
        description: 'Track the projects connected to your Murika activity.',
      },
      applications: {
        title: 'Your applications',
        description: 'Follow the opportunities you have applied for and their current status.',
      },
      applicants: {
        title: 'Review applicants',
        description: 'Compare candidates and manage responses to your opportunities.',
      },
      'my-events': {
        title: 'Manage your events',
        description: 'Create events and keep upcoming experiences easy to discover.',
      },
      'my-videos': {
        title: 'Manage your videos',
        description: 'Upload and organize videos available on demand.',
      },
      products: {
        title: 'Manage your products',
        description: 'Add and maintain the products shown in the Murika marketplace.',
      },
    };

    const { title, description } = copy[tab];

    return (
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-[#3B424E] md:text-base">{title}</p>

          <p className="mt-1 max-w-2xl text-xs font-medium leading-5 text-slate-500 md:text-sm">
            {description}
          </p>
        </div>

        {tab === 'featured-jobs' && profileId && canPostJobs && (
          <Link
            href={`/${locale}/post-job`}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 md:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            {t('postJobs') || 'Add Job'}
          </Link>
        )}

        {tab === 'my-events' && profileId && canHostEvents && (
          <Link
            href={`/${locale}/events/create`}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 md:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Event
          </Link>
        )}

        {tab === 'products' && profileId && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('murika-open-product-modal'))}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 md:w-auto"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </button>
        )}
      </div>
    );
  };

  const renderTabContent = (tab: TabType) => {
    if (tab === 'testimonials' && profileId) {
      return (
        <div className="space-y-4">
          {ownerReferences.length === 0 ? (
            <div className="rounded-[18px] border border-[#e5e7eb] bg-[#f8f9fc] px-5 py-5 sm:px-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h3 className="text-[#16181d]">
                    Collect references from past clients
                  </h3>
                  <p className="mt-1 text-sm leading-6 text-[#667085] sm:text-base">
                    Share your reference link. Clients and collaborators fill it in directly, and
                    you approve before it goes live.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const referenceUrl = getPublicProfileUrl(
                      profileData.username,
                      locale,
                      userType
                    );
                    if (!referenceUrl) return;
                    try {
                      await navigator.clipboard.writeText(referenceUrl);
                      setIsUrlCopied(true);
                      window.setTimeout(() => setIsUrlCopied(false), 1800);
                    } catch (error) {
                      console.error('Failed to copy reference link:', error);
                    }
                  }}
                  className="shrink-0 rounded-[14px] bg-[#f2ebff] px-5 py-3 text-sm font-semibold text-[#582898] transition hover:bg-[#e9ddff]"
                >
                  {isUrlCopied ? 'Copied' : 'Copy reference link'}
                </button>
              </div>
            </div>
          ) : (
            ownerReferences.map((review: any) => (
              <article
                key={review.id}
                className="rounded-[18px] border border-[#e8eaf0] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {review.reviewer_profile?.official_name ||
                        review.reviewer_profile?.username ||
                        t('verifiedClient')}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#667085]">
                      {review.review_text}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${review.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : review.status === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}
                  >
                    {review.status}
                  </span>
                </div>
                {review.status === 'PENDING' && (
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await moderateProfileReview(profileId, review.id, true);
                        queryClient.invalidateQueries({
                          queryKey: ['ownerProfileReferences', profileId],
                        });
                      }}
                      className="rounded-full bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                    >
                      {t('approve')}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await moderateProfileReview(profileId, review.id, false);
                        queryClient.invalidateQueries({
                          queryKey: ['ownerProfileReferences', profileId],
                        });
                      }}
                      className="rounded-full bg-gray-100 px-4 py-2 text-xs font-bold text-gray-700"
                    >
                      {t('reject')}
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      );
    }

    if (tab === 'messages' && profileId) {
      return (
        <div className="space-y-3">
          {profileInbox.length === 0 ? (
            <ProfileTabEmptyState title="No profile messages yet" description="New collaboration enquiries sent from your public profile will appear here." />
          ) : (
            profileInbox.map((message: any) => (
              <article
                key={message.id}
                className="rounded-[18px] border border-[#e8eaf0] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <strong>{message.subject || t('profileInquiry')}</strong>
                  <span className="text-xs text-[#98a2b3]">
                    {new Date(message.created_at).toLocaleDateString(locale)}
                  </span>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#667085]">
                  {message.message}
                </p>
                <span className="mt-3 inline-flex rounded-full bg-[#f4efff] px-3 py-1 text-[11px] font-semibold text-[#6231b3]">
                  {message.context_type}
                </span>
              </article>
            ))
          )}
        </div>
      );
    }

    if (
      tab === 'services' &&
      (userType === 'CREATIVE_ARTIST' || profileType === 'creative-artist') &&
      profileId
    ) {
      return (
        <div className="space-y-4">
          <div className="rounded-[18px] border border-[#f3d3dc] bg-gradient-to-r from-[#fff7fa] to-[#f8f3ff] px-5 py-5 sm:px-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-[#16181d] sm:text-xl">
                  Rates agreed per project
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#667085] sm:text-base">
                  {computedSkills.length
                    ? `Services include ${computedSkills.slice(0, 3).join(', ')}. Message for a quote.`
                    : 'Message for a quote.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWorkWithMeModal(true)}
                className="shrink-0 rounded-[14px] bg-[#f2ebff] px-5 py-3 text-sm font-semibold text-[#582898] transition hover:bg-[#e9ddff]"
              >
                {t('getQuote') || 'Get Quote'}
              </button>
            </div>
          </div>
          <ServicesSection
            ref={servicesSectionRef}
            profileId={profileId}
            displayName={displayName}
            profileImageSrc={
              (profileImageFileId
                ? getStreamUrl(profileImageFileId)
                : profileImageUrl) || "/images/profile.png"
            }
            isLoggedIn={!!authSnapshot.token}
            onRequireAuth={() => router.push(`/${locale}/signin`)}
          />
        </div>
      );
    }

    if (tab === "favorites" && profileId) {
      if (isLoadingFavorites) {
        return (
          <div className="flex items-center justify-center py-16">
            <Loading message={t("loadingFavorites") || "Loading favorites..."} />
          </div>
        );
      }

      if (favoriteItems.length === 0) {
        return (
          <ProfileTabEmptyState
            title={t("noFavorites")}
            description={t("noFavoritesDescription")}
          />
        );
      }

      return (
        <div className="grid grid-cols-1 gap-4 overflow-visible auto-rows-[220px] sm:grid-cols-2 sm:auto-rows-[260px] lg:grid-cols-3 lg:auto-rows-[300px]">
          {favoriteItems.map((item: PortfolioItem) => (
            <div
              key={item.id}
              className="group relative cursor-pointer overflow-hidden rounded-2xl bg-gray-100"
              onClick={() => setSelectedFavoriteItemId(item.id)}
            >
              <Image
                src={getFavoriteThumbnail(item)}
                alt={item.title || "Favorite item"}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
                unoptimized={true}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-4">
                <p className="line-clamp-2 text-sm font-semibold text-white">
                  {item.title || "Untitled"}
                </p>

                <span className="mt-2 inline-flex items-center rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-medium capitalize text-white/90">
                  {item.item_type.toLowerCase().replace("_", " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (tab === "featured-jobs" && canViewJobTabs) {
      return (
        <FeaturedJobsTab
          userType={userType}
          profileType={profileType || ""}
          activeTab={tab}
          computedSkills={computedSkills}
        />
      );
    }

    if (tab === "applications" && !canPostJobs) {
      return <ApplicationsTab />;
    }

    if (tab === "social-media" && profileId) {
      return (
        <div className="space-y-4">
          <SocialProof
            accounts={toSocialProofAccounts(socialLinksData || [])}
            posts={[]}
            loading={isSocialLinksLoading}
            locale={locale}
          />
          <div className="rounded-[18px] border border-[#e8eaf0] bg-white p-5">
            <SocialLinksEditor
              profileId={profileId}
              onAddClick={() => setShowAddSocialLinksModal(true)}
              isExpanded={expandedSocialLinks}
              onToggleExpand={() => setExpandedSocialLinks(!expandedSocialLinks)}
            />
          </div>
        </div>
      );
    }

    if (tab === "my-events" && profileId) {
      return <MyEventsTab profileId={profileId} locale={locale} canHostEvents={canHostEvents} />;
    }

    if (tab === "my-videos" && profileId) {
      return <MyVideosTab locale={locale} profile={profileToDisplay} />;
    }

    if (tab === "products" && profileId) {
      return <MyProductsTab locale={locale} profile={profileToDisplay} />;
    }

    if (
      (userType === "CREATIVE_ARTIST" || profileType === "creative-artist") &&
      tab === "posts" &&
      profileId
    ) {
      return (
        <PortfolioSection
          ref={portfolioSectionRef}
          profileId={profileId}
          isPublicProfile={false}
          userType={userType}
          displayName={displayName}
          profileImageFileId={profileImageFileId}
          categoryName={computedPrimaryCategory?.name}
          userName={profileData.username || ""}
        />
      );
    }

    return (
      <div className="flex flex-col items-center justify-center px-4 py-16">
        <div className="max-w-md text-center">
          <svg
            className="mx-auto mb-4 h-16 w-16 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>

          <p className="mb-2 text-lg font-semibold text-gray-900">
            {tab === "posts"
              ? t("noPortfolioItems")
              : tab === "featured-jobs"
                ? t("noFeaturedJobsYet")
                : tab === "my-videos"
                  ? "No videos yet"
                  : tab === "products"
                    ? "No products yet"
                    : t("noProjectsYet")}
          </p>

          <p className="text-sm text-gray-600">
            {tab === "posts"
              ? t("noPortfolioItemsDescription")
              : tab === "featured-jobs"
                ? t("featuredJobsWillAppear")
                : tab === "my-videos"
                  ? "Videos you upload will appear here and on videos on demand."
                  : tab === "products"
                    ? "Products you add will appear here and on the marketplace."
                    : t("projectsWillAppear")}
          </p>
        </div>
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Main Content */}
      <div className="relative shrink-0">
        <div className="mx-auto w-full md:max-w-[96rem] flex flex-col xl:flex-row gap-6 xl:gap-8 py-6 md:py-8 relative z-10">
          {/* Left Sidebar - Profile Information */}
          <aside className="w-full xl:w-[320px] 2xl:w-[360px] xl:shrink-0 h-full">
            {/* Profile Card */}
            <div className="bg-white border border-[#f6adc1] rounded-md overflow-hidden h-full flex flex-col">
              {/* Profile Picture */}
              <div
                className={`w-full h-[280px] overflow-hidden relative group ${(!profileImageFileId && !profileImageUrl) || profileImageError ? "bg-gradient-to-br from-gray-100 to-gray-200" : ""}`}
              >
                {((!profileImageFileId && !profileImageUrl) ||
                  profileImageError) && (
                    <div className="absolute inset-0 opacity-30">
                      <svg
                        width="100%"
                        height="100%"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <defs>
                          <pattern
                            id="profile-pattern"
                            x="0"
                            y="0"
                            width="40"
                            height="40"
                            patternUnits="userSpaceOnUse"
                          >
                            <circle cx="20" cy="20" r="1.5" fill="#9CA3AF" />
                          </pattern>
                        </defs>
                        <rect
                          width="100%"
                          height="100%"
                          fill="url(#profile-pattern)"
                        />
                      </svg>
                    </div>
                  )}
                {(() => {
                  if (profileImageError) return null;

                  const streamUrl = profileImageFileId
                    ? getStreamUrl(profileImageFileId)
                    : null;

                  if (streamUrl && profileImageFileId) {
                    return (
                      <Image
                        key={`profile-stream-${profileImageFileId}-${profile?.id || "default"}`}
                        src={streamUrl}
                        alt={displayName}
                        fill
                        className="object-cover object-top w-full h-full group-hover:opacity-90 transition-opacity duration-200"
                        priority
                        unoptimized={true}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          if (img && !profileImageErrorRef.current) {
                            profileImageErrorRef.current = true;
                            img.style.display = "none";
                            img.src =
                              "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
                            if (
                              !profileImageUrl ||
                              streamUrl === profileImageUrl
                            ) {
                              setProfileImageError(true);
                            } else {
                              setProfileImageError(false);
                              profileImageErrorRef.current = false;
                            }
                          }
                        }}
                        onLoad={() => {
                          setProfileImageError(false);
                          profileImageErrorRef.current = false;
                        }}
                      />
                    );
                  }

                  if (profileImageUrl) {
                    return (
                      <Image
                        key={`profile-${profileImageUrl}-${profile?.id || "default"}`}
                        src={profileImageUrl}
                        alt={displayName}
                        fill
                        className="object-cover object-top w-full h-full group-hover:opacity-90 transition-opacity duration-200"
                        priority
                        unoptimized={true}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          if (img && !profileImageErrorRef.current) {
                            profileImageErrorRef.current = true;
                            img.style.display = "none";
                            img.src =
                              "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
                            setProfileImageError(true);
                          }
                        }}
                        onLoad={() => {
                          setProfileImageError(false);
                          profileImageErrorRef.current = false;
                        }}
                      />
                    );
                  }

                  return null;
                })()}

                {((!profileImageFileId && !profileImageUrl) ||
                  profileImageError) &&
                  profileId && (
                    <label
                      htmlFor="profile-image-upload"
                      className="absolute inset-0 cursor-pointer flex items-center justify-center bg-gradient-to-br from-gray-400/30 to-gray-500/30 hover:from-gray-400/50 hover:to-gray-500/50 transition-all"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfileImageUpload}
                        className="hidden"
                        disabled={isUploading || !profileId}
                        id="profile-image-upload"
                      />
                      <div className="text-center bg-white/90 rounded-xl p-4 shadow-lg">
                        <Upload className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                        <p className="text-gray-700 font-medium text-sm">
                          {t("clickToUploadProfileImage")}
                        </p>
                      </div>
                    </label>
                  )}

                {showProfileCropModal && profileImageToCrop && (
                  <ProfileImageCropModal
                    imageSrc={profileImageToCrop}
                    onClose={() => {
                      setShowProfileCropModal(false);
                      if (profileImageToCrop) {
                        URL.revokeObjectURL(profileImageToCrop);
                        setProfileImageToCrop(null);
                      }
                    }}
                    onCropComplete={handleProfileCropComplete}
                  />
                )}

                <UploadIndicator
                  isUploading={isUploading}
                  message={t("uploadingProfileImage")}
                />

                {profileId &&
                  !isUploading &&
                  (profileImageFileId || profileImageUrl) &&
                  !profileImageError && (
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer z-10">
                      <label
                        htmlFor="profile-image-upload"
                        className="cursor-pointer z-20 relative"
                      >
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleProfileImageUpload}
                          className="hidden"
                          disabled={isUploading || !profileId}
                          id="profile-image-upload"
                        />
                        <div className="bg-white rounded-full p-3 hover:bg-gray-100 transition-colors">
                          <svg
                            className="w-6 h-6 text-gray-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                        </div>
                      </label>
                    </div>
                  )}
              </div>
              <div className="p-6 flex-1 flex flex-col overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editForm.official_name}
                      onChange={(e) =>
                        setEditForm((prev) => ({
                          ...prev,
                          official_name: e.target.value,
                          ...(userType !== "CLIENT" &&
                            profileType !== "client-user"
                            ? { stage_name: e.target.value }
                            : {}),
                        }))
                      }
                      placeholder={t("name")}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                    />
                  ) : (
                    <div>
                      {userType && (
                        <p className="text-xs text-gray-600 mt-1 font-medium">
                          {userType === "CREATIVE_ARTIST"
                            ? "Creative Artist"
                            : userType === "CREATIVE_SUPPORTER"
                              ? "Creative Supporter"
                              : userType === "CLIENT"
                                ? "Client"
                                : userType === "CREATIVE_HUB"
                                  ? "Creative Hub"
                                  : userType}
                        </p>
                      )}
                      <p className="text-[#d81440] leading-tight">
                        <Link
                          target="__blank"
                          href={`${userType === "CREATIVE_ARTIST"
                            ? `/creative/${profile?.username}`
                            : userType === "CREATIVE_SUPPORTER"
                              ? `/creative-supporter/${profile?.username}`
                              : userType === "CLIENT"
                                ? `/client/${profile?.username}`
                                : userType === "CREATIVE_HUB"
                                  ? `/hub/${profile?.username}`
                                  : `/creative/${profile?.username}`
                            } `}
                        >
                          @{profile?.username}
                        </Link>
                      </p>
                    </div>
                  )}
                  {profileId && (
                    <div className="flex gap-2">
                      {isEditing && (
                        <button
                          onClick={() => {
                            setIsEditing(false);
                            setEditForm({
                              official_name: profileData.name || "",
                              stage_name:
                                userType === "CLIENT" ||
                                  profileType === "client-user"
                                  ? ""
                                  : profileData.stageName || "",
                              email: (profileData as any).email || "",
                              short_bio: profileData.bio || "",
                              phone: "",
                              location: "",
                              years_active: "",
                              company_name:
                                (profileData as any).companyName || "",
                              company_website:
                                (profileData as any).companyWebsite || "",
                            });
                          }}
                          className="p-2 text-gray-600 hover:text-red-600 transition-colors"
                          title={t("cancel")}
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      )}
                      <button
                        onClick={() =>
                          isEditing ? handleProfileUpdate() : setIsEditing(true)
                        }
                        disabled={isUploading}
                        className="p-2 text-gray-600 hover:text-primary transition-colors"
                        title={isEditing ? t("save") : t("edit")}
                      >
                        {isUploading ? (
                          <svg
                            className="w-5 h-5 animate-spin"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                            />
                          </svg>
                        ) : isEditing ? (
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M5 13l4 4L19 7"
                            />
                          </svg>
                        ) : (
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                            />
                          </svg>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {/* Personal Information Section */}
                <div className="mb-6">
                  <div className="space-y-2 text-sm">
                    {editForm.phone && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                        <span>{editForm.phone}</span>
                      </div>
                    )}
                    {profileData.username && (
                      <div className="mt-4 p-3 bg-[#5f2dbd] rounded-2xl">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                            <svg
                              className="w-4 h-4 text-white"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                              />
                            </svg>
                          </div>
                          <p className="text-sm font-semibold text-white uppercase tracking-wide">
                            {"Public Profile URL"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-white rounded-xl p-2 border border-white/60">
                          <p className="text-sm text-[#5f2dbd] break-all flex-1 font-medium">
                            {getPublicProfileUrl(
                              profileData.username,
                              locale,
                              userType,
                            )}
                          </p>
                          <button
                            onClick={async () => {
                              const url = getPublicProfileUrl(
                                profileData.username,
                                locale,
                                userType,
                              );
                              try {
                                await navigator.clipboard.writeText(url);
                                setIsUrlCopied(true);
                                setCopyToast(true);
                                setTimeout(() => {
                                  setIsUrlCopied(false);
                                  setCopyToast(false);
                                }, 2000);
                              } catch (err) {
                                console.error("Failed to copy URL:", err);
                              }
                            }}
                            className={`p-2 rounded-lg transition-all flex-shrink-0 ${isUrlCopied ? "bg-green-100 text-green-600" : "bg-[#f3e9ff] text-[#5f2dbd] hover:bg-[#e5d4ff]"}`}
                            title={isUrlCopied ? "Copied!" : "Copy URL"}
                          >
                            {isUrlCopied ? (
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M5 13l4 4L19 7"
                                />
                              </svg>
                            ) : (
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                                />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                    {editForm.location && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>{editForm.location}</span>
                      </div>
                    )}
                    {!editForm.phone &&
                      !profileData.username &&
                      !editForm.location && (
                        <p className="text-xs text-gray-500">
                          {t("noPersonalInformation")}
                        </p>
                      )}
                  </div>
                </div>

                {profileId && (
                  <div className="mb-6 rounded-xl border border-gray-200 bg-gray-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-primary">
                        Profile Visibility
                      </p>
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${profileVisibility === "PUBLIC" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}
                      >
                        {profileVisibility}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-gray-600">
                      Hidden profiles return profile not found on public pages.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleProfileVisibilityChange("PUBLIC")}
                        disabled={isUpdatingProfileVisibility}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${profileVisibility === "PUBLIC" ? "bg-[#d81440] text-white" : "bg-white text-gray-700 border border-gray-200 hover:border-primary"}`}
                      >
                        Public
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProfileVisibilityChange("HIDDEN")}
                        disabled={isUpdatingProfileVisibility}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${profileVisibility === "HIDDEN" ? "bg-[#d81440] text-white" : "bg-white text-gray-700 border border-gray-200 hover:border-primary"}`}
                      >
                        Hidden
                      </button>
                    </div>
                  </div>
                )}

                {/* Company Information Section - For CLIENT users */}
                {(userType === "CLIENT" || profileType === "client-user") && (
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-semibold text-primary">
                        {t("companyInformation")}
                      </p>
                      {profileId && (
                        <button
                          onClick={() => setIsEditingCompanyInfo(true)}
                          className="text-xs text-primary hover:underline z-10 relative"
                        >
                          {t("add") || "Add"}
                        </button>
                      )}
                    </div>
                    <div className="space-y-2 text-sm">
                      {isEditingCompanyInfo ? (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              {t("companyName")}
                            </label>
                            <input
                              type="text"
                              value={editForm.company_name || ""}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  company_name: e.target.value,
                                }))
                              }
                              placeholder={t("enterCompanyName")}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              {t("companyWebsite")}
                            </label>
                            <input
                              type="text"
                              value={editForm.company_website || ""}
                              onChange={(e) =>
                                setEditForm((prev) => ({
                                  ...prev,
                                  company_website: e.target.value,
                                }))
                              }
                              placeholder={t("enterCompanyWebsite")}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                            />
                          </div>
                          <div className="flex gap-2 pt-2">
                            <button
                              onClick={async () => {
                                if (!profileId) return;
                                try {
                                  await updateProfile(profileId, {
                                    company_name:
                                      editForm.company_name || undefined,
                                    company_website:
                                      editForm.company_website || undefined,
                                  });
                                  setIsEditingCompanyInfo(false);
                                  setProfileData((prev) => ({
                                    ...prev,
                                    companyName: editForm.company_name || "",
                                    companyWebsite:
                                      editForm.company_website || "",
                                  }));
                                  queryClient.invalidateQueries({
                                    queryKey: ["currentUserProfile"],
                                  });
                                  queryClient.invalidateQueries({
                                    queryKey: ["profileCompleteness"],
                                  });
                                } catch (error: any) {
                                  alert(
                                    error.response?.data?.message ||
                                    t("failedToUpdateCompanyInfo"),
                                  );
                                }
                              }}
                              className="flex-1 px-3 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors text-sm font-medium"
                            >
                              {t("save") || "Save"}
                            </button>
                            <button
                              onClick={() => {
                                setIsEditingCompanyInfo(false);
                                setEditForm((prev) => ({
                                  ...prev,
                                  company_name:
                                    (profileData as any).companyName ||
                                    profile?.company_name ||
                                    "",
                                  company_website:
                                    (profileData as any).companyWebsite ||
                                    profile?.company_website ||
                                    "",
                                }));
                              }}
                              className="px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
                            >
                              {t("cancel") || "Cancel"}
                            </button>
                          </div>
                        </div>
                      ) : (
                        (() => {
                          const companyName =
                            (profileData as any).companyName ||
                            editForm.company_name ||
                            profile?.company_name ||
                            "";
                          const companyWebsite =
                            (profileData as any).companyWebsite ||
                            editForm.company_website ||
                            profile?.company_website ||
                            "";
                          if (!companyName && !companyWebsite) {
                            return (
                              <p className="text-xs text-gray-500">
                                {t("noCompanyInformation")}
                              </p>
                            );
                          }
                          return (
                            <>
                              {companyName && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <svg
                                    className="w-4 h-4 flex-shrink-0"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                    />
                                  </svg>
                                  <span className="break-words">
                                    {companyName}
                                  </span>
                                </div>
                              )}
                              {companyWebsite && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <svg
                                    className="w-4 h-4 flex-shrink-0"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"
                                    />
                                  </svg>
                                  <a
                                    href={
                                      companyWebsite.startsWith("http")
                                        ? companyWebsite
                                        : `https://${companyWebsite}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary hover:underline break-words"
                                  >
                                    {companyWebsite}
                                  </a>
                                </div>
                              )}
                            </>
                          );
                        })()
                      )}
                    </div>
                  </div>
                )}

                {/* Skills/Interests Section */}
                <div className="mb-6 relative z-0">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-primary">
                        {userType === "CLIENT" || profileType === "client-user"
                          ? t("interests")
                          : t("skills")}
                      </p>
                    </div>
                    <div className="flext justify-end">
                      <button
                        onClick={() => setShowAddSkillsModal(true)}
                        className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-[#d81440] hover:text-[#b80930]"
                        title={t("add") || "Add Skills"}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setExpandedSkills(!expandedSkills)}
                        className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                        title={expandedSkills ? "Collapse" : "Expand"}
                      >
                        {expandedSkills ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  {expandedSkills && (
                    <div className="flex flex-wrap gap-2 relative z-0">
                      {computedSkills.length > 0 ||
                        profileData.skills.length > 0 ? (
                        (computedSkills.length > 0
                          ? computedSkills
                          : profileData.skills
                        ).map((skill, index) => (
                          <span
                            key={`${skill}-${index}`}
                            className={`px-3 py-1 rounded-full text-xs font-semibold text-white ${index % 4 === 0 ? "bg-[#ff9f1a]" : index % 4 === 1 ? "bg-[#8dc63f]" : index % 4 === 2 ? "bg-[#f71849]" : "bg-[#5f2dbd]"}`}
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">
                          {userType === "CLIENT" ||
                            profileType === "client-user"
                            ? t("noInterests")
                            : t("noSkills")}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Education Section */}
                {(userType === "CREATIVE_ARTIST" ||
                  profileType === "creative-artist") && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-sm font-semibold text-primary">
                          {t("education")}
                        </p>
                        <div className="ml-auto">
                          <button
                            onClick={openFormalEducationModal}
                            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-[#d81440] hover:text-[#b80930]"
                            title={
                              computedEducation.formal || formalEducation
                                ? t("edit") || "Edit"
                                : t("add") || "Add"
                            }
                          >
                            {computedEducation.formal || formalEducation ? (
                              <Edit3 className="w-4 h-4" />
                            ) : (
                              <Plus className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            onClick={() =>
                              setExpandedEducation(!expandedEducation)
                            }
                            className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                          >
                            {expandedEducation ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {expandedEducation &&
                        (() => {
                          const edu = computedEducation.formal || formalEducation;
                          if (!edu)
                            return (
                              <p className="text-sm text-gray-500">
                                {t("noFormalEducation")}
                              </p>
                            );
                          return (
                            <div className="space-y-2">
                              <div className="text-sm text-gray-600">
                                <p className="font-medium text-gray-900">
                                  {edu.institution_name ||
                                    edu.institution ||
                                    "No institution"}
                                </p>
                              </div>
                              <div className="space-y-1 text-xs text-gray-500 pl-2">
                                {edu.degree_type && (
                                  <p>
                                    <span className="font-medium">Degree:</span>{" "}
                                    {edu.degree_type}
                                  </p>
                                )}
                                {edu.field_of_study && (
                                  <p>
                                    <span className="font-medium">Field:</span>{" "}
                                    {edu.field_of_study}
                                  </p>
                                )}
                                {edu.start_date && (
                                  <p>
                                    <span className="font-medium">Start:</span>{" "}
                                    {(() => {
                                      try {
                                        return new Date(
                                          edu.start_date,
                                        ).getFullYear();
                                      } catch {
                                        return "N/A";
                                      }
                                    })()}
                                  </p>
                                )}
                                {edu.end_date && (
                                  <p>
                                    <span className="font-medium">End:</span>{" "}
                                    {(() => {
                                      try {
                                        return new Date(
                                          edu.end_date,
                                        ).toLocaleDateString("en-US", {
                                          month: "short",
                                          year: "numeric",
                                        });
                                      } catch {
                                        return "N/A";
                                      }
                                    })()}
                                  </p>
                                )}
                              </div>
                            </div>
                          );
                        })()}
                    </div>
                  )}

                {/* Certificates Section */}
                {(userType === "CREATIVE_ARTIST" ||
                  profileType === "creative-artist") && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-sm font-semibold text-primary">
                          Certificates
                        </p>
                        <div className="ml-auto">
                          <button
                            onClick={() => openCertificateModal()}
                            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-[#d81440] hover:text-[#b80930]"
                            title={t("add") || "Add Certificate"}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              setExpandedCertificates(!expandedCertificates)
                            }
                            className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                          >
                            {expandedCertificates ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {expandedCertificates && (
                        <>
                          {certificates.length > 0 ? (
                            <div className="space-y-3">
                              {certificates.map((certificate: any) => (
                                <div
                                  key={
                                    certificate.id || certificate.certificate_name
                                  }
                                  className="rounded-lg border border-gray-200 p-3"
                                >
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-gray-900 truncate">
                                        {certificate.certificate_name ||
                                          certificate.name ||
                                          "Certificate"}
                                      </p>
                                      {certificate.issuing_organization && (
                                        <p className="text-xs text-gray-600 mt-0.5">
                                          {certificate.issuing_organization}
                                        </p>
                                      )}
                                      {certificate.issue_date && (
                                        <p className="text-xs text-gray-500 mt-1">
                                          {new Date(
                                            certificate.issue_date,
                                          ).toLocaleDateString("en-US", {
                                            month: "short",
                                            year: "numeric",
                                          })}
                                          {certificate.expiry_date
                                            ? ` - ${new Date(certificate.expiry_date).toLocaleDateString("en-US", { month: "short", year: "numeric" })}`
                                            : ""}
                                        </p>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          openCertificateModal(certificate)
                                        }
                                        className="p-1.5 rounded-lg hover:bg-blue-50 transition-colors text-gray-600 hover:text-blue-600"
                                        title={t("edit") || "Edit"}
                                      >
                                        <Edit3 className="w-4 h-4" />
                                      </button>
                                      {certificate.id && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setShowDeleteCertificateConfirm(
                                              certificate.id,
                                            )
                                          }
                                          className="p-1.5 rounded-lg hover:bg-red-50 transition-colors text-gray-600 hover:text-red-600"
                                          disabled={
                                            deletingCertificateId ===
                                            certificate.id
                                          }
                                          title={t("delete") || "Delete"}
                                        >
                                          {deletingCertificateId ===
                                            certificate.id ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                          ) : (
                                            <Trash2 className="w-4 h-4" />
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">
                              {t("noCertificates")}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}

                {/* Work Experience Section */}
                {(userType === "CREATIVE_ARTIST" ||
                  profileType === "creative-artist") && (
                    <div className="mb-6">
                      <div className="flex items-center gap-2 mb-2">
                        <p className="text-sm font-semibold text-[#d81440]">
                          {t("workExperience") || "Work Experience"}
                        </p>
                        <div className="ml-auto">
                          <button
                            onClick={openWorkExperienceModal}
                            className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors text-[#d81440] hover:text-[#b80930]"
                            title={t("add") || "Add Work Experience"}
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() =>
                              setExpandedWorkExperience(!expandedWorkExperience)
                            }
                            className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                          >
                            {expandedWorkExperience ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {expandedWorkExperience && (
                        <>
                          {resolvedProfile?.work_experience &&
                            resolvedProfile.work_experience.length > 0 ? (
                            <div className="space-y-2.5">
                              {resolvedProfile.work_experience.map(
                                (
                                  exp: WorkExperienceDto & { id?: string },
                                  index: number,
                                ) => (
                                  <div
                                    key={exp.id || index}
                                    className="text-sm px-3.5 py-3 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg border border-gray-200 hover:border-[#d81440]/30 hover:shadow-md transition-all"
                                  >
                                    <p className="font-semibold text-gray-900">
                                      {exp.job_title}
                                    </p>
                                    <p className="text-gray-700 text-sm mt-1">
                                      {exp.company}
                                    </p>
                                    <p className="text-gray-500 text-xs mt-1.5">
                                      {(() => {
                                        try {
                                          const startDate = new Date(
                                            exp.start_date,
                                          );
                                          const endDate = exp.end_date
                                            ? new Date(exp.end_date)
                                            : null;
                                          if (isNaN(startDate.getTime()))
                                            return (
                                              exp.start_date +
                                              (exp.end_date
                                                ? ` - ${exp.end_date}`
                                                : " - Present")
                                            );
                                          if (endDate && isNaN(endDate.getTime()))
                                            return (
                                              startDate.toLocaleDateString(
                                                "en-US",
                                                {
                                                  month: "short",
                                                  year: "numeric",
                                                },
                                              ) +
                                              (exp.end_date
                                                ? ` - ${exp.end_date}`
                                                : " - Present")
                                            );
                                          const startStr =
                                            startDate.toLocaleDateString(
                                              "en-US",
                                              { month: "short", year: "numeric" },
                                            );
                                          const endStr = endDate
                                            ? endDate.toLocaleDateString(
                                              "en-US",
                                              {
                                                month: "short",
                                                year: "numeric",
                                              },
                                            )
                                            : "Present";
                                          return `${startStr} - ${endStr}`;
                                        } catch {
                                          return (
                                            exp.start_date +
                                            (exp.end_date
                                              ? ` - ${exp.end_date}`
                                              : " - Present")
                                          );
                                        }
                                      })()}
                                    </p>
                                    {exp.description && (
                                      <p className="text-xs text-gray-600 mt-2 line-clamp-2">
                                        {exp.description}
                                      </p>
                                    )}
                                  </div>
                                ),
                              )}
                            </div>
                          ) : (
                            <p className="text-sm text-gray-500">
                              {t("noWorkExperience") ||
                                "No work experience added yet"}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  )}

                {/* Socials Section */}
                {profileId && (
                  <SocialLinksEditor
                    profileId={profileId}
                    onAddClick={() => setShowAddSocialLinksModal(true)}
                    isExpanded={expandedSocialLinks}
                    onToggleExpand={() =>
                      setExpandedSocialLinks(!expandedSocialLinks)
                    }
                  />
                )}

                {/* CV Section */}
                {(userType === "CREATIVE_ARTIST" ||
                  profileType === "creative-artist") && (
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-semibold text-[#d81440] uppercase">
                          {resolvedProfile?.resume_is_portfolio === true
                            ? "Portfolio"
                            : "CV"}
                        </p>
                        <>
                          <button
                            type="button"
                            className={`cursor-pointer text-xs text-[#d81440] hover:text-primary font-medium ${isUploadingResume ? "opacity-50 pointer-events-none" : ""}`}
                            onClick={() => {
                              setShowCvPortfolioPrompt(true);
                              setPendingCvFile(null);
                            }}
                            disabled={isUploadingResume}
                          >
                            {isUploadingResume ? "Uploading..." : t("reupload")}
                          </button>
                          {showCvPortfolioPrompt && (
                            <Modal
                              isOpen={showCvPortfolioPrompt}
                              onClose={() => setShowCvPortfolioPrompt(false)}
                              title="Select Document Type"
                            >
                              <div className="p-4 space-y-4">
                                <CvPortfolioRadioPrompt
                                  value={cvPortfolioType}
                                  setValue={setCvPortfolioType}
                                  isUploading={isUploadingResume}
                                />
                                <input
                                  type="file"
                                  accept=".pdf,.doc,.docx"
                                  disabled={isUploadingResume}
                                  onChange={(e) => {
                                    if (!e.target.files || !e.target.files[0])
                                      return;
                                    setPendingCvFile(e.target.files[0]);
                                  }}
                                  className="block w-full border border-gray-300 rounded px-3 py-2 text-sm"
                                />
                                {pendingCvFile && (
                                  <div className="text-xs text-gray-600">
                                    Selected: {pendingCvFile.name}
                                  </div>
                                )}
                                <div className="flex justify-end gap-2 mt-4">
                                  <button
                                    onClick={() =>
                                      setShowCvPortfolioPrompt(false)
                                    }
                                    className="px-4 py-2 bg-gray-200 rounded"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!pendingCvFile || !profileId) return;
                                      setIsUploadingResume(true);
                                      try {
                                        if (resumeFileId) {
                                          try {
                                            await deleteResume(profileId);
                                          } catch (err) {
                                            console.warn(
                                              "Failed to delete old resume:",
                                              err,
                                            );
                                          }
                                        }
                                        const uploadResponse = await uploadFile(
                                          pendingCvFile,
                                          FileType.RESUME,
                                          cvPortfolioType === "portfolio"
                                            ? "Portfolio"
                                            : "Resume",
                                        );
                                        const newFileId =
                                          uploadResponse.id ||
                                          uploadResponse.data?.id;
                                        if (newFileId) {
                                          try {
                                            await uploadResume(
                                              profileId,
                                              newFileId,
                                              cvPortfolioType === "portfolio",
                                            );
                                          } catch {
                                            await uploadResume(
                                              profileId,
                                              newFileId,
                                            );
                                            localStorage.setItem(
                                              "isPortfolio",
                                              JSON.stringify(
                                                cvPortfolioType === "portfolio",
                                              ),
                                            );
                                          }
                                          setResumeFileId(newFileId);
                                          queryClient.invalidateQueries({
                                            queryKey: [
                                              "resumeFileInfo",
                                              newFileId,
                                            ],
                                          });
                                          queryClient.invalidateQueries({
                                            queryKey: ["currentUserProfile"],
                                          });
                                          queryClient.invalidateQueries({
                                            queryKey: ["profileCompleteness"],
                                          });
                                        }
                                        setShowCvPortfolioPrompt(false);
                                      } catch (error: any) {
                                        alert(
                                          error.response?.data?.message ||
                                          "Failed to upload CV. Please try again.",
                                        );
                                      } finally {
                                        setIsUploadingResume(false);
                                        setPendingCvFile(null);
                                      }
                                    }}
                                    className="px-4 py-2 bg-primary text-white rounded"
                                    disabled={isUploadingResume || !pendingCvFile}
                                  >
                                    {isUploadingResume
                                      ? "Uploading..."
                                      : "Upload"}
                                  </button>
                                </div>
                              </div>
                            </Modal>
                          )}
                        </>
                      </div>
                      {resumeFileInfoData || profileData.cvFileName ? (
                        <button
                          type="button"
                          className="bg-[#ffd319] rounded-xl p-4 flex items-center gap-4 hover:bg-[#f7c800] transition-colors cursor-pointer w-full"
                          onClick={() => setShowResumeModal(true)}
                        >
                          <div className="w-12 h-12 rounded-xl bg-[#f71849] flex items-center justify-center flex-shrink-0">
                            <svg
                              className="w-6 h-6 text-white"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                              />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-[#d81440] truncate">
                              {displayName
                                ? `${displayName}'s ${resolvedProfile?.resume_is_portfolio === true ? "Portfolio" : "CV"}`
                                : resolvedProfile?.resume_is_portfolio === true
                                  ? "Portfolio"
                                  : "CV"}
                            </p>
                          </div>
                        </button>
                      ) : (
                        <>
                          <label
                            className={`bg-gray-50 rounded-lg p-4 text-center cursor-pointer hover:bg-gray-100 transition-colors block ${isUploadingResume ? "opacity-60 pointer-events-none" : ""}`}
                            htmlFor="cv-upload-input"
                          >
                            <input
                              id="cv-upload-input"
                              type="file"
                              accept=".pdf,.doc,.docx"
                              disabled={isUploadingResume}
                              onChange={(e) => {
                                if (
                                  !e.target.files ||
                                  !e.target.files[0] ||
                                  !profileId
                                )
                                  return;
                                setPendingCvFile(e.target.files[0]);
                                setShowCvPortfolioPrompt(true);
                                e.target.value = "";
                              }}
                              className="hidden"
                            />
                            {isUploadingResume ? (
                              <div className="flex items-center justify-center gap-2">
                                <svg
                                  className="w-5 h-5 animate-spin text-primary"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                >
                                  <circle
                                    className="opacity-25"
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                  ></circle>
                                  <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                  ></path>
                                </svg>
                                <p className="text-sm text-primary font-medium">
                                  Uploading CV...
                                </p>
                              </div>
                            ) : (
                              <p className="text-sm text-gray-500">
                                {t("noCvUploaded")}
                              </p>
                            )}
                          </label>
                          {showCvPortfolioPrompt && (
                            <Modal
                              isOpen={showCvPortfolioPrompt}
                              onClose={() => setShowCvPortfolioPrompt(false)}
                              title="Select Document Type"
                            >
                              <div className="p-4">
                                <CvPortfolioRadioPrompt
                                  value={cvPortfolioType}
                                  setValue={setCvPortfolioType}
                                  isUploading={isUploadingResume}
                                />
                                <div className="flex justify-end gap-2 mt-4">
                                  <button
                                    onClick={() =>
                                      setShowCvPortfolioPrompt(false)
                                    }
                                    className="px-4 py-2 bg-gray-200 rounded"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!pendingCvFile || !profileId) return;
                                      setIsUploadingResume(true);
                                      setShowCvPortfolioPrompt(false);
                                      try {
                                        const uploadResponse = await uploadFile(
                                          pendingCvFile,
                                          FileType.RESUME,
                                          cvPortfolioType === "portfolio"
                                            ? "Portfolio"
                                            : "Resume",
                                        );
                                        const newFileId =
                                          uploadResponse.id ||
                                          uploadResponse.data?.id;
                                        if (newFileId) {
                                          try {
                                            await uploadResume(
                                              profileId,
                                              newFileId,
                                              cvPortfolioType === "portfolio",
                                            );
                                          } catch {
                                            await uploadResume(
                                              profileId,
                                              newFileId,
                                            );
                                            localStorage.setItem(
                                              "isPortfolio",
                                              JSON.stringify(
                                                cvPortfolioType === "portfolio",
                                              ),
                                            );
                                          }
                                          setResumeFileId(newFileId);
                                          queryClient.invalidateQueries({
                                            queryKey: [
                                              "resumeFileInfo",
                                              newFileId,
                                            ],
                                          });
                                          queryClient.invalidateQueries({
                                            queryKey: ["currentUserProfile"],
                                          });
                                          queryClient.invalidateQueries({
                                            queryKey: ["profileCompleteness"],
                                          });
                                        }
                                      } catch (error: any) {
                                        alert(
                                          error.response?.data?.message ||
                                          t("failedToUploadCv"),
                                        );
                                      } finally {
                                        setIsUploadingResume(false);
                                        setPendingCvFile(null);
                                      }
                                    }}
                                    className="px-4 py-2 bg-primary text-white rounded"
                                    disabled={isUploadingResume}
                                  >
                                    {isUploadingResume
                                      ? "Uploading..."
                                      : "Upload"}
                                  </button>
                                </div>
                              </div>
                            </Modal>
                          )}
                        </>
                      )}
                      {showResumeModal &&
                        (resumeFileId ? (
                          <ResumePdfModal
                            isOpen={showResumeModal}
                            onClose={() => setShowResumeModal(false)}
                            pdfUrl={`${API_BASE_URL}/v1/files/stream/id/${resumeFileId}`}
                            fileName={
                              resumeFileInfoData?.originalName || "Resume"
                            }
                          />
                        ) : (
                          <Modal
                            isOpen={showResumeModal}
                            onClose={() => setShowResumeModal(false)}
                            title="Resume Not Found"
                          >
                            <div className="p-6 text-center text-red-600">
                              Resume file could not be loaded. Please try
                              re-uploading your CV/Portfolio.
                            </div>
                          </Modal>
                        ))}
                    </div>
                  )}
              </div>
            </div>
          </aside>

          {/* Right Main Content */}
          <main className="flex-1 min-w-0 rounded-lg">
            {/* Drawings Banner */}
            <div className="bg-white rounded-3xl overflow-hidden mb-4 md:mb-6 relative">
              <div className="flex flex-col md:flex-row items-stretch min-h-[200px]">
                <div className="flex-1 p-4 md:p-6 flex flex-col justify-center z-10 relative">
                  <>
                    <p className="text-2xl font-bold text-pink-600 mb-3">
                      {computedPrimaryCategory?.name
                        ? computedPrimaryCategory.name.toUpperCase()
                        : profileData.name ||
                        profileData.stageName ||
                        "Profile"}
                    </p>
                    <p className="text-sm text-gray-700 leading-relaxed mb-4">
                      {profileData.bio ||
                        editForm.short_bio ||
                        "No description available"}
                    </p>
                    {canPostJobs && (
                      <Link
                        href={`/${locale}/post-job`}
                        className="px-6 py-2 bg-[#d81440] text-white rounded-full text-sm font-semibold hover:bg-primary transition-colors w-fit inline-block"
                      >
                        {"Post Jobs"}
                      </Link>
                    )}
                  </>
                </div>
                <div
                  className={`relative w-full md:w-1/2 min-h-[200px] md:min-h-[250px] group overflow-visible`}
                >
                  {((!bannerImageFileId && !bannerImageUrl) ||
                    bannerImageError) && (
                      <div
                        className="absolute inset-0 opacity-20"
                        style={{
                          clipPath:
                            "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                        }}
                      >
                        <svg
                          width="100%"
                          height="100%"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <defs>
                            <pattern
                              id="banner-pattern"
                              x="0"
                              y="0"
                              width="60"
                              height="60"
                              patternUnits="userSpaceOnUse"
                            >
                              <circle
                                cx="30"
                                cy="30"
                                r="2"
                                fill="#EC4899"
                                opacity="0.3"
                              />
                              <circle
                                cx="10"
                                cy="10"
                                r="1.5"
                                fill="#F97316"
                                opacity="0.3"
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="1.5"
                                fill="#A855F7"
                                opacity="0.3"
                              />
                            </pattern>
                          </defs>
                          <rect
                            width="100%"
                            height="100%"
                            fill="url(#banner-pattern)"
                          />
                        </svg>
                      </div>
                    )}
                  {bannerPreviewUrl && (
                    <div
                      className="absolute top-2 right-2 z-20 bg-primary/90 text-white px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 shadow-lg"
                      style={{
                        clipPath:
                          "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                      }}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        />
                      </svg>
                      Preview
                    </div>
                  )}
                  {bannerPreviewUrl ||
                    bannerImageFileId ||
                    (bannerImageUrl && !bannerImageError)
                    ? (() => {
                      const finalSrc =
                        bannerPreviewUrl ||
                        (bannerImageFileId
                          ? getStreamUrl(bannerImageFileId)
                          : null) ||
                        bannerImageUrl;
                      if (finalSrc) {
                        return (
                          <Image
                            key={
                              bannerPreviewUrl
                                ? `banner-preview-${bannerPreviewUrl}`
                                : bannerImageFileId
                                  ? `banner-stream-${bannerImageFileId}-${profile?.id || "default"}`
                                  : `banner-url-${bannerImageUrl}-${profile?.id || "default"}`
                            }
                            src={finalSrc}
                            alt="Banner"
                            fill
                            className="object-cover object-top"
                            style={{
                              clipPath:
                                "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                            }}
                            unoptimized={true}
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              if (img && !bannerImageErrorRef.current) {
                                bannerImageErrorRef.current = true;
                                img.style.display = "none";
                                img.src =
                                  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
                                if (
                                  !bannerImageUrl ||
                                  finalSrc === bannerImageUrl
                                ) {
                                  setBannerImageError(true);
                                } else {
                                  setBannerImageError(false);
                                  bannerImageErrorRef.current = false;
                                }
                              }
                            }}
                            onLoad={() => {
                              setBannerImageError(false);
                              bannerImageErrorRef.current = false;
                            }}
                          />
                        );
                      }
                      return null;
                    })()
                    : null}
                  {isUploadingBanner && (
                    <div
                      className="absolute inset-0 bg-black bg-opacity-60 flex items-center justify-center z-30"
                      style={{
                        clipPath:
                          "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                      }}
                    >
                      <div className="text-center">
                        <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                        <p className="text-white text-sm font-medium">
                          {t("uploadingBannerImage")}
                        </p>
                        <p className="text-white text-xs mt-1">
                          {t("pleaseWait")}
                        </p>
                      </div>
                    </div>
                  )}
                  {!bannerImageFileId && !bannerImageUrl && profileId && (
                    <label
                      htmlFor="banner-image-upload"
                      className="absolute inset-0 cursor-pointer flex items-center justify-center bg-gradient-to-br from-[#ffb3c9]/40 via-pink-200/40 to-purple-200/40 hover:from-[#ff8aad]/60 hover:via-pink-300/60 hover:to-purple-300/60 backdrop-blur-sm transition-all"
                      style={{
                        clipPath:
                          "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                      }}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleBannerImageUpload}
                        className="hidden"
                        disabled={isUploadingBanner || !profileId}
                        id="banner-image-upload"
                      />
                      <div className="text-center bg-white/95 rounded-xl p-4 shadow-lg">
                        <Upload className="w-10 h-10 text-[#d81440] mx-auto mb-2" />
                        <p className="text-gray-700 font-semibold text-sm">
                          {t("clickToUploadBanner")}
                        </p>
                      </div>
                    </label>
                  )}
                  {profileId &&
                    !isUploadingBanner &&
                    (bannerImageFileId || bannerImageUrl) &&
                    !bannerImageError && (
                      <div
                        className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer z-10"
                        style={{
                          clipPath:
                            "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
                        }}
                      >
                        <label
                          htmlFor="banner-image-upload"
                          className="cursor-pointer z-20 relative"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleBannerImageUpload}
                            className="hidden"
                            disabled={isUploadingBanner || !profileId}
                            id="banner-image-upload"
                          />
                          <div className="bg-white rounded-full p-3 hover:bg-gray-100 transition-colors">
                            <Upload className="w-5 h-5 text-gray-600" />
                          </div>
                        </label>
                      </div>
                    )}
                </div>
              </div>
            </div>

            {/* Performance Stats Cards */}
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:gap-4 gap-2 md:gap-3 mb-4 md:mb-6 w-full`}
            >
              <button
                type="button"
                onClick={() =>
                  openProfileTabFromCard(
                    availableTabIds.has("applications")
                      ? "applications"
                      : "featured-jobs",
                  )
                }
                className="bg-white/60 backdrop-blur-xl rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 w-full border border-white/60 group relative overflow-hidden text-left cursor-pointer"
              >
                <div className="absolute flex md:hidden top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Briefcase className="w-12 h-12 text-blue-600" />
                </div>

                <div className="flex flex-col relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-blue-100/50 rounded-lg group-hover:scale-110 transition-transform duration-300">
                      <Briefcase className="w-4 h-4 text-blue-600" />
                    </div>

                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      {t("applications")}
                    </span>
                  </div>

                  <div className="text-3xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                    {performanceStats.applications}
                  </div>
                </div>
              </button>

              {canPostJobs && (
                <button
                  type="button"
                  onClick={() => openProfileTabFromCard("featured-jobs")}
                  className="bg-white/60 backdrop-blur-xl rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 w-full border border-white/60 group relative overflow-hidden text-left cursor-pointer"
                >
                  <div className="flex flex-col relative z-10">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="p-2 bg-green-100/50 rounded-lg group-hover:scale-110 transition-transform duration-300">
                        <svg
                          className="w-4 h-4 text-green-600"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                          />
                        </svg>
                      </div>

                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                        {t("jobsPosted")}
                      </span>
                    </div>

                    <div className="text-3xl font-bold text-gray-900 group-hover:text-green-600 transition-colors">
                      {performanceStats.jobs}
                    </div>
                  </div>
                </button>
              )}

              {(userType === "CREATIVE_ARTIST" ||
                profileType === "creative-artist") && (
                  <button
                    type="button"
                    onClick={() => openProfileTabFromCard("posts")}
                    className="bg-white/60 backdrop-blur-xl rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 w-full border border-white/60 group relative overflow-hidden text-left cursor-pointer"
                  >
                    <div className="flex flex-col relative z-10">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="p-2 bg-pink-100/50 rounded-lg group-hover:scale-110 transition-transform duration-300">
                          <svg
                            className="w-4 h-4 text-pink-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>

                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                          {t("portfolioItems")}
                        </span>
                      </div>

                      <div className="text-3xl font-bold text-gray-900 group-hover:text-pink-600 transition-colors">
                        {performanceStats.highlights}
                      </div>
                    </div>
                  </button>
                )}

              <button
                type="button"
                onClick={() => openProfileTabFromCard("my-events")}
                className="bg-white/60 backdrop-blur-xl rounded-2xl p-4 shadow-sm hover:shadow-md transition-all duration-300 w-full border border-white/60 group relative overflow-hidden text-left cursor-pointer"
              >
                <div className="flex flex-col relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="p-2 bg-[#ffd9e4]/50 rounded-lg group-hover:scale-110 transition-transform duration-300">
                      <Wallet className="w-4 h-4 text-[#d81440]" />
                    </div>

                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                      {t("totalEvents")}
                    </span>
                  </div>

                  <div className="text-3xl font-bold text-gray-900 group-hover:text-[#d81440] transition-colors">
                    {myEvents?.total || 0}
                  </div>
                </div>
              </button>
            </div>

            {/* Complete Your Profile Section */}
            {profileId &&
              (() => {
                const needsSkills =
                  computedSkills.length === 0 &&
                  profileData.skills.length === 0;
                const needsSocialLinks =
                  !socialLinksData || socialLinksData.length === 0;
                if (!needsSkills && !needsSocialLinks) return null;
                return (
                  <div className="bg-white rounded-3xl p-4 md:p-6 mb-4 md:mb-6">
                    <p className="text-base font-semibold text-gray-900 mb-4">
                      {t("completeYourProfile")}
                    </p>
                    <div className="flex flex-col md:flex-row lg:flex-row flex-wrap gap-3">
                      {needsSkills && (
                        <button
                          onClick={() => setShowAddSkillsModal(true)}
                          className="text-left p-4 bg-gradient-to-br from-[#fff0f4] to-[#ffd9e4]/50 border border-[#ffb3c9] rounded-xl hover:border-primary hover:shadow-md transition-all flex items-center gap-3 group"
                        >
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                            <svg
                              className="w-5 h-5 text-primary"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                              />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 mb-0.5">
                              {userType === "CLIENT" ||
                                profileType === "client-user"
                                ? t("addInterests")
                                : t("addSkills")}
                            </p>
                            <p className="text-xs text-gray-600 line-clamp-1">
                              {computedSkills.length === 0 &&
                                profileData.skills.length === 0
                                ? t("showcaseYourExpertise")
                                : t("addMoreToYourProfile")}
                            </p>
                          </div>
                          <svg
                            className="w-4 h-4 text-gray-400 flex-shrink-0 group-hover:text-primary transition-colors"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      )}
                      {needsSocialLinks && (
                        <button
                          onClick={() => setShowAddSocialLinksModal(true)}
                          className="text-left p-4 bg-gradient-to-br from-[#fff0f4] to-[#ffd9e4]/50 border border-[#ffb3c9] rounded-xl hover:border-primary hover:shadow-md transition-all flex items-center gap-3 group"
                        >
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary/20 transition-colors">
                            <svg
                              className="w-5 h-5 text-primary"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                              />
                            </svg>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-gray-900 mb-0.5">
                              {t("addSocialLinks")}
                            </p>
                            <p className="text-xs text-gray-600 line-clamp-1">
                              {t("connectSocialMedia")}
                            </p>
                          </div>
                          <svg
                            className="w-4 h-4 text-gray-400 flex-shrink-0 group-hover:text-primary transition-colors"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 5l7 7-7 7"
                            />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

            {/* Verification Banner */}
            {resolvedProfile &&
              resolvedProfile.is_verified === true &&
              profileId && (
                <div className="mb-4 flex items-center justify-between rounded-2xl border border-green-200 bg-green-50 px-4 py-3">
                  <p className="text-sm font-medium text-green-800">
                    Your profile is verified.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowVerificationRequestsModal(true)}
                    className="rounded-lg bg-[#5f2dbd] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#5126a5]"
                  >
                    View all requests
                  </button>
                </div>
              )}
            {resolvedProfile &&
              (resolvedProfile.is_verified === false ||
                resolvedProfile.is_verified === undefined) &&
              (hasSubmittedVerificationRequest ? (
                <div className="mb-4 flex items-center justify-between rounded-2xl border border-[#ddd2f1] bg-[#f7f3ff] px-4 py-3">
                  <p className="text-sm font-medium text-[#3f2b63]">
                    You have submitted verification request(s).
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowVerificationRequestsModal(true)}
                    className="rounded-lg bg-[#5f2dbd] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#5126a5]"
                  >
                    View all requests
                  </button>
                </div>
              ) : (
                <VerificationBanner
                  userName={
                    displayName || resolvedProfile.official_name || "User"
                  }
                  profileId={profileId || ""}
                  onVerified={() => {
                    queryClient.invalidateQueries({
                      queryKey: ["currentUserProfile"],
                    });
                    queryClient.invalidateQueries({
                      queryKey: ["verificationRequests", profileId],
                    });
                  }}
                />
              ))}

            <div
              ref={profileTabsSectionRef}
              className="scroll-mt-24 rounded-[28px] border border-[#EAECF0] bg-white p-4 shadow-sm md:p-5"
            >
              <div className="mb-6 rounded-[28px] border border-[#EAECF0] bg-[#F9FAFB] p-3 shadow-sm md:p-4">
                <ProfileTabsNavigation
                  tabs={profileTabs}
                  activeTab={activeTab}
                  onChange={handleProfileTabChange}
                />

                {renderTabManagerBar(renderedTab)}
              </div>

              <div
                ref={tabContentRef}
                style={tabContentStyle}
                aria-busy={isTabTransitioning}
                className={[
                  "relative overflow-hidden transition-[min-height] duration-300 ease-out",
                  isTabTransitioning ? "pointer-events-none" : "",
                ].join(" ")}
              >
                <div key={renderedTab} className={tabContentClassName}>
                  {renderTabContent(renderedTab)}
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* Toast */}
      {copyToast && (
        <div className="fixed bottom-4 right-4 z-50 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2 animate-in slide-in-from-bottom-5">
          <svg
            className="w-5 h-5 text-green-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 13l4 4L19 7"
            />
          </svg>
          <span className="text-sm font-medium">URL copied to clipboard!</span>
        </div>
      )}

      {/* Modals */}
      {profileId && (
        <AddSkillsModal
          isOpen={showAddSkillsModal}
          onClose={() => setShowAddSkillsModal(false)}
          profileId={profileId}
          existingSkills={
            computedSkills.length > 0 ? computedSkills : profileData.skills
          }
          isClient={userType === "CLIENT" || profileType === "client-user"}
        />
      )}
      {profileId && (
        <AddSocialLinksModal
          isOpen={showAddSocialLinksModal}
          onClose={() => setShowAddSocialLinksModal(false)}
          profileId={profileId}
        />
      )}

      {profileId && showFormalEducationModal && (
        <Modal
          isOpen={showFormalEducationModal}
          onClose={() => setShowFormalEducationModal(false)}
          title={
            formalEducation
              ? (t("edit") || "Edit") + " Formal Education"
              : (t("add") || "Add") + " Formal Education"
          }
        >
          <div className="p-4 space-y-3">
            <input
              type="text"
              value={formalEducationForm.institution_name}
              onChange={(e) =>
                setFormalEducationForm((prev) => ({
                  ...prev,
                  institution_name: e.target.value,
                }))
              }
              placeholder="Institution name"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={formalEducationForm.degree_type}
              onChange={(e) =>
                setFormalEducationForm((prev) => ({
                  ...prev,
                  degree_type: e.target.value,
                }))
              }
              placeholder="Degree type"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={formalEducationForm.field_of_study}
              onChange={(e) =>
                setFormalEducationForm((prev) => ({
                  ...prev,
                  field_of_study: e.target.value,
                }))
              }
              placeholder="Field of study"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-600">Start date</label>
                <input
                  type="date"
                  value={formalEducationForm.start_date || ""}
                  onChange={(e) =>
                    setFormalEducationForm((prev) => ({
                      ...prev,
                      start_date: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-gray-600">End date</label>
                <input
                  type="date"
                  value={formalEducationForm.end_date || ""}
                  onChange={(e) =>
                    setFormalEducationForm((prev) => ({
                      ...prev,
                      end_date: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <div className="flex justify-between gap-2 pt-2">
              <div>
                {(computedEducation.formal || formalEducation) && (
                  <button
                    type="button"
                    onClick={() => setShowDeleteFormalEducationConfirm(true)}
                    disabled={isDeletingFormalEducation}
                    className="px-4 py-2 border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-sm flex items-center gap-2"
                  >
                    {isDeletingFormalEducation ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {t("loading") || "Deleting..."}
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4" />
                        {t("delete") || "Delete"}
                      </>
                    )}
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowFormalEducationModal(false)}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm"
                >
                  {t("cancel") || "Cancel"}
                </button>
                <button
                  type="button"
                  onClick={handleSaveFormalEducation}
                  disabled={isSavingFormalEducation}
                  className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary text-sm"
                >
                  {isSavingFormalEducation
                    ? t("loading") || "Saving..."
                    : t("save") || "Save"}
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {profileId && showCertificateModal && (
        <Modal
          isOpen={showCertificateModal}
          onClose={() => {
            setShowCertificateModal(false);
            setEditingCertificateId(null);
            resetCertificateForm();
          }}
          title={
            editingCertificateId
              ? (t("edit") || "Edit") + " Certificate"
              : (t("add") || "Add") + " Certificate"
          }
        >
          <div className="p-4 space-y-3">
            {certificates.length > 0 && (
              <div className="rounded-lg border border-gray-200 p-3 max-h-36 overflow-y-auto">
                <p className="text-xs font-semibold text-gray-600 mb-2">
                  Existing certificates
                </p>
                <div className="space-y-2">
                  {certificates.map((certificate: any) => (
                    <div
                      key={certificate.id || certificate.certificate_name}
                      className="flex items-center justify-between gap-2 p-2 rounded-lg hover:bg-gray-50"
                    >
                      <button
                        type="button"
                        onClick={() => openCertificateModal(certificate)}
                        className="text-left text-xs text-gray-700 hover:text-[#d81440] truncate flex-1 font-medium"
                      >
                        {certificate.certificate_name || certificate.name}
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openCertificateModal(certificate)}
                          className="p-1 rounded hover:bg-blue-50 transition-colors text-gray-600 hover:text-blue-600"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {certificate.id && (
                          <button
                            type="button"
                            onClick={() =>
                              setShowDeleteCertificateConfirm(certificate.id)
                            }
                            disabled={deletingCertificateId === certificate.id}
                            className="p-1 rounded hover:bg-red-50 transition-colors text-gray-600 hover:text-red-600"
                          >
                            {deletingCertificateId === certificate.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Trash2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <input
              type="text"
              value={certificateForm.certificate_name || ""}
              onChange={(e) =>
                setCertificateForm((prev) => ({
                  ...prev,
                  certificate_name: e.target.value,
                }))
              }
              placeholder="Certificate name"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <input
              type="text"
              value={certificateForm.issuing_organization || ""}
              onChange={(e) =>
                setCertificateForm((prev) => ({
                  ...prev,
                  issuing_organization: e.target.value,
                }))
              }
              placeholder="Issuing organization"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-600">Issue date</label>
                <input
                  type="date"
                  value={certificateForm.issue_date || ""}
                  onChange={(e) =>
                    setCertificateForm((prev) => ({
                      ...prev,
                      issue_date: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="text-xs text-gray-600">Expiry date</label>
                <input
                  type="date"
                  value={certificateForm.expiry_date || ""}
                  onChange={(e) =>
                    setCertificateForm((prev) => ({
                      ...prev,
                      expiry_date: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <input
              type="text"
              value={certificateForm.credential_id || ""}
              onChange={(e) =>
                setCertificateForm((prev) => ({
                  ...prev,
                  credential_id: e.target.value,
                }))
              }
              placeholder="Credential ID"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowCertificateModal(false);
                  setEditingCertificateId(null);
                  resetCertificateForm();
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm"
              >
                {t("cancel") || "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSaveCertificate}
                disabled={isSavingCertificate}
                className="px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary text-sm"
              >
                {isSavingCertificate
                  ? t("loading") || "Saving..."
                  : editingCertificateId
                    ? t("save") || "Save"
                    : t("add") || "Add"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {profileId && showAddWorkExperienceModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-purple-50 to-pink-50 border-b border-purple-100 px-6 py-5 flex items-center justify-between z-10">
              <h2 className="text-xl font-bold text-gray-900 uppercase tracking-wider">
                {t("addWorkExperienceTitle") || "Add Work Experience"}
              </h2>
              <button
                onClick={() => {
                  setShowAddWorkExperienceModal(false);
                  setWorkExperiences([]);
                }}
                className="p-1.5 rounded-lg hover:bg-white/50 transition-colors text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <WorkExperienceStep
                workExperiences={workExperiences}
                profileId={profileId}
                errors={{}}
                onChange={(index, field, value) =>
                  setWorkExperiences((prev) =>
                    prev.map((exp, i) =>
                      i === index ? { ...exp, [field]: value } : exp,
                    ),
                  )
                }
                onAdd={() =>
                  setWorkExperiences((prev) => [
                    ...prev,
                    { ...emptyWorkExperienceEntry },
                  ])
                }
                onRemove={(index) =>
                  setWorkExperiences((prev) =>
                    prev.filter((_, i) => i !== index),
                  )
                }
              />
              <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
                <button
                  onClick={async () => {
                    if (!profileId) return;
                    const validWorkExperiences = workExperiences.filter(
                      (exp) =>
                        exp.job_title &&
                        exp.job_title.trim() &&
                        exp.company &&
                        exp.company.trim() &&
                        exp.start_date,
                    );
                    const hasStartedDraft = workExperiences.some((exp) =>
                      Boolean(
                        exp.job_title?.trim() ||
                        exp.company?.trim() ||
                        exp.start_date ||
                        exp.end_date?.trim() ||
                        exp.description?.trim(),
                      ),
                    );
                    if (hasStartedDraft && validWorkExperiences.length === 0) {
                      alert(
                        t("workExperienceValidation") ||
                        "Please fill in at least one complete work experience entry (Job Title, Company, and Start Date are required).",
                      );
                      return;
                    }
                    try {
                      const workExperienceData = validWorkExperiences.map(
                        (exp) => ({
                          job_title: exp.job_title.trim(),
                          company: exp.company.trim(),
                          start_date: exp.start_date,
                          end_date: exp.end_date?.trim() || undefined,
                          description: exp.description?.trim() || undefined,
                        }),
                      );
                      await updateProfile(profileId, {
                        work_experience: workExperienceData,
                      });
                      queryClient.invalidateQueries({
                        queryKey: ["currentUserProfile"],
                      });
                      queryClient.invalidateQueries({
                        queryKey: ["profileCompleteness"],
                      });
                      setShowAddWorkExperienceModal(false);
                      setWorkExperiences([]);
                    } catch (error: any) {
                      alert(
                        error.response?.data?.message ||
                        t("workExperienceSaveError") ||
                        "Failed to save work experience. Please try again.",
                      );
                    }
                  }}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-[#d81440] to-[#f71849] text-white rounded-lg hover:shadow-lg hover:scale-[1.02] transition-all font-semibold text-sm"
                >
                  {t("save") || "Save"}
                </button>
                <button
                  onClick={() => {
                    setShowAddWorkExperienceModal(false);
                    setWorkExperiences([]);
                  }}
                  className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all font-semibold text-sm"
                >
                  {t("cancel") || "Cancel"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedFavoriteItemId && (
        <PortfolioItemViewModal
          item={selectedFavoriteItem || null}
          itemId={selectedFavoriteItemId}
          isOpen={!!selectedFavoriteItemId}
          onClose={() => setSelectedFavoriteItemId(null)}
          displayName={
            (selectedFavoriteItem as any)?.creative_profile?.official_name ||
            (selectedFavoriteItem as any)?.creative_profile?.username ||
            displayName
          }
          profileImageFileId={
            (selectedFavoriteItem as any)?.creative_profile
              ?.profile_image_file_id || null
          }
          categoryName={
            (selectedFavoriteItem as any)?.category?.name ||
            (selectedFavoriteItem as any)?.category_name
          }
          profileId={(selectedFavoriteItem as any)?.creative_profile?.id}
          userName={
            (selectedFavoriteItem as any)?.creative_profile?.username ||
            profileData.username ||
            resolvedProfile?.username
          }
        />
      )}

      {showBannerCropModal && bannerImageToCrop && (
        <BannerImageCropModal
          imageSrc={bannerImageToCrop}
          onClose={handleBannerCropClose}
          onCropComplete={handleBannerCropComplete}
          onPreviewUpdate={setBannerPreviewUrl}
        />
      )}

      {showDeleteFormalEducationConfirm && typeof window !== "undefined"
        ? createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-red-50 to-orange-50 border-b border-red-100 px-6 py-4">
                <h2 className="text-2xl font-bold text-gray-900 text-center">
                  Delete Education <span className="text-sm">?</span>
                </h2>
                <p className="text-sm text-gray-600 text-center mt-2">
                  This action cannot be undone
                </p>
              </div>
              <div className="px-6 pb-4 pt-8">
                <div className="flex space-y-3 items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                      Institution
                    </p>
                    <p className="text-lg font-bold text-gray-900">
                      {formalEducationForm.institution_name ||
                        "Your formal education"}
                    </p>
                  </div>
                  {formalEducationForm.degree_type && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
                        Degree
                      </p>
                      <p className="text-sm text-gray-600">
                        {formalEducationForm.degree_type}
                      </p>
                    </div>
                  )}
                </div>
              </div>
              <div className="px-6 py-5 flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => setShowDeleteFormalEducationConfirm(false)}
                  className="flex-1 px-4 py-3 rounded-lg border-1 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 hover:border-gray-400 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Keep It
                </button>
                <button
                  onClick={handleDeleteFormalEducation}
                  disabled={isDeletingFormalEducation}
                  className="flex-1 px-4 py-3 rounded-lg bg-gradient-to-r from-red-600 to-red-700 text-white font-semibold hover:from-red-700 hover:to-red-800 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isDeletingFormalEducation ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Delete Now
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
        : null}

      {showDeleteCertificateConfirm && typeof window !== "undefined"
        ? createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden">
              <div className="px-6 pt-8 pb-6 flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-full bg-red-50 border border-red-100 flex items-center justify-center mb-4">
                  <svg
                    className="w-7 h-7 text-red-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.75}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </div>
                <h2 className="text-xl font-bold text-gray-900">
                  Delete Certificate?
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  This action is permanent and cannot be undone.
                </p>
              </div>
              {certificates.find(
                (c: any) => c.id === showDeleteCertificateConfirm,
              ) && (
                  <div className="mx-6 mb-5 rounded-xl bg-gray-50 border border-gray-200 px-4 py-4 space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
                        Certificate
                      </p>
                      <p className="text-sm font-semibold text-gray-800 line-clamp-2">
                        {certificates.find(
                          (c: any) => c.id === showDeleteCertificateConfirm,
                        )?.certificate_name || "Your certificate"}
                      </p>
                    </div>
                    {certificates.find(
                      (c: any) => c.id === showDeleteCertificateConfirm,
                    )?.issuing_organization && (
                        <div>
                          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-0.5">
                            Issued By
                          </p>
                          <p className="text-sm text-gray-600">
                            {
                              certificates.find(
                                (c: any) => c.id === showDeleteCertificateConfirm,
                              )?.issuing_organization
                            }
                          </p>
                        </div>
                      )}
                  </div>
                )}
              <div className="px-6 pb-6 flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => setShowDeleteCertificateConfirm(null)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 hover:border-gray-300 transition-all duration-200 flex items-center justify-center gap-2"
                >
                  <X className="w-4 h-4" />
                  Keep It
                </button>
                <button
                  onClick={() =>
                    showDeleteCertificateConfirm &&
                    handleDeleteCertificate(showDeleteCertificateConfirm)
                  }
                  disabled={deletingCertificateId !== null}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-semibold transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {deletingCertificateId !== null ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-4 h-4" />
                      Delete Now
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )
        : null}

      <VerificationRequestsModal
        isOpen={showVerificationRequestsModal}
        onClose={() => setShowVerificationRequestsModal(false)}
        requests={verificationRequests}
        isLoading={isLoadingVerificationRequests}
        errorMessage={
          verificationRequestsError
            ? "Failed to load verification requests."
            : null
        }
      />

      {profileId && isCreativeArtist && (
        <WorkWithMeModal
          isOpen={showWorkWithMeModal}
          onClose={() => setShowWorkWithMeModal(false)}
          displayName={displayName}
          profileImageSrc={
            (profileImageFileId ? getStreamUrl(profileImageFileId) : profileImageUrl) || "/images/profile.png"
          }
          profileId={profileId}
          services={workWithMeServices || []}
          isLoadingServices={false}
          isLoggedIn={!!authSnapshot.token}
          onRequireAuth={() => router.push(`/${locale}/signin`)}
          initialTab={workWithMeInitialTab}
        />
      )}
    </div>
  );
}

export default withAuth(ProfilePage);
