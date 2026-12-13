'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import Image from 'next/image';
import {
  getProfileByUsername,
  getProfilePortfolioItems,
  getProfileSocialLinks,
  getFileInfo,
  getProfileServices,
  ProfileService,
  getCurrentUserProfile
} from '@/services/profile';
import { getPublicProfileUrl } from '@/utils/profileUrl';
import { getStreamUrl } from '@/utils/portfolioHelpers';
import { getAuthToken } from '@/services/auth';
import { followCreator, getFollowedCreators, unfollowCreator } from '@/services/audience-dashboard';
import LocalizedNotFoundPage from '@/components/LocalizedNotFoundPage';
import { ProfileReviewModal } from '@/components/profile/ProfileReviewModal';
import { ProfileRatingDisplay } from '@/components/profile/ProfileRatingDisplay';
import CreativePublicProfileLayout from '@/components/profile/CreativePublicProfileLayout';
import { Briefcase } from 'lucide-react';

import PortfolioItemViewModal from '@/components/PortfolioItemViewModal';
import PortfolioSection from '@/components/PortfolioSection';
import WorkWithMeModal from '@/components/portfolio/WorkWithMeModal';
import VerificationBanner from '@/components/VerificationBanner';
import SocialProof from '@/components/profile/SocialProof';
import {
  formatFollowerCount,
  getVerifiedSocialSummary,
  toSocialProofAccounts,
} from '@/utils/social-proof';

