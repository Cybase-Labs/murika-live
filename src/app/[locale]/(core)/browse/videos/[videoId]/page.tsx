// src/app/[locale]/(core)/browse/videos/[videoId]/page.tsx

'use client';

import { use, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  Link2,
  ListVideo,
  Loader2,
  Lock,
  Play,
  Share2,
  ThumbsUp,
  Video,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import MuxPlayer from '@mux/mux-player-react';
import LoginModal from '@/components/auth/LoginModal';
import SeriesFeaturedImage from '@/components/vod/SeriesFeaturedImage';
import { getAuthToken } from '@/services/auth';
import {
  formatVodMoney,
  getOpenVodVideo,
  getVodPublicPlaybackUrl,
  getVodThumbnail,
  getVodPlayerData,
  isPaidVodVideo,
  listVodVideos,
  type VodVideo,
} from '@/services/vod';
import { findVttCueAt, parseVttCues } from '@/lib/vtt';
import { getStreamUrl } from '@/utils/fileStreaming';

type Props = {
  params: Promise<{
    locale: string;
    videoId: string;
  }>;
};

const WATCH_HISTORY_STORAGE_KEY = 'murikaPaidWatchedStreams';
const LIKED_STORAGE_KEY = 'murikaLikedVideos';
const WATCH_LATER_STORAGE_KEY = 'murikaWatchLater-vod';

const PAID_STATUSES = new Set([
  'PAID',
  'SUCCESS',
  'SUCCESSFUL',
  'COMPLETED',
  'CONFIRMED',
  'APPROVED',
]);

const UNPAID_STATUSES = new Set([
  'PENDING',
  'PROCESSING',
  'INITIATED',
  'WAITING',
  'FAILED',
  'CANCELLED',
  'CANCELED',
  'EXPIRED',
  'UNPAID',
]);

function isValidUrl(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function getVideoAmount(video: any) {
  return Number(video?.amount || 0);
}

function contentLooksPaid(video: any) {
  return isPaidVodVideo(video);
}

function getPaymentStatus(video: any) {
  const rawStatus =
    video?.paymentStatus ||
    video?.payment?.status ||
    video?.lastPayment?.status ||
    video?.vodPayment?.status ||
    video?.purchase?.status ||
    '';

  return String(rawStatus).toUpperCase();
}

function hasPaidAccess(video: any) {
  if (!video) return false;

  if (video.videoPaid === true) return true;
  if (video.hasPaid === true) return true;
  if (video.isPurchased === true) return true;
  if (video.accessGranted === true) return true;

  const status = getPaymentStatus(video);

  return PAID_STATUSES.has(status);
}

function hasKnownUnpaidStatus(video: any) {
  const status = getPaymentStatus(video);
  return Boolean(status) && UNPAID_STATUSES.has(status);
}

function isNotFoundError(error: any) {
  return (error?.response?.status || error?.status) === 404;
}

function getMuxPlaybackId(video: any) {
  if (video?.publicPlaybackId) return video.publicPlaybackId;
  if (video?.playbackId) return video.playbackId;

  if (typeof video?.playbackIds?.public === 'string') {
    return video.playbackIds.public;
  }

  const playbackIds = Array.isArray(video?.playbackIds) ? video.playbackIds : [];

  const publicPlayback = playbackIds.find(
    (item: { id?: string; policy?: string }) => item?.policy === 'public'
  );

  if (publicPlayback?.id) return publicPlayback.id;

  return null;
}

function getMuxPosterUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);
  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
}

function VodPosterPreview({ video, className = '' }: { video: any; className?: string }) {
  return (
    <img src={getMuxPosterUrl(video)} alt={video?.title || 'Video preview'} className={className} />
  );
}

function getMuxPlaybackIdFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return '';

  const match = playbackUrl.match(/stream\.mux\.com\/([A-Za-z0-9_-]+)(?:\.m3u8)?/);

  return match?.[1] || '';
}

function getMuxPlaybackTokenFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return '';

  try {
    return new URL(playbackUrl).searchParams.get('token') || '';
  } catch {
    const match = playbackUrl.match(/[?&]token=([^&]+)/);
    return match?.[1] ? decodeURIComponent(match[1]) : '';
  }
}

function formatPublishedDate(value?: string) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function normalizeVodVideos(response: any): VodVideo[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  return [];
}

