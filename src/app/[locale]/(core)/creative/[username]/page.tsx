'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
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
  const isPhonePublic = Boolean((profile as any)?.isPhonePublic ?? (profile as any)?.is_phone_public);
  const isEmailPublic = Boolean((profile as any)?.isEmailPublic ?? (profile as any)?.is_email_public);
  const bannerImageUrl = bannerImageFileId
    ? getPublicStreamUrl(bannerImageFileId) || profile?.banner_image_url || null
    : profile?.banner_image_url || null;

  // No default image - use placeholder instead

  const publicProfileUrl = profile ? getPublicProfileUrl(profile.username, locale, profile.user_type) : '';

  const handleCopyProfileUrl = async () => {
    try {
      await navigator.clipboard.writeText(publicProfileUrl);
      setUrlCopied(true);
      setCopyToast(true);
      window.setTimeout(() => {
        setUrlCopied(false);
        setCopyToast(false);
      }, 2000);
    } catch (error) {
      console.error('Failed to copy profile URL:', error);
    }
  };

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

  const portfolioContent = isLoadingPortfolio ? (
    <div className="flex min-h-56 items-center justify-center">
      <div className="text-center">
        <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-text-muted">{t('loadingPortfolio')}</p>
      </div>
    </div>
  ) : portfolioError ? (
    <p className="py-12 text-center text-sm text-text-muted">Work samples could not be loaded right now.</p>
  ) : portfolioItems.length > 0 ? (
    <>
      <PortfolioSection
        key={profile?.id || 'portfolio-section'}
        profileId={profile?.id || ''}
        userType={userType}
        isPublicProfile={true}
        displayName={displayName}
        profileImageFileId={profileImageFileId}
        categoryName={computedPrimaryCategory?.name || ''}
        userName={profile?.username}
      />
      <div ref={loadMoreRef} className="h-6" />
      {isFetchingNextPage ? (
        <div className="mt-6 flex justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        </div>
      ) : null}
    </>
  ) : (
    <div className="flex items-center px-0 py-0.5">
      <p className="text-base leading-6 text-text-secondary">No work samples yet.</p>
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
        profileImageUrl={getProfileImageStreamSrc()}
        bannerImageUrl={bannerImageUrl}
        skills={computedSkills}
        socialLinks={socialLinks.filter((link) => link != null)}
        isPhonePublic={isPhonePublic}
        isEmailPublic={isEmailPublic}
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
        socialActivityContent={
          <SocialProof
            accounts={socialProofAccounts}
            posts={[]}
            loading={isSocialDataLoading}
            locale={locale}
            manageHref={isOwner ? `/${locale}/profile?tab=social-media` : undefined}
          />
        }
        publicProfileUrl={publicProfileUrl}
        urlCopied={urlCopied}
        copyToast={copyToast}
        onCopyProfileUrl={handleCopyProfileUrl}
        onMessage={() => setShowWorkWithMeModal(true)}
        onViewCv={resumeFileInfo?.fileId ? () => setShowResumeModal(true) : undefined}
        cvFileName={resumeFileInfo?.originalName}
        portfolioContent={portfolioContent}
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
