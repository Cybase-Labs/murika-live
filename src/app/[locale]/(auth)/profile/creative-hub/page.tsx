'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import {
  ExternalLink,
  Share2,
  Check,
  Camera,
  Plus,
  ShieldCheck,
} from 'lucide-react';

import {
  getCurrentUserProfile,
  PortfolioItem,
  PortfolioItemType,
  updateProfile,
  uploadFile,
  FileType,
  deleteFile,
  getProfilePortfolioItems,
  getProfileSocialLinks,
  API_FILE_URL,
} from '@/services/profile';

import PortfolioSection, {
  PortfolioSectionRef,
} from '@/components/PortfolioSection';
import PortfolioItemViewModal from '@/components/PortfolioItemViewModal';
import Loading from '@/components/Loading';
import ImagePlaceholder from '@/components/ImagePlaceholder';
import UploadIndicator from '@/components/UploadIndicator';
import VerificationBanner from '@/components/VerificationBanner';
import VerificationRequestsModal from '@/components/profile/VerificationRequestsModal';
import ServicesSection, {
  ServicesSectionRef,
} from '@/components/ServicesSection';
import { withAuth } from '@/hoc/withAuth';
import { getStreamUrl } from '@/utils/portfolioHelpers';
import { getPublicProfileUrl } from '@/utils/profileUrl';
import { ProfilePageSkeleton } from '@/components/common/skeleton';
import { getExternalUrlPreview } from '@/components/PortfolioMediaPreview';
import { getVerificationRequests } from '@/services/verification';
import MyProductsTab from '@/components/marketplace/profile/MyProductsTab';
import AddSocialLinksModal from '@/components/AddSocialLinksModal';
import ProfileTabEmptyState from '@/components/profile/ProfileTabEmptyState';
import { ApiErrorState } from '@/components/dashboard/ApiErrorState';

type CreativeHubTab = 'profile' | 'posts' | 'creators' | 'services' | 'products';

const pageShellClass = 'mx-auto max-w-7xl';