function getVodCreatorName(source: any) {
  const directName = [
    source?.creatorName,
    source?.creator_name,
    source?.creator?.fullName,
    source?.creator?.full_name,
    source?.artistName,
    source?.artist_name,
    source?.ownerName,
    source?.owner_name,
    source?.owner?.fullName,
    source?.owner?.full_name,
    source?.creator?.displayName,
    source?.creator?.name,
    source?.creator?.stageName,
    source?.creator?.stage_name,
    source?.creator?.officialName,
    source?.creator?.official_name,
    source?.creator?.username,
    source?.creatorProfile?.displayName,
    source?.creatorProfile?.stageName,
    source?.creatorProfile?.stage_name,
    source?.creatorProfile?.officialName,
    source?.creatorProfile?.official_name,
    source?.creatorProfile?.name,
    source?.creatorProfile?.username,
    source?.creator_profile?.display_name,
    source?.creator_profile?.stage_name,
    source?.creator_profile?.official_name,
    source?.creator_profile?.name,
    source?.creator_profile?.username,
    source?.owner?.displayName,
    source?.owner?.name,
    source?.owner?.username,
    source?.profile?.displayName,
    source?.profile?.name,
    source?.profile?.username,
    source?.user?.displayName,
    source?.user?.name,
    source?.user?.username,
  ].find(value => typeof value === 'string' && value.trim());

  if (directName) return String(directName).trim();

  const profile = source?.creatorProfile || source?.creator_profile || source?.profile;
  const parts = [profile?.firstName || profile?.first_name, profile?.lastName || profile?.last_name]
    .filter(value => typeof value === 'string' && value.trim());

  return parts.join(' ').trim() || 'Murika creator';
}

function getVodCreatorKeys(source: any) {
  const ids = [
    source?.creatorId,
    source?.creator_id,
    source?.creatorProfileId,
    source?.creator_profile_id,
    source?.creatorProfile?.id,
    source?.creatorProfile?.userId,
    source?.creator_profile?.id,
    source?.creator_profile?.user_id,
    source?.creativeProfileId,
    source?.creative_profile_id,
    source?.profileId,
    source?.profile_id,
    source?.ownerId,
    source?.owner_id,
    source?.userId,
    source?.user_id,
    source?.createdBy,
    source?.created_by,
    source?.creator?.id,
    source?.creator?.userId,
    source?.creator?.user_id,
    source?.owner?.id,
    source?.owner?.userId,
    source?.owner?.user_id,
    source?.owner?.profile?.id,
    source?.profile?.id,
    source?.profile?.userId,
    source?.user?.id,
  ]
    .filter(value => value !== undefined && value !== null && String(value).trim())
    .map(value => `id:${String(value).trim().toLowerCase()}`);

  const creatorName = getVodCreatorName(source);
  const nameKey = creatorName === 'Murika creator'
    ? ''
    : `name:${creatorName.trim().toLowerCase().replace(/\s+/g, ' ')}`;

  return Array.from(new Set(nameKey ? [...ids, nameKey] : ids));
}

function isSameVodCreator(left: any, right: any) {
  const leftKeys = getVodCreatorKeys(left);
  const rightKeys = getVodCreatorKeys(right);
  const leftIds = leftKeys.filter(key => key.startsWith('id:'));
  const rightIds = rightKeys.filter(key => key.startsWith('id:'));

  if (leftIds.length > 0 && rightIds.length > 0) {
    return leftIds.some(key => rightIds.includes(key));
  }

  const leftNames = leftKeys.filter(key => key.startsWith('name:'));
  const rightNames = rightKeys.filter(key => key.startsWith('name:'));
  return leftNames.some(key => rightNames.includes(key));
}

function getCreatorInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('') || 'ML';
}

function getVodCreatorAvatarUrl(source: any): string | null {
  const profile =
    source?.creatorProfile ||
    source?.creator_profile ||
    source?.creator ||
    source?.owner ||
    source?.profile ||
    null;
  const fileId =
    profile?.profile_image_file_id ||
    profile?.profileImageFileId ||
    source?.creatorProfileImageFileId ||
    source?.creator_profile_image_file_id ||
    source?.profile_image_file_id ||
    null;

  if (fileId) return getStreamUrl(String(fileId));

  const url =
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    source?.creatorProfileImageUrl ||
    source?.creator_profile_image_url ||
    source?.profile_image_url ||
    null;

  return isValidUrl(url) ? url : null;
}

