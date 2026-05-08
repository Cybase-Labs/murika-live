
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import { ExternalLink, Share2, Check } from 'lucide-react';
import {
  getCurrentUserProfile,
  PortfolioItem,
  PortfolioItemType,
  updateProfile,
  uploadFile,
  FileType,
  deleteFile,
  getProfilePortfolioItems,
  API_FILE_URL,
} from '@/services/profile';
import PortfolioSection, { PortfolioSectionRef } from '@/components/PortfolioSection';
import PortfolioItemViewModal from '@/components/PortfolioItemViewModal';
import Loading from '@/components/Loading';
import ImagePlaceholder from '@/components/ImagePlaceholder';
import UploadIndicator from '@/components/UploadIndicator';
import VerificationBanner from '@/components/VerificationBanner';
import VerificationRequestsModal from '@/components/profile/VerificationRequestsModal';
import ServicesSection, { ServicesSectionRef } from '@/components/ServicesSection';
import { withAuth } from '@/hoc/withAuth';
import { getStreamUrl, getPreviewImageUrl } from '@/utils/portfolioHelpers';
import { getPublicProfileUrl } from '@/utils/profileUrl';
import { ProfilePageSkeleton } from '@/components/common/skeleton';
import { getExternalUrlPreview } from '@/components/PortfolioMediaPreview';
import { getVerificationRequests } from '@/services/verification';