function CreativeHubProfilePage() {
  const [authSnapshot, setAuthSnapshot] = useState<{
    token: string | null;
    storedProfileId: string | null;
  }>({
    token: null,
    storedProfileId: null,
  });

  const [authChecked, setAuthChecked] = useState(false);
  const [profileFallback, setProfileFallback] = useState<any | null>(null);
  const [showVerificationRequestsModal, setShowVerificationRequestsModal] =
    useState(false);
  const [showAddSocialLinksModal, setShowAddSocialLinksModal] = useState(false);
  const [isUpdatingAvailability, setIsUpdatingAvailability] = useState(false);

  const pageSize = 16;

  const {
    data: profileData,
    isLoading: loading,
    error: queryError,
    refetch: refetchProfile,
  } = useQuery({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      return response.data;
    },
    staleTime: 1000 * 60 * 2,
    enabled: !!authSnapshot.token,
  });

  const profile = profileData ?? profileFallback;

  const { data: socialLinks = [] } = useQuery({
    queryKey: ['profileSocialLinks', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const response = await getProfileSocialLinks(profile.id);
      return response.data || [];
    },
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 5,
  });

  const {
    data: verificationRequests = [],
    isLoading: isLoadingVerificationRequests,
    error: verificationRequestsError,
  } = useQuery({
    queryKey: ['verificationRequests', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      return await getVerificationRequests(profile.id);
    },
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 2,
  });

  const hasSubmittedVerificationRequest =
    Array.isArray(verificationRequests) && verificationRequests.length > 0;

  const {
    data: portfolioItemsResponse,
    isLoading: isLoadingPortfolio,
  } = useQuery({
    queryKey: ['creativeHubPortfolioItems', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return { items: [] as PortfolioItem[] };
      const response = await getProfilePortfolioItems(profile.id, {
        page: 1,
        limit: pageSize,
        is_published: true,
      });

      return {
        items: Array.isArray(response.data) ? response.data : [],
      };
    },
    enabled: !!profile?.id && !!authSnapshot.token,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const portfolioItems = useMemo(
    () => portfolioItemsResponse?.items || [],
    [portfolioItemsResponse],
  );

  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('profile');
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<CreativeHubTab>('profile');
  const [profileVisibility, setProfileVisibility] = useState<
    'PUBLIC' | 'HIDDEN'
  >('PUBLIC');
  const [isUpdatingProfileVisibility, setIsUpdatingProfileVisibility] =
    useState(false);

  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(
    null,
  );
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(
    null,
  );

  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [forceProfileSkeleton, setForceProfileSkeleton] = useState(false);

  const portfolioSectionRef = useRef<PortfolioSectionRef>(null);
  const servicesSectionRef = useRef<ServicesSectionRef>(null);

  const [viewingItem, setViewingItem] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const showSkeleton = sessionStorage.getItem('showProfileSkeleton');

    if (showSkeleton === 'true') {
      setForceProfileSkeleton(true);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const token =
      localStorage.getItem('authToken') ||
      sessionStorage.getItem('authToken');

    const storedProfileId =
      localStorage.getItem('profileId') ||
      sessionStorage.getItem('profileId');

    setAuthSnapshot({ token, storedProfileId });
    setAuthChecked(true);

    if (!token && !storedProfileId) {
      router.replace(`/${locale}/login`);
      return;
    }

    const personalInfoRaw = localStorage.getItem('personalInfo');
    const userEmail =
      localStorage.getItem('userEmail') ||
      sessionStorage.getItem('userEmail');

    if (storedProfileId || personalInfoRaw || userEmail) {
      let personalInfo: any = null;

      try {
        personalInfo = personalInfoRaw ? JSON.parse(personalInfoRaw) : null;
      } catch {
        personalInfo = null;
      }

      setProfileFallback({
        id: storedProfileId || null,
        official_name: personalInfo?.name || personalInfo?.companyName || null,
        stage_name: personalInfo?.stageName || null,
        short_bio: personalInfo?.bio || null,
        email: userEmail || null,
        company_website: personalInfo?.companyWebsite || null,
        location: personalInfo?.location || null,
      });
    }
  }, [locale, router]);

  const extractFileIdFromUrl = (
    url: string | null | undefined,
  ): string | null => {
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
    } catch {
      return null;
    }

    return null;
  };

  useEffect(() => {
    if (!forceProfileSkeleton) return;
    if (!loading) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('showProfileSkeleton');
      }
      setForceProfileSkeleton(false);
    }
  }, [forceProfileSkeleton, loading]);

  useEffect(() => {
    if (!profile) return;

    setProfileVisibility(
      (profile as any).visibility === 'HIDDEN' ? 'HIDDEN' : 'PUBLIC',
    );

    if (profile.profile_image_file_id) {
      setProfileImageFileId(profile.profile_image_file_id);
    } else if (profile.profile_image_url) {
      const fileId = extractFileIdFromUrl(profile.profile_image_url);

      if (fileId) {
        setProfileImageFileId(fileId);
      }
    }

    if (profile.banner_image_file_id) {
      setBannerImageFileId(profile.banner_image_file_id);
    } else if (profile.banner_image_url) {
      const fileId = extractFileIdFromUrl(profile.banner_image_url);

      if (fileId) {
        setBannerImageFileId(fileId);
      }
    }
  }, [profile]);

  const handleProfileImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (!e.target.files || !e.target.files[0]) return;

    if (!profile?.id) {
      alert('Please wait for profile to load, or complete your profile first.');
      return;
    }

    const file = e.target.files[0];
    setIsUploading(true);

    try {
      let currentFileId: string | null = profileImageFileId;

      if (!currentFileId) {
        try {
          const currentProfile = await getCurrentUserProfile();
          if (currentProfile.data?.profile_image_file_id) {
            currentFileId = currentProfile.data.profile_image_file_id;
            setProfileImageFileId(currentFileId);
          } else if (currentProfile.data?.profile_image_url) {
            currentFileId = extractFileIdFromUrl(
              currentProfile.data.profile_image_url,
            );

            if (currentFileId) {
              setProfileImageFileId(currentFileId);
            }
          }
        } catch {
          // Continue upload.
        }
      }

      if (currentFileId) {
        try {
          await deleteFile(currentFileId);
        } catch {
          // Continue upload.
        }
      }

      const fileUploadResponse = await uploadFile(
        file,
        FileType.PROFILE_IMAGE,
        'Profile image',
      );

      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;

      if (!fileId) {
        throw new Error('Invalid file upload response. Could not find file ID.');
      }

      await updateProfile(profile.id, {
        profile_image_file_id: fileId,
      });

      setProfileImageFileId(fileId);
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        'Failed to upload profile image. Please try again.',
      );
    } finally {
      setIsUploading(false);

      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const handleBannerImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (!e.target.files || !e.target.files[0]) return;

    if (!profile?.id) {
      alert('Please wait for profile to load, or complete your profile first.');
      return;
    }

    const file = e.target.files[0];
    setIsUploadingBanner(true);

    try {
      let currentFileId: string | null = bannerImageFileId;

      if (!currentFileId) {
        try {
          const currentProfile = await getCurrentUserProfile();
          if (currentProfile.data?.banner_image_file_id) {
            currentFileId = currentProfile.data.banner_image_file_id;
            setBannerImageFileId(currentFileId);
          } else if (currentProfile.data?.banner_image_url) {
            currentFileId = extractFileIdFromUrl(
              currentProfile.data.banner_image_url,
            );

            if (currentFileId) {
              setBannerImageFileId(currentFileId);
            }
          }
        } catch {
          // Continue upload.
        }
      }

      if (currentFileId) {
        try {
          await deleteFile(currentFileId);
        } catch {
          // Continue upload.
        }
      }

      const fileUploadResponse = await uploadFile(
        file,
        FileType.BANNER_IMAGE,
        'Banner image',
      );

      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;

      if (!fileId) {
        throw new Error('Invalid file upload response. Could not find file ID.');
      }

      const imageUrl = getStreamUrl(fileId);

      await updateProfile(profile.id, {
        banner_image_url: imageUrl || undefined,
        banner_image_file_id: fileId,
      });

      setBannerImageFileId(fileId);
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        'Failed to upload banner image. Please try again.',
      );
    } finally {
      setIsUploadingBanner(false);

      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const displayName = profile?.stage_name || profile?.official_name || 'User';

  const handleProfileVisibilityChange = async (
    nextVisibility: 'PUBLIC' | 'HIDDEN',
  ) => {
    if (!profile?.id || nextVisibility === profileVisibility) return;

    try {
      setIsUpdatingProfileVisibility(true);

      await updateProfile(profile.id, {
        visibility: nextVisibility,
      });

      setProfileVisibility(nextVisibility);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] }),
        queryClient.invalidateQueries({ queryKey: ['publicProfile'] }),
      ]);
    } catch (error: any) {
      alert(error?.response?.data?.message || t('failedToUpdateProfile'));
    } finally {
      setIsUpdatingProfileVisibility(false);
    }
  };

  const handleAvailabilityChange = async (
    availabilityStatus: 'OPEN_TO_WORK' | 'BOOKED' | 'NOT_AVAILABLE',
  ) => {
    if (!profile?.id || availabilityStatus === profile.availability_status) return;
    try {
      setIsUpdatingAvailability(true);
      await updateProfile(profile.id, { availability_status: availabilityStatus });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] }),
        queryClient.invalidateQueries({ queryKey: ['publicProfile'] }),
      ]);
    } catch (error: any) {
      alert(error?.response?.data?.message || t('availabilityUpdateFailed'));
    } finally {
      setIsUpdatingAvailability(false);
    }
  };

  const getProfileImageSrc = () => {
    const streamUrl = profileImageFileId
      ? getStreamUrl(profileImageFileId)
      : null;

    return streamUrl ?? null;
  };

  const handleShareProfile = async () => {
    if (!profile?.username) return;

    const creativeProfileUrl = getPublicProfileUrl(
      profile.username,
      locale,
      profile.user_type,
    );

    try {
      await navigator.clipboard.writeText(creativeProfileUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      // Clipboard fallback can be added here.
    }
  };

  const getPortfolioThumbnail = (item: PortfolioItem): string => {
    const externalLink = (item as any).external_link;

    const url =
      externalLink?.url ||
      item.external_url ||
      (typeof externalLink === 'string' ? externalLink : '') ||
      '';

    const audioCoverId =
      externalLink?.audio_cover_id || item.media_files?.[0]?.audio_cover_id;

    if (audioCoverId) {
      return `${API_FILE_URL}/v1/files/stream/id/${audioCoverId}`;
    }

    const previewImage = getExternalUrlPreview(url);

    if (previewImage) {
      return previewImage;
    }

    try {
      if (url) {
        const domain = new URL(url).hostname;
        return `https://www.google.com/s2/favicons?domain=${domain}`;
      }
    } catch {
      return '/images/background.png';
    }

    return '/images/background.png';
  };

  const getItemCaption = (item: PortfolioItem): string => {
    const title = item.title || '';
    const desc = item.description || '';

    if (title && desc) {
      return `${title} — ${desc}`;
    }

    return title || desc || '';
  };

  const getExternalDomain = (url?: string): string | null => {
    if (!url) return null;
    try {
      const parsed = new URL(url);
      return parsed.hostname.replace(/^www\./, '');
    } catch {
      return null;
    }
  };

  useEffect(() => {
    if (!authChecked) return;
    if (!authSnapshot.token) return;
    if (loading) return;

    const status = (queryError as any)?.response?.status ?? (queryError as any)?.status;
    if (!profile && (!queryError || status === 404)) {
      router.replace(`/${locale}/complete-profile`);
    }
  }, [
    authChecked,
    authSnapshot.token,
    loading,
    queryError,
    profile,
    router,
    locale,
  ]);

  const renderLoadingOrError = () => {
    if (queryError && !profile) {
      return (
        <div className="mx-auto flex min-h-[55vh] max-w-5xl items-center px-4 py-10 md:px-8">
          <div className="w-full">
            <ApiErrorState
              error={queryError}
              resource="your creative profile"
              onRetry={() => void refetchProfile()}
              retrying={loading}
            />
          </div>
        </div>
      );
    }

    if (!profile) return <ProfilePageSkeleton />;

    return null;
  };

  if (forceProfileSkeleton && (loading || !profileData)) {
    return <ProfilePageSkeleton />;
  }

  if (loading) {
    return <ProfilePageSkeleton />;
  }

  if (!profile && queryError) {
    return <div className="min-h-screen bg-white">{renderLoadingOrError()}</div>;
  }

  if (!profile) return <ProfilePageSkeleton />;

  const tabs: {
    id: CreativeHubTab;
    label: string;
  }[] = [
      {
        id: 'profile',
        label: 'Profile status',
      },
      {
        id: 'posts',
        label: t('highlights'),
      },
      {
        id: 'creators',
        label: t('creators'),
      },
      {
        id: 'services',
        label: t('services'),
      },
      {
        id: 'products',
        label: 'Products',
      },
    ];

  const userTypeLabel =
    profile.user_type === 'CREATIVE_ARTIST'
      ? 'Creative Artist'
      : profile.user_type === 'CREATIVE_SUPPORTER'
        ? 'Creative Supporter'
        : profile.user_type === 'CLIENT'
          ? 'Client'
          : profile.user_type === 'CREATIVE_HUB'
            ? 'Creative Hub'
            : profile.user_type;

  const bannerFileIdFromUrl = extractFileIdFromUrl(profile?.banner_image_url);
  const bannerStreamSrc = getStreamUrl(
    bannerImageFileId || bannerFileIdFromUrl || undefined,
  );
  const finalBannerSrc =
    bannerStreamSrc ?? profile?.banner_image_url ?? undefined;

  const profileStreamSrc = profileImageFileId
    ? getStreamUrl(profileImageFileId)
    : undefined;
  const finalProfileSrc =
    profileStreamSrc ?? profile?.profile_image_url ?? undefined;

  const PortfolioCard = ({
    item,
    gridStyles,
    mediaSrc,
    isVideo,
    isExternalLink,
    domain,
    caption,
    displayName,
    getProfileImageSrc,
    onSelect,
    onEdit,
    onDelete,
  }: {
    item: PortfolioItem;
    gridStyles: React.CSSProperties;
    mediaSrc: string;
    isVideo: boolean;
    isExternalLink: boolean;
    domain: string | null;
    caption: string;
    displayName: string;
    getProfileImageSrc: () => string | null;
    onSelect: () => void;
    onEdit?: (item: PortfolioItem) => void;
    onDelete?: (item: PortfolioItem) => void;
  }) => {
    const [imageLoading, setImageLoading] = useState(true);

    const getCoverImageSrc = (): string => {
      const firstMediaFile = item.media_files?.[0];

      if (
        (item.item_type === PortfolioItemType.AUDIO ||
          item.item_type === PortfolioItemType.IMAGE) &&
        firstMediaFile?.audio_cover_id
      ) {
        const coverStreamUrl = getStreamUrl(firstMediaFile.audio_cover_id);

        if (coverStreamUrl) return coverStreamUrl;
      }

      if (firstMediaFile?.file_id) {
        const streamUrl = getStreamUrl(firstMediaFile.file_id);

        if (streamUrl) return streamUrl;
      }

      if (firstMediaFile?.cdn_url) return firstMediaFile.cdn_url;
      if (firstMediaFile?.file_path) return firstMediaFile.file_path;

      if (item.media_file?.file_id) {
        const streamUrl = getStreamUrl(item.media_file.file_id);

        if (streamUrl) return streamUrl;
      }

      if (
        item.item_type === PortfolioItemType.EXTERNAL_LINK ||
        item.item_type === PortfolioItemType.VIDEO_EMBED
      ) {
        return getPortfolioThumbnail(item);
      }

      return mediaSrc ?? '/images/background.png';
    };

    const coverImageSrc = getCoverImageSrc();

    let embedUrl: string | null = null;
    let coverOverride: string | null = null;

    if (
      item.item_type === PortfolioItemType.VIDEO_EMBED ||
      item.item_type === PortfolioItemType.EXTERNAL_LINK
    ) {
      const externalLink = (item as any).external_link;
      const audioCoverId = externalLink?.audio_cover_id;

      if (audioCoverId) {
        coverOverride = `${API_FILE_URL}/v1/files/stream/id/${audioCoverId}`;
      } else {
        const url =
          externalLink?.url ||
          item.external_url ||
          (typeof externalLink === 'string' ? externalLink : '') ||
          '';

        if (url.includes('youtube.com/watch') || url.includes('youtu.be/')) {
          const youtubeId = url.match(
            /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/,
          )?.[1];

          if (youtubeId) {
            embedUrl = `https://www.youtube.com/embed/${youtubeId}`;
          }
        } else if (url.includes('vimeo.com/')) {
          const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];

          if (vimeoId) {
            embedUrl = `https://player.vimeo.com/video/${vimeoId}`;
          }
        } else if (url.match(/instagram\.com\/(p|reel|tv)\//)) {
          embedUrl = `${url.replace(/\?.*$/, '')}embed`;
        } else if (url.includes('tiktok.com/')) {
          const match = url.match(/video\/(\d+)/);

          if (match && match[1]) {
            embedUrl = `https://www.tiktok.com/embed/v2/${match[1]}`;
          }
        } else if (url.includes('twitter.com/') || url.includes('x.com/')) {
          embedUrl = `https://twitframe.com/show?url=${encodeURIComponent(url)}`;
        } else if (url.includes('facebook.com/') && url.includes('/videos/')) {
          embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
            url,
          )}`;
        }
      }
    }

    const hasPreviewMedia =
      !!coverOverride ||
      !!embedUrl ||
      (!!coverImageSrc && coverImageSrc !== '/images/background.png');

    return (
      <div
        className="group relative cursor-pointer overflow-hidden rounded-[28px] border border-white/70 bg-slate-900 shadow-sm ring-1 ring-slate-200/70 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
        style={gridStyles}
        onClick={onSelect}
      >
        <div className="relative h-full w-full bg-slate-200">
          {imageLoading && (
            <div className="absolute inset-0 z-10 animate-pulse bg-slate-200" />
          )}

          {coverOverride ? (
            <Image
              key={item.id}
              src={coverOverride}
              alt={item.title || 'Portfolio item'}
              fill
              className={`object-cover transition duration-500 group-hover:scale-105 ${imageLoading ? 'opacity-0' : 'opacity-100'
                }`}
              unoptimized
              onLoad={() => setImageLoading(false)}
              onError={(e) => {
                setImageLoading(false);
                const img = e.target as HTMLImageElement;
                if (img && img.src !== '/images/background.png') {
                  img.src = '/images/background.png';
                }
              }}
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : embedUrl ? (
            <iframe
              src={embedUrl}
              title={item.title || 'Portfolio preview'}
              className="absolute inset-0 h-full w-full border-none object-cover"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{
                minHeight: '100%',
                minWidth: '100%',
                border: 'none',
              }}
              onLoad={() => setImageLoading(false)}
            />
          ) : (
            <Image
              key={item.id}
              src={coverImageSrc}
              alt={item.title || 'Portfolio item'}
              fill
              className={`object-cover transition duration-500 group-hover:scale-105 ${imageLoading ? 'opacity-0' : 'opacity-100'
                }`}
              unoptimized
              onLoad={() => setImageLoading(false)}
              onError={(e) => {
                setImageLoading(false);
                const img = e.target as HTMLImageElement;
                if (img && img.src !== '/images/background.png') {
                  img.src = '/images/background.png';
                }
              }}
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-95" />

          {item.item_type === PortfolioItemType.AUDIO && (
            <div className="absolute left-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
              <svg
                className="h-3.5 w-3.5"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
              <span>Audio</span>
            </div>
          )}

          {(isVideo || isExternalLink) && !hasPreviewMedia && (
            <div className="absolute left-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
              {isVideo ? (
                <>
                  <svg
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M14.752 11.168l-4.596-2.65A1 1 0 009 9.382v5.236a1 1 0 001.156.986l4.596-.918A1 1 0 0016 13.707V10.29a1 1 0 00-1.248-.922z"
                    />
                  </svg>
                  <span>Video</span>
                </>
              ) : (
                <>
                  <svg
                    className="h-3.5 w-3.5"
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
                  <span>{domain || 'Link'}</span>
                </>
              )}
            </div>
          )}

          {(onEdit || onDelete) && (
            <div className="absolute right-3 top-3 z-30 flex gap-2 opacity-0 transition duration-200 group-hover:opacity-100">
              {onEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(item);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-primary"
                  title="Edit"
                >
                  <svg
                    className="h-4 w-4"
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
                </button>
              )}

              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-red-500/90 text-white shadow-sm backdrop-blur-md transition hover:bg-red-600"
                  title="Delete"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                    />
                  </svg>
                </button>
              )}
            </div>
          )}

          <div className="absolute inset-x-0 bottom-0 z-20 p-4">
            <div className="flex items-end gap-3">
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-white/70 bg-white/20">
                {getProfileImageSrc() ? (
                  <Image
                    src={getProfileImageSrc()!}
                    alt={displayName}
                    fill
                    className="object-cover"
                    unoptimized
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      img.style.display = 'none';
                    }}
                  />
                ) : (
                  <ImagePlaceholder
                    className="h-full w-full rounded-full"
                    size="sm"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 text-white">
                <p className="truncate text-sm font-bold">{displayName}</p>

                {caption && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-white/85">
                    {caption}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#F7F8FB]">
      <div className="pointer-events-none absolute left-[-160px] top-[-120px] h-[360px] w-[360px] rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-120px] top-[260px] h-[320px] w-[320px] rounded-full bg-[#5f2dbd]/10 blur-3xl" />

      {profile?.id && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '1px',
            height: '1px',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'none' }}>
            <PortfolioSection
              ref={portfolioSectionRef}
              profileId={profile.id}
              userType="CREATIVE_HUB"
              displayName={displayName}
              profileImageFileId={profileImageFileId}
              categoryName={profile.professional_categories?.[0]?.category_name}
              userName={profile.username || ''}
            />
          </div>
        </div>
      )}
      <div className='px-4 md:px-0 lg:px-0 sm:px-4'>
        <div className={`${pageShellClass} relative z-10 pt-5 md:pt-8`}>
          <div className="overflow-hidden border border-slate-200 bg-white shadow-sm">
            <div className="relative h-[180px] overflow-hidden bg-gradient-to-br from-slate-900 via-slate-700 to-slate-600 md:h-[260px]">
              {finalBannerSrc ? (
                <Image
                  key={`banner-${bannerImageFileId || bannerFileIdFromUrl || 'url'}`}
                  src={finalBannerSrc}
                  alt="Header background"
                  fill
                  className="object-cover object-center"
                  priority
                  unoptimized
                />
              ) : null}

              <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-black/5 to-transparent" />

              {profile?.id && (
                <div className="absolute right-4 top-4 z-20">
                  <label
                    htmlFor="banner-image-upload-creative-hub"
                    className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white/90 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white"
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerImageUpload}
                      className="hidden"
                      disabled={isUploadingBanner || !profile?.id}
                      id="banner-image-upload-creative-hub"
                    />

                    {isUploadingBanner ? (
                      <svg
                        className="h-4 w-4 animate-spin text-slate-600"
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
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}

                    <span className="hidden sm:inline">
                      {isUploadingBanner ? 'Uploading...' : 'Change banner'}
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="relative px-4 pb-6 sm:px-6 md:px-8 md:pb-8">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-col gap-5 sm:flex-row sm:items-start">
                    <div className="relative z-10 -mt-14 w-full shrink-0 sm:-mt-16 sm:w-40">
                      <div className="relative h-28 w-28 rounded-full border-[6px] border-white bg-white shadow-xl md:h-36 md:w-36">
                        {finalProfileSrc ? (
                        <Image
                          key={`profile-${profileImageFileId || 'url'}`}
                          src={finalProfileSrc}
                          alt="Profile"
                          fill
                          className="rounded-full object-cover object-top"
                          priority
                          unoptimized
                          onError={(e) => {
                            const img = e.target as HTMLImageElement;
                            img.style.display = 'none';
                          }}
                        />
                        ) : (
                        <ImagePlaceholder
                          className="h-full w-full rounded-full"
                          size="lg"
                        />
                        )}

                      <UploadIndicator isUploading={isUploading} message="" />

                        {profile?.id && !isUploading && (
                        <label
                          htmlFor="profile-image-upload-creative-hub"
                          className="absolute bottom-1 right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white bg-primary text-white shadow-md transition hover:bg-primary/90"
                        >
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleProfileImageUpload}
                            className="hidden"
                            disabled={isUploading || !profile?.id}
                            id="profile-image-upload-creative-hub"
                          />
                          <Camera className="h-4 w-4" />
                        </label>
                        )}
                      </div>

                      <div className="mt-3 w-full rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
                        <p className="px-2 pb-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-400">
                          {t('yourAvailability')}
                        </p>
                        <div className="grid gap-1">
                          {(['OPEN_TO_WORK', 'BOOKED', 'NOT_AVAILABLE'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              disabled={isUpdatingAvailability}
                              onClick={() => handleAvailabilityChange(status)}
                              className={`rounded-xl px-2 py-1.5 text-left text-[11px] font-semibold transition ${profile.availability_status === status || (!profile.availability_status && status === 'OPEN_TO_WORK')
                                  ? 'bg-primary text-white shadow-sm'
                                  : 'text-slate-600 hover:bg-slate-50 hover:text-primary'
                                }`}
                            >
                              {t(status === 'OPEN_TO_WORK' ? 'availabilityOpen' : status === 'BOOKED' ? 'availabilityBooked' : 'availabilityNotAvailable')}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0 pt-0 sm:pt-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="max-w-full truncate text-2xl font-black uppercase tracking-[-0.04em] text-[#d81440] md:text-3xl">
                          {displayName}
                        </h1>

                        {profile.is_verified === true && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700 ring-1 ring-green-200">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Verified
                          </span>
                        )}
                      </div>

                      {profile?.user_type && (
                        <p className="mt-1 text-sm font-semibold text-slate-700">
                          {userTypeLabel}
                        </p>
                      )}

                      {profile.short_bio && (
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 md:text-[15px]">
                          {profile.short_bio}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-6 border-t border-slate-100 pt-5">
                    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2 xl:grid-cols-3">
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                          {t('location')}
                        </p>
                        <p className="mt-2 break-words text-sm font-bold text-slate-700">
                          {profile.location || '---'}
                        </p>
                      </div>

                      {profile.company_website && (
                        <div className="min-w-0">
                          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                            {t('website')}
                          </p>
                          <a
                            href={
                              profile.company_website.startsWith('http')
                                ? profile.company_website
                                : `https://${profile.company_website}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex max-w-full items-center gap-2 text-sm font-black text-[#FC6013] transition hover:text-primary"
                          >
                            <span className="truncate">
                              {profile.company_website}
                            </span>
                            <ExternalLink className="h-4 w-4 shrink-0" />
                          </a>
                        </div>
                      )}

                      {profile.phone && (
                        <div className="min-w-0">
                          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                            {t('contacts')}
                          </p>
                          <a
                            href={`tel:${profile.phone}`}
                            className="mt-2 inline-flex max-w-full items-center gap-2 text-sm font-black text-[#FC6013] transition hover:text-primary"
                          >
                            <span className="truncate">{profile.phone}</span>
                            <ExternalLink className="h-4 w-4 shrink-0" />
                          </a>
                        </div>
                      )}

                      {profile.email && (
                        <div className="min-w-0">
                          <p className="text-xs font-black uppercase tracking-wide text-slate-400">
                            {t('email')}
                          </p>
                          <a
                            href={`mailto:${profile.email}`}
                            className="mt-2 inline-flex max-w-full items-center gap-2 text-sm font-black text-[#FC6013] transition hover:text-primary"
                          >
                            <span className="truncate">{profile.email}</span>
                            <ExternalLink className="h-4 w-4 shrink-0" />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="w-full rounded-[28px] border border-slate-200 bg-white/80 p-4 shadow-sm sm:w-[330px] lg:mt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[12px] font-black uppercase leading-4 tracking-[0.18em] text-primary">
                        Profile
                        <br />
                        Visibility
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-black ${profileVisibility === 'PUBLIC'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                        }`}
                    >
                      {profileVisibility}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleProfileVisibilityChange('PUBLIC')}
                      disabled={isUpdatingProfileVisibility}
                      className={`h-12 rounded-2xl px-4 text-sm font-black transition ${profileVisibility === 'PUBLIC'
                          ? 'bg-primary text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:text-primary'
                        }`}
                    >
                      Public
                    </button>

                    <button
                      type="button"
                      onClick={() => handleProfileVisibilityChange('HIDDEN')}
                      disabled={isUpdatingProfileVisibility}
                      className={`h-12 rounded-2xl px-4 text-sm font-black transition ${profileVisibility === 'HIDDEN'
                          ? 'bg-primary text-white shadow-sm'
                          : 'border border-slate-200 bg-white text-slate-700 hover:border-primary/40 hover:text-primary'
                        }`}
                    >
                      Hidden
                    </button>
                  </div>

                  <div className="mt-3 flex flex-col gap-2.5">
                    <button
                      onClick={handleShareProfile}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#5f2dbd] px-4 text-sm font-black text-white shadow-sm transition hover:bg-[#4e23a2]"
                    >
                      {shareCopied ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <Share2 className="h-4 w-4" />
                      )}
                      {shareCopied ? t('copied') || 'Copied!' : t('share')}
                    </button>

                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="sticky top-0 z-30 mt-4 rounded-[24px] border border-slate-200 bg-white/90 p-1.5 shadow-sm backdrop-blur-xl">
            <div className="flex gap-1.5 overflow-x-auto">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`min-w-[140px] flex-1 rounded-[18px] px-4 py-3 text-sm font-black transition ${isActive
                        ? 'bg-[#5f2dbd] text-white shadow-sm'
                        : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      <div className='px-4 md:px-0 lg:px-0 sm:px-4'>
        <main className={`${pageShellClass} relative z-10 pb-14 pt-5 md:pb-20`}>
          {activeTab === 'profile' && profile && (() => {
            const hubSteps = [
              { label: 'Company name and location', detail: 'The required Creative Hub details from signup', done: Boolean(profile.company_name && profile.location), weight: 30, action: () => router.push(`/${locale}/complete-profile`), actionLabel: t('edit') },
              { label: t('completionPhoto'), detail: t('completionPhotoDetail'), done: Boolean(profileImageFileId || profile.profile_image_url), weight: 15 },
              { label: t('completionBio'), detail: t('completionBioDetail'), done: (profile.short_bio || '').trim().length >= 350, weight: 15 },
              { label: t('completionSocials'), detail: t('completionSocialsDetail', { count: socialLinks.length }), done: socialLinks.length >= 2, weight: 15, action: () => setShowAddSocialLinksModal(true), actionLabel: t('connect') },
              { label: t('completionPortfolio'), detail: t('completionPortfolioDetail', { count: Math.min(portfolioItems.length, 3) }), done: portfolioItems.length >= 3, weight: 15, action: () => { setActiveTab('posts'); setTimeout(() => portfolioSectionRef.current?.openAddModal(), 0); }, actionLabel: t('add') },
              { label: t('completionAvailability'), detail: t(profile.availability_status === 'BOOKED' ? 'availabilityBooked' : profile.availability_status === 'NOT_AVAILABLE' ? 'availabilityNotAvailable' : 'availabilityOpen'), done: Boolean(profile.availability_status), weight: 10 },
            ];
            const hubCompletion = hubSteps.reduce((total, step) => total + (step.done ? step.weight : 0), 0);
            return (
              <section className="mb-5 rounded-3xl border border-[#e4d8ff] bg-gradient-to-b from-[#fbf9ff] to-white p-5 md:p-6">
                <h2 className="flex flex-wrap items-center gap-2 text-xl font-black text-slate-900">
                  <span>{t('completeYourProfile')}</span>
                  <span className="rounded-full bg-[#f1eaff] px-3 py-1 font-body text-base font-bold text-[#582898]">{hubCompletion}%</span>
                </h2>
                <p className="mt-1 text-sm text-slate-500">{t('ownerOnlyCompletionHelp')}</p>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#eee7f8]"><div className="h-full rounded-full bg-gradient-to-r from-[#d81440] to-[#582898]" style={{ width: `${hubCompletion}%` }} /></div>
                <p className="mt-3 text-sm font-semibold text-[#582898]">{hubCompletion >= 80 ? t('profileBoosted') : t('profileReachEighty')}</p>
                <div className="mt-5 grid gap-3 md:grid-cols-2">
                  {hubSteps.map((step) => (
                    <div key={step.label} className={`flex items-center gap-3 rounded-2xl border p-4 ${step.done ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-white'}`}>
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${step.done ? 'bg-emerald-600 text-white' : 'bg-[#f5efff] text-[#582898]'}`}>{step.done ? '✓' : `+${step.weight}`}</span>
                      <div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-900">{step.label}</p><p className="mt-0.5 text-xs text-slate-500">{step.detail}</p></div>
                      {!step.done && step.action && <button type="button" onClick={step.action} className="rounded-full border border-[#582898] px-3 py-1.5 text-xs font-bold text-[#582898] hover:bg-[#f5efff]">{step.actionLabel}</button>}
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}
          {activeTab === 'profile' && profile && profile.is_verified === true && (
            <div className="mb-5 flex flex-col gap-3 rounded-3xl border border-green-200 bg-green-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-semibold text-green-800">
                Your profile is verified.
              </p>

              <button
                type="button"
                onClick={() => setShowVerificationRequestsModal(true)}
                className="rounded-2xl bg-[#5f2dbd] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5126a5]"
              >
                View all requests
              </button>
            </div>
          )}

          {activeTab === 'profile' && profile &&
            (profile.is_verified === false ||
              profile.is_verified === undefined) &&
            (hasSubmittedVerificationRequest ? (
              <div className="mb-5 flex flex-col gap-3 rounded-3xl border border-[#ddd2f1] bg-[#f7f3ff] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-semibold text-[#3f2b63]">
                  You have submitted verification request(s).
                </p>

                <button
                  type="button"
                  onClick={() => setShowVerificationRequestsModal(true)}
                  className="rounded-2xl bg-[#5f2dbd] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#5126a5]"
                >
                  View all requests
                </button>
              </div>
            ) : (
              <div className="mb-5">
                <VerificationBanner
                  userName={displayName || profile.official_name || 'User'}
                  profileId={profile.id || ''}
                  onVerified={() => {
                    queryClient.invalidateQueries({
                      queryKey: ['currentUserProfile'],
                    });
                    queryClient.invalidateQueries({
                      queryKey: ['verificationRequests', profile?.id],
                    });
                  }}
                />
              </div>
            ))}

          {activeTab === 'posts' && profile?.id ? (
            <div className="w-full">
              {isLoadingPortfolio ? (
                <div className="rounded-3xl border border-slate-200 bg-white py-14">
                  <Loading message={t('loadingPortfolio')} size="sm" />
                </div>
              ) : portfolioItems.length === 0 ? (
                <ProfileTabEmptyState title={t('noPortfolioItemsYet')} description={t('addPortfolioItems')} action={<button onClick={() => portfolioSectionRef.current?.openAddModal()} className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#f2ebff] px-5 py-3 text-sm font-bold text-[#582898] transition hover:bg-[#e9ddff]"><Plus className="h-4 w-4" />{t('add-item')}</button>} />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  {portfolioItems.map((item: PortfolioItem, index: number) => {
                    const isVideo =
                      item.item_type === PortfolioItemType.VIDEO_EMBED;
                    const isExternalLink =
                      item.item_type === PortfolioItemType.EXTERNAL_LINK;
                    const mediaSrc = getPortfolioThumbnail(item);
                    const caption = getItemCaption(item);
                    const domain = getExternalDomain((item as any).external_url);

                    let rowSpan = 1;
                    let colSpan = 1;
                    let rowStart = 1;
                    let colStart = 1;

                    if (index === 0) {
                      rowStart = 1;
                      colStart = 1;
                    } else if (index === 1) {
                      rowStart = 1;
                      colStart = 2;
                    } else if (index === 2) {
                      rowStart = 1;
                      colStart = 3;
                      rowSpan = 2;
                    } else if (index === 3) {
                      rowStart = 2;
                      colStart = 1;
                    } else if (index === 4) {
                      rowStart = 2;
                      colStart = 2;
                    } else {
                      const position = index - 5;
                      const cycle = Math.floor(position / 5);
                      const cyclePosition = position % 5;

                      if (cyclePosition === 0) {
                        rowStart = 3 + cycle * 2;
                        colStart = 1;
                        rowSpan = 2;
                      } else if (cyclePosition === 1) {
                        rowStart = 3 + cycle * 2;
                        colStart = 2;
                      } else if (cyclePosition === 2) {
                        rowStart = 3 + cycle * 2;
                        colStart = 3;
                      } else if (cyclePosition === 3) {
                        rowStart = 4 + cycle * 2;
                        colStart = 2;
                      } else {
                        rowStart = 4 + cycle * 2;
                        colStart = 3;
                      }
                    }

                    const gridStyles: React.CSSProperties = isMobile
                      ? {
                        minHeight: '300px',
                        height: '100%',
                      }
                      : {
                        gridRowStart: rowStart,
                        gridRowEnd: rowStart + rowSpan,
                        gridColumnStart: colStart,
                        gridColumnEnd: colStart + colSpan,
                        minHeight: rowSpan === 2 ? '600px' : '300px',
                        height: '100%',
                      };

                    return (
                      <PortfolioCard
                        key={item.id}
                        item={item}
                        gridStyles={gridStyles}
                        mediaSrc={mediaSrc}
                        isVideo={isVideo}
                        isExternalLink={isExternalLink}
                        domain={domain}
                        caption={caption}
                        displayName={displayName}
                        getProfileImageSrc={getProfileImageSrc}
                        onSelect={() => setViewingItem(item.id)}
                        onEdit={(item) =>
                          portfolioSectionRef.current?.editItem(item)
                        }
                        onDelete={(item) =>
                          portfolioSectionRef.current?.deleteItem(item)
                        }
                      />
                    );
                  })}
                </div>
              )}

              {viewingItem && (
                <PortfolioItemViewModal
                  item={null}
                  itemId={viewingItem}
                  isOpen={!!viewingItem}
                  onClose={() => setViewingItem(null)}
                  displayName={displayName}
                  profileImageFileId={profileImageFileId}
                  profileId={profile.id}
                  categoryName={
                    profile.professional_categories?.[0]?.category_name
                  }
                  userName={profile.username || ''}
                />
              )}
            </div>
          ) : activeTab === 'posts' ? (
            <div className="rounded-[18px] bg-white">
              {isLoadingPortfolio ? (
                <Loading message={t('loadingPortfolio')} size="sm" />
              ) : (
                <ProfileTabEmptyState title={t('noPortfolioItemsYet')} description={t('addPortfolioItems')} />
              )}
            </div>
          ) : null}

          {activeTab === 'creators' && (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <h2 className="mb-3 text-2xl font-black text-slate-900">
                {t('creators')}
              </h2>

              <p className="text-base leading-7 text-slate-600">
                {t('creatorsContent')}
              </p>
            </div>
          )}

          {activeTab === 'services' && profile?.id && (
            <div className="w-full">
              <ServicesSection
                ref={servicesSectionRef}
                profileId={profile.id}
                displayName={displayName}
                profileImageSrc={getProfileImageSrc() || '/images/profile.png'}
                isLoggedIn={!!authSnapshot.token}
                onRequireAuth={() => router.replace(`/${locale}/login`)}
              />
            </div>
          )}

          {activeTab === 'products' && profile?.id && (
            <div className="w-full">
              <MyProductsTab locale={locale} profile={profile} />
            </div>
          )}

          <VerificationRequestsModal
            isOpen={showVerificationRequestsModal}
            onClose={() => setShowVerificationRequestsModal(false)}
            requests={verificationRequests}
            isLoading={isLoadingVerificationRequests}
            errorMessage={
              verificationRequestsError
                ? 'Failed to load verification requests.'
                : null
            }
          />
          <AddSocialLinksModal
            isOpen={showAddSocialLinksModal}
            onClose={() => setShowAddSocialLinksModal(false)}
            profileId={profile?.id || ''}
          />
        </main>
      </div>
    </div>
  );
}

export default withAuth(CreativeHubProfilePage, {
  allowedRoles: ['CREATIVE_HUB'],
});
