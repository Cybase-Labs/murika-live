'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Image from 'next/image';
import toast from 'react-hot-toast';
import { getAuthToken, registerUser, loginUser, storeTokens, storeUserRole } from '@/services/auth';
import { PortfolioItem, PortfolioItemType, getPortfolioItemById, getPortfolioFavoriteItem, addPortfolioFavorite, removePortfolioFavorite, getProfilePortfolioItems, UserType, getProfileServices, ProfileService } from '@/services/profile';
import { X, Bookmark, Upload, Eye, EyeOff, Check, ChevronLeft, Save, Star, MessageSquare } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl'
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getEmbedUrl, getStreamUrl } from '@/utils/portfolioHelpers';
import SkeletonLoader from '@/components/common/skeleton/SkeletonLoader';
import WorkWithMeModal from '@/components/portfolio/WorkWithMeModal';
import LinkPreviewCard from '@/components/portfolio/LinkPreviewCard';
import { PortfolioItemRatingModal } from '@/components/portfolio/PortfolioItemRatingModal';
import { PortfolioItemFeedbackModal } from '@/components/portfolio/PortfolioItemFeedbackModal';
import { PortfolioItemRatingDisplay } from '@/components/portfolio/PortfolioItemRatingDisplay';

interface PortfolioItemViewModalProps {
  item: PortfolioItem | null;
  itemId?: string | null;
  isOpen: boolean;
  onClose: () => void;
  displayName?: string;
  profileImageFileId?: string | null;
  categoryName?: string;
  profileId?: string;
  userName?: string;
}

// Helper functions and SkeletonLoader imported from shared modules