function CreativeHubProfilePage() {
  const [authSnapshot, setAuthSnapshot] = useState<{ token: string | null; storedProfileId: string | null }>({
    token: null,
    storedProfileId: null,
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [profileFallback, setProfileFallback] = useState<any | null>(null);
  const [showVerificationRequestsModal, setShowVerificationRequestsModal] = useState(false);
  const pageSize = 16;
  // Use React Query to fetch current user profile
  const { data: profileData, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['currentUserProfile'],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      return response.data;
    },
    staleTime: 1000 * 60 * 2, // 2 minutes
    enabled: !!authSnapshot.token,
  });
  const profile = profileData ?? profileFallback;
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
  const hasSubmittedVerificationRequest = Array.isArray(verificationRequests) && verificationRequests.length > 0;

  // Fetch portfolio items (limit 8, no infinite scroll)
  const {
    data: portfolioItemsResponse,
    isLoading: isLoadingPortfolio,
    error: portfolioError,
  } = useQuery({
    queryKey: ['creativeHubPortfolioItems', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return { items: [] as PortfolioItem[] };
      const response = await getProfilePortfolioItems(profile.id, {
        page: 1,
        limit: pageSize,
        is_published: true,
      });
      const itemsData = Array.isArray(response.data) ? response.data : [];
      return {
        items: itemsData,
      };
    },
    enabled: !!profile?.id && !!authSnapshot.token,
    staleTime: 0,
    refetchOnWindowFocus: true,
  });

  const portfolioItems = useMemo(
    () => portfolioItemsResponse?.items || [],
    [portfolioItemsResponse]
  );
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('profile');
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'posts' | 'creators' | 'services'>('posts');
  const [profileVisibility, setProfileVisibility] = useState<'PUBLIC' | 'HIDDEN'>('PUBLIC');
  const [isUpdatingProfileVisibility, setIsUpdatingProfileVisibility] = useState(false);
  const [profileImageFilename, setProfileImageFilename] = useState<string | null>(null);
  const [profileImageFilenameLoaded, setProfileImageFilenameLoaded] = useState(false);
  const [bannerImageFilename, setBannerImageFilename] = useState<string | null>(null);
  const [bannerImageFilenameLoaded, setBannerImageFilenameLoaded] = useState(false);
  const [profileImageFileId, setProfileImageFileId] = useState<string | null>(null);
  const [bannerImageFileId, setBannerImageFileId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [forceProfileSkeleton, setForceProfileSkeleton] = useState(false);
  const portfolioSectionRef = useRef<PortfolioSectionRef>(null);
  const servicesSectionRef = useRef<ServicesSectionRef>(null);
  const [viewingItem, setViewingItem] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Show skeleton after login until profile query resolves
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const showSkeleton = sessionStorage.getItem('showProfileSkeleton');
    if (showSkeleton === 'true') {
      setForceProfileSkeleton(true);
    }
  }, []);

  // Allow viewing if profileId exists in storage, even without a token
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    const storedProfileId = localStorage.getItem('profileId') || sessionStorage.getItem('profileId');

    setAuthSnapshot({ token, storedProfileId });
    setAuthChecked(true);

    if (!token && !storedProfileId) {
      router.replace(`/${locale}/login`);
      return;
    }

    const personalInfoRaw = localStorage.getItem('personalInfo');
    const userEmail = localStorage.getItem('userEmail') || sessionStorage.getItem('userEmail');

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

  // No default image - use placeholder instead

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

  useEffect(() => {
    if (!forceProfileSkeleton) return;
    if (!loading) {
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('showProfileSkeleton');
      }
      setForceProfileSkeleton(false);
    }
  }, [forceProfileSkeleton, loading]);

  const error = queryError ? (queryError as any)?.response?.data?.message || 'Failed to load profile' : null;



  // Infinite scroll logic removed: parent page no longer fetches paginated items here.

  // Set profile image and banner image file IDs when profile is loaded
  useEffect(() => {
    if (profile) {
      setProfileVisibility(((profile as any).visibility === 'HIDDEN' ? 'HIDDEN' : 'PUBLIC'));
      // Extract profile image file ID
      if (profile.profile_image_file_id) {
        setProfileImageFileId(profile.profile_image_file_id);
      } else if (profile.profile_image_url) {
        const fileId = extractFileIdFromUrl(profile.profile_image_url);
        if (fileId) {
          setProfileImageFileId(fileId);
        }
      }

      // Extract banner image file ID (prefer explicit file id)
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

  // Handle profile image upload
  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;

    if (!profile?.id) {
      alert('Please wait for profile to load, or complete your profile first.');
      return;
    }

    const file = e.target.files[0];
    setIsUploading(true);

    try {
      // Use cached file_id from state, or fetch from API if not available
      let currentFileId: string | null = profileImageFileId;

      if (!currentFileId) {
        try {
          const currentProfile = await getCurrentUserProfile();
          if (currentProfile.data?.profile_image_file_id) {
            currentFileId = currentProfile.data.profile_image_file_id;
            setProfileImageFileId(currentFileId);
          } else if (currentProfile.data?.profile_image_url) {
            currentFileId = extractFileIdFromUrl(currentProfile.data.profile_image_url);
            if (currentFileId) {
              setProfileImageFileId(currentFileId);
            }
          }
        } catch {
          // Continue with upload even if we can't get current file ID
        }
      }

      // Delete existing profile image file if it exists
      if (currentFileId) {
        try {
          await deleteFile(currentFileId);
        } catch {
          // Continue with upload even if delete fails
        }
      }

      // Upload file to file service
      const fileUploadResponse = await uploadFile(file, FileType.PROFILE_IMAGE, 'Profile image');

      // Get file ID from response
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;

      if (!fileId) {
        throw new Error('Invalid file upload response. Could not find file ID.');
      }

      // Update profile with new image file id
      await updateProfile(profile.id, {
        profile_image_file_id: fileId,
      });

      // Immediately update state to show new image without reload
      setProfileImageFileId(fileId);
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        'Failed to upload profile image. Please try again.'
      );
    } finally {
      setIsUploading(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  // Handle banner image upload
  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;

    if (!profile?.id) {
      alert('Please wait for profile to load, or complete your profile first.');
      return;
    }

    const file = e.target.files[0];
    setIsUploadingBanner(true);

    try {
      // Use cached file_id from state, or fetch from API if not available
      let currentFileId: string | null = bannerImageFileId;

      if (!currentFileId) {
        try {
          const currentProfile = await getCurrentUserProfile();
          if (currentProfile.data?.banner_image_file_id) {
            currentFileId = currentProfile.data.banner_image_file_id;
            setBannerImageFileId(currentFileId);
          } else if (currentProfile.data?.banner_image_url) {
            currentFileId = extractFileIdFromUrl(currentProfile.data.banner_image_url);
            if (currentFileId) {
              setBannerImageFileId(currentFileId);
            }
          }
        } catch {
          // Continue with upload even if we can't get current file ID
        }
      }

      // Delete existing banner image file if it exists
      if (currentFileId) {
        try {
          await deleteFile(currentFileId);
        } catch {
          // Continue with upload even if delete fails
        }
      }

      // Upload file to file service
      const fileUploadResponse = await uploadFile(file, FileType.BANNER_IMAGE, 'Banner image');

      // Get file ID from response
      const fileId = fileUploadResponse.id || fileUploadResponse.data?.id;

      if (!fileId) {
        throw new Error('Invalid file upload response. Could not find file ID.');
      }

      // Construct URL using file ID (format: /v1/files/{fileId})
      const fileBaseUrl = process.env.NEXT_PUBLIC_API_FILE_URL;
      const imageUrl = getStreamUrl(fileId);


      // Update profile with new banner image URL
      await updateProfile(profile.id, {
        banner_image_url: imageUrl || undefined,
        banner_image_file_id: fileId,
      });

      // Immediately update state to show new image without reload
      setBannerImageFileId(fileId);
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    } catch (error: any) {
      alert(
        error.response?.data?.message ||
        error.message ||
        'Failed to upload banner image. Please try again.'
      );
    } finally {
      setIsUploadingBanner(false);
      if (e.target) {
        e.target.value = '';
      }
    }
  };

  const displayName = profile?.stage_name || profile?.official_name || 'User';

  const handleProfileVisibilityChange = async (nextVisibility: 'PUBLIC' | 'HIDDEN') => {
    if (!profile?.id || nextVisibility === profileVisibility) return;

    try {
      setIsUpdatingProfileVisibility(true);
      await updateProfile(profile.id, { visibility: nextVisibility });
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

  // Helper function to construct stream URL from fileId

  // Get image URLs using stream API
  const getProfileImageSrc = () => {
    const streamUrl = profileImageFileId ? getStreamUrl(profileImageFileId) : null;
    return streamUrl ?? null;
  };


  // Share/copy logic for /creative/[username] link (must be after profile is available)
  const [shareCopied, setShareCopied] = useState(false);
  // Always copy the link in the format /creative/[username] (no locale prefix)
  const handleShareProfile = async () => {
    if (!profile?.username) return;
    const creativeProfileUrl = getPublicProfileUrl(profile.username, locale, profile.user_type);
    try {
      await navigator.clipboard.writeText(creativeProfileUrl);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch (err) {
      // fallback or error
    }
  };
  // Derive media thumbnail URL for a portfolio item (supporting more than just YouTube)
  const getPortfolioThumbnail = (item: PortfolioItem): string => {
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
      return `${API_FILE_URL}/v1/files/stream/id/${audioCoverId}`;
    }
    // 2. Show preview image from external link (YouTube, Vimeo, SoundCloud, etc.)
    const previewImage = getExternalUrlPreview(url);
    if (previewImage) {
      return previewImage;
    }
    // 3. Fallback: show domain favicon if available
    try {
      if (url) {
        const domain = (new URL(url)).hostname;
        return `https://www.google.com/s2/favicons?domain=${domain}`;
      }
    } catch { }
    // 4. Fallback: show placeholder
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


  // Redirect to complete-profile if creative hub profile is missing or fails to load
  // Only after auth is resolved and the query has finished (avoids redirect on initial render
  // when the query is disabled because authSnapshot.token is not yet known).
  useEffect(() => {
    if (!authChecked) return; // Wait until localStorage check is done
    if (!authSnapshot.token) return; // No token — withAuth handles the redirect
    if (loading) return; // Query still in flight
    if (error || !profile) {
      router.replace(`/${locale}/complete-profile`);
    }
  }, [authChecked, authSnapshot.token, loading, error, profile, router, locale]);

  const renderLoadingOrError = () => {
    if (error || !profile) {
      return (
        <div className="flex items-center justify-center min-h-[50vh] px-4">
          <div className="text-center max-w-sm">
            <p className="text-sm md:text-base text-gray-700">
              {t('redirectingToCompleteProfile') || 'Redirecting you to complete your profile...'}
            </p>
          </div>
        </div>
      );
    }

    return null;
  };

  if (forceProfileSkeleton && (loading || !profileData)) {
    return <ProfilePageSkeleton />;
  }

  if (loading) {
    return <ProfilePageSkeleton />;
  }

  if (error || !profile) {
    return <div className="min-h-screen bg-white">{renderLoadingOrError()}</div>;
  }

  // PortfolioCard component - displays cover image only (no slideshow)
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


    // Get cover image for AUDIO/IMAGE, otherwise use getPortfolioThumbnail for external links
    const getCoverImageSrc = (): string => {
      const firstMediaFile = item.media_files?.[0];
      if ((item.item_type === PortfolioItemType.AUDIO || item.item_type === PortfolioItemType.IMAGE) && firstMediaFile?.audio_cover_id) {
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
      // For EXTERNAL_LINK/VIDEO_EMBED, use getPortfolioThumbnail (now supports more than YouTube)
      if (item.item_type === PortfolioItemType.EXTERNAL_LINK || item.item_type === PortfolioItemType.VIDEO_EMBED) {
        return getPortfolioThumbnail(item);
      }
      return mediaSrc ?? '/images/background.png';
    };

    const coverImageSrc = getCoverImageSrc();

    // For video/external links: show audio_cover_id image if present, else embed, else fallback
    let embedUrl: string | null = null;
    let coverOverride: string | null = null;
    if (
      item.item_type === PortfolioItemType.VIDEO_EMBED || item.item_type === PortfolioItemType.EXTERNAL_LINK
    ) {
      const externalLink = (item as any).external_link;
      // 1. Use audio_cover_id if present
      const audioCoverId = externalLink?.audio_cover_id;
      if (audioCoverId) {
        coverOverride = `${API_FILE_URL}/v1/files/stream/id/${audioCoverId}`;
      } else {
        // 2. Try to embed
        const url =
          externalLink?.url ||
          item.external_url ||
          (typeof externalLink === 'string' ? externalLink : '') ||
          '';
        // YouTube
        if (url.includes('youtube.com/watch') || url.includes('youtu.be/')) {
          const youtubeId = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\n?#]+)/)?.[1];
          if (youtubeId) {
            embedUrl = `https://www.youtube.com/embed/${youtubeId}`;
          }
        }
        // Vimeo
        else if (url.includes('vimeo.com/')) {
          const vimeoId = url.match(/vimeo\.com\/(\d+)/)?.[1];
          if (vimeoId) {
            embedUrl = `https://player.vimeo.com/video/${vimeoId}`;
          }
        }
        // Instagram
        else if (url.match(/instagram\.com\/(p|reel|tv)\//)) {
          embedUrl = `${url.replace(/\?.*$/, '')}embed`;
        }
        // TikTok
        else if (url.includes('tiktok.com/')) {
          const match = url.match(/video\/(\d+)/);
          if (match && match[1]) {
            embedUrl = `https://www.tiktok.com/embed/v2/${match[1]}`;
          }
        }
        // Twitter/X
        else if (url.includes('twitter.com/') || url.includes('x.com/')) {
          embedUrl = `https://twitframe.com/show?url=${encodeURIComponent(url)}`;
        }
        // Facebook Video
        else if (url.includes('facebook.com/') && url.includes('/videos/')) {
          embedUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url)}`;
        }
      }
    }

    const hasPreviewMedia =
      !!coverOverride ||
      !!embedUrl ||
      (!!coverImageSrc && coverImageSrc !== '/images/background.png');

    return (
      <div
        className="relative cursor-pointer overflow-hidden border-2 border-primary bg-gray-900 group"
        style={gridStyles}
        onClick={onSelect}
      >
        {/* Media */}
        <div className="relative w-full h-full bg-gray-200">
          {/* Loading skeleton */}
          {imageLoading && (
            <div className="absolute inset-0 z-10 bg-gray-300 animate-pulse" />
          )}

          {/* Show audio_cover_id image if present, else iframe preview, else fallback image */}
          {coverOverride ? (
            <Image
              key={item.id}
              src={coverOverride}
              alt={item.title || 'Portfolio item'}
              fill
              className={`object-cover transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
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
              className="absolute inset-0 w-full h-full object-cover rounded-none border-none"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ minHeight: '100%', minWidth: '100%', border: 'none' }}
              onLoad={() => setImageLoading(false)}
            />
          ) : (
            <Image
              key={item.id}
              src={coverImageSrc}
              alt={item.title || 'Portfolio item'}
              fill
              className={`object-cover transition-opacity duration-300 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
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

          {/* Audio indicator */}
          {item.item_type === PortfolioItemType.AUDIO && (
            <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white text-[10px] font-medium z-10">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                <path d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
              <span>Audio</span>
            </div>
          )}

          {/* Video / External indicator */}
          {(isVideo || isExternalLink) && !hasPreviewMedia && (
            <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white text-[10px] font-medium z-10">
              {isVideo ? (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-4.596-2.65A1 1 0 009 9.382v5.236a1 1 0 001.156.986l4.596-.918A1 1 0 0016 13.707V10.29a1 1 0 00-1.248-.922z" />
                  </svg>
                  <span>Video</span>
                </>
              ) : (
                <>
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                  </svg>
                  <span>{domain || 'Link'}</span>
                </>
              )}
            </div>
          )}

          {/* Edit / Delete buttons - visible on hover */}
          {(onEdit || onDelete) && (
            <div className="absolute top-2 right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-20">
              {onEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(item);
                  }}
                  className="p-1.5 sm:p-2 bg-primary hover:bg-primary/30 rounded-full transition-all duration-200 hover:scale-110"
                  title="Edit"
                >
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                </button>
              )}
              {onDelete && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item);
                  }}
                  className="p-1.5 sm:p-2 bg-red-500/80 hover:bg-red-600/90 rounded-full backdrop-blur-sm transition-all duration-200 hover:scale-110"
                  title="Delete"
                >
                  <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Author & Caption Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/40 to-transparent">
          <div className="flex items-center gap-2 mb-1">
            <div className="relative w-8 h-8 rounded-full overflow-hidden border border-white flex-shrink-0 bg-gray-700">
              {getProfileImageSrc() ? (
                <Image
                  src={getProfileImageSrc()!}
                  alt={displayName}
                  fill
                  className="object-cover"
                  unoptimized={true}
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    img.style.display = 'none';
                  }}
                />
              ) : (
                <ImagePlaceholder className="w-full h-full rounded-full" size="sm" />
              )}
            </div>
            <div className="text-white flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-semibold truncate">
                {displayName}
              </p>
              {caption && (
                <p className="text-[10px] sm:text-xs opacity-90 truncate max-w-full line-clamp-1">
                  {caption}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-[#F5F5F5]">
      {/* PortfolioSection for add/edit modal functionality - always rendered for modal access */}
      {/* Render it off-screen but ensure it's in the DOM so ref works and modal can display */}
      {profile?.id && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '1px', height: '1px', zIndex: 1, pointerEvents: 'none' }}>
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

      {/* Page Header - Centered Container */}
      <div className="flex flex-col items-center px-0 py-0 relative mt-2 md:mt-6 z-10">
        {/* White Card Container */}
        <div className="w-full bg-white border border-[#f6adc1] md:shadow-sm relative">
          {/* Image Wrap Section */}
          <div className="w-full h-40 md:h-60 relative overflow-hidden">
            {/* Banner Image - Extends beyond container (-112px left/right) */}
            <div className="absolute inset-0 group">
              {/* Background gradient */}
              <div className="absolute inset-0 bg-gradient-to-r from-gray-700 via-gray-600 to-gray-500" />

              {/* Banner image */}
              {(() => {
                const bannerFileIdFromUrl = extractFileIdFromUrl(profile?.banner_image_url);
                const bannerStreamSrc = getStreamUrl(bannerImageFileId || bannerFileIdFromUrl || undefined);
                const finalSrc = bannerStreamSrc ?? profile?.banner_image_url ?? undefined;

                return finalSrc ? (
                  <Image
                    key={`banner-${bannerImageFileId || bannerFileIdFromUrl || 'url'}`}
                    src={finalSrc}
                    alt="Header background"
                    fill
                    className="object-cover object-top"
                    priority
                    unoptimized={true}
                  />
                ) : null;
              })()}

              {/* Banner Upload Overlay - subtle camera icon on hover */}
              {profile?.id && (
                <div className="absolute top-4 right-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  <label
                    htmlFor="banner-image-upload-creative-hub"
                    className="cursor-pointer relative"
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleBannerImageUpload}
                      className="hidden"
                      disabled={isUploadingBanner || !profile?.id}
                      id="banner-image-upload-creative-hub"
                    />

                    <div className="bg-white/90 backdrop-blur-sm rounded-full p-2.5 hover:bg-white transition-colors shadow-md">
                      {isUploadingBanner ? (
                        <svg className="w-5 h-5 text-gray-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </div>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Container Section */}
          <div className="flex flex-col top-2 md:top-10 items-start pt-0 px-8 md:px-16 lg:px-16 relative">
            {/* Avatar + Content Row */}
            <div className="flex flex-col md:flex-row items-start gap-4 md:gap-6 w-full">
              {/* Avatar Profile Photo - left aligned, overlapping banner */}
              <div className="relative -mt-16 md:-mt-20 w-28 h-28 md:w-36 md:h-36 rounded-full flex-shrink-0 border-4 border-white bg-white shadow-lg group z-20">
                {(() => {
                  const streamUrl = profileImageFileId ? getStreamUrl(profileImageFileId) : undefined;
                  const finalSrc = streamUrl ?? profile?.profile_image_url ?? undefined;

                  if (finalSrc) {
                    return (
                      <Image
                        key={`profile-${profileImageFileId || 'url'}`}
                        src={finalSrc}
                        alt="Profile"
                        fill
                        className="object-cover object-top rounded-full"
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

                {/* Placeholder - shown when no image or image failed to load */}
                {!profileImageFileId && (
                  <ImagePlaceholder className="w-full h-full rounded-full" size="lg" />
                )}

                {/* Upload Indicator */}
                <UploadIndicator isUploading={isUploading} message="" />

                {/* Upload overlay */}
                {profile?.id && !isUploading && (
                  <div
                    className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100 rounded-full"
                  >
                    <label
                      htmlFor="profile-image-upload-creative-hub"
                      className="cursor-pointer z-20 relative"
                    >
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleProfileImageUpload}
                        className="hidden"
                        disabled={isUploading || !profile?.id}
                        id="profile-image-upload-creative-hub"
                      />
                      <div className="bg-white p-2.5 hover:bg-gray-100 transition-colors shadow-md">
                        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              {/* Content Section - Name, Bio, Actions */}
              <div className="flex flex-col md:flex-row items-start justify-between gap-3 flex-1 pt-2 md:pt-4 w-full">
                {/* Text content */}
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <p className="text-2xl md:text-[32px] md:leading-[40px] font-extrabold uppercase tracking-[-0.02em] text-[#d81440]">
                    {displayName}
                  </p>
                  {profile?.user_type && (
                    <p className="text-xs md:text-sm text-gray-600 mt-1 font-medium">
                      {profile.user_type === 'CREATIVE_ARTIST' ? 'Creative Artist' :
                        profile.user_type === 'CREATIVE_SUPPORTER' ? 'Creative Supporter' :
                          profile.user_type === 'CLIENT' ? 'Client' :
                            profile.user_type === 'CREATIVE_HUB' ? 'Creative Hub' : profile.user_type}
                    </p>
                  )}
                  {profile.short_bio && (
                    <p className="text-sm md:text-base leading-6 text-[#475467] max-w-xl">
                      {profile.short_bio}
                    </p>
                  )}
                </div>

                {/* Actions Section */}
                <div className="flex flex-row items-end gap-3 md:mt-0 relative z-10 flex-shrink-0">
                  <div className='flex flex-col'>
                    <div className="flex justify-between gap-3">
                      <p className="text-xs font-semibold text-primary uppercase tracking-wide">Profile Visibility</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${profileVisibility === 'PUBLIC'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-amber-100 text-amber-700'
                        }`}>
                        {profileVisibility}
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => handleProfileVisibilityChange('PUBLIC')}
                        disabled={isUpdatingProfileVisibility}
                        className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${profileVisibility === 'PUBLIC'
                          ? 'bg-[#d81440] text-white'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-primary'
                          }`}
                      >
                        Public
                      </button>
                      <button
                        type="button"
                        onClick={() => handleProfileVisibilityChange('HIDDEN')}
                        disabled={isUpdatingProfileVisibility}
                        className={`rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${profileVisibility === 'HIDDEN'
                          ? 'bg-[#d81440] text-white'
                          : 'bg-white text-gray-700 border border-gray-200 hover:border-primary'
                          }`}
                      >
                        Hidden
                      </button>
                    </div>
                  </div>

                  <div>
                    {/* Share Button */}
                    <button onClick={handleShareProfile} className="flex flex-row justify-center items-center px-3.5 py-2.5 gap-1 bg-[#5f2dbd] border border-[#5f2dbd] rounded-lg shadow-xs hover:bg-[#4e23a2] transition-colors">
                      {shareCopied ? (
                        <Check size={20} className="text-white" />
                      ) : (
                        <Share2 size={20} className="text-white" />
                      )}
                      <span className="text-sm leading-5 font-medium text-white">
                        {shareCopied ? t('copied') || 'Copied!' : t('share')}
                      </span>
                    </button>
                  </div>
                  <div>
                    {/* Add Service button - for CREATIVE_HUB on services tab */}
                    {activeTab === 'services' && profile?.id && (
                      <button
                        type="button"
                        onClick={() => {
                          servicesSectionRef.current?.openAddModal();
                        }}
                        className="bg-[#f71849] text-white px-4 py-2 rounded-lg hover:bg-[#d81440] transition-colors whitespace-nowrap flex-shrink-0 text-sm font-medium cursor-pointer relative z-10"
                      >
                        {t('addService') || 'Add Service'}
                      </button>
                    )}

                    {/* Add Item button - for CREATIVE_HUB on posts tab */}
                    {activeTab === 'posts' && profile?.id && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (portfolioSectionRef.current) {
                            portfolioSectionRef.current.openAddModal();
                          }
                        }}
                        className="bg-[#f71849] text-white px-4 py-2 rounded-lg hover:bg-[#d81440] transition-colors whitespace-nowrap flex-shrink-0 text-sm font-medium cursor-pointer relative z-10"
                      >
                        {t('add-item')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Details Section */}
            <div className="flex flex-col items-start w-full gap-4 md:gap-5 mt-4 px-0">
              <div className="w-full">

                {/* Details Section */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 md:gap-6 py-4 w-full">
                  {/* Location */}
                  <div className="flex flex-col items-start gap-2 min-w-[160px] flex-1">
                    <label className="text-xs leading-[18px] font-light text-[#475467]">{t('location')}</label>
                    <div className="flex flex-row items-center gap-2">
                      {/* <span className="text-xl">🇦🇺</span> */}
                      <span className="text-sm leading-5 font-medium text-[#344054] break-words">
                        {profile.location || '---'}
                      </span>
                    </div>
                  </div>

                  {/* Website */}
                  {profile.company_website && (
                    <div className="flex flex-col items-start gap-2 min-w-[160px] flex-1">
                      <label className="text-xs leading-[18px] font-light text-[#475467]">{t('website')}</label>
                      <a
                        href={profile.company_website.startsWith('http') ? profile.company_website : `https://${profile.company_website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-row items-center gap-2 text-[#FC6013] hover:text-[#d81440] transition-colors"
                      >
                        <span className="text-sm leading-5 font-medium break-all">{profile.company_website}</span>
                        <ExternalLink size={20} className="text-[#FC6013]" />
                      </a>
                    </div>
                  )}

                  {/* Contacts */}
                  {profile.phone && (
                    <div className="flex flex-col items-start gap-2 min-w-[160px] flex-1">
                      <label className="text-xs leading-[18px] font-light text-[#475467]">{t('contacts')}</label>
                      <a
                        href={`tel:${profile.phone}`}
                        className="flex flex-row items-center gap-2 text-[#FC6013] hover:text-[#d81440] transition-colors"
                      >
                        <span className="text-sm leading-5 font-medium break-words">{profile.phone}</span>
                        <ExternalLink size={20} className="text-[#FC6013]" />
                      </a>
                    </div>
                  )}

                  {/* Email */}
                  {profile.email && (
                    <div className="flex flex-col items-start gap-2 min-w-[160px] flex-1">
                      <label className="text-xs leading-[18px] font-light text-[#475467]">{t('email')}</label>
                      <a
                        href={`mailto:${profile.email}`}
                        className="flex flex-row items-center gap-2 text-[#FC6013] hover:text-[#d81440] transition-colors"
                      >
                        <span className="text-sm leading-5 font-medium break-words">{profile.email}</span>
                        <ExternalLink size={20} className="text-[#FC6013]" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Section */}
      <div className="relative z-10 pb-12 md:pb-16">

        {/* Navigation Tabs */}
        <div className="mb-5 md:mb-8">
          {/* Horizontal tabs container with Add Item button */}
          <div className="flex flex-row justify-between items-center gap-4 mb-4">
            <div className="flex flex-row justify-center items-center p-1 gap-2 bg-[#F9FAFB] border border-[#f6adc1] overflow-x-auto flex-1 rounded-lg">
              {/* Posts Tab */}
              <button
                onClick={() => setActiveTab('posts')}
                className={`flex flex-row justify-center items-center px-3 py-2 gap-2 flex-1 h-9 rounded-md transition-all ${activeTab === 'posts'
                  ? 'bg-[#5f2dbd] text-white shadow-sm'
                  : 'text-[#667085] hover:text-[#344054] hover:bg-gray-50'
                  }`}
              >
                <span className="text-sm leading-5 font-normal">{t('highlights')}</span>
              </button>

              {/* Creators Tab */}
              <button
                onClick={() => setActiveTab('creators')}
                className={`flex flex-row justify-center items-center px-3 py-2 gap-2 flex-1 h-9 rounded-md transition-all ${activeTab === 'creators'
                  ? 'bg-[#5f2dbd] text-white shadow-sm'
                  : 'text-[#667085] hover:text-[#344054] hover:bg-gray-50'
                  }`}
              >
                <span className="text-sm leading-5 font-normal">{t('creators')}</span>
              </button>

              {/* Services Tab */}
              <button
                onClick={() => setActiveTab('services')}
                className={`flex flex-row justify-center items-center px-3 py-2 gap-2 flex-1 h-9 rounded-md transition-all ${activeTab === 'services'
                  ? 'bg-[#5f2dbd] text-white shadow-sm'
                  : 'text-[#667085] hover:text-[#344054] hover:bg-gray-50'
                  }`}
              >
                <span className="text-sm leading-5 font-normal">{t('services')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Verification section - Under tabs */}
        {profile && profile.is_verified === true && (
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
        {profile && (profile.is_verified === false || profile.is_verified === undefined) && (
          hasSubmittedVerificationRequest ? (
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
              userName={displayName || profile.official_name || 'User'}
              profileId={profile.id || ''}
              onVerified={() => {
                queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] })
                queryClient.invalidateQueries({ queryKey: ['verificationRequests', profile?.id] })
              }}
            />
          )
        )}

        {/* Portfolio Grid - Posts Tab */}
        {activeTab === 'posts' && profile?.id ? (
          <div className="w-full">
            {isLoadingPortfolio ? (
              <Loading message={t('loadingPortfolio')} size="sm" />
            ) : portfolioItems.length === 0 ? (
              <div className="flex items-center justify-center py-16">
                <div className="text-center max-w-md">
                  <p className="text-lg font-semibold text-gray-900 mb-2">
                    {t('noPortfolioItemsYet')}
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    {t('addPortfolioItems')}
                  </p>
                  <button
                    onClick={() => {
                      portfolioSectionRef.current?.openAddModal();
                    }}
                    className="bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
                  >
                    {t('add-item')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {portfolioItems.map((item: PortfolioItem, index: number) => {
                  const isVideo = item.item_type === PortfolioItemType.VIDEO_EMBED;
                  const isExternalLink = item.item_type === PortfolioItemType.EXTERNAL_LINK;
                  const mediaSrc = getPortfolioThumbnail(item);
                  const caption = getItemCaption(item);
                  const domain = getExternalDomain((item as any).external_url);

                  // Calculate grid position based on index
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

                  const gridStyles: React.CSSProperties = isMobile ? {
                    minHeight: '300px',
                    height: '100%',
                  } : {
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
                      onEdit={(item) => portfolioSectionRef.current?.editItem(item)}
                      onDelete={(item) => portfolioSectionRef.current?.deleteItem(item)}
                    />
                  );
                })}
              </div>
            )}

            {/* No load more or infinite scroll, only 8 items shown */}

            {/* Portfolio Item View Modal */}
            {viewingItem && (
              <PortfolioItemViewModal
                item={null}
                itemId={viewingItem}
                isOpen={!!viewingItem}
                onClose={() => setViewingItem(null)}
                displayName={displayName}
                profileImageFileId={profileImageFileId}
                profileId={profile.id}
                categoryName={profile.professional_categories?.[0]?.category_name}
                userName={profile.username || ''}
              />
            )}
          </div>
        ) : activeTab === 'posts' ? (
          <div className="min-h-[220px]">
            {isLoadingPortfolio ? (
              <Loading message={t('loadingPortfolio')} size="sm" />
            ) : (
              <div className="flex items-center justify-center py-16">
                <div className="text-center max-w-md">
                  <p className="text-lg font-semibold text-gray-900 mb-2">
                    {t('noPortfolioItemsYet')}
                  </p>
                  <p className="text-sm text-gray-600">
                    {t('addPortfolioItems')}
                  </p>
                </div>
              </div>
            )}
          </div>
        ) : null}

        {/* Creators Tab */}
        {activeTab === 'creators' && (
          <div className="bg-white rounded-xl p-5 md:p-8 shadow-sm border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('creators')}</h2>
            <p className="text-base text-gray-700">{t('creatorsContent')}</p>
          </div>
        )}

        {/* Services Tab */}
        {activeTab === 'services' && profile?.id && (
          <div className="bg-white rounded-xl p-5 md:p-8 shadow-sm border border-gray-200">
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

        <VerificationRequestsModal
          isOpen={showVerificationRequestsModal}
          onClose={() => setShowVerificationRequestsModal(false)}
          requests={verificationRequests}
          isLoading={isLoadingVerificationRequests}
          errorMessage={verificationRequestsError ? 'Failed to load verification requests.' : null}
        />
      </div>
    </div>
  );
}

// Wrap with authentication HOC - requires user to be logged in with CREATIVE_HUB role
export default withAuth(CreativeHubProfilePage, { allowedRoles: ['CREATIVE_HUB'] });