function CreatorAvatar({
  name,
  src,
  sizeClass = 'h-10 w-10 text-[11px]',
}: {
  name: string;
  src: string | null;
  sizeClass?: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} shrink-0 rounded-full border border-white/15 object-cover`}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span
      className={`${sizeClass} grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-murika-orange font-black text-white`}
    >
      {getCreatorInitials(name)}
    </span>
  );
}

function readIdList(storageKey: string) {
  try {
    const raw = localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function writeIdList(storageKey: string, ids: string[]) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Local preference only.
  }
}

type HistoryEntry = {
  id: string;
  videoId: string;
  type: 'vod';
  title: string;
  artist: string;
  image: string;
  watchedAt: string;
  progress?: number;
  position?: number;
};

function readHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(WATCH_HISTORY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getStoredPosition(videoId: string) {
  const entry = readHistory().find(item => item.id === videoId && item.type === 'vod');

  if (!entry || !Number.isFinite(Number(entry.position))) return 0;

  const position = Number(entry.position);
  const progress = Number(entry.progress ?? 0);

  if (position < 5 || progress >= 95) return 0;

  return position;
}

function upsertHistory(entry: Omit<HistoryEntry, 'watchedAt'> & { watchedAt?: string }) {
  try {
    const list = readHistory();
    const nextEntry: HistoryEntry = {
      ...entry,
      watchedAt: entry.watchedAt || new Date().toISOString(),
    };
    const next = [nextEntry, ...list.filter(item => item.id !== entry.id)].slice(0, 40);

    localStorage.setItem(WATCH_HISTORY_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('murika:paid-watched-streams-updated'));
  } catch {
    // History is best-effort.
  }
}

export default function VodPlayerPage({ params }: Props) {
  const { locale, videoId } = use(params);
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [playbackUrl, setPlaybackUrl] = useState('');
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);

  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [autoplayNext, setAutoplayNext] = useState(false);
  const [startPosition, setStartPosition] = useState(0);
  const [activeCaption, setActiveCaption] = useState('');

  const playerRef = useRef<any>(null);
  const lastSaveRef = useRef(0);
  const autoplayNextRef = useRef(false);

  const payHref = `/${locale}/browse/videos/${videoId}/pay`;

  useEffect(() => {
    const token = getAuthToken?.();

    setIsLoggedIn(Boolean(token));
    setAuthChecked(true);
  }, []);

  useEffect(() => {
    const liked = readIdList(LIKED_STORAGE_KEY);
    const saved = readIdList(WATCH_LATER_STORAGE_KEY);

    setIsLiked(liked.includes(videoId));
    setIsSaved(saved.includes(videoId));
    setStartPosition(getStoredPosition(videoId));
    setActiveCaption('');
  }, [videoId]);

  useEffect(() => {
    autoplayNextRef.current = autoplayNext;
  }, [autoplayNext]);

  const playerQuery = useQuery({
    queryKey: ['vod-player', videoId],
    queryFn: () => getVodPlayerData(videoId),
    enabled: authChecked && isLoggedIn,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const openVideoQuery = useQuery({
    queryKey: ['vod-video-open', videoId],
    queryFn: () => getOpenVodVideo(videoId),
    enabled: authChecked && !isLoggedIn,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const allVideosQuery = useQuery({
    queryKey: ['vod-videos-for-watch-page'],
    queryFn: async () =>
      normalizeVodVideos(await listVodVideos({ page: 1, limit: 96 })),
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const video = isLoggedIn ? playerQuery.data : openVideoQuery.data;
  const creatorName = getVodCreatorName(video);
  const creatorAvatarUrl = getVodCreatorAvatarUrl(video);
  const captionCues = useMemo(
    () => parseVttCues((video as VodVideo | undefined)?.captionsVtt),
    [video],
  );

  const userHasPaid = hasPaidAccess(video);
  const userKnownUnpaid = hasKnownUnpaidStatus(video);

  const shouldGoToPay =
    authChecked &&
    isLoggedIn &&
    ((Boolean(video) && contentLooksPaid(video) && !userHasPaid) ||
      (userKnownUnpaid && !userHasPaid));

  const shouldLoginFirst =
    authChecked &&
    !isLoggedIn &&
    Boolean(video) &&
    (contentLooksPaid(video) || !getVodPublicPlaybackUrl(video));

  useEffect(() => {
    if (!authChecked) return;

    if (shouldGoToPay) {
      router.replace(payHref);
    }
  }, [authChecked, shouldGoToPay, router, payHref]);

  const loadPlayback = async () => {
    setHasPlaybackError(false);
    setLoadingPlayback(true);

    const playerUrl =
      isLoggedIn && isValidUrl(playerQuery.data?.playbackUrl)
        ? playerQuery.data.playbackUrl
        : '';
    const directPublicUrl = !isLoggedIn ? getVodPublicPlaybackUrl(video) : '';

    if (playerUrl || directPublicUrl) {
      setPlaybackUrl(playerUrl || directPublicUrl);
      setLoadingPlayback(false);
      return;
    }

    setHasPlaybackError(true);
    setLoadingPlayback(false);
  };

  useEffect(() => {
    if (!video || !authChecked) return;

    /**
     * Do not load playback while payment/login is still required.
     */
    if (shouldLoginFirst || shouldGoToPay) return;

    loadPlayback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id, authChecked, shouldLoginFirst, shouldGoToPay]);

  const upNextSelection = useMemo(() => {
    const all = allVideosQuery.data ?? [];
    const currentVideo = video as VodVideo | undefined;
    const seriesId = currentVideo?.seriesId || null;
    const episodes = seriesId
      ? all
          .filter(candidate => candidate.seriesId === seriesId)
          .sort(
            (left, right) =>
              Number(left.episodeNumber || 9999) -
                Number(right.episodeNumber || 9999) ||
              Date.parse(String(left.createdAt)) -
                Date.parse(String(right.createdAt))
          )
      : [];
    const episodeIds = new Set(episodes.map(episode => episode.id));
    const otherVideos = all.filter(
      candidate =>
        candidate.id !== videoId && !episodeIds.has(candidate.id)
    );
    const creatorVideos = currentVideo
      ? otherVideos.filter(candidate => isSameVodCreator(candidate, currentVideo))
      : [];
    const candidates = creatorVideos.length > 0 ? creatorVideos : otherVideos;
    const currentEpisodeIndex = episodes.findIndex(
      episode => episode.id === videoId
    );
    const nextEpisode =
      currentEpisodeIndex >= 0 ? episodes[currentEpisodeIndex + 1] || null : null;

    return {
      episodes,
      nextEpisode,
      videos: [...candidates]
        .sort(
          (left, right) =>
            Date.parse(String(right.createdAt)) -
            Date.parse(String(left.createdAt))
        )
        .slice(0, 8),
      fromCreator: creatorVideos.length > 0,
    };
  }, [allVideosQuery.data, video, videoId]);
  const upNext = upNextSelection.videos;
  const autoplayTargetId =
    upNextSelection.nextEpisode?.id || upNext[0]?.id || null;

  const poster = useMemo(() => (video ? getMuxPosterUrl(video) : ''), [video]);

  useEffect(() => {
    if (!video || !authChecked || shouldLoginFirst || shouldGoToPay) return;

    upsertHistory({
      id: videoId,
      videoId,
      type: 'vod',
      title: String(video?.title || 'Video on demand'),
      artist: creatorName,
      image: poster || '',
      progress: startPosition > 0 ? undefined : 0,
      position: startPosition || 0,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id, creatorName, authChecked, shouldLoginFirst, shouldGoToPay, poster]);

  const persistPlaybackPosition = (position: number, progress: number) => {
    upsertHistory({
      id: videoId,
      videoId,
      type: 'vod',
      title: String(video?.title || 'Video on demand'),
      artist: creatorName,
      image: poster || '',
      progress: Math.max(0, Math.min(100, progress)),
      position: Math.max(0, position),
    });
  };

  useEffect(() => {
    const element = playerRef.current;
    if (!element || !playbackUrl) return;

    const handleTimeUpdate = () => {
      const currentTime = Number(element.currentTime || 0);
      const duration = Number(element.duration || 0);

      if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return;

      const progress = (currentTime / duration) * 100;

      if (captionCues.length > 0) {
        const cue = findVttCueAt(captionCues, currentTime);
        const captionText = cue?.text || '';
        setActiveCaption(previous =>
          previous === captionText ? previous : captionText
        );
      } else if (activeCaption) {
        setActiveCaption('');
      }

      if (Date.now() - lastSaveRef.current < 8000) return;

      lastSaveRef.current = Date.now();
      persistPlaybackPosition(currentTime, progress);
    };

    const handleEnded = () => {
      const duration = Number(element.duration || 0);

      if (Number.isFinite(duration) && duration > 0) {
        persistPlaybackPosition(duration, 100);
      }

      if (autoplayNextRef.current && autoplayTargetId) {
        router.push(`/${locale}/browse/videos/${autoplayTargetId}`);
      }
    };

    element.addEventListener('timeupdate', handleTimeUpdate);
    element.addEventListener('ended', handleEnded);

    return () => {
      element.removeEventListener('timeupdate', handleTimeUpdate);
      element.removeEventListener('ended', handleEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    playbackUrl,
    autoplayTargetId,
    captionCues,
    locale,
    router,
    videoId,
    poster,
    creatorName,
  ]);

  const toggleLiked = () => {
    const liked = readIdList(LIKED_STORAGE_KEY);
    const nextLiked = liked.includes(videoId)
      ? liked.filter(id => id !== videoId)
      : [...liked, videoId];

    writeIdList(LIKED_STORAGE_KEY, nextLiked);
    setIsLiked(nextLiked.includes(videoId));
  };

  const toggleSaved = () => {
    const saved = readIdList(WATCH_LATER_STORAGE_KEY);
    const nextSaved = saved.includes(videoId)
      ? saved.filter(id => id !== videoId)
      : [...saved, videoId];

    writeIdList(WATCH_LATER_STORAGE_KEY, nextSaved);
    setIsSaved(nextSaved.includes(videoId));
  };

  const shareVideo = async () => {
    const url = typeof window === 'undefined' ? '' : window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: String(video?.title || 'Murika video'),
          url,
        });
        return;
      }

      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      window.setTimeout(() => setShareCopied(false), 1800);
    } catch {
      // Sharing is best-effort.
    }
  };

  const isInitialLoading =
    !authChecked ||
    (isLoggedIn && playerQuery.isFetching && !playerQuery.data) ||
    (!isLoggedIn && openVideoQuery.isFetching && !openVideoQuery.data);

  if (isInitialLoading || shouldGoToPay) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#ff2b63]" />

          <h1
            className="mt-5 text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            Checking access
          </h1>

          <p className="mt-3 text-sm font-medium text-white/50">
            We are checking your payment status before opening the player.
          </p>
        </div>
      </main>
    );
  }

  if (shouldLoginFirst) {
    const priceLabel = formatVodMoney(video?.amount, video?.currency === 'USD' ? 'USD' : 'RWF');

    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,43,99,0.14),transparent_30%),linear-gradient(180deg,#070610_0%,#090913_50%,#06050c_100%)] px-4 pb-8 pt-28 text-white md:px-8 lg:px-16">
        <section className="mx-auto max-w-7xl">
          <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d0b16] shadow-2xl">
              <div className="relative aspect-video overflow-hidden">
                <VodPosterPreview video={video} className="h-full w-full object-cover opacity-80" />

                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0912] via-black/45 to-black/10" />

                <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#ff2b63] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff2b63]/30">
                    Sign in to watch
                  </span>

                  {getVideoAmount(video) > 0 ? (
                    <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-black uppercase text-white/85 backdrop-blur">
                      {priceLabel}
                    </span>
                  ) : null}
                </div>

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur">
                    <Lock className="h-9 w-9 text-[#ff2b63]" />
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  <h1
                    className="max-w-3xl text-3xl font-black uppercase leading-tight md:text-5xl"
                    style={{ fontFamily: 'var(--font-body)' }}
                  >
                    Sign in to watch
                  </h1>

                  <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/70">
                    Sign in or create an account to continue to this video. After that, we will
                    check whether payment is required.
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 bg-[#0b0a13] p-6">
                <h2
                  className="line-clamp-2 text-2xl font-black uppercase"
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {video?.title || 'Video on demand'}
                </h2>

                <p className="mt-3 text-sm font-medium leading-7 text-white/60">
                  {video?.description || 'Watch this video on demand.'}
                </p>
              </div>
            </div>

            <aside className="h-fit rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(20,18,34,0.96)_0%,rgba(12,10,22,0.98)_100%)] p-6 shadow-2xl backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff2b63]">
                Account required
              </p>

              <h2
                className="mt-4 text-3xl font-black uppercase leading-tight"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {video?.title || 'Video on demand'}
              </h2>

              <p className="mt-4 text-sm font-medium leading-7 text-white/60">
                Sign in to unlock the next step for this video.
              </p>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-black text-white/50">Watch access</span>

                  <span className="rounded-full bg-[#ff2b63]/15 px-3 py-1 text-xs font-black uppercase text-[#ff8aa9]">
                    Sign in required
                  </span>
                </div>

                {getVideoAmount(video) > 0 ? (
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <span className="text-sm font-black text-white/50">Amount</span>

                    <span className="text-xl font-black text-white">{priceLabel}</span>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setIsSignupModalOpen(true)}
                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#ff2b63] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#ff2b63]/25 transition hover:bg-[#e61e55]"
              >
                Sign in to watch
              </button>

              <Link
                href={`/${locale}/browse/videos`}
                className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-black text-white transition hover:bg-white/10"
              >
                Back to videos
              </Link>
            </aside>
          </div>
        </section>

        <LoginModal
          isOpen={isSignupModalOpen}
          onClose={() => setIsSignupModalOpen(false)}
          onLoginSuccess={() => {
            setIsSignupModalOpen(false);
            setIsLoggedIn(true);
            router.refresh();
          }}
        />
      </main>
    );
  }

  if (!video) {
    const videoError = isLoggedIn ? playerQuery.error : openVideoQuery.error;
    const isMissing = isNotFoundError(videoError);
    const isRetrying = playerQuery.isFetching || openVideoQuery.isFetching;

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <h1
            className="text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {isMissing ? 'Video not found' : 'We could not load this video'}
          </h1>

          <p className="mt-3 text-sm font-medium text-white/50">
            {isMissing
              ? 'This video is no longer available.'
              : 'Something went wrong while checking your access.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!isMissing && (
              <button
                type="button"
                disabled={isRetrying}
                onClick={() => {
                  if (isLoggedIn) void playerQuery.refetch();
                  else void openVideoQuery.refetch();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff2b63] px-6 py-3 text-sm font-black text-white disabled:opacity-60"
              >
                {isRetrying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isRetrying ? 'Retrying' : 'Try again'}
              </button>
            )}

            <Link
              href={`/${locale}/browse/videos`}
              className="inline-flex rounded-full border border-white/15 px-6 py-3 text-sm font-black text-white/80"
            >
              Back to videos
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const muxPlaybackId = getMuxPlaybackIdFromUrl(playbackUrl);
  const muxPlaybackToken = getMuxPlaybackTokenFromUrl(playbackUrl);
  const shouldUsePlaybackId = Boolean(muxPlaybackId && !muxPlaybackToken);

  const publishedLabel = formatPublishedDate(video?.createdAt);
  const tags = Array.isArray((video as VodVideo)?.tags)
    ? (video as VodVideo).tags.filter(Boolean)
    : [];
  const hasEpisodes = upNextSelection.episodes.length > 1;
  const wholeSeriesAccess =
    (video as VodVideo | undefined)?.seriesPricing === 'whole_series';
  const autoplayToggle = (
    <button
      type="button"
      onClick={() => setAutoplayNext(current => !current)}
      aria-pressed={autoplayNext}
      className={`inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3 text-[11px] font-black uppercase tracking-wide transition ${
        autoplayNext ? 'bg-white text-black' : 'bg-white/10 text-white/70'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          autoplayNext ? 'animate-pulse bg-primary' : 'bg-white/40'
        }`}
      />
      Autoplay {autoplayNext ? 'on' : 'off'}
    </button>
  );

  return (
    <main className="min-h-screen bg-[#05050b] pb-16 pt-24 text-white md:px-8 md:pt-28 lg:px-16">
      <div className="mx-auto w-full max-w-7xl px-4 md:px-0">
        <Link
          href={`/${locale}/browse/videos`}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to videos
        </Link>

        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <section className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
              {playbackUrl && !hasPlaybackError && (
                <MuxPlayer
                  ref={playerRef}
                  key={`${videoId}-${muxPlaybackId || 'mux-src'}-${muxPlaybackToken ? 'signed' : 'public'}`}
                  src={playbackUrl}
                  playbackId={shouldUsePlaybackId ? muxPlaybackId : undefined}
                  poster={getMuxPosterUrl(video)}
                  streamType="on-demand"
                  startTime={startPosition > 0 ? startPosition : undefined}
                  accentColor="#f71749"
                  className="h-full w-full bg-black"
                  metadata={{
                    video_id: String(videoId),
                    video_title: video?.title || 'Video on demand',
                  }}
                  onError={() => setHasPlaybackError(true)}
                />
              )}

              {activeCaption && playbackUrl && !hasPlaybackError && (
                <div className="pointer-events-none absolute inset-x-0 bottom-16 z-20 flex justify-center px-6">
                  <span className="max-w-[85%] whitespace-pre-line rounded-lg bg-black/80 px-3 py-1.5 text-center text-sm font-semibold leading-5 text-white shadow-lg">
                    {activeCaption}
                  </span>
                </div>
              )}

              {loadingPlayback && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                  <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-[#ff2b63]" />

                    <p className="text-sm font-black uppercase tracking-[0.2em] text-white/50">
                      Preparing playback
                    </p>
                  </div>
                </div>
              )}

              {hasPlaybackError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-6 text-center">
                  <div className="max-w-md">
                    <h2
                      className="text-2xl font-black uppercase md:text-4xl"
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      Playback unavailable
                    </h2>

                    <p className="mt-3 text-sm font-medium leading-6 text-white/60">
                      We could not start playback for this video. Please try again.
                    </p>

                    <button
                      type="button"
                      onClick={loadPlayback}
                      className="mt-6 inline-flex rounded-full bg-[#ff2b63] px-6 py-3 text-sm font-black text-white"
                    >
                      Retry playback
                    </button>
                  </div>
                </div>
              )}
            </section>

            <h1 className="mt-5 text-2xl font-black uppercase leading-tight md:text-3xl">
              {video?.title || 'Video on demand'}
            </h1>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <CreatorAvatar
                  key={creatorAvatarUrl || 'initials'}
                  name={creatorName}
                  src={creatorAvatarUrl}
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">{creatorName}</p>
                  <p className="text-xs text-white/50">
                    {publishedLabel ? `Published ${publishedLabel}` : 'On Murika'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleLiked}
                  aria-pressed={isLiked}
                  className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                    isLiked
                      ? 'bg-white text-black'
                      : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  <ThumbsUp className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                  {isLiked ? 'Liked' : 'Like'}
                </button>

                <button
                  type="button"
                  onClick={toggleSaved}
                  className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
                    isSaved
                      ? 'bg-white text-black'
                      : 'bg-white/10 text-white hover:bg-white/15'
                  }`}
                >
                  {isSaved ? (
                    <BookmarkCheck className="h-4 w-4" />
                  ) : (
                    <Bookmark className="h-4 w-4" />
                  )}
                  {isSaved ? 'Saved' : 'Save'}
                </button>

                <button
                  type="button"
                  onClick={() => void shareVideo()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold text-white transition hover:bg-white/15"
                >
                  {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                  {shareCopied ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-2xl bg-white/[0.06] p-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/60">
                <span className="rounded-full bg-white/10 px-2.5 py-1">
                  {video?.isPaidContent ? 'Premium video' : 'Free video'}
                </span>
                {(video as VodVideo | undefined)?.seriesId && (
                  <span className="rounded-full bg-primary/20 px-2.5 py-1 text-primary">
                    {(video as VodVideo | undefined)?.seriesTitle
                      ? `${(video as VodVideo | undefined)?.seriesTitle} · `
                      : ''}
                    Episode {(video as VodVideo | undefined)?.episodeNumber ?? 1}
                  </span>
                )}
                {publishedLabel && (
                  <span className="rounded-full bg-white/10 px-2.5 py-1">{publishedLabel}</span>
                )}
                {tags.map(tag => (
                  <span
                    key={String(tag)}
                    className="rounded-full bg-white/10 px-2.5 py-1 text-primary"
                  >
                    #{String(tag)}
                  </span>
                ))}
              </div>

              <p
                className={`mt-3 whitespace-pre-line text-sm leading-7 text-white/75 ${
                  descriptionExpanded ? '' : 'line-clamp-2'
                }`}
              >
                {video?.description || 'Watch this video on demand on Murika.'}
              </p>

              <button
                type="button"
                onClick={() => setDescriptionExpanded(current => !current)}
                className="mt-2 inline-flex items-center gap-1 text-xs font-black uppercase tracking-wide text-white/60 transition hover:text-white"
              >
                {descriptionExpanded ? 'Show less' : 'Show more'}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition ${descriptionExpanded ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

          <aside className="min-w-0">
            {hasEpisodes && (
              <section className="mb-7">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-white/60">
                      <ListVideo className="h-4 w-4 text-primary" />
                      Episodes
                    </h2>
                    <p className="mt-1 truncate text-base font-black text-white">
                      {(video as VodVideo | undefined)?.seriesTitle || 'Series'}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-white/45">
                      {upNextSelection.episodes.length} episodes
                    </p>
                  </div>
                  {upNext.length === 0 && !allVideosQuery.isFetching
                    ? autoplayToggle
                    : null}
                </div>

                {wholeSeriesAccess && (
                  <p className="mb-3 rounded-xl border border-primary/25 bg-primary/10 px-3 py-2 text-xs font-semibold leading-5 text-white/80">
                    One payment unlocks every episode in this series.
                  </p>
                )}

                <div className="space-y-2">
                  {upNextSelection.episodes.map((episode, index) => {
                    const isCurrent = episode.id === videoId;
                    const episodeNumber = episode.episodeNumber ?? index + 1;
                    const thumb = getVodThumbnail(episode);

                    return (
                      <Link
                        key={episode.id}
                        href={`/${locale}/browse/videos/${episode.id}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`group flex gap-3 rounded-xl border p-2 transition ${
                          isCurrent
                            ? 'border-primary/50 bg-white/[0.08]'
                            : 'border-transparent hover:border-white/10 hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-black">
                          <SeriesFeaturedImage
                            src={thumb}
                            alt={episode.title}
                            imageClassName="transition group-hover:scale-105"
                          />
                          <span className="absolute left-1.5 top-1.5 z-20 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-black text-white">
                            EP {episodeNumber}
                          </span>
                          {isCurrent && (
                            <span className="absolute bottom-1.5 left-1.5 z-20 rounded bg-primary px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                              Now playing
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 py-0.5">
                          <p className="text-[11px] font-black uppercase tracking-wide text-white/45">
                            Episode {episodeNumber}
                          </p>
                          <p
                            className={`mt-0.5 line-clamp-2 text-sm font-bold leading-snug ${
                              isCurrent
                                ? 'text-white'
                                : 'text-white group-hover:text-primary'
                            }`}
                          >
                            {episode.title || 'Untitled episode'}
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-white/45">
                            {episode.isPaidContent ? (
                              <Lock className="h-3 w-3 shrink-0" />
                            ) : (
                              <Video className="h-3 w-3 shrink-0" />
                            )}
                            {episode.isPaidContent
                              ? wholeSeriesAccess
                                ? 'Series access'
                                : 'Paid episode'
                              : 'Free episode'}
                          </p>
                          {episode.captionsVtt && (
                            <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-white/35">
                              CC
                            </p>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {(!hasEpisodes || upNext.length > 0 || allVideosQuery.isFetching) && (
              <>
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-white/60">
                    <ListVideo className="h-4 w-4 text-primary" />
                    {upNextSelection.fromCreator
                      ? `More from ${creatorName}`
                      : 'Up next'}
                  </h2>
                  {autoplayToggle}
                </div>

                {allVideosQuery.isFetching && upNext.length === 0 ? (
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-sm text-white/50">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading more videos…
                  </div>
                ) : upNext.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-sm text-white/50">
                    No other videos available yet.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upNext.map(candidate => {
                      const thumb = getVodThumbnail(candidate);

                      return (
                        <Link
                          key={candidate.id}
                          href={`/${locale}/browse/videos/${candidate.id}`}
                          className="group flex gap-3 rounded-xl p-1 transition hover:bg-white/[0.05]"
                        >
                          <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-black">
                            {candidate.seriesId ? (
                              <SeriesFeaturedImage
                                src={thumb}
                                alt={candidate.title}
                                imageClassName="transition group-hover:scale-105"
                              />
                            ) : (
                              <img
                                src={thumb}
                                alt={candidate.title}
                                loading="lazy"
                                className="h-full w-full object-cover transition group-hover:scale-105"
                              />
                            )}

                            <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                              {candidate.isPaidContent ? 'Premium' : 'Free'}
                            </span>
                          </div>

                          <div className="min-w-0 flex-1 py-0.5">
                            <p className="line-clamp-2 text-sm font-bold leading-snug text-white group-hover:text-primary">
                              {candidate.title || 'Untitled video'}
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-white/50">
                              <Video className="h-3 w-3" />
                              {getVodCreatorName(candidate)}
                            </p>
                            {candidate.createdAt && (
                              <p className="mt-0.5 text-xs text-white/40">
                                {formatPublishedDate(candidate.createdAt)}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            <Link
              href={`/${locale}/browse/videos`}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10"
            >
              <Play className="h-4 w-4" />
              Browse all videos
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
