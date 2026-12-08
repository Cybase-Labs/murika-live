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
  PortfolioItem,
  PortfolioItemType,
  getProfileSocialLinks,
  SocialLink,
  getFileInfo,
  getProfileServices,
  ProfileService,
  getCurrentUserProfile
} from '@/services/profile';
import { getPublicProfileUrl } from '@/utils/profileUrl';
import { getPreviewImageUrl, getStreamUrl } from '@/utils/portfolioHelpers';
import { ProfileSidebarSkeleton, BannerSkeleton } from '@/components/common/skeleton';
import Loading from '@/components/Loading';
import ImagePlaceholder from '@/components/ImagePlaceholder';
import { getAuthToken } from '@/services/auth';
import { followCreator, getFollowedCreators, unfollowCreator } from '@/services/audience-dashboard';
import LocalizedNotFoundPage from '@/components/LocalizedNotFoundPage';
import { ProfileReviewModal } from '@/components/profile/ProfileReviewModal';
import { ProfileRatingDisplay } from '@/components/profile/ProfileRatingDisplay';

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
const VerificationModal = dynamic(() => import('@/components/VerificationModal'), { ssr: false });

const getSkillColor = (skillName: string) => {
  const colors = [
    { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
    { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200' },
    { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
    { bg: 'bg-pink-50', text: 'text-pink-700', border: 'border-pink-200' },
    { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-200' },
    { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  ];
  const hash = skillName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
};

export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const locale = useLocale();
  const t = useTranslations('profile');
  const username = params.username as string;

  const pushPortfolioParam = (portfolioId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('portfolioItemId', portfolioId);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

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
  const [expandedCertificates, setExpandedCertificates] = useState(false);
  const [expandedEducation, setExpandedEducation] = useState(false);
  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(null);
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(() => searchParams.get('portfolioItemId'));
  const [copyToast, setCopyToast] = useState(false);
  const [urlCopied, setUrlCopied] = useState(false);
  const [showWorkWithMeModal, setShowWorkWithMeModal] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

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

  // Generate public profile URL based on user type
  let creativeProfileUrl = '';
  if (typeof window !== 'undefined' && profile && profile.username) {
    // Use utility function to get the correct path
    creativeProfileUrl = getPublicProfileUrl(profile.username, locale, profile.user_type).replace(window.location.origin, '');
  }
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

  // Compute education from profile data
  const computedEducation = {
    formal: profile?.formal_education || null,
    informal: profile?.informal_education || [],
    certificates: profile?.certificates || [],
  };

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
  const stats = {
    highlights: 23,
    jobs: 8,
  };

  // No default image - use placeholder instead

  const formalEducation = computedEducation.formal;
  const certificates = computedEducation.certificates;
  const firstCertificate = certificates && certificates.length > 0 ? certificates[0] : null;
  const publicProfileUrl = profile ? getPublicProfileUrl(profile.username, locale, profile.user_type) : '';


  const getPortfolioThumbnail = (item: PortfolioItem & { external_link?: any }): string => {
    // Prefer external_link object if present
    const externalLink = (item as any).external_link;
    const url =
      externalLink?.url ||
      item.external_url ||
      (typeof externalLink === 'string' ? externalLink : '') ||
      '';
    // 1. Show cover image from external_link.audio_cover_id if available
    const audioCoverId = externalLink?.audio_cover_id || item.media_files?.[0]?.audio_cover_id;
    if (audioCoverId) {
      const streamUrl = getStreamUrl(audioCoverId);
      return streamUrl ?? '';
    }
    // 2. Show preview image from external link (YouTube/Vimeo/etc.)
    const previewImage = getPreviewImageUrl(url);
    if (previewImage) {
      return previewImage;
    }
    // 3. Fallback: show placeholder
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

  // Helper to get social platform icon from URL
  const getSocialIcon = (url: string) => {
    if (!url) return null;
    const lowerUrl = url.toLowerCase();

    if (lowerUrl.includes('instagram.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
        </svg>
      );
    } else if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    } else if (lowerUrl.includes('facebook.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    } else if (lowerUrl.includes('linkedin.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    } else if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    } else if (lowerUrl.includes('tiktok.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    } else if (lowerUrl.includes('github.com')) {
      return (
        <svg className="w-4 h-4 text-gray-600" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      );
    }
    // Default link icon
    return (
      <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
      </svg>
    );
  };

  // Helper to check if a URL is embeddable (YouTube, Vimeo, etc.)
  const getEmbedUrl = (url?: string): string | null => {
    if (!url) return null;
    try {
      // YouTube
      if (url.includes('youtube.com/watch') || url.includes('youtu.be/')) {
        const youtubeId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
        if (youtubeId) {
          return `https://www.youtube.com/embed/${youtubeId}`;
        }
      }
      // Vimeo
      if (url.includes('vimeo.com/')) {
        const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
        if (vimeoId) {
          return `https://player.vimeo.com/video/${vimeoId}`;
        }
      }
      // Return null if not embeddable
      return null;
    } catch {
      return null;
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

              {/* Services Tab */}
              {activeTab === 'services' && (
                isLoadingServices ? (
                  <div className="flex items-center justify-center py-16">
                    <div className="text-center">
                      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                      <p className="text-gray-500 text-sm">Loading services...</p>
                    </div>
                  </div>
                ) : services.length > 0 ? (
                  <div className="w-full">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
                      {services.filter(service => service != null).map((service: ProfileService) => (
                        <div
                          key={service.id}
                          className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-200 group"
                        >
                          {/* Service Image */}
                          <div className="w-full h-40 bg-gray-50 relative overflow-hidden">
                            {service.service_image_id ? (
                              <Image
                                src={getPublicStreamUrl(service.service_image_id) || ''}
                                alt={service.service_name}
                                fill
                                className="object-cover group-hover:scale-105 transition-transform duration-300"
                                unoptimized
                                onError={(e) => {
                                  const img = e.target as HTMLImageElement;
                                  img.style.display = 'none';
                                }}
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                                <svg className="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                              </div>
                            )}
                          </div>
                          {/* Service Info */}
                          <div className="p-4">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <p className="font-semibold text-gray-900 line-clamp-1 flex-1 text-sm">
                                {service.service_name}
                              </p>
                            </div>
                            {service.description && (
                              <p className="text-xs text-gray-500 line-clamp-2 mb-3">
                                {service.description}
                              </p>
                            )}
                            <div className="flex items-center justify-between pt-2 border-t border-gray-50 mb-3">
                              <span className="text-sm font-bold text-gray-900">
                                {service.currency === 'USD' ? '$' : service.currency === 'EUR' ? '€' : service.currency === 'GBP' ? '£' : service.currency || ''}{' '}
                                {service.price ? service.price.toLocaleString() : '0'}
                              </span>
                              <span className="text-xs text-gray-400">Starting price</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowWorkWithMeModal(true)}
                              className="w-full rounded-full bg-[#d81440] px-3 py-2 text-xs font-semibold text-white hover:bg-primary transition-colors"
                            >
                              Work with me
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 px-4">
                    <div className="text-center max-w-md">
                      <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <p className="text-gray-500 text-lg mb-2">{t('noServicesYet')}</p>
                      <p className="text-gray-400 text-sm">Check back soon for available services!</p>
                    </div>
                  </div>
                )
              )}
            </div>
          </main>
        </div>
      </div>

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

      {/* Verification Modal */}
      {profile?.id && (
        <VerificationModal
          isOpen={showVerificationModal}
          onClose={() => setShowVerificationModal(false)}
          profileId={profile.id}
        />
      )}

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

// Separate component for portfolio card with popup
function PortfolioCardWithPopup({
  item,
  index,
  isTallItem,
  isVideo,
  isExternalLink,
  mediaSrc,
  caption,
  domain,
  displayName,
  categoryName,
  getProfileImageStreamSrc,
  onSelect,
}: {
  item: any;
  index: number;
  isTallItem: boolean;
  isVideo: boolean;
  isExternalLink: boolean;
  mediaSrc: string;
  caption: string | null;
  domain: string | null;
  displayName: string;
  categoryName?: string;
  getProfileImageStreamSrc: () => string;
  onSelect: () => void;
}) {
  const cardRef = useRef<HTMLButtonElement>(null);

  // Get all media files for this item
  const getAllMediaFiles = (): Array<{ fileId: string; filePath?: string; cdnUrl?: string }> => {
    const mediaFiles: Array<{ fileId: string; filePath?: string; cdnUrl?: string }> = [];

    // Priority 1: Use media_files array (new structure)
    if (item.media_files && item.media_files.length > 0) {
      // Sort by display_order if available
      const sortedFiles = [...item.media_files].sort((a: any, b: any) => {
        const orderA = a.display_order ?? 999;
        const orderB = b.display_order ?? 999;
        return orderA - orderB;
      });

      sortedFiles.forEach((mediaFile: any) => {
        if (mediaFile.file_id) {
          mediaFiles.push({
            fileId: mediaFile.file_id,
            filePath: mediaFile.file_path,
            cdnUrl: mediaFile.cdn_url
          });
        }
      });
    }

    // Priority 2: Use file_ids array
    if (item.file_ids && item.file_ids.length > 0 && mediaFiles.length === 0) {
      item.file_ids.forEach((fileId: string) => {
        mediaFiles.push({ fileId });
      });
    }

    // Priority 3: Use single media_file (legacy)
    if (mediaFiles.length === 0 && item.media_file?.file_id) {
      mediaFiles.push({
        fileId: item.media_file.file_id,
        filePath: item.media_file.file_path,
        cdnUrl: item.media_file.cdn_url
      });
    }

    // Priority 4: Use single file_id (legacy)
    if (mediaFiles.length === 0 && item.file_id) {
      mediaFiles.push({ fileId: item.file_id });
    }

    return mediaFiles;
  };

  const allMediaFiles = getAllMediaFiles();

  // Helper to get public stream URL (local to component)
  const getPublicStreamUrlLocal = (fileId?: string | null, filename?: string | null): string | null => {
    if (fileId) {
      return getStreamUrl(fileId);
    }
    if (filename) {
      return getStreamUrl(filename);
    }
    return null;
  };

  const fileId = allMediaFiles[0]?.fileId || null;
  const currentStreamUrl = fileId ? getPublicStreamUrlLocal(fileId) : null;
  const currentMediaSrc = currentStreamUrl || allMediaFiles[0]?.cdnUrl || allMediaFiles[0]?.filePath || mediaSrc;

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={onSelect}
      className={`relative cursor-pointer overflow-visible bg-[#fff0f4] text-left focus:outline-none focus:ring-2 focus:ring-primary z-10 group ${isTallItem ? 'lg:row-span-2' : ''
        }`}
    >

      {/* Media Card */}
      <div className="relative w-full h-full bg-gray-200 min-h-[220px] sm:min-h-[260px] lg:min-h-[300px] overflow-hidden">
        {/* IMAGE type - show single cover image */}
        {item.item_type === PortfolioItemType.IMAGE && (
          <Image
            key={`${item.id}-${fileId}`}
            src={mediaSrc}
            alt={item.title || 'Portfolio item'}
            fill
            className="object-cover transition-opacity duration-500"
            unoptimized
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              if (img && img.src !== '/images/background.png') {
                img.src = '/images/background.png';
              }
            }}
          />
        )}

        {/* AUDIO type - show cover image with play button */}
        {item.item_type === PortfolioItemType.AUDIO && (() => {
          const audioMediaFile = item.media_files?.[0] || item.media_file;
          // Use audio_cover_id directly (preferred), fallback to extracting filename from audio_cover_url
          const audioCoverId = (audioMediaFile as any)?.audio_cover_id;
          const audioCoverUrl = audioMediaFile?.audio_cover_url;

          const extractFilenameFromUrl = (url: string): string | null => {
            if (!url) return null;
            try {
              const urlObj = new URL(url);
              const pathParts = urlObj.pathname.split('/').filter(part => part.length > 0);
              return pathParts[pathParts.length - 1] || null;
            } catch {
              return null;
            }
          };

          const audioCoverFilename = audioCoverUrl ? extractFilenameFromUrl(audioCoverUrl) : null;
          const audioCoverUrlForStream = audioCoverId
            ? getPublicStreamUrlLocal(audioCoverId)
            : (audioCoverFilename ? getPublicStreamUrlLocal(null, audioCoverFilename) : null);

          if (audioCoverUrlForStream) {
            return (
              <div className="relative w-full h-full group">
                <Image
                  src={audioCoverUrlForStream}
                  alt={item.title || 'Audio cover'}
                  fill
                  className="object-cover"
                  unoptimized
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    if (img && img.src !== '/images/background.png') {
                      img.src = '/images/background.png';
                    }
                  }}
                />
                {/* Play button overlay in center */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors pointer-events-none">
                  <div className="w-16 h-16 bg-white/90 rounded-full flex items-center justify-center shadow-lg pointer-events-none">
                    <svg className="w-8 h-8 text-primary ml-1" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          }

          // Fallback to default audio icon
          return (
            <div className="w-full h-full bg-gradient-to-br from-primary/20 via-primary/10 to-primary/5 flex items-center justify-center">
              <svg className="w-16 h-16 text-primary/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
            </div>
          );
        })()}

        {/* EXTERNAL_LINK and VIDEO_EMBED types - show preview or thumbnail */}
        {(item.item_type === PortfolioItemType.EXTERNAL_LINK || item.item_type === PortfolioItemType.VIDEO_EMBED) && (
          <Image
            key={`${item.id}-external`}
            src={currentMediaSrc}
            alt={item.title || 'Portfolio item'}
            fill
            className="object-cover"
            unoptimized
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              if (img && img.src !== '/images/background.png') {
                img.src = '/images/background.png';
              }
            }}
          />
        )}


        {/* Video / External / Audio indicator */}
        {(isVideo || isExternalLink || item.item_type === PortfolioItemType.AUDIO) && (
          <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white text-[10px] font-medium z-10">
            {item.item_type === PortfolioItemType.AUDIO ? (
              <>
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
                  />
                </svg>
                <span>Audio</span>
              </>
            ) : isVideo ? (
              <>
                <svg
                  className="w-3 h-3"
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
                  className="w-3 h-3"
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
      </div>

      {/* Author & Caption Overlay */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10">
        <div className="flex items-center gap-2 mb-1">
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white flex-shrink-0 bg-black">
            <Image
              src={getProfileImageStreamSrc()}
              alt={displayName}
              fill
              className="object-cover"
              unoptimized={true}
              onError={(e) => {
                const img = e.target as HTMLImageElement;
                img.style.display = 'none';
              }}
            />
          </div>
          <div className="text-white flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-semibold truncate">
              {displayName}
            </p>
            {caption && (
              <p className="text-[10px] sm:text-xs opacity-90 truncate max-w-full">
                {caption}
              </p>
            )}
          </div>
        </div>
      </div>

    </button>
  );
}