const PortfolioItemViewModal: React.FC<PortfolioItemViewModalProps> = ({
  item: initialItem,
  itemId,
  isOpen,
  onClose,
  displayName,
  profileImageFileId,
  categoryName,
  profileId,
  userName
}) => {
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [imageLoadingStates, setImageLoadingStates] = useState<{ [key: string]: boolean }>({});
  const [currentMediaIndex, setCurrentMediaIndex] = useState(0);
  const [profileImageLoading, setProfileImageLoading] = useState(true);
  const [guestFavoriteIds, setGuestFavoriteIds] = useState<string[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hasSyncedGuestFavoritesRef = useRef(false);
  const queryClient = useQueryClient();
  const isLoggedIn = typeof window !== 'undefined' && !!getAuthToken();
  const defaultProfileImage = '/images/profile.png';
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('auth');
  const tc = useTranslations('completeProfile');

  // Signup popup state
  const [showSignupPopup, setShowSignupPopup] = useState(false);
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [signupError, setSignupError] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [selectedProfileType, setSelectedProfileType] = useState<UserType | null>(null);
  const [showProfileTypeSelection, setShowProfileTypeSelection] = useState(true);

  // Work with me modal state (form state moved to WorkWithMeModal component)
  const [showWorkWithMeModal, setShowWorkWithMeModal] = useState(false);

  // Rating and feedback modal states
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);

  // Services will be fetched via API using resolvedProfileId (defined below)

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Check if this item is in current user's favorites
  const { data: favoriteItemData } = useQuery({
    queryKey: ['portfolioFavoriteItem', itemId],
    queryFn: async () => {
      try {
        if (!itemId) return { data: null };
        return await getPortfolioFavoriteItem(itemId);
      } catch {
        return { data: null };
      }
    },
    enabled: isOpen && !!itemId && isLoggedIn,
    retry: false,
    staleTime: 1000 * 60,
  });
  const isFavorite = isLoggedIn
    ? !!favoriteItemData?.data
    : !!itemId && guestFavoriteIds.includes(itemId);

  const addFavoriteMutation = useMutation({
    mutationFn: (id: string) => addPortfolioFavorite(id),
    onMutate: () => {
      toast.loading('Adding to favorites...', { id: 'favorite-loading' });
    },
    onSuccess: (_, id) => {
      toast.dismiss('favorite-loading');
      toast.success('Added to favorites! ❤️');
      queryClient.invalidateQueries({ queryKey: ['portfolioFavoriteItem', id] });
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey[0] === 'portfolioFavorites',
      });
    },
    onError: (error: any) => {
      toast.dismiss('favorite-loading');
      const errorMessage =
        error?.response?.status === 403
          ? 'You cannot favorite your own portfolio items'
          : error?.response?.data?.message || 'Failed to add to favorites';
      toast.error(errorMessage);
    },
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: (id: string) => removePortfolioFavorite(id),
    onMutate: () => {
      toast.loading('Removing from favorites...', { id: 'unfavorite-loading' });
    },
    onSuccess: (_, id) => {
      toast.dismiss('unfavorite-loading');
      toast.success('Removed from favorites');
      queryClient.setQueryData(['portfolioFavoriteItem', id], { data: null });
      queryClient.setQueriesData(
        {
          predicate: (query) =>
            Array.isArray(query.queryKey) && query.queryKey[0] === 'portfolioFavorites',
        },
        (existing: any) => {
          if (!existing) return existing;
          const data = Array.isArray(existing.data) ? existing.data : null;
          if (!data) return existing;
          return {
            ...existing,
            data: data.filter((item: any) => item?.id !== id),
          };
        }
      );
      queryClient.invalidateQueries({
        predicate: (query) =>
          Array.isArray(query.queryKey) && query.queryKey[0] === 'portfolioFavorites',
      });
    },
    onError: (error: any) => {
      toast.dismiss('unfavorite-loading');
      const errorMessage = error?.response?.data?.message || 'Failed to remove from favorites';
      toast.error(errorMessage);
    },
  });

  const handleToggleFavorite = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!isLoggedIn || !itemId || addFavoriteMutation.isPending || removeFavoriteMutation.isPending) return;
    if (isFavorite) {
      removeFavoriteMutation.mutate(itemId);
    } else {
      addFavoriteMutation.mutate(itemId);
    }
  };

  const GUEST_FAVORITES_COOKIE = 'guest_portfolio_favorites';
  const TWO_DAYS_MS = 2 * 24 * 60 * 60 * 1000;

  const readGuestFavorites = () => {
    if (typeof document === 'undefined') return { ids: [] as string[], createdAt: null as number | null };
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith(`${GUEST_FAVORITES_COOKIE}=`));
    if (!match) return { ids: [] as string[], createdAt: null as number | null };
    try {
      const value = decodeURIComponent(match.split('=')[1] || '');
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return { ids: parsed.filter(Boolean), createdAt: null as number | null };
      }
      if (parsed && Array.isArray(parsed.ids)) {
        return { ids: parsed.ids.filter(Boolean), createdAt: Number(parsed.createdAt) || null };
      }
    } catch {
      return { ids: [] as string[], createdAt: null as number | null };
    }
    return { ids: [] as string[], createdAt: null as number | null };
  };

  const writeGuestFavorites = (ids: string[], createdAt?: number | null) => {
    if (typeof document === 'undefined') return;
    if (ids.length === 0) {
      document.cookie = `${GUEST_FAVORITES_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
      return;
    }
    const baseTime = createdAt ?? Date.now();
    const expiresAt = new Date(baseTime + TWO_DAYS_MS);
    const payload = encodeURIComponent(JSON.stringify({ ids, createdAt: baseTime }));
    document.cookie = `${GUEST_FAVORITES_COOKIE}=${payload}; path=/; expires=${expiresAt.toUTCString()}; SameSite=Lax`;
  };

  const toggleGuestFavorite = (id: string) => {
    const { ids, createdAt } = readGuestFavorites();
    const nextIds = ids.includes(id) ? ids.filter((entry: string) => entry !== id) : [...ids, id];
    writeGuestFavorites(nextIds, createdAt);
    setGuestFavoriteIds(nextIds);
    toast.success(nextIds.includes(id) ? 'Saved to favorites' : 'Removed from favorites');
  };

  const openSignupPopup = () => {
    setShowSignupPopup(true);
    setShowProfileTypeSelection(true);
    setSelectedProfileType(null);
    setSignupEmail('');
    setSignupPassword('');
    setSignupError('');
  };

  // Handle like button click for non-logged in users
  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLoggedIn) {
      handleToggleFavorite(e);
    } else {
      if (itemId) {
        toggleGuestFavorite(itemId);
      }
    }
  };

  // OEmbedPreview component for fallback rendering
  const OEmbedPreview: React.FC<{ url: string; fallbackUrl: string }> = ({ url, fallbackUrl }) => {
    const [html, setHtml] = React.useState<string | null>(null);
    const [loading, setLoading] = React.useState(true);
    React.useEffect(() => {
      setLoading(true);
      fetch(url)
        .then(res => res.json())
        .then(data => {
          if (data && data.html) setHtml(data.html);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, [url]);
    if (loading) return <SkeletonLoader className="absolute inset-0 z-10" />;
    if (html) {
      return (
        <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: html }} />
      );
    }
    return (
      <div className="w-full h-full flex items-center justify-center text-white text-center px-6">
        <div>
          <p className="mb-3">Preview not available</p>
          {fallbackUrl && (
            <a
              href={fallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm"
            >
              Open video
            </a>
          )}
        </div>
      </div>
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    const { ids } = readGuestFavorites();
    setGuestFavoriteIds(ids);
  }, [isOpen]);

  useEffect(() => {
    if (!isLoggedIn || hasSyncedGuestFavoritesRef.current) return;
    const { ids, createdAt } = readGuestFavorites();
    if (ids.length === 0) return;
    hasSyncedGuestFavoritesRef.current = true;

    const syncFavorites = async () => {
      const remaining: string[] = [];
      for (const id of ids) {
        try {
          await addPortfolioFavorite(id);
        } catch {
          remaining.push(id);
        }
      }
      writeGuestFavorites(remaining, createdAt);
      if (remaining.length === 0) {
        setGuestFavoriteIds([]);
      }
      queryClient.invalidateQueries({ queryKey: ['portfolioFavorites'] });
    };

    void syncFavorites();
  }, [isLoggedIn, queryClient]);

  // Profile type options for signup
  const profileTypes: { id: UserType; label: string; description: string; icon: React.ReactElement }[] = [
    {
      id: UserType.CLIENT,
      label: tc('clientUser') || 'Client',
      description: t('profileTypeClientDescription') || 'Hire creative professionals for your projects',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      id: UserType.CREATIVE_ARTIST,
      label: tc('creativeArtist') || 'Freelancer',
      description: t('profileTypeCreativeArtistDescription') || 'Showcase your talents and find work',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128A2.25 2.25 0 002.25 18h15.75a2.25 2.25 0 002.247-2.16c.895-1.08 1.54-2.41 1.54-3.852 0-3.192-2.694-5.776-6-5.776-1.324 0-2.55.324-3.6.93m-9.5 11.25c.302-4.603 4.227-8.18 8.95-8.18s8.648 3.577 8.95 8.18M9 12.75a3 3 0 11-6 0 3 3 0 016 0zm9 0a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
    {
      id: UserType.CREATIVE_HUB,
      label: tc('creativeHub') || 'Creative Hub',
      description: t('profileTypeCreativeHubDescription') || 'Team or collective of creative professionals',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
    },
    {
      id: UserType.CREATIVE_SUPPORTER,
      label: tc('creativeSupport') || 'Creative Support',
      description: t('profileTypeCreativeSupportDescription') || 'Provide support services to creatives',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ),
    },
  ];

  const handleProfileTypeSelect = (type: UserType) => {
    setSelectedProfileType(type);
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('selectedProfileType', type);
    }
    setShowProfileTypeSelection(false);
    setSignupError('');
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError('');

    if (!signupEmail || !signupPassword) {
      setSignupError(t('fillAllFields') || 'Please fill all fields');
      return;
    }

    setIsSigningUp(true);

    try {
      // Register user
      const data = await registerUser({
        email: signupEmail,
        password: signupPassword,
        role: 'USER'
      });

      if (data) {
        // Store profile type
        if (selectedProfileType && typeof window !== 'undefined') {
          sessionStorage.setItem('selectedProfileType', selectedProfileType);
        }

        // Store email
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('signupEmail', signupEmail);
          sessionStorage.setItem('userEmail', signupEmail);
          localStorage.setItem('signupEmail', signupEmail);
          localStorage.setItem('userEmail', signupEmail);
        }

        // Check for token
        let token = data.data?.token || (data as any).token;

        if (token) {
          const refreshToken = data.data?.refreshToken || (data as any).refreshToken;
          const refreshTokenExpiry = data.data?.refreshTokenExpiry || (data as any).refreshTokenExpiry;
          storeTokens(token, refreshToken, refreshTokenExpiry);
        } else {
          // Auto login
          await new Promise(resolve => setTimeout(resolve, 500));
          const loginResponse = await loginUser({ username: signupEmail, password: signupPassword });

          if (loginResponse?.data?.token) {
            token = loginResponse.data.token;
            const refreshToken = loginResponse.data?.refreshToken;
            const refreshTokenExpiry = loginResponse.data?.refreshTokenExpiry;
            storeTokens(token, refreshToken, refreshTokenExpiry);
            const role = (loginResponse as any)?.data?.user?.role || (loginResponse as any)?.user?.role;
            if (role) {
              storeUserRole(role);
            }
          }
        }

        toast.success('Account created successfully!');
        setShowSignupPopup(false);

        // Redirect to complete profile
        router.push(`/${locale}/complete-profile`);
      }
    } catch (err: any) {
      console.error('Signup error:', err);
      setSignupError(err?.response?.data?.message || t('signupFailed') || 'Signup failed');
    } finally {
      setIsSigningUp(false);
    }
  };

  // Fetch portfolio item by ID if itemId is provided
  const { data: fetchedItemData, isLoading: isLoadingItem } = useQuery({
    queryKey: ['portfolioItem', itemId],
    queryFn: async () => {
      if (!itemId) return null;
      const response = await getPortfolioItemById(itemId);
      return response.data;
    },
    enabled: isOpen && !!itemId,
    staleTime: 1000 * 60 * 2,
  });

  const item = fetchedItemData || initialItem;

  // Resolve profileId: use prop if provided, otherwise derive from fetched item data
  const resolvedProfileId = profileId || (item as any)?.creative_profile_id || (item as any)?.creative_profile?.id || null;

  // Fetch similar portfolio items from the same user
  const { data: similarItemsData, isLoading: isLoadingSimilar } = useQuery({
    queryKey: ['portfolioItemsByProfile', resolvedProfileId],
    queryFn: async () => {
      if (!resolvedProfileId) return { data: [] };
      const response = await getProfilePortfolioItems(resolvedProfileId);
      return response;
    },
    enabled: isOpen && !!resolvedProfileId,
    staleTime: 1000 * 60 * 5,
  });

  // Fetch services for the portfolio item's creator
  const { data: servicesData, isLoading: isLoadingServices } = useQuery({
    queryKey: ['profileServices', resolvedProfileId],
    queryFn: async () => {
      if (!resolvedProfileId) return { data: [] };
      const response = await getProfileServices(resolvedProfileId);
      return response;
    },
    enabled: isOpen && !!resolvedProfileId,
    staleTime: 1000 * 60 * 5,
  });
  const creatorServices: ProfileService[] = servicesData?.data || [];
  const similarItems = (similarItemsData?.data || []).filter(
    (sItem: PortfolioItem) => sItem.id !== itemId
  );

  useEffect(() => {
    if (item) {
      setIsAudioPlaying(false);
      setCurrentMediaIndex(0);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    }
  }, [item?.id]);

  useEffect(() => {
    if (!isOpen || !item || item.item_type !== PortfolioItemType.IMAGE) return;
    const galleryImages = buildGalleryImages(item);
    if (galleryImages.length === 0) return;

    galleryImages.forEach((image) => {
      if (imageLoadingStates[image.key] === false) return;
      const img = new window.Image();
      img.onload = () => {
        setImageLoadingStates(prev => ({
          ...prev,
          [image.key]: false,
        }));
      };
      img.onerror = () => {
        setImageLoadingStates(prev => ({
          ...prev,
          [image.key]: false,
        }));
      };
      img.src = image.src;
    });
  }, [isOpen, item, imageLoadingStates]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        setIsAudioPlaying(false);
      }
    };
  }, []);

  const getMediaFilesForItem = (it: PortfolioItem | null): Array<{ fileId: string; filePath?: string; cdnUrl?: string }> => {
    if (!it || !it.media_files || it.media_files.length === 0) return [];
    const sortedFiles = [...it.media_files].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999));
    return sortedFiles
      .filter(mf => !!mf.file_id)
      .map(mf => ({ fileId: mf.file_id, filePath: mf.file_path, cdnUrl: mf.cdn_url }));
  };

  const buildGalleryImages = (it: PortfolioItem | null): Array<{ src: string; alt: string; key: string }> => {
    if (!it || it.item_type !== PortfolioItemType.IMAGE) return [];
    const sortedMediaFiles = it.media_files && it.media_files.length > 0
      ? [...it.media_files].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999))
      : [(it as any).media_file].filter(Boolean);

    const coverFileId = sortedMediaFiles[0]?.audio_cover_id || null;
    const coverStreamUrl = coverFileId ? getStreamUrl(coverFileId) : null;

    const galleryImages: Array<{ src: string; alt: string; key: string }> = [];

    if (coverStreamUrl) {
      galleryImages.push({
        src: coverStreamUrl,
        alt: `${it.title} - Cover`,
        key: `cover-${coverFileId}`,
      });
    }

    sortedMediaFiles.forEach((mf) => {
      if (mf?.file_id) {
        const streamUrl = getStreamUrl(mf.file_id);
        if (streamUrl) {
          galleryImages.push({
            src: streamUrl,
            alt: `${it.title} - ${mf.file_name || 'Image'}`,
            key: `media-${mf.file_id}`,
          });
        }
      }
    });

    return galleryImages;
  };



  if (!isOpen || !item) return null;

  const allMediaFiles = getMediaFilesForItem(item);

  // Handle share button - copy link to clipboard
  const handleShare = () => {
    if (!itemId) return;
    const shareUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/${locale}/creative/${userName}?portfolioItemId=${itemId}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      toast.success('Portfolio link copied to clipboard!');
    }).catch(() => {
      toast.error('Failed to copy link');
    });
  };

  const fileId = allMediaFiles[0]?.fileId || null;

  const getItemUrl = (): string => {
    if (item.external_url) return item.external_url;
    if ((item as any).external_link?.url) return (item as any).external_link.url;
    if (typeof (item as any).external_link === 'string') return (item as any).external_link;
    if ((item as any).video_url) return (item as any).video_url;
    if ((item as any).embed_url) return (item as any).embed_url;
    return '';
  };

  const itemUrl = getItemUrl();
  const embedUrl = itemUrl ? getEmbedUrl(itemUrl) : null;
  const createdAtText = item.created_at ? new Date(item.created_at).toLocaleDateString() : null;

  const getProfileImageStreamSrc = (): string => {
    if (profileImageFileId) {
      const streamUrl = getStreamUrl(profileImageFileId);
      if (streamUrl) return streamUrl;
    }
    return defaultProfileImage;
  };

  // Render media content - Images, Video, Audio, etc
  const renderMediaContent = () => {
    if (isLoadingItem) {
      return (
        <div className="w-full aspect-[4/3] rounded-2xl overflow-hidden bg-gray-100">
          <SkeletonLoader className="w-full h-full" />
        </div>
      );
    }

    if (item.item_type === PortfolioItemType.IMAGE) {
      const galleryImages = buildGalleryImages(item);

      if (galleryImages.length === 0) {
        return (
          <div className="w-full aspect-[4/3] bg-gray-100 rounded-2xl overflow-hidden flex items-center justify-center">
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <svg className="w-10 md:w-12 h-10 md:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm md:text-base text-gray-500">Image not available</p>
              </div>
            </div>
          </div>
        );
      }

      const activeImage = galleryImages[currentMediaIndex] || galleryImages[0];
      const hasMultiple = galleryImages.length > 1;

      const goPrev = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentMediaIndex((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
      };

      const goNext = (e: React.MouseEvent) => {
        e.stopPropagation();
        setCurrentMediaIndex((prev) => (prev + 1) % galleryImages.length);
      };

      return (
        <div className="relative w-full h-full">
          <div className="relative w-full h-full bg-gray-100 flex items-center justify-center min-h-[260px]">
            {activeImage && imageLoadingStates[activeImage.key] !== false && (
              <div className="absolute inset-0 z-10 bg-gray-100">
                <SkeletonLoader className="w-full h-full" />
              </div>
            )}
            {activeImage && (
              <Image
                src={activeImage.src}
                alt={activeImage.alt}
                width={1200}
                height={900}
                className={`block h-full w-auto max-w-full max-h-full object-contain transition-opacity duration-300 ${imageLoadingStates[activeImage.key] === false ? 'opacity-100' : 'opacity-0'}`}
                unoptimized
                onLoad={() => {
                  setImageLoadingStates(prev => ({
                    ...prev,
                    [activeImage.key]: false
                  }));
                }}
                onError={() => {
                  setImageLoadingStates(prev => ({
                    ...prev,
                    [activeImage.key]: false
                  }));
                }}
              />
            )}
          </div>

          {hasMultiple && (
            <>
              <button
                onClick={goPrev}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white border border-gray-200 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all duration-200"
                title="Previous"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={goNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white border border-gray-200 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all duration-200"
                title="Next"
                aria-label="Next image"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600 rotate-180" />
              </button>
            </>
          )}
        </div>
      );
    }

    if (item.item_type === PortfolioItemType.VIDEO_EMBED) {
      // Show cover image if audio_cover_id is present on the first media file
      const firstMediaFile = item.media_files?.[0];
      const audioCoverId = firstMediaFile?.audio_cover_id;
      const audioCoverStreamUrl = audioCoverId ? getStreamUrl(audioCoverId) : null;

      if (audioCoverStreamUrl) {
        return (
          <div className="w-full aspect-video bg-black overflow-hidden relative flex items-center justify-center">
            <Image
              src={audioCoverStreamUrl}
              alt={item.title}
              fill
              className="object-contain"
              unoptimized
            />
          </div>
        );
      }

      // Platform detection
      const url = itemUrl;
      if (!url) return null;
      let embedMarkup: React.ReactNode = null;
      let usesIframeEmbed = false;
      let isOEmbed = false;
      let oEmbedUrl = '';
      let fallbackLink = url;
      const getHostname = (value: string): string => {
        try {
          return new URL(value).hostname.replace('www.', '');
        } catch {
          return value;
        }
      };

      try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname.toLowerCase();

        if (url.match(/\.(mp4|webm|ogg)(\?.*)?$/i)) {
          // Direct video file
          embedMarkup = (
            <video controls className="w-full h-full rounded-xl bg-black" style={{ minHeight: 400 }}>
              <source src={url} />
              Your browser does not support the video tag.
            </video>
          );
        } else {
          const shouldUsePreviewCard =
            hostname.includes('twitter.com') ||
            hostname.includes('x.com');

          if (embedUrl && !shouldUsePreviewCard) {
          // YouTube, Vimeo, etc.
          embedMarkup = (
            <iframe
              key={embedUrl}
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={item.title}
              style={{ minHeight: 400 }}
            />
          );
            usesIframeEmbed = true;
          } else {
          // Non-embeddable platforms (Instagram/TikTok/Facebook/X/etc.):
          // show a visible preview card and CTA to open the original video.
          embedMarkup = (
            <div className="rounded-xl overflow-hidden border border-gray-200 bg-white h-full">
              <div className="relative h-[calc(100%-56px)] min-h-[320px]">
                <LinkPreviewCard url={url} title={item.title} />
              </div>
              <div className="h-14 flex items-center justify-between px-4 py-3 bg-gray-50 border-t border-gray-200">
                <span className="text-sm text-gray-500 truncate capitalize">{getHostname(hostname)} video preview</span>
                <a
                  href={fallbackLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#d81440] text-white text-sm font-medium rounded-full hover:bg-primary transition-colors"
                >
                  Watch
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </a>
              </div>
            </div>
          );
          }
        }
      } catch (e) {
        isOEmbed = true;
        oEmbedUrl = `https://noembed.com/embed?url=${encodeURIComponent(url)}`;
      }

      return (
        <div className="w-full aspect-video bg-black overflow-hidden relative">
          {embedMarkup}
          {isOEmbed && (
            <OEmbedPreview url={oEmbedUrl} fallbackUrl={fallbackLink} />
          )}
          {!embedMarkup && !isOEmbed && (
            <div className="w-full h-full flex items-center justify-center text-white text-center px-6">
              <div>
                <p className="mb-3">Video not embeddable</p>
                {fallbackLink && (
                  <a
                    href={fallbackLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg text-sm"
                  >
                    Open video
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      );
    }

    if (item.item_type === PortfolioItemType.EXTERNAL_LINK) {
      if (!itemUrl) {
        return (
          <div className="w-full aspect-video bg-gray-100 rounded-2xl overflow-hidden flex items-center justify-center">
            <div className="text-center">
              <svg className="w-10 md:w-12 h-10 md:h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              <p className="text-sm md:text-base text-gray-500">Link preview not available</p>
            </div>
          </div>
        );
      }

      const isTwitterOrX = itemUrl.includes('twitter.com') || itemUrl.includes('x.com');
      if (embedUrl && !isTwitterOrX) {
        return (
          <div className="w-full aspect-video bg-black overflow-hidden relative">
            <iframe
              key={embedUrl}
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title={item.title}
              style={{ minHeight: 400 }}
            />
          </div>
        );
      }

      return (
        <div className="w-full aspect-video bg-white overflow-hidden relative">
          <LinkPreviewCard url={itemUrl} title={item.title} />
        </div>
      );
    }

    if (item.item_type === PortfolioItemType.AUDIO) {
      const audioMediaFile = item.media_files?.find((mediaFile) => !!mediaFile?.file_id) || item.media_files?.[0];
      const audioCoverId =
        item.media_files?.[0]?.audio_cover_id ||
        (item as any)?.external_link?.audio_cover_id ||
        audioMediaFile?.audio_cover_id;
      const audioCoverStreamUrl = audioCoverId ? getStreamUrl(audioCoverId) : null;
      const audioStreamUrl = audioMediaFile?.file_id ? getStreamUrl(audioMediaFile.file_id) : null;

      return (
        <div className="w-full relative">
          {audioCoverStreamUrl ? (
            <div className="relative w-full overflow-hidden">
              <Image
                src={audioCoverStreamUrl}
                alt={item.title}
                width={800}
                height={800}
                className="block w-full h-auto"
                unoptimized
              />
              {/* Audio Player Overlay */}
              {audioStreamUrl && (
                <div className="absolute inset-0 flex items-end justify-center p-6 bg-gradient-to-t from-black/60 via-black/30 to-transparent">
                  <div className="w-full max-w-md">
                    {/* Now Playing Indicator */}
                    {isAudioPlaying && (
                      <div className="flex gap-1 items-center justify-center mb-4">
                        <div className="w-1.5 h-1.5 bg-[#d81440] rounded-full animate-pulse"></div>
                        <span className="text-xs font-semibold text-white">NOW PLAYING</span>
                      </div>
                    )}
                    
                    {/* Audio Player */}
                    <div className="bg-white/95 backdrop-blur-sm rounded-2xl p-4 border border-white/20 shadow-lg">
                      <audio
                        ref={audioRef}
                        src={audioStreamUrl}
                        controls
                        className="w-full"
                        style={{
                          filter: 'invert(0.2)',
                        }}
                        onPlay={() => setIsAudioPlaying(true)}
                        onPause={() => setIsAudioPlaying(false)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="w-full bg-gray-100 py-12 flex flex-col items-center justify-center relative min-h-[400px]">
              {audioStreamUrl ? (
                <div className="absolute inset-0 flex items-center justify-center p-6">
                  <div className="w-full max-w-md">
                    {/* Now Playing Indicator */}
                    {isAudioPlaying && (
                      <div className="flex gap-1 items-center justify-center mb-4">
                        <div className="w-1.5 h-1.5 bg-[#d81440] rounded-full animate-pulse"></div>
                        <span className="text-xs font-semibold text-gray-900">NOW PLAYING</span>
                      </div>
                    )}
                    
                    {/* Audio Player */}
                    <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-lg">
                      <audio
                        ref={audioRef}
                        src={audioStreamUrl}
                        controls
                        className="w-full"
                        style={{
                          filter: 'invert(0.2)',
                        }}
                        onPlay={() => setIsAudioPlaying(true)}
                        onPause={() => setIsAudioPlaying(false)}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center">
                  <svg className="w-10 h-10 text-gray-300 mb-2 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                  <span className="text-gray-500">No audio file available</span>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="fixed inset-0 bg-black/90 z-[100] cursor-auto flex flex-col overflow-hidden"
      onClick={onClose}
    >

      {/* Main Modal Container */}
      <div
        className="flex-1 flex flex-col lg:flex-row bg-white overflow-hidden m-16 md:m-30 lg:m-30"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Side - Scrollable Media (60%) */}
        <div className="w-full lg:w-3/5 flex flex-col bg-white min-h-[45vh] lg:min-h-0">
          <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'thin' }}>
            {/* Media Items - No padding, no rounded borders */}
            <div className={item.item_type === PortfolioItemType.IMAGE ? "h-full" : "min-h-0"}>
              {renderMediaContent()}
            </div>

            {/* External URL Display */}
            {(item.item_type === PortfolioItemType.EXTERNAL_LINK ||
              item.item_type === PortfolioItemType.VIDEO_EMBED) &&
              itemUrl && (
                <div className="px-6 py-4">
                  <a
                    href={itemUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-[#d81440] hover:text-primary font-medium"
                  >
                    <span>Open original link</span>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              )}
          </div>
        </div>

        {/* Right Side - Fixed Content (40%) */}
        <div className="w-full lg:w-2/5 flex flex-col bg-white overflow-hidden border-t lg:border-t-0 lg:border-l border-gray-100">


          {/* Close Button - On the overlay at top right */}
          <div className="flex items-center justify-end cursor-pointer m-4">
            <button
              onClick={onClose}
              className="p-2 bg-white border border-gray-200 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all duration-200"
              title="Share"
            >
              <X className="w-4 h-4 text-gray-600" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-6 pb-6" style={{ scrollbarWidth: 'thin' }}>
            {/* Profile Info Row */}
            {/* <div className="flex items-center gap-3 mb-6">
              {/* Avatar */}
            <Link
              href={`/${locale}/creative/${userName}`}
              className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0 bg-gray-100"
            >
              {profileImageLoading && (
                <SkeletonLoader className="absolute inset-0 rounded-full" />
              )}
              <Image
                src={getProfileImageStreamSrc()}
                alt={displayName || 'Profile'}
                fill
                className="object-cover"
                unoptimized
                onLoadingComplete={() => setProfileImageLoading(false)}
                onLoad={() => setProfileImageLoading(false)}
                onError={() => setProfileImageLoading(false)}
              />
            </Link>
            {/* </div> */}
            {/* Profile info - Left side */}
            <div className="flex items-center gap-3">
              {/* Avatar */}
              <Link
                href={`/${locale}/creative/${userName}`}
                className="relative w-8 h-8 md:w-10 md:h-10 rounded-full overflow-hidden flex-shrink-0 bg-gray-100"
              >
                {profileImageLoading && (
                  <SkeletonLoader className="absolute inset-0 rounded-full" />
                )}
                <Image
                  src={getProfileImageStreamSrc()}
                  alt={displayName || 'Profile'}
                  fill
                  className="object-cover"
                  unoptimized
                  onLoadingComplete={() => setProfileImageLoading(false)}
                  onLoad={() => setProfileImageLoading(false)}
                  onError={() => setProfileImageLoading(false)}
                />
              </Link>

              {/* Name, Available for work, Follow */}
              <div className="flex flex-col">
                <div className="flex items-center gap-10 justify-between">
                  <div className='flex gap-2'>
                    <Link
                      href={`/${locale}/creative/${userName}`}
                      className="text-xs truncate font-semibold text-gray-900 hover:text-primary transition-colors"
                    >
                      {displayName || 'User'}
                    </Link>
                    <span className="hidden sm:inline-flex items-center truncate px-2 py-0.5 text-xs font-medium text-green-700 bg-green-100 rounded-full">
                      Available for work
                    </span>
                  </div>
                  <div>
                    <Link
                      // target='_blank'
                      href={`/${locale}/creative/${userName}`}
                      className="text-sm text-right font-semibold text-[#fc6013] truncate hover:text-primary transition-colors"
                      target=''
                    >
                      View My Profile
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 my-4 flex-wrap">
              {/* Title */}
              <div>
                <p className="text-2xl font-bold text-gray-900 break-words">
                  {item.title}
                </p>
              </div>

            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleShare}
                className="p-2 bg-white border border-gray-200 rounded-full shadow-sm hover:shadow-md hover:scale-105 transition-all duration-200"
                title="Share"
              >
                <Upload className="w-4 h-4 text-gray-600" />
              </button>
              <button
                onClick={handleLikeClick}
                disabled={isLoggedIn && (addFavoriteMutation.isPending || removeFavoriteMutation.isPending)}
                className={`p-2 ${isFavorite && isLoggedIn && 'bg-primary text-white'} border border-gray-200 rounded-full hover:bg-gray-50 transition-all duration-200 disabled:cursor-not-allowed`}
                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Bookmark className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowWorkWithMeModal(true)}
                className="flex items-center px-4 py-2 bg-[#d81440] text-white text-sm font-medium rounded-full hover:bg-primary transition-all duration-200"
              >
                Work with me
              </button>
            </div>

            {/* Rating & Feedback Section */}
            {item.id && (
              <div className="border-b border-gray-200 py-4">
                <PortfolioItemRatingDisplay
                  itemId={item.id}
                  onRateClick={() => setShowRatingModal(true)}
                  onFeedbackClick={() => setShowFeedbackModal(true)}
                  className="mb-4"
                />

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowRatingModal(true)}
                    className="flex-1 px-3 py-2 text-sm font-medium text-yellow-700 bg-yellow-50 hover:bg-yellow-100 border border-yellow-200 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <Star className="w-4 h-4" />
                    Rate
                  </button>
                  <button
                    onClick={() => setShowFeedbackModal(true)}
                    className="flex-1 px-3 py-2 text-sm font-medium text-primary bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" />
                    Feedback
                  </button>
                </div>
              </div>
            )}

            {/* Skills, Date, and Action Buttons Row */}
            {/* Left: Date and Skills */}
            <div className="flex items-center gap-2 flex-wrap flex-1 py-6">
              {createdAtText && (
                <span className="text-sm text-gray-500">{createdAtText}</span>
              )}
              {createdAtText && (((item as any).skills && (item as any).skills.length > 0) || item.item_type) && (
                <span className="text-gray-300">•</span>
              )}
              <span className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-full capitalize">
                {item.item_type.toLowerCase().replace('_', ' ')}
              </span>
              {(item as any).skills && (item as any).skills.length > 0 && (
                <>
                  <span className="text-gray-300">•</span>
                  {(item as any).skills.slice(0, 2).map((skill: any) => (
                    <span key={skill.id} className="px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded-full">
                      {skill.skill_name}
                    </span>
                  ))}
                </>
              )}
            </div>

            {/* Description */}
            {item.description && (
              <div className="mb-6">
                <p className="text-base text-gray-700 leading-relaxed">
                  {item.description}
                </p>
              </div>
            )}

            {/* Services Section - Commented out for now */}
            {/* {(isLoadingServices || creatorServices.length > 0) && (
              <div className="mt-10 pt-8 border-t border-gray-200">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-base font-semibold text-gray-900">
                    Services by {displayName || (item as any)?.creative_profile?.official_name || 'User'}
                  </h3>
                  {userName && (
                    <Link 
                      href={`/${locale}/creative/${userName || (item as any)?.creative_profile?.username}`}
                      className="text-sm text-gray-500 hover:text-primary transition-colors"
                    >
                      View all services
                    </Link>
                  )}
                </div>

                {isLoadingServices ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="animate-pulse">
                        <div className="bg-gray-200 rounded-xl mb-3" />
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-1" />
                        <div className="h-3 bg-gray-100 rounded w-1/2" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {creatorServices.map((service) => (
                      <div key={service.id} className="group cursor-pointer">
                        <div className="aspect-[4/3] bg-gray-100 rounded-xl overflow-hidden mb-3 relative">
                          {service.service_image_id ? (
                            <Image
                              src={getStreamUrl(service.service_image_id) || ''}
                              alt={service.service_name}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
                              <svg className="w-8 h-8 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-bold text-gray-900 line-clamp-1 group-hover:text-primary transition-colors flex-1">
                            {service.service_name}
                          </h4>
                          <p className="text-sm text-gray-900 flex-shrink-0">
                            {service.currency === 'USD' ? '$' : service.currency === 'EUR' ? '€' : service.currency === 'GBP' ? '£' : service.currency}
                            {parseFloat(String(service.price)).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )} */}

            {/* Similar Items Section - Commented out for now */}
            {/* {(isLoadingSimilar || (similarItems && similarItems.length > 0)) ? (
            <div className="mt-10 pt-8 border-t border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-base font-semibold text-gray-900">More from this creator</h3>
                <Link 
                  href={`/${locale}/creative/${userName}`}
                  className="text-sm text-gray-500 hover:text-primary transition-colors"
                >
                  View all
                </Link>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {isLoadingSimilar ? (
                  [...Array(4)].map((_, i) => (
                    <div key={`similar-skeleton-${i}`} className="space-y-3">
                      <div className="aspect-[4/3] rounded-lg overflow-hidden">
                        <SkeletonLoader className="w-full h-full" />
                      </div>
                      <div className="space-y-2">
                        <SkeletonLoader className="h-4 w-3/4 rounded" />
                        <SkeletonLoader className="h-3 w-1/2 rounded" />
                      </div>
                    </div>
                  ))
                ) : (
                  similarItems.slice(0, 8).map((sItem: PortfolioItem) => {
                    const firstMediaFile = sItem.media_files?.[0];
                    const audioCoverId = firstMediaFile?.audio_cover_id;
                    const audioCoverStreamUrl = audioCoverId ? getStreamUrl(audioCoverId) : null;
                    const sortedMedia = sItem.media_files && sItem.media_files.length > 0
                      ? [...sItem.media_files].sort((a, b) => (a.display_order ?? 999) - (b.display_order ?? 999))
                      : [];
                    const primaryFile = sItem.media_files?.find(mf => mf.is_primary) || sortedMedia[0];
                    const mediaFileId = primaryFile?.file_id || null;

                    return (
                      <div
                        key={sItem.id}
                        className="group cursor-pointer"
                        onClick={() => {
                          onClose();
                          setTimeout(() => {
                            const newUrl = new URL(typeof window !== 'undefined' ? window.location.href : '');
                            newUrl.searchParams.set('portfolio', sItem.id);
                            window.history.pushState({}, '', newUrl.toString());
                            window.dispatchEvent(new PopStateEvent('popstate'));
                          }, 100);
                        }}
                      >
                        <div className="aspect-[4/3] bg-gray-100 py-4 rounded-xl overflow-hidden mb-3 relative">
                          {sItem.item_type === PortfolioItemType.IMAGE && (audioCoverStreamUrl || mediaFileId) && (
                            <div className="relative w-full h-full">
                              {imageLoadingStates[`similar-${sItem.id}`] !== false && (
                                <SkeletonLoader className="absolute inset-0 z-10" />
                              )}
                              <Image
                                src={audioCoverStreamUrl || getStreamUrl(mediaFileId!) || ''}
                                alt={sItem.title}
                                fill
                                className={`object-contain group-hover:scale-105 transition-all duration-300 ${imageLoadingStates[`similar-${sItem.id}`] === false ? 'opacity-100' : 'opacity-0'}`}
                                unoptimized
                                onLoad={() => {
                                  setImageLoadingStates(prev => ({
                                    ...prev,
                                    [`similar-${sItem.id}`]: false
                                  }));
                                }}
                                onError={() => {
                                  setImageLoadingStates(prev => ({
                                    ...prev,
                                    [`similar-${sItem.id}`]: false
                                  }));
                                }}
                              />
                            </div>
                          )}
                          {sItem.item_type === PortfolioItemType.AUDIO && audioCoverStreamUrl && (
                            <div className="relative w-full h-full">
                              <Image
                                src={audioCoverStreamUrl}
                                alt={sItem.title}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                                <div className="w-10 h-10 bg-white/90 rounded-full flex items-center justify-center">
                                  <svg className="w-5 h-5 text-primary ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M8 5v14l11-7z" />
                                  </svg>
                                </div>
                              </div>
                            </div>
                          )}
                          {sItem.item_type === PortfolioItemType.AUDIO && !audioCoverStreamUrl && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                                </svg>
                              </div>
                            </div>
                          )}
                          {sItem.item_type === PortfolioItemType.VIDEO_EMBED && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <svg className="w-6 h-6 text-gray-400 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5v14l11-7z" />
                                </svg>
                              </div>
                            </div>
                          )}
                          {sItem.item_type === PortfolioItemType.EXTERNAL_LINK && (
                            <div className="absolute inset-0 flex items-center justify-center">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                                </svg>
                              </div>
                            </div>
                          )}
                        </div>
                        <h4 className="text-sm font-medium text-gray-900 line-clamp-1 group-hover:text-primary transition-colors">
                          {sItem.title}
                        </h4>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ) : resolvedProfileId && (
            <div className="mt-10 pt-8 border-t border-gray-200">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-base font-semibold text-gray-900">More from this creator</h3>
              </div>
              <div className="bg-gray-50 rounded-2xl p-8 md:p-12 text-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h4 className="text-base font-semibold text-gray-900 mb-2">No other portfolio items yet</h4>
                <p className="text-sm text-gray-500 max-w-md mx-auto">
                  This creator hasn't added any other portfolio items yet.
                </p>
              </div>
            </div>
          )} */}
          </div>
        </div>
      </div>

      {/* Signup Popup Modal */}
      {showSignupPopup && (
        <div
          className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowSignupPopup(false);
            }
          }}
        >
          <div
            className="bg-white rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <div className="flex justify-end p-4 pb-0">
              <button
                onClick={() => setShowSignupPopup(false)}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {showProfileTypeSelection ? (
              // Profile Type Selection
              <div className="p-6 pt-2">
                <div className="mb-6">
                  <p className="text-2xl font-bold text-black mb-2">
                    {t('selectProfileType') || 'Join Murika'}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {t('selectProfileTypeSubtitle') || 'Choose how you want to participate'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  {profileTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => handleProfileTypeSelect(type.id)}
                      className={`p-4 rounded-xl transition-all text-left border-2 relative ${selectedProfileType === type.id
                        ? 'border-primary bg-[#fff0f4]'
                        : 'border-gray-100 bg-white hover:border-primary hover:shadow-sm'
                        }`}
                    >
                      <div className="flex gap-2 items-center mb-2">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#fff0f4] text-primary flex-shrink-0">
                          {type.icon}
                        </div>
                        <p className="font-semibold text-black text-sm">{type.label}</p>
                      </div>
                      <p className="text-gray-600 text-xs leading-relaxed">{type.description}</p>
                      {selectedProfileType === type.id && (
                        <div className="absolute top-2 right-2">
                          <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" strokeWidth={3} />
                          </div>
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              // Signup Form
              <div className="p-6 pt-2">
                {/* Back button */}
                <button
                  onClick={() => {
                    setShowProfileTypeSelection(true);
                    setSelectedProfileType(null);
                  }}
                  className="flex items-center gap-1 text-[#b51036] hover:text-primary transition-colors mb-4"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-sm font-medium">{t('back') || 'Back'}</span>
                </button>

                <div className="mb-6">
                  <p className="text-2xl font-bold text-black mb-2">{t('createAccount') || 'Create Account'}</p>
                  <p className="text-gray-600 text-sm">
                    {t('signupSubtitle') || 'Sign up to like and save your favorite works'}
                  </p>
                  {selectedProfileType && (
                    <div className="mt-3 flex items-center gap-2 p-2 bg-[#fff0f4] rounded-lg border border-[#ffb3c9]">
                      <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-white flex-shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-gray-600">Profile Type:</p>
                        <p className="font-semibold text-gray-900 text-sm">{selectedProfileType?.replace(/_/g, ' ')}</p>
                      </div>
                    </div>
                  )}
                </div>

                <form onSubmit={handleSignupSubmit} className="space-y-4">
                  <input
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder={t('emailPlaceholder') || 'Email address'}
                    type="email"
                    className="w-full px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <div className="relative">
                    <input
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder={t('passwordPlaceholder') || 'Password'}
                      type={showPassword ? 'text' : 'password'}
                      className="w-full px-4 py-3 border border-gray-200 rounded-full pr-12 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(prev => !prev)}
                      className="absolute inset-y-0 right-4 flex items-center text-gray-500 focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  {signupError && (
                    <div className="text-red-600 text-sm">{signupError}</div>
                  )}

                  <button
                    type="submit"
                    disabled={isSigningUp}
                    className="w-full bg-[#d81440] cursor-pointer text-white font-semibold py-3 rounded-full transition-colors hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSigningUp ? (t('registering') || 'Creating account...') : (t('createAccount') || 'Create Account')}
                  </button>
                </form>

                <div className="text-center mt-4">
                  <Link
                    href={`/${locale}/login`}
                    className="text-primary text-sm"
                    onClick={() => setShowSignupPopup(false)}
                  >
                    <span className='text-gray-600'>{t('alreadyHaveAccount') || 'Already have an account?'} </span>
                    {t('login') || 'Log in'}
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Work with me Modal */}
      <WorkWithMeModal
        isOpen={showWorkWithMeModal}
        onClose={() => setShowWorkWithMeModal(false)}
        displayName={displayName}
        profileImageSrc={getProfileImageStreamSrc()}
        profileId={resolvedProfileId}
        services={creatorServices}
        isLoadingServices={isLoadingServices}
        isLoggedIn={isLoggedIn}
        onRequireAuth={openSignupPopup}
      />

      {/* Rating Modal */}
      {item && (
        <PortfolioItemRatingModal
          isOpen={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          itemId={item.id}
          itemTitle={item.title}
        />
      )}

      {/* Feedback Modal */}
      {item && (
        <PortfolioItemFeedbackModal
          isOpen={showFeedbackModal}
          onClose={() => setShowFeedbackModal(false)}
          itemId={item.id}
          itemTitle={item.title}
        />
      )}

    </div>
  );
};


export default PortfolioItemViewModal;