const ResumePdfModal = dynamic(() => import('@/components/ResumePdfModal'), { ssr: false });

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations('profile');
  const username = params.username as string;

  const replacePortfolioParam = (portfolioId: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (portfolioId) {
      params.set('portfolioItemId', portfolioId);
    } else {
      params.delete('portfolioItemId');
    }
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  // Sync modal state with URL
  useEffect(() => {
    const portfolioId = searchParams.get('portfolioItemId');
    setSelectedItemId(portfolioId);
  }, [searchParams]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromLocation = () => {
      const params = new URLSearchParams(window.location.search);
      const portfolioId = params.get('portfolioItemId');
      setSelectedItemId(portfolioId);
    };
    window.addEventListener('popstate', syncFromLocation);
    return () => window.removeEventListener('popstate', syncFromLocation);
  }, []);

  const [activeTab, setActiveTab] = useState<'portfolio' | 'services'>('portfolio');
  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(null);
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => searchParams.get('portfolioItemId'));
  const [copyToast, setCopyToast] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [showWorkWithMeModal, setShowWorkWithMeModal] = useState(false);

  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const isLoggedIn = typeof window !== 'undefined' && !!getAuthToken();

  // Helper function to extract file ID from URL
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
    } catch {
      // Silently fail
    }
    return null;
  };

  // Helper function to construct public stream URL from fileId or filename
  const getPublicStreamUrl = (fileId?: string | null, filename?: string | null): string | null => {
    if (fileId) {
      return getStreamUrl(fileId);
    }
    if (filename) {
      return getStreamUrl(filename);
    }
    return null;
  };

  // Use React Query to fetch profile by username
  const { data: profile, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['publicProfile', username],
    queryFn: async () => {
      if (!username) {
        throw new Error('Username is required');
      }
      const response = await getProfileByUsername(username);
      return response.data;
    },
    enabled: !!username,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  const error = queryError ? (queryError as any)?.response?.data?.message || t('failedToLoadProfile') : null;

  // Fetch current user's profile to check ownership
  const { data: currentUserProfile, isLoading: isCheckingOwner } = useQuery({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      try {
        const response = await getCurrentUserProfile();
        return response.data;
      } catch (error) {
        // User is not logged in or token is invalid
        return null;
      }
    },
    enabled: isLoggedIn,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Check if the current user is the owner of this profile
  const isOwner = currentUserProfile?.id === profile?.id;
  const profileUserId = (profile as any)?.user_id as string | undefined;
  const isCreativeProfile =
    profile?.user_type === 'CREATIVE_ARTIST' ||
    profile?.user_type === 'CREATIVE_HUB' ||
    profile?.user_type === 'CREATIVE_SUPPORTER';

  useEffect(() => {
    if (!isLoggedIn || !profileUserId || isOwner) return;
    let cancelled = false;
    getFollowedCreators()
      .then((creators) => {
        if (!cancelled) {
          setIsFollowing(creators.some((creator) => creator.organiserUserId === profileUserId));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, profileUserId, isOwner]);

  const toggleFollow = async () => {
    if (!isLoggedIn) {
      router.push(`/${locale}/signin`);
      return;
    }
    if (!profileUserId || followLoading) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await unfollowCreator(profileUserId);
        setIsFollowing(false);
      } else {
        await followCreator(profileUserId);
        setIsFollowing(true);
      }
    } catch {
      // Keep the previous state; the API guard already shows auth errors.
    } finally {
      setFollowLoading(false);
    }
  };

  // Fetch social links for the profile
  const { data: socialLinksData, isLoading: isSocialDataLoading } = useQuery({
    queryKey: ['publicProfileSocialLinks', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const response = await getProfileSocialLinks(profile.id);
      return response.data || [];
    },
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });

  const socialLinks = socialLinksData || [];
  const socialProofAccounts = toSocialProofAccounts(socialLinks);
  const availabilityStatus =
    ((profile as any)?.availability_status as
      | 'OPEN_TO_WORK'
      | 'BOOKED'
      | 'NOT_AVAILABLE'
      | undefined) || 'OPEN_TO_WORK';
  const availabilityLabel =
    availabilityStatus === 'BOOKED'
      ? t('availabilityBooked')
      : availabilityStatus === 'NOT_AVAILABLE'
        ? t('availabilityNotAvailable')
        : t('availabilityOpen');
  const {
    totalAudience: totalSocialAudience,
    channelCount: verifiedSocialChannelCount,
    hasVerifiedPresence,
  } = getVerifiedSocialSummary(socialLinks, (profile as any)?.social_trust);

  // Fetch services for the profile
  const { data: servicesData, isLoading: isLoadingServices } = useQuery({
    queryKey: ['publicProfileServices', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      const response = await getProfileServices(profile.id);
      const data = response?.data;
      return Array.isArray(data) ? data : [];
    },
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 2,
  });
  const services: ProfileService[] = (Array.isArray(servicesData) ? servicesData : [])
    .filter((service: any) => (service?.visibility || 'PUBLIC') !== 'PRIVATE');

  // Fetch resume file info if resume_file_id exists
  const { data: resumeFileInfo } = useQuery({
    queryKey: ['publicProfileResume', profile?.resume_file_id],
    queryFn: async () => {
      if (!profile?.resume_file_id) return null;
      try {
        const fileInfo = await getFileInfo(profile.resume_file_id);
        return {
          originalName: fileInfo.originalName || fileInfo.filename || "Resume",
          filename: fileInfo.filename || fileInfo.originalName || null,
          fileId: profile.resume_file_id,
        };
      } catch (error) {
        console.error('Error fetching resume file info:', error);
        return null;
      }
    },
    enabled: !!profile?.resume_file_id,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });

  // Extract file IDs when profile is loaded
  useEffect(() => {
    if (profile) {
      // Extract profile image file ID
      if (profile.profile_image_file_id) {
        setProfileImageFileId(profile.profile_image_file_id);
      } else if (profile.profile_image_url) {
        const fileId = extractFileIdFromUrl(profile.profile_image_url);
        if (fileId) {
          setProfileImageFileId(fileId);
        }
      }

      // Extract banner image file ID
      if (profile.banner_image_file_id) {
        setBannerImageFileId(profile.banner_image_file_id);
      } else if (profile.banner_image_url) {
        const fileId = extractFileIdFromUrl(profile.banner_image_url);
        if (fileId) {
          setBannerImageFileId(fileId);
        }
      }
    }
  }, [profile]);

  const userType = profile?.user_type || '';

  const pageSize = 8;

  const {
    data: portfolioPages,
    isLoading: isLoadingPortfolio,
    error: portfolioError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['publicProfilePortfolioItems', profile?.id],
    queryFn: async ({ pageParam = 1 }) => {
      if (!profile?.id) {
        return { items: [], nextPage: undefined, total: 0 };
      }
      const response = await getProfilePortfolioItems(profile.id, {
        page: pageParam,
        limit: pageSize,
        is_published: true,
      });
      const itemsData = response.data || [];
      const hasMore =
        typeof response.hasNextPage === 'boolean'
          ? response.hasNextPage
          : response.page && response.limit && typeof response.total === 'number'
            ? response.page * response.limit < response.total
            : itemsData.length === pageSize;

      return {
        items: itemsData,
        nextPage: hasMore ? pageParam + 1 : undefined,
        total: response.total,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    enabled: !!profile?.id,
    staleTime: 1000 * 60 * 2,
    initialPageParam: 1,
  });

  const portfolioItems = useMemo(
    () =>
      (portfolioPages?.pages.flatMap((page) => page?.items || []) || [])
        .filter((item: any) => (item?.visibility || 'PUBLIC') !== 'PRIVATE'),
    [portfolioPages]
  );

  useEffect(() => {
    if (!hasNextPage || !loadMoreRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  // Compute skills from profile data
  const computedSkills = profile?.creative_skills?.map((skill: any) => skill.skill?.skill_name || skill.skill_name || '').filter(Boolean) || [];

  // Compute primary category from profile data
  const computedPrimaryCategory = useMemo(() => {
    if (profile?.professional_categories && Array.isArray(profile.professional_categories) && profile.professional_categories.length > 0) {
      const primary = profile.professional_categories.filter(cat => cat != null).find((cat: any) => {
        if (cat.display_order !== undefined && cat.display_order === 0) return true;
        if (cat.category?.display_order !== undefined && cat.category.display_order === 0) return true;
        return false;
      });

      if (primary) {
        const categoryName = primary.category_name || primary.category?.category_name || '';
        const categoryDescription = primary.description || primary.category?.description || '';
        if (categoryName) {
          return {
            name: categoryName,
            description: categoryDescription,
          };
        }
      }
    }
    return null;
  }, [profile]);

  const displayName = profile?.stage_name || profile?.official_name || 'User';
  const profileCategory =
    computedPrimaryCategory?.name ||
    profile?.professional_categories?.[0]?.category_name ||
    profile?.professional_categories?.[0]?.category?.category_name ||
    '';
  const titleList = Array.isArray(profile?.title)
    ? profile.title.filter((value: unknown) => typeof value === 'string' && value.trim())
    : typeof profile?.title === 'string' && profile.title.trim()
      ? [profile.title]
      : [];
  const primaryService = services[0]?.service_name || titleList[0] || profileCategory;
  const workModeValue =
    (profile as any)?.work_mode ||
    (profile as any)?.work_preference ||
    (profile as any)?.work_arrangement ||
    '';
  const workMode = Array.isArray(workModeValue) ? workModeValue.join(' · ') : String(workModeValue || '');
  const isPhonePublic = Boolean((profile as any)?.isPhonePublic ?? (profile as any)?.is_phone_public);
  const isEmailPublic = Boolean((profile as any)?.isEmailPublic ?? (profile as any)?.is_email_public);
  const profileViewsValue = (profile as any)?.views_count ?? (profile as any)?.profile_views;
  const profileViews = profileViewsValue == null || !Number.isFinite(Number(profileViewsValue))
    ? null
    : Number(profileViewsValue);
  const bannerImageUrl = bannerImageFileId
    ? getPublicStreamUrl(bannerImageFileId) || profile?.banner_image_url || null
    : profile?.banner_image_url || null;

  // No default image - use placeholder instead

  const publicProfileUrl = profile ? getPublicProfileUrl(profile.username, locale, profile.user_type) : '';


  // Helper to get profile image stream URL
  const getProfileImageStreamSrc = (): string => {
    if (profileImageFileId) {
      const streamUrl = getPublicStreamUrl(profileImageFileId);
      if (streamUrl) return streamUrl;
    }
    return profile?.profile_image_url || '/images/profile.png';
  };

  const itemsForModal = portfolioItems;
  const selectedItem = useMemo(
    () => itemsForModal.find((item) => item.id === selectedItemId),
    [itemsForModal, selectedItemId]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="relative px-4 md:px-8 lg:px-16">
          <div className="mx-auto w-full md:max-w-[96rem] flex flex-col xl:flex-row gap-6 xl:gap-8 pt-6 pb-4 md:pt-8 md:pb-6 relative z-10">
            {/* Left Sidebar Skeleton */}
            <aside className="w-full xl:w-[320px] 2xl:w-[360px] xl:shrink-0 h-full">
              <ProfileSidebarSkeleton />
            </aside>
            {/* Right Main Content Skeleton */}
            <main className="flex-1 min-w-0 rounded-lg">
              <BannerSkeleton />
              <div className="mt-6 h-64 rounded-2xl bg-white animate-pulse" />
            </main>
          </div>
        </div>
      </div>
    );
  }

  const isProfileHidden = ((profile as any)?.visibility === 'HIDDEN');

  // If profile is hidden and user is logged in, wait for ownership check to complete
  if (isProfileHidden && isLoggedIn && isCheckingOwner) {
    return (
      <div className="min-h-screen bg-gray-100">
        <div className="relative px-4 md:px-8 lg:px-16">
          <div className="mx-auto w-full md:max-w-[96rem] flex flex-col xl:flex-row gap-6 xl:gap-8 pt-6 pb-4 md:pt-8 md:pb-6 relative z-10">
            {/* Left Sidebar Skeleton */}
            <aside className="w-full xl:w-[320px] 2xl:w-[360px] xl:shrink-0 h-full">
              <ProfileSidebarSkeleton />
            </aside>
            {/* Right Main Content Skeleton */}
            <main className="flex-1 min-w-0 rounded-lg">
              <BannerSkeleton />
              <div className="mt-6 h-64 rounded-2xl bg-white animate-pulse" />
            </main>
          </div>
        </div>
      </div>
    );
  }

  // Show not found page if:
  // 1. There's an error, OR
  // 2. Profile doesn't exist, OR
  // 3. Profile is hidden AND user is not the owner
  if (error || !profile || (isProfileHidden && !isOwner)) {
    return <LocalizedNotFoundPage />;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Hidden Profile Warning Banner - Only shown to owner */}
      {isOwner && isProfileHidden && (
        <div className="bg-yellow-50 border-b border-yellow-200">
          <div className="mx-auto w-full md:max-w-[96rem] px-4 md:px-8 lg:px-16 py-3">
            <div className="flex items-center gap-2 text-yellow-800">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-sm font-medium">
                {t('profileHiddenWarning')}
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Main Content */}
      <div className="relative px-4 md:px-8 lg:px-16">
        <div className="mx-auto w-full md:max-w-[96rem] flex flex-col xl:flex-row gap-6 xl:gap-8 pt-6 pb-4 md:pt-8 md:pb-6 relative z-10">
          {/* Left Sidebar - Profile Information */}
          <aside className="w-full xl:w-[320px] 2xl:w-[360px] xl:shrink-0 h-full">
            {/* Profile Card */}
            <div className="bg-white border border-[#f6adc1] rounded-md overflow-hidden h-full flex flex-col">
              {/* Profile Picture */}
              <div className="w-full h-[280px] overflow-hidden relative border-b border-[#f6adc1]">
                <ImagePlaceholder
                  className="absolute inset-0 w-full h-full bg-gradient-to-br from-gray-100 to-gray-200"
                  size="lg"
                />
                {(() => {
                  const streamUrl = profileImageFileId ? getPublicStreamUrl(profileImageFileId) : null;
                  const finalSrc = streamUrl || profile?.profile_image_url;

                  if (streamUrl && profileImageFileId) {
                    return (
                      <Image
                        key={`profile-public-stream-${profileImageFileId}-${profile?.id || 'default'}`}
                        src={streamUrl}
                        alt={displayName}
                        fill
                        className="object-cover object-top group-hover:opacity-90 transition-opacity duration-200"
                        priority
                        unoptimized={true}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.style.display = 'none';
                        }}
                      />
                    );
                  }

                  if (profile?.profile_image_url) {
                    return (
                      <Image
                        key={`profile-public-${profile?.profile_image_url}-${profile?.id || 'default'}`}
                        src={finalSrc}
                        alt={displayName}
                        fill
                        className="object-cover"
                        priority
                        unoptimized={true}
                        onError={(e) => {
                          const img = e.target as HTMLImageElement;
                          img.style.display = 'none';
                        }}
                      />
                    );
                  }

                  return null;
                })()}
                <div
                  className={`absolute bottom-3 left-3 z-20 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm ${
                    availabilityStatus === 'OPEN_TO_WORK'
                      ? 'border-emerald-100 bg-[#effff7] text-emerald-800'
                      : availabilityStatus === 'BOOKED'
                        ? 'border-amber-100 bg-amber-50 text-amber-800'
                        : 'border-gray-200 bg-gray-100 text-gray-600'
                  }`}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      availabilityStatus === 'OPEN_TO_WORK'
                        ? 'bg-emerald-500 ring-4 ring-emerald-100'
                        : availabilityStatus === 'BOOKED'
                          ? 'bg-amber-500 ring-4 ring-amber-100'
                          : 'bg-gray-400 ring-4 ring-gray-200'
                    }`}
                  />
                  {availabilityLabel}
                </div>
              </div>
              <div className="p-4 sm:p-6 flex-1 flex flex-col overflow-y-auto">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-2xl sm:text-3xl font-extrabold uppercase text-[#d81440] leading-tight break-words">{displayName}</p>
                    {profile?.user_type && (
                      <p className="text-xs sm:text-sm text-gray-600 mt-1 font-medium">
                        {profile.user_type === 'CREATIVE_ARTIST' ? 'Creative Artist' : 
                         profile.user_type === 'CREATIVE_SUPPORTER' ? 'Creative Supporter' : 
                         profile.user_type === 'CLIENT' ? 'Client' : 
                         profile.user_type === 'CREATIVE_HUB' ? 'Creative Hub' : profile.user_type}
                      </p>
                    )}
                  </div>
                </div>

                {userType === 'CREATIVE_ARTIST' && hasVerifiedPresence && (
                  <div className="mb-6">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#eaf9f1] px-3 py-1.5 text-xs font-bold text-[#067647]">
                      <span aria-hidden="true">✓</span>
                      {t('verifiedSocialPresence')}
                    </span>
                    <p className="mt-3 text-sm text-[#667085]">
                      <strong className="font-bold text-[#16181d]">
                        {formatFollowerCount(locale, totalSocialAudience)}
                      </strong>{' '}
                      {t('followersAcrossChannels', { count: verifiedSocialChannelCount })}
                    </p>
                  </div>
                )}

                {/* Profile Rating Section */}
                {profile?.id && (
                  <div className="mb-6">
                    <ProfileRatingDisplay
                      creativeId={profile.id}
                      onReviewClick={() => setShowReviewModal(true)}
                      className="mb-3"
                    />
                  </div>
                )}

                {isCreativeProfile && profileUserId && !isOwner && (
                  <button
                    type="button"
                    onClick={() => void toggleFollow()}
                    disabled={followLoading}
                    className={`mb-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      isFollowing
                        ? 'border border-[#5f2dbd]/30 bg-[#f3e9ff] text-[#5f2dbd] hover:bg-[#e9dcff]'
                        : 'bg-[#5f2dbd] text-white hover:bg-[#4c239b]'
                    }`}
                  >
                    <svg className="h-4 w-4" fill={isFollowing ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                    </svg>
                    {followLoading ? 'Updating...' : isFollowing ? 'Following' : 'Follow creator'}
                  </button>
                )}

                {/* Personal Information Section */}
                <div className="mb-6">
                  <div className="space-y-2 text-sm">
                    {profile.phone && ((profile as any).isPhonePublic || (profile as any).is_phone_public) && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span>{profile.phone}</span>
                      </div>
                    )}

                    {/* Public Profile URL Card */}
                    {profile?.username && (
                      <div className="p-3 bg-[#5f2dbd] rounded-2xl">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                            </svg>
                          </div>
                          <p className="text-sm font-semibold text-white uppercase tracking-wide">
                            {t('copyProfileUrl')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 bg-white rounded-xl p-2 border border-white/60">
                          <p className="text-xs truncate text-[#5f2dbd] break-all flex-1 font-medium">
                            {publicProfileUrl}
                          </p>
                          <button
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(publicProfileUrl);
                                setUrlCopied(true);
                                setCopyToast(true);
                                setTimeout(() => {
                                  setUrlCopied(false);
                                  setCopyToast(false);
                                }, 2000);
                              } catch (err) {
                                console.error("Failed to copy URL:", err);
                              }
                            }}
                            className={`p-2 rounded-lg transition-all flex-shrink-0 ${urlCopied
                              ? 'bg-green-100 text-green-600'
                              : 'bg-[#f3e9ff] text-[#5f2dbd] hover:bg-[#e5d4ff]'
                              }`}
                            title={urlCopied ? t('copied') : t('copyUrl')}
                          >
                            {urlCopied ? (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                              </svg>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                    {profile.location && (
                      <div className="flex items-center gap-2 text-gray-600">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{profile.location}</span>
                      </div>
                    )}
                    {(!(profile.phone && ((profile as any).isPhonePublic || (profile as any).is_phone_public)) && !profile.username && !profile.location) && (
                      <p className="text-xs text-gray-500">{t('noPersonalInformation')}</p>
                    )}
                  </div>
                </div>

                {/* Social Links Section */}
                {socialLinks && socialLinks.length > 0 && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-primary mb-3">{t('socialLinks.title')}</p>
                    <div className="flex flex-wrap gap-2">
                      {socialLinks.filter(link => link != null).map((link: SocialLink) => (
                        <a
                          key={link.id}
                          href={link.profile_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-9 h-9 rounded-full border-2 border-[#d81440] bg-white flex items-center justify-center hover:bg-gray-50 hover:border-primary transition-colors"
                          title={link.profile_url}
                        >
                          {getSocialIcon(link.profile_url)}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Skills Section - Shown for CLIENT and CREATIVE_ARTIST */}
                {(userType === 'CLIENT' || userType === 'CREATIVE_ARTIST') && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-primary mb-3">{t('skills')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {computedSkills.length > 0 ? (
                        computedSkills.map((skill: string, index: number) => {
                          const colors = getSkillColor(skill);
                          return (
                            <span
                              key={index}
                              className={`whitespace-nowrap rounded-full border text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 ${colors.bg} ${colors.text} ${colors.border}`}
                            >
                              {skill}
                            </span>
                          );
                        })
                      ) : (
                        <p className="text-sm text-gray-500">{t('noSkills')}</p>
                      )}
                    </div>
                  </div>
                )}

                {/* Education Section - Shown for CLIENT and CREATIVE_ARTIST */}
                {(userType === 'CLIENT' || userType === 'CREATIVE_ARTIST') && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-primary mb-2">{t('education')}</p>
                    {formalEducation ? (
                      <>
                        <button
                          onClick={() => setExpandedEducation(!expandedEducation)}
                          className="w-full text-left text-sm text-gray-600 hover:text-gray-900 transition-colors flex items-center justify-between"
                        >
                          <span>{formalEducation.institution_name || formalEducation.institution || t('noInstitution')}</span>
                          <svg
                            className={`w-4 h-4 transition-transform ${expandedEducation ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {expandedEducation && (
                          <div className="mt-2 space-y-1 text-xs text-gray-500 pl-2">
                            {formalEducation.degree_type && (
                              <p><span className="font-medium">{t('degreeLabel')}:</span> {formalEducation.degree_type}</p>
                            )}
                            {formalEducation.field_of_study && (
                              <p><span className="font-medium">{t('fieldLabel')}:</span> {formalEducation.field_of_study}</p>
                            )}
                            {formalEducation.start_date && (
                              <p><span className="font-medium">{t('startLabel')}:</span> {new Date(formalEducation.start_date).getFullYear()}</p>
                            )}
                            {formalEducation.end_date && (
                              <p><span className="font-medium">{t('endLabel')}:</span> {new Date(formalEducation.end_date).getFullYear()}</p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">{t('noFormalEducation')}</p>
                    )}
                  </div>
                )}

                {/* Certificates Section - Shown for CLIENT and CREATIVE_ARTIST */}
                {(userType === 'CLIENT' || userType === 'CREATIVE_ARTIST') && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-primary mb-2">{t('certificatesTitle')}</p>
                    {firstCertificate ? (
                      <>
                        <button
                          onClick={() => setExpandedCertificates(!expandedCertificates)}
                          className="w-full text-left text-sm text-gray-600 hover:text-gray-900 transition-colors flex items-center justify-between"
                        >
                          <span>{firstCertificate.certificate_name || firstCertificate.name || t('defaultCertificate')}</span>
                          <svg
                            className={`w-4 h-4 transition-transform ${expandedCertificates ? 'rotate-180' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {expandedCertificates && (
                          <div className="mt-2 space-y-1 text-xs text-gray-500 pl-2">
                            {firstCertificate.issuing_organization && (
                              <p><span className="font-medium">{t('organizationLabel')}:</span> {firstCertificate.issuing_organization}</p>
                            )}
                            {firstCertificate.issue_date && (
                              <p><span className="font-medium">{t('issueDateLabel')}:</span> {new Date(firstCertificate.issue_date).toLocaleDateString()}</p>
                            )}
                            {firstCertificate.expiry_date && (
                              <p><span className="font-medium">{t('expiryDateLabel')}:</span> {new Date(firstCertificate.expiry_date).toLocaleDateString()}</p>
                            )}
                            {firstCertificate.credential_id && (
                              <p><span className="font-medium">{t('credentialIdLabel')}:</span> {firstCertificate.credential_id}</p>
                            )}
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">{t('noCertificates')}</p>
                    )}
                  </div>
                )}

                {/* Work Experience Section - Shown for CLIENT and CREATIVE_ARTIST */}
                {(userType === 'CREATIVE_ARTIST') && (
                  <div className="mb-6">
                    <p className="text-sm font-semibold text-primary mb-2">{t('workExperience')}</p>
                    {profile?.work_experience && profile.work_experience.length > 0 ? (
                      <div className="space-y-3">
                        {profile.work_experience.filter((exp: any) => exp != null).map((exp: any, index: number) => (
                          <div key={exp.id || index} className="text-sm">
                            <p className="font-medium text-gray-900">
                              {exp.job_title}
                            </p>
                            <p className="text-gray-600">
                              {exp.company}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(() => {
                                try {
                                  const startDate = new Date(exp.start_date);
                                  const endDate = exp.end_date ? new Date(exp.end_date) : null;
                                  // Validate dates before calling toLocaleDateString
                                  if (isNaN(startDate.getTime())) {
                                    return exp.start_date + (exp.end_date ? ` - ${exp.end_date}` : ` - ${t('present')}`);
                                  }
                                  if (endDate && isNaN(endDate.getTime())) {
                                    return startDate.toLocaleDateString(locale, { month: 'short', year: 'numeric' }) + (exp.end_date ? ` - ${exp.end_date}` : ` - ${t('present')}`);
                                  }
                                  const startStr = startDate.toLocaleDateString(locale, { month: 'short', year: 'numeric' });
                                  const endStr = endDate ? endDate.toLocaleDateString(locale, { month: 'short', year: 'numeric' }) : t('present');
                                  return `${startStr} - ${endStr}`;
                                } catch {
                                  return exp.start_date + (exp.end_date ? ` - ${exp.end_date}` : ` - ${t('present')}`);
                                }
                              })()}
                            </p>
                            {exp.description && (
                              <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                {exp.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">{t('noWorkExperience')}</p>
                    )}
                  </div>
                )}

                {/* CV Section - Shown for CLIENT and CREATIVE_ARTIST */}
                {(userType === 'CLIENT' || userType === 'CREATIVE_ARTIST') && profile.resume_file_id && (
                  <div>
                    <p className="text-sm font-semibold text-[#d81440] mb-3 uppercase">{t('cv')}</p>
                    {resumeFileInfo?.fileId ? (
                      <button
                        type="button"
                        onClick={() => setShowResumeModal(true)}
                        className="bg-[#ffd319] rounded-xl p-4 flex items-center gap-4 hover:bg-[#f7c800] transition-colors cursor-pointer w-full"
                      >
                        <div className="w-12 h-12 rounded-xl bg-[#f71849] flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0 text-left">
                          <p className="text-sm font-semibold text-[#d81440] truncate">
                            {resumeFileInfo.originalName || (displayName ? `${displayName}'s ${t('cv')}` : t('cv'))}
                          </p>
                          <p className="text-xs text-[#d81440]">
                            {profile?.username ? `View ${profile.username}'s CV` : t('cv')}
                          </p>
                        </div>
                      </button>
                    ) : (
                      <div className="bg-gray-50 rounded-lg p-4 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {displayName ? `${displayName}'s ${t('cv')}` : t('cv')}
                          </p>
                          <p className="text-xs text-gray-500">{t('loading')}</p>
                        </div>
                      </div>
                    )}
                    {/* Resume PDF Modal */}
                    {resumeFileInfo?.fileId && (
                      <ResumePdfModal
                        isOpen={showResumeModal}
                        onClose={() => setShowResumeModal(false)}
                        pdfUrl={getStreamUrl(resumeFileInfo.fileId) || ''}
                        fileName={resumeFileInfo.originalName}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
          </aside>

          {/* Right Main Content */}
          <main className="flex-1 min-w-0 rounded-lg">
            
            {/* Drawings Banner */}
            <div className="bg-white overflow-hidden mb-4 md:mb-6 relative">
              <div className="flex flex-col md:flex-row items-stretch min-h-[200px]">
                {/* Left Section - Text Content */}
                <div className="flex-1 p-4 md:p-6 flex flex-col justify-center z-10 relative">
                  <div className="flex items-center gap-2 mb-2">
                    <p className="text-2xl font-bold text-pink-600">
                      {computedPrimaryCategory?.name || displayName || t('title')}
                    </p>
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed mb-4">
                    {profile?.short_bio || t('noDescriptionAvailable')}
                  </p>
                </div>
                {/* Right Section - Banner Image */}
                <div className="relative w-full md:w-[40%] min-h-[200px] md:h-auto">
                  <ImagePlaceholder
                    className="absolute inset-0 w-full h-full bg-gradient-to-br from-gray-100 to-gray-200"
                    size="lg"
                    clipped
                  />
                  {bannerImageFileId ? (
                    (() => {
                      const streamUrl = getPublicStreamUrl(bannerImageFileId);
                      const finalSrc = streamUrl || profile?.banner_image_url;

                      if (streamUrl && bannerImageFileId) {
                        return (
                          <Image
                            key={`banner-public-stream-${bannerImageFileId}-${profile?.id || 'default'}`}
                            src={streamUrl}
                            alt="Banner"
                            fill
                            className="object-cover object-top group-hover:opacity-90 transition-opacity duration-200" style={{
                              clipPath: 'polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)'
                            }}
                            unoptimized={true}
                            onError={(e) => {
                              const img = e.target as HTMLImageElement;
                              if (img) {
                                img.style.display = 'none';
                              }
                            }}
                          />
                        );
                      }

                      return (
                        <Image
                          key={`banner-public-url-${profile?.banner_image_url || 'default'}-${profile?.id || 'default'}`}
                          src={finalSrc || '/images/background.png'}
                          alt="Banner"
                          fill
                          className="object-cover"
                          style={{
                            clipPath: 'polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)'
                          }}
                          unoptimized={true}
                          onError={(e) => {
                            const img = e.target as HTMLImageElement;
                            if (img) {
                              img.style.display = 'none';
                            }
                          }}
                        />
                      );
                    })()
                  ) : profile?.banner_image_url ? (
                    <Image
                      key={`banner-public-url-${profile?.banner_image_url || 'default'}-${profile?.id || 'default'}`}
                      src={profile.banner_image_url}
                      alt="Banner"
                      fill
                      className="object-cover"
                      style={{
                        clipPath: 'polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)'
                      }}
                      unoptimized={true}
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (img) {
                          img.style.display = 'none';
                        }
                      }}
                    />
                  ) : null}
                </div>
              </div>
            </div>

            {userType === 'CREATIVE_ARTIST' && (
              <SocialProof
                accounts={socialProofAccounts}
                posts={[]}
                loading={isSocialDataLoading}
                locale={locale}
                manageHref={isOwner ? `/${locale}/profile?tab=social-media` : undefined}
              />
            )}

            <div className="bg-white rounded-xs p-4 md:p-6">
              {/* Tabs */}
              <div className="flex gap-2 md:gap-3 mb-4 md:mb-6 overflow-x-auto pb-1">
                <button
                  onClick={() => setActiveTab('portfolio')}
                  className={`px-4 py-2 text-sm md:text-base font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === 'portfolio'
                    ? 'bg-primary text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                >
                  {t('highlights') || 'Projects'}
                </button>
                <button
                  onClick={() => setActiveTab('services')}
                  className={`px-4 py-2 text-sm md:text-base font-semibold rounded-lg transition-all whitespace-nowrap ${activeTab === 'services'
                    ? 'bg-primary text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`}
                >
                  {t('services')}
                </button>
              </div>

              {/* Portfolio Tab */}
              {activeTab === 'portfolio' && (
                isLoadingPortfolio ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      <p className="text-gray-500 text-sm">{t('loadingPortfolio')}</p>
                    </div>
                  </div>
                ) : portfolioItems.length > 0 ? (
                  <>
                    {/* Use PortfolioSection for layout and modal parity */}
                    <PortfolioSection
                      key={profile?.id || 'portfolio-section'}
                      profileId={profile?.id}
                      userType={userType}
                      isPublicProfile={true}
                      displayName={displayName}
                      profileImageFileId={profileImageFileId}
                      categoryName={computedPrimaryCategory?.name}
                      userName={profile?.username}
                    />
                    <div ref={loadMoreRef} className="h-6" />
                    {isFetchingNextPage && (
                      <div className="mt-6 flex justify-center">
                        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="text-center max-w-md">
                      <svg
                        className="w-16 h-16 mx-auto text-gray-400 mb-4"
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
                      <p className="text-gray-500 text-lg mb-2">{t('noPortfolioItemsYet')}</p>
                      <p className="text-gray-400 text-sm">Check back soon for new items!</p>
                    </div>
                  </div>
                )
              )}

  const servicesContent = isLoadingServices ? (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl bg-background-elevated" />)}
    </div>
  ) : services.length > 0 ? (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {services.map((service) => {
        const imageUrl = service.service_image_id ? getPublicStreamUrl(service.service_image_id) : null;
        const currency = service.currency === 'USD' ? '$' : service.currency === 'EUR' ? '€' : service.currency === 'GBP' ? '£' : `${service.currency || ''} `;
        return (
          <article key={service.id} className="overflow-hidden rounded-2xl border border-border bg-background-card">
            <div className="relative h-40 bg-background-elevated">
              {imageUrl ? <Image src={imageUrl} alt={service.service_name} fill unoptimized className="object-cover" /> : null}
            </div>
            <div className="p-4">
              <h3 className="font-bold text-text">{service.service_name}</h3>
              {service.description ? <p className="mt-1 line-clamp-2 text-sm leading-5 text-text-secondary">{service.description}</p> : null}
              <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-border pt-3">
                <span className="text-sm font-extrabold text-text">{currency}{Number(service.price || 0).toLocaleString()}</span>
                <span className="text-xs text-text-muted">Starting price</span>
              </div>
              <button type="button" onClick={() => setShowWorkWithMeModal(true)} className="mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90">
                Work with me
              </button>
            </div>
          </article>
        );
      })}
    </div>
  ) : (
    <div className="flex min-h-56 flex-col items-center justify-center px-4 text-center">
      <p className="text-base font-bold text-text">{t('noServicesYet')}</p>
      <p className="mt-1 text-sm text-text-muted">Check back soon for available services.</p>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-[1180px] space-y-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="h-[420px] animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-40 animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-64 animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-72 animate-pulse rounded-[26px] bg-background-card" />
          </div>
      </div>
    );
  }

  const isProfileHidden = ((profile as any)?.visibility === 'HIDDEN');

  // If profile is hidden and user is logged in, wait for ownership check to complete
  if (isProfileHidden && isLoggedIn && isCheckingOwner) {
    return (
      <div className="min-h-screen bg-background">
        <div className="mx-auto max-w-[1180px] space-y-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
          <div className="h-[420px] animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-40 animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-64 animate-pulse rounded-[26px] bg-background-card" />
          <div className="h-72 animate-pulse rounded-[26px] bg-background-card" />
          </div>
      </div>
    );
  }

  // Show not found page if:
  // 1. There's an error, OR
  // 2. Profile doesn't exist, OR
  // 3. Profile is hidden AND user is not the owner
  if (error || !profile || (isProfileHidden && !isOwner)) {
    return <LocalizedNotFoundPage />;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Hidden Profile Warning Banner - Only shown to owner */}
      {isOwner && isProfileHidden && (
        <div className="border-b border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40">
          <div className="mx-auto w-full md:max-w-[96rem] px-4 md:px-8 lg:px-16 py-3">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200">
              <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="text-sm font-medium">
                {t('profileHiddenWarning')}
              </p>
            </div>
          </div>
        </div>
      )}
      
      {/* Main Content */}
      <CreativePublicProfileLayout
        profile={profile}
        displayName={displayName}
        categoryName={profileCategory}
        primaryService={primaryService}
        workMode={workMode}
        profileImageUrl={getProfileImageStreamSrc()}
        bannerImageUrl={bannerImageUrl}
        skills={computedSkills}
        socialLinks={socialLinks.filter((link) => link != null)}
        isPhonePublic={isPhonePublic}
        isEmailPublic={isEmailPublic}
        availabilityStatus={profile.availability_status}
        profileViews={profileViews}
        isOwner={isOwner}
        isCreativeProfile={isCreativeProfile}
        isFollowing={isFollowing}
        followLoading={followLoading}
        profileUserId={profileUserId}
        onFollow={() => void toggleFollow()}
        reviewContent={
          profile.id ? (
            <ProfileRatingDisplay
              creativeId={profile.id}
              onReviewClick={() => setShowReviewModal(true)}
              className="mb-1"
            />
          ) : null
        }
        publicProfileUrl={publicProfileUrl}
        urlCopied={urlCopied}
        copyToast={copyToast}
        onCopyProfileUrl={handleCopyProfileUrl}
        onMessage={() => setShowWorkWithMeModal(true)}
        onWorkWithMe={() => setShowWorkWithMeModal(true)}
        onViewCv={resumeFileInfo?.fileId ? () => setShowResumeModal(true) : undefined}
        cvFileName={resumeFileInfo?.originalName}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        portfolioContent={portfolioContent}
        servicesContent={servicesContent}
      />
      {/* Portfolio detail modal - uses PortfolioItemViewModal component */}
      {selectedItemId && (
        <PortfolioItemViewModal
          item={selectedItem || null}
          itemId={selectedItemId}
          isOpen={!!selectedItemId}
          onClose={() => {
            setSelectedItemId(null);
            replacePortfolioParam(null);
          }}
          displayName={displayName}
          profileImageFileId={profileImageFileId}
          categoryName={computedPrimaryCategory?.name}
          profileId={profile?.id}
          userName={username}
        />
      )}

      <WorkWithMeModal
        isOpen={showWorkWithMeModal}
        onClose={() => setShowWorkWithMeModal(false)}
        displayName={displayName}
        profileImageSrc={getProfileImageStreamSrc()}
        profileId={profile?.id || null}
        services={services}
        isLoadingServices={isLoadingServices}
        isLoggedIn={isLoggedIn}
        onRequireAuth={() => { }}
      />

      {resumeFileInfo?.fileId ? (
        <ResumePdfModal
          isOpen={showResumeModal}
          onClose={() => setShowResumeModal(false)}
          pdfUrl={getStreamUrl(resumeFileInfo.fileId) || ''}
          fileName={resumeFileInfo.originalName}
        />
      ) : null}

      {/* Profile Review Modal */}
      {profile?.id && (
        <ProfileReviewModal
          isOpen={showReviewModal}
          onClose={() => setShowReviewModal(false)}
          creativeId={profile.id}
          creativeUsername={displayName}
          // creativeImageUrl={profileImageFileId ? getPublicStreamUrl(profileImageFileId) : profile?.profile_image_url}
        />
      )}
    </div>
  );
}
