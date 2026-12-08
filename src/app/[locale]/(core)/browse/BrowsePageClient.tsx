'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useId,
  useRef,
  useState,
  type DependencyList,
  type ComponentType,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
  type ReactNode,
} from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  CalendarDays,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Code2,
  Copy,
  Flag,
  ListPlus,
  Mail,
  MessageCircle,
  MoreVertical,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Share2,
  ThumbsUp,
  Users,
  Volume2,
  VolumeX,
  X,
  Loader2,
} from 'lucide-react';
import { createPortal } from 'react-dom';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { getStreamUrl } from '@/utils/fileStreaming';
import { getFeaturedArtistLivestreams, getLivestreams, getRecordedAssets } from '@/services/events';
import { isPaidVodVideo, listVodVideos } from '@/services/vod';
import BrowseCartOverlay from '@/components/BrowseCartOverlay';
import VideosOnDemandSection from '@/components/browse/VideosOnDemandSection';
import StreamNotifyButton, { isStreamReminderSaved } from '@/components/browse/StreamNotifyButton';
import LoginModal from '@/components/auth/LoginModal';
import { useRouter } from 'next/navigation';
import { getAuthToken } from '@/services/auth';
import { io } from 'socket.io-client';
import { getLivestreamSocketUrl, type LivestreamStatusUpdate } from '@/services/livestream-socket';

type BrowsePageClientProps = {
  locale: string;
};

type ShowCard = {
  id: string;
  eventId?: string;
  streamRouteId?: string;
  recordingId?: string;
  muxAssetId?: string;
  videoId?: string;
  playbackKind?: 'live' | 'upcoming' | 'replay' | 'event' | 'vod';
  title: string;
  artist: string;
  creatorKey?: string;
  description?: string;
  ownerImage?: string;
  category?: string;
  image: string;
  badge?: string;
  date?: string;
  isLive?: boolean;
  quality?: string;
  isFree?: boolean;
  playbackId?: string;
  viewerCount?: number;
  interestedCount?: number;
  isNotifyMeEnabled?: boolean;
  scheduledAt?: string;
  scheduledLabel?: string;
  scheduledTimeLabel?: string;
  scheduledMetaLabel?: string;
  viewCount?: number;
  streamedAt?: string;
};

type Venue = {
  id: string;
  name: string;
  image: string;
};

type HoverPosition = {
  top: number;
  left: number;
  width: number;
};

type RailCardVariant = 'live' | 'replay' | 'event' | 'recent-live' | 'paid-watched';

type ProtectedNavigateHandler = (href: string) => void;
type ProtectedActionHandler = (action: () => void) => void;

const RAIL_ARROW_HOVER_EVENT = 'murika:rail-arrow-hover';

function retryLivestreamQuery(failureCount: number, error: any) {
  const message = String(error?.message || '').toLowerCase();
  if (message.includes('authentication required') || message.includes('access denied')) {
    return false;
  }

  return failureCount < 1;
}

const HERO_VIDEO =
  'https://res.cloudinary.com/veeps/video/fetch/t_video_hero_lg_webm/https://stream.mux.com/ACHQtkyq01Ih01j3400EzU5diiaC02XbZdWIvcESnGpbEzY/high.mp4';

const DEFAULT_HERO_IMAGE = '/images/auth/122879.jpg.jpeg';
const DEFAULT_HERO_TITLE = 'Discover Rwanda’s Creative Pulse';
const DEFAULT_HERO_ARTIST = 'Murika Creatives';
const HOVER_WIDTH = 350;
const HOVER_IMAGE_HEIGHT = 250;
const LIVE_PAGE_SIZE = 10;
const UPCOMING_PAGE_SIZE = 10;
const RECENT_LIVE_PAGE_SIZE = 10;
const REPLAY_PAGE_SIZE = 10;
const VOD_HERO_PAGE_SIZE = 10;
const ARTISTS_PAGE_SIZE = 10;
const HERO_SLIDE_INTERVAL_MS = 14000;
const PAID_WATCHED_STREAMS_STORAGE_KEY = 'murikaPaidWatchedStreams';

function normalizeArray(response: any) {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  if (Array.isArray(response?.results)) return response.results;
  if (Array.isArray(response?.data?.results)) return response.data.results;
  return [];
}

function readNumber(...values: any[]) {
  for (const value of values) {
    const number = Number(value);

    if (Number.isFinite(number) && number > 0) return number;
  }

  return undefined;
}

function getPaginationMeta(response: any) {
  return (
    response?.meta ||
    response?.pagination ||
    response?.data?.meta ||
    response?.data?.pagination ||
    response?.data?.data?.meta ||
    response?.data?.data?.pagination ||
    {}
  );
}

function getStableReplayId(source: any) {
  return String(
    source?.id ||
      source?.assetId ||
      source?.asset_id ||
      source?.recordingId ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      source?.liveStreamId ||
      source?.live_stream_id ||
      source?.event?.id ||
      source?.title ||
      JSON.stringify(source)
  );
}

function getNextReplayPageParam(lastPage: any, allPages: any[], currentPageFallback: number) {
  const list = normalizeArray(lastPage);
  const meta = getPaginationMeta(lastPage);

  const currentPage =
    readNumber(
      meta?.currentPage,
      meta?.current_page,
      meta?.page,
      lastPage?.page,
      lastPage?.data?.page
    ) || currentPageFallback;

  const totalPages = readNumber(
    meta?.totalPages,
    meta?.total_pages,
    meta?.pages,
    meta?.lastPage,
    meta?.last_page,
    lastPage?.totalPages,
    lastPage?.data?.totalPages
  );

  const totalItems = readNumber(
    meta?.total,
    meta?.totalItems,
    meta?.total_items,
    meta?.count,
    lastPage?.total,
    lastPage?.data?.total
  );

  const limit =
    readNumber(
      meta?.limit,
      meta?.pageSize,
      meta?.page_size,
      lastPage?.limit,
      lastPage?.data?.limit
    ) || REPLAY_PAGE_SIZE;

  const hasNext =
    meta?.hasNextPage ??
    meta?.has_next_page ??
    meta?.hasNext ??
    meta?.has_next ??
    lastPage?.hasNextPage ??
    lastPage?.data?.hasNextPage;

  if (typeof hasNext === 'boolean') {
    return hasNext ? currentPage + 1 : undefined;
  }

  if (totalPages) {
    return currentPage < totalPages ? currentPage + 1 : undefined;
  }

  if (totalItems) {
    return currentPage * limit < totalItems ? currentPage + 1 : undefined;
  }

  const previousIds = new Set(
    allPages
      .slice(0, -1)
      .flatMap(page => normalizeArray(page))
      .map(item => getStableReplayId(item))
  );

  const lastIds = list.map((item: any) => getStableReplayId(item));
  const samePageReturned = lastIds.length > 0 && lastIds.every((id: any) => previousIds.has(id));

  if (samePageReturned) return undefined;

  /**
   * If the backend/service ignores page and limit and returns a full list,
   * stop here so the horizontal replay row does not keep calling the API.
   */
  if (list.length !== limit) return undefined;

  return currentPage + 1;
}

const VENUES: Venue[] = [
  { id: 'v1', name: 'The Wiltern', image: '/images/landing1.png' },
  {
    id: 'v2',
    name: 'The Fillmore Philadelphia',
    image: '/images/events-knowledgehub.jpeg',
  },
  {
    id: 'v3',
    name: 'Red Rocks Amphitheatre',
    image: '/images/art-image-2.png',
  },
  {
    id: 'v4',
    name: 'House of Blues Chicago',
    image: '/images/art-image-1.png',
  },
  { id: 'v5', name: 'Irving Plaza', image: '/images/for_creatives.jpeg' },
  { id: 'v6', name: 'The Bellwether', image: '/images/profile_background.png' },
  {
    id: 'v7',
    name: 'Birdland Jazz Club NYC',
    image: '/images/for_clients.jpeg',
  },
  { id: 'v8', name: 'The Belasco', image: '/images/landing2.png' },
  {
    id: 'v9',
    name: 'Hollywood Palladium',
    image: '/images/general/portfolio.jpeg',
  },
  { id: 'v10', name: 'Bridgestone Arena', image: '/images/hero-image.png' },
];

const useSafeQuery = ({ queryKey, queryFn, ...options }: any) => {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey,
    queryFn: async () => {
      try {
        const result = await queryFn();
        const errorKey = `${queryKey.map(String).join('.')}-error-count`;
        queryClient.setQueryData([errorKey], 0);
        return result;
      } catch (error: any) {
        const errorKey = `${queryKey.map(String).join('.')}-error-count`;
        const currentCount = (queryClient.getQueryData([errorKey]) as number) || 0;

        queryClient.setQueryData([errorKey], currentCount + 1);

        if (currentCount >= 2) {
          throw new Error('API temporarily unavailable due to repeated failures');
        }

        throw error;
      }
    },
    retry: (failureCount: number, error: any) => {
      if (error?.response?.status === 400 || failureCount >= 2) return false;
      return true;
    },
    retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
    staleTime: 300000,
    ...options,
  });
};

function notifyRailArrowHover() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAIL_ARROW_HOVER_EVENT));
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function extractPlaybackId(source: any) {
  if (!source) return undefined;

  if (source.publicPlaybackId) return source.publicPlaybackId;
  if (source.playbackId) return source.playbackId;
  if (source.muxPlaybackId) return source.muxPlaybackId;
  if (source.signedPlaybackId) return source.signedPlaybackId;

  const playbackIds = Array.isArray(source.playbackIds)
    ? source.playbackIds
    : Array.isArray(source.playback_ids)
      ? source.playback_ids
      : [];

  const publicPlayback = playbackIds.find((item: any) => item?.policy === 'public');
  const signedPlayback = playbackIds.find((item: any) => item?.policy === 'signed');

  return publicPlayback?.id || signedPlayback?.id || playbackIds?.[0]?.id || undefined;
}

function extractViewerCount(source: any) {
  const possibleValues = [
    source?.viewerCount,
    source?.viewers,
    source?.activeViewers,
    source?.active_viewers,
    source?.liveViewers,
    source?.live_viewers,
    source?.currentViewers,
    source?.current_viewers,
    source?.stats?.viewers,
    source?.metrics?.viewers,
  ];

  for (const value of possibleValues) {
    const count = Number(value);

    if (Number.isFinite(count) && count >= 0) {
      return count;
    }
  }

  return undefined;
}

function extractInterestedCount(source: any) {
  const readCount = (value: any): number | undefined => {
    if (Array.isArray(value)) return value.length;

    if (value && typeof value === 'object') {
      const nestedValues = [
        value.count,
        value.total,
        value.value,
        value.interested,
        value.interestedCount,
        value.interested_count,
        value.registrations,
        value.registrationsCount,
        value.registrations_count,
        value.attendees,
        value.attendeesCount,
        value.attendees_count,
        value.going,
        value.saved,
        value.reminders,
      ];

      for (const nestedValue of nestedValues) {
        const nestedCount = readCount(nestedValue);

        if (typeof nestedCount === 'number') return nestedCount;
      }
    }

    const count = Number(value);

    return Number.isFinite(count) && count >= 0 ? count : undefined;
  };

  const possibleValues = [
    source?.interestedCount,
    source?.interested_count,
    source?.interestsCount,
    source?.interests_count,
    source?.interestedPeopleCount,
    source?.interested_people_count,
    source?.interestedUsersCount,
    source?.interested_users_count,
    source?.interested,
    source?.interestedPeople,
    source?.interested_people,
    source?.interestedUsers,
    source?.interested_users,
    source?.registrationsCount,
    source?.registrations_count,
    source?.registrationCount,
    source?.registration_count,
    source?.registrations,
    source?.eventRegistrations,
    source?.event_registrations,
    source?.attendeesCount,
    source?.attendees_count,
    source?.attendees,
    source?.goingCount,
    source?.going_count,
    source?.going,
    source?.savedCount,
    source?.saved_count,
    source?.saved,
    source?.remindersCount,
    source?.reminders_count,
    source?.reminders,
    source?.notifyMeCount,
    source?.notify_me_count,
    source?.notifyMe,
    source?.notify_me,
    source?.likesCount,
    source?.likes_count,
    source?.likes,
    source?.stats?.interested,
    source?.stats?.interestedCount,
    source?.stats?.interested_count,
    source?.stats?.registrations,
    source?.stats?.registrationsCount,
    source?.stats?.registrations_count,
    source?.metrics?.interested,
    source?.metrics?.interestedCount,
    source?.metrics?.interested_count,
    source?.metrics?.registrations,
    source?.metrics?.registrationsCount,
    source?.metrics?.registrations_count,
    source?.counts?.interested,
    source?.counts?.interestedCount,
    source?.counts?.registrations,
  ];

  for (const value of possibleValues) {
    const count = readCount(value);

    if (typeof count === 'number') {
      return count;
    }
  }

  return undefined;
}

function extractNotifyMeEnabled(source: any) {
  const value =
    source?.isNotifyMeEnabled ??
    source?.is_notify_me_enabled ??
    source?.notifyMeEnabled ??
    source?.notify_me_enabled ??
    source?.hasNotifyMe ??
    source?.has_notify_me;

  return typeof value === 'boolean' ? value : undefined;
}

function extractLiveCategory(source: any) {
  const pickName = (value: any): string | undefined => {
    if (!value) return undefined;
    if (typeof value === 'string') return value;
    if (Array.isArray(value)) {
      for (const item of value) {
        const name = pickName(item);

        if (name) return name;
      }
    }

    return (
      value.name ||
      value.title ||
      value.label ||
      value.slug ||
      value.type?.name ||
      value.category?.name
    );
  };

  const values = [
    source?.category,
    source?.categoryName,
    source?.category_name,
    source?.eventCategory,
    source?.event_category,
    source?.type,
    source?.eventType,
    source?.event_type,
    source?.typeName,
    source?.type_name,
    source?.genres,
    source?.genre,
    source?.disciplines,
    source?.discipline,
    source?.tags,
  ];

  for (const value of values) {
    const name = pickName(value);

    if (typeof name === 'string' && name.trim()) return name.trim();
  }

  return undefined;
}

function getOrganiserProfileImage(source: any) {
  const event = source?.event || source || {};
  const profile =
    event?.organiserProfile ||
    event?.organizerProfile ||
    source?.organiserProfile ||
    source?.organizerProfile ||
    source?.owner?.organiserProfile ||
    source?.owner?.organizerProfile ||
    source?.profile ||
    {};

  const fileId =
    profile?.profile_image_file_id ||
    profile?.profileImageFileId ||
    profile?.profileImageFileID ||
    profile?.avatar_file_id ||
    profile?.avatarFileId;

  const streamedImage = fileId ? getStreamUrl(fileId) : '';

  return (
    streamedImage ||
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatar_url ||
    profile?.avatarUrl ||
    ''
  );
}

function formatViewerCount(count?: number) {
  if (typeof count !== 'number' || !Number.isFinite(count)) return '';

  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k watching`;
  }

  return `${count} watching`;
}

function formatInterestedCount(count?: number) {
  if (typeof count !== 'number' || !Number.isFinite(count)) return '';

  const label = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count);

  return `${label} interested`;
}

function getWatchingLabel(item: ShowCard) {
  if (typeof item.viewerCount !== 'number' || !Number.isFinite(item.viewerCount)) {
    return '';
  }

  return formatViewerCount(item.viewerCount);
}

function getInterestedLabel(item: ShowCard) {
  return formatInterestedCount(item.interestedCount ?? 0);
}

function getViewCount(source: any): number | undefined {
  const value =
    source?.viewCount ??
    source?.viewsCount ??
    source?.views ??
    source?.playbackCount ??
    source?.watchCount ??
    source?.analytics?.viewCount ??
    source?.stats?.viewCount;

  const count = Number(value);

  return Number.isFinite(count) && count >= 0 ? count : undefined;
}

function formatViewCount(count: number) {
  return `${new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count)} views`;
}

function formatStreamedAt(date?: string) {
  if (!date) return 'Streamed recently';

  const streamedAt = new Date(date);

  if (Number.isNaN(streamedAt.getTime())) return 'Streamed recently';

  const diffMs = Date.now() - streamedAt.getTime();
  const absMs = Math.max(0, diffMs);
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;

  if (absMs < minute) return 'Streamed just now';
  if (absMs < hour) {
    const minutes = Math.max(1, Math.round(absMs / minute));
    return `Streamed ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ago`;
  }
  if (absMs < day) {
    const hours = Math.max(1, Math.round(absMs / hour));
    return `Streamed ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`;
  }
  if (absMs < month) {
    const days = Math.max(1, Math.round(absMs / day));
    return `Streamed ${days} ${days === 1 ? 'day' : 'days'} ago`;
  }
  if (absMs < year) {
    const months = Math.max(1, Math.round(absMs / month));
    return `Streamed ${months} ${months === 1 ? 'month' : 'months'} ago`;
  }

  const years = Math.max(1, Math.round(absMs / year));
  return `Streamed ${years} ${years === 1 ? 'year' : 'years'} ago`;
}

function getReplayMetaLabel(item: ShowCard) {
  const views = item.viewCount ?? 0;
  const viewLabel = views > 0 ? formatViewCount(views) : 'Replay';

  return `${viewLabel} • ${formatStreamedAt(item.streamedAt)}`;
}

function saveCardIdToList(storageKey: string, itemId: string) {
  if (typeof window === 'undefined') return;

  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    const next = new Set(Array.isArray(parsed) ? parsed : []);
    next.add(itemId);
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
  } catch {
    // Non-critical client preference.
  }
}

function getClientShareUrl(item: ShowCard) {
  if (typeof window === 'undefined') return '';

  const locale = window.location.pathname.split('/')[1] || 'en';
  return `${window.location.origin}${getShowHref(locale, item)}`;
}

function getBrowseEventId(id: string) {
  if (id.startsWith('ls')) return `${Math.min(10, Number(id.slice(2)) + 1)}`;
  if (id.startsWith('lm')) return `${Math.min(10, Number(id.slice(2)) || 1)}`;
  if (id.startsWith('vod')) return `${Math.min(10, Number(id.slice(3)) || 1)}`;
  return id;
}

function getShowHref(locale: string, item: ShowCard) {
  if (item.playbackKind === 'vod') {
    return `/${locale}/browse/videos/${item.videoId || item.id}`;
  }

  /**
   * Only use the real event id for event details routes.
   * Never fall back to stream id, playback id, or card id because
   * GET /api/v1/events/{id} expects an event id.
   */
  if (item.eventId) {
    return `/${locale}/browse/events/${item.eventId}`;
  }

  return `/${locale}/browse`;
}
function getPlayerHref(locale: string, item: ShowCard) {
  if (item.playbackKind === 'vod') {
    return `/${locale}/browse/videos/${item.videoId || item.id}`;
  }

  const params = new URLSearchParams({
    autoplay: '1',
  });

  if (item.eventId) {
    params.set('eventId', item.eventId);
  }

  params.set('title', item.title);
  params.set('artist', item.artist);

  if (item.image) {
    params.set('image', item.image);
  }

  if (item.scheduledAt) {
    params.set('startAt', item.scheduledAt);
  }

  /**
   * RECENT REPLAYS:
   * Recorded assets must open the player with source=asset.
   * The player should then call:
   * GET /api/v1/events/assets/{recordingId}/watch
   *
   * recordingId can be:
   * - asset.id
   * - asset.muxAssetId
   */
  if (
    item.playbackKind === 'replay' ||
    item.badge === 'Replay' ||
    (item.badge === 'Paid and Watched' && (item.recordingId || item.muxAssetId))
  ) {
    const recordingId = item.recordingId || item.muxAssetId;

    if (recordingId) {
      params.set('source', 'asset');
      if (item.streamRouteId) {
        params.set('streamId', item.streamRouteId);
      }
      return `/${locale}/browse/streams/${recordingId}/player?${params.toString()}`;
    }

    if (item.badge === 'Recent Live') {
      return null;
    }
  }

  if (item.playbackKind === 'upcoming') {
    params.set('source', 'upcoming');
    return `/${locale}/browse/streams/${item.streamRouteId || item.eventId || item.id}/player?${params.toString()}`;
  }

  /**
   * LIVE:
   * Use real stream id for:
   * GET /api/v1/events/streams/{streamId}/watch
   * POST /api/v1/events/streams/{streamId}/pay
   */
  if (item.streamRouteId) {
    return `/${locale}/browse/streams/${item.streamRouteId}/player?${params.toString()}`;
  }

  if (item.eventId) {
    return `/${locale}/browse/events/${item.eventId}/player?${params.toString()}`;
  }

  return null;
}

function getShowPoster(item: ShowCard, fallback = '/images/hero-image.png') {
  if (item.image) return item.image;

  if (item.playbackId) {
    return `https://image.mux.com/${item.playbackId}/thumbnail.jpg?time=2`;
  }

  return fallback;
}

function getShowPreviewUrl(item: ShowCard) {
  /**
   * Do not preview active livestreams directly from Mux on the Browse page.
   * Live playback must only happen inside the player page after the backend
   * validates the session through the websocket.
   */
  if (item.isLive) {
    return '';
  }

  if (item.playbackKind === 'vod' && item.isFree === false) {
    return '';
  }

  if (item.playbackId) {
    return `https://stream.mux.com/${item.playbackId}.m3u8`;
  }

  return '';
}

function getHeroBackgroundVideoUrl(item: ShowCard) {
  if (item.playbackKind !== 'vod' || item.isFree === false || !item.playbackId) return '';

  return `https://stream.mux.com/${item.playbackId}.m3u8`;
}

function HeroBackgroundVideo({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video || !src) return;

    let hlsInstance: any = null;
    let cancelled = false;

    async function loadVideo() {
      if (!video || cancelled) return;

      video.muted = true;
      video.loop = true;
      video.playsInline = true;

      if (src.includes('.m3u8')) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) {
          video.src = src;
        } else {
          const Hls = (await import('hls.js')).default;

          if (!cancelled && Hls.isSupported()) {
            hlsInstance = new Hls({ enableWorker: true, lowLatencyMode: false });
            hlsInstance.loadSource(src);
            hlsInstance.attachMedia(video);
          } else {
            video.src = src;
          }
        }
      } else {
        video.src = src;
      }

      await video.play().catch(() => {});
    }

    void loadVideo();

    return () => {
      cancelled = true;
      hlsInstance?.destroy();
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted
      playsInline
      aria-hidden="true"
      className="absolute inset-0 h-full w-full object-cover object-center md:object-[68%_center]"
    />
  );
}

function formatRailDateLabel(date?: string) {
  if (!date) return '';

  const directDate = new Date(date);

  if (!Number.isNaN(directDate.getTime())) {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
    }).format(directDate);
  }

  const currentYear = new Date().getFullYear();
  const parsedDate = new Date(`${date} ${currentYear}`);

  if (Number.isNaN(parsedDate.getTime())) return date;

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTarget = new Date(
    parsedDate.getFullYear(),
    parsedDate.getMonth(),
    parsedDate.getDate()
  );

  const diffDays = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(parsedDate);
}

function formatScheduledLabel(date?: string) {
  if (!date) return '';

  const scheduledAt = new Date(date);

  if (Number.isNaN(scheduledAt.getTime())) return '';

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTarget = new Date(
    scheduledAt.getFullYear(),
    scheduledAt.getMonth(),
    scheduledAt.getDate()
  );
  const diffDays = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays > 1 && diffDays <= 13) return `In ${diffDays} days`;

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(scheduledAt);
}

function formatScheduledTimeLabel(date?: string) {
  if (!date) return '';

  const scheduledAt = new Date(date);

  if (Number.isNaN(scheduledAt.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(scheduledAt);
}

function formatScheduledMetaLabel(date?: string) {
  if (!date) return '';

  const scheduledAt = new Date(date);

  if (Number.isNaN(scheduledAt.getTime())) return '';

  const today = new Date();
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const startOfTarget = new Date(
    scheduledAt.getFullYear(),
    scheduledAt.getMonth(),
    scheduledAt.getDate()
  );
  const diffDays = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / 86400000);
  const dayLabel =
    diffDays === 0
      ? 'Today'
      : diffDays === 1
        ? 'Tomorrow'
        : new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(scheduledAt);
  const timeLabel = formatScheduledTimeLabel(date);

  return timeLabel ? `${dayLabel}, ${timeLabel}` : dayLabel;
}

function formatHeroDate(value?: string) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function RailDatePill({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
      {label}
    </span>
  );
}

function PreviewVideo({ previewUrl, poster }: { previewUrl: string; poster: string }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !previewUrl) return;

    let active = true;
    let hlsInstance: any = null;

    async function startPreview() {
      if (!videoEl) return;
      try {
        videoEl.muted = true;
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.preload = 'metadata';

        if (previewUrl.includes('.m3u8')) {
          if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
            videoEl.src = previewUrl;
          } else {
            const Hls = (await import('hls.js')).default;

            if (!active) return;

            if (Hls.isSupported()) {
              hlsInstance = new Hls({
                enableWorker: true,
                lowLatencyMode: false,
                maxBufferLength: 20,
              });

              hlsInstance.loadSource(previewUrl);
              hlsInstance.attachMedia(videoEl);
            } else {
              videoEl.src = previewUrl;
            }
          }
        } else {
          videoEl.src = previewUrl;
        }

        await videoEl.play().catch(() => {});
      } catch {
        // Keep poster fallback.
      }
    }

    startPreview();

    return () => {
      active = false;

      try {
        hlsInstance?.destroy();
      } catch {}

      try {
        videoEl.pause();
        videoEl.removeAttribute('src');
        videoEl.load();
      } catch {}
    };
  }, [previewUrl]);

  return (
    <video
      ref={videoRef}
      poster={poster}
      muted
      playsInline
      loop
      className="h-full w-full object-cover"
    />
  );
}
function useHoverPreview() {
  const previewId = useId();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [mounted, setMounted] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<HoverPosition | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const closePreviewNow = () => {
    clearCloseTimer();
    setIsPreviewOpen(false);
  };

  useEffect(() => {
    window.addEventListener(RAIL_ARROW_HOVER_EVENT, closePreviewNow);

    return () => {
      window.removeEventListener(RAIL_ARROW_HOVER_EVENT, closePreviewNow);
    };
  }, []);

  const updateHoverPosition = () => {
    const card = cardRef.current;

    if (!card) return;

    const rect = card.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const hoverWidth = Math.min(HOVER_WIDTH, viewportWidth - 32);
    const preferredLeft = rect.left + rect.width / 2 - hoverWidth / 2;
    const left = clamp(preferredLeft, 16, viewportWidth - hoverWidth - 16);

    const estimatedHeight = HOVER_IMAGE_HEIGHT + 205;
    const preferredTop = rect.top - 34;
    const top = clamp(preferredTop, 16, viewportHeight - estimatedHeight - 16);

    setHoverPosition({
      top,
      left,
      width: hoverWidth,
    });
  };

  const openPreview = () => {
    clearCloseTimer();

    if (typeof window !== 'undefined' && (window as any).__murikaRailInteracting) {
      closePreviewNow();
      return;
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('murika:card-preview-open', {
          detail: { id: previewId },
        })
      );
    }

    updateHoverPosition();
    setIsPreviewOpen(true);
  };

  const scheduleClosePreview = () => {
    clearCloseTimer();

    closeTimerRef.current = window.setTimeout(() => {
      setIsPreviewOpen(false);
    }, 260);
  };

  useEffect(() => {
    const closeOtherPreview = (event: Event) => {
      const customEvent = event as CustomEvent<{ id?: string }>;

      if (customEvent.detail?.id !== previewId) {
        closePreviewNow();
      }
    };

    window.addEventListener('murika:card-preview-open', closeOtherPreview as EventListener);

    return () => {
      window.removeEventListener('murika:card-preview-open', closeOtherPreview as EventListener);
    };
  }, [previewId]);

  useEffect(() => {
    const closeDuringRailInteraction = (event: Event) => {
      const customEvent = event as CustomEvent<{ active?: boolean }>;

      if (customEvent.detail?.active) {
        closePreviewNow();
      }
    };

    window.addEventListener('murika:rail-interacting', closeDuringRailInteraction as EventListener);

    return () => {
      window.removeEventListener(
        'murika:rail-interacting',
        closeDuringRailInteraction as EventListener
      );
    };
  }, []);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handleScrollOrResize = () => updateHoverPosition();

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isPreviewOpen]);

  return {
    cardRef,
    mounted,
    isPreviewOpen,
    hoverPosition,
    openPreview,
    scheduleClosePreview,
    closePreviewNow,
    clearCloseTimer,
  };
}
function useHorizontalRail(scrollAmount = 620, deps: DependencyList = []) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    isPointerDown: false,
    startX: 0,
    startScrollLeft: 0,
    hasDragged: false,
  });
  const interactionTimerRef = useRef<number | null>(null);
  const isInteractingRef = useRef(false);
  const scrollRafRef = useRef<number | null>(null);

  const [isScrollable, setIsScrollable] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);

  const updateScrollState = () => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);

    setIsScrollable(maxScrollLeft > 8);
    setCanScrollLeft(rail.scrollLeft > 8);
    setCanScrollRight(rail.scrollLeft < maxScrollLeft - 8);
  };

  const setRailInteracting = (active: boolean) => {
    if (interactionTimerRef.current) {
      window.clearTimeout(interactionTimerRef.current);
      interactionTimerRef.current = null;
    }

    if (isInteractingRef.current === active) {
      return;
    }

    isInteractingRef.current = active;
    setIsInteracting(active);

    if (typeof window !== 'undefined') {
      (window as any).__murikaRailInteracting = active;
      window.dispatchEvent(
        new CustomEvent('murika:rail-interacting', {
          detail: { active },
        })
      );
    }
  };

  const endRailInteractionSoon = (delay = 220) => {
    if (interactionTimerRef.current) {
      window.clearTimeout(interactionTimerRef.current);
    }

    interactionTimerRef.current = window.setTimeout(() => {
      setRailInteracting(false);
    }, delay);
  };

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    rail.scrollLeft = 0;

    const update = () => updateScrollState();

    const rafOne = window.requestAnimationFrame(update);
    const rafTwo = window.requestAnimationFrame(() => window.requestAnimationFrame(update));
    const timeoutOne = window.setTimeout(update, 100);
    const timeoutTwo = window.setTimeout(update, 500);

    const handleNativeScroll = () => {
      if (scrollRafRef.current) {
        return;
      }

      scrollRafRef.current = window.requestAnimationFrame(() => {
        scrollRafRef.current = null;
        updateScrollState();
        setRailInteracting(true);
        endRailInteractionSoon(420);
      });
    };

    rail.addEventListener('scroll', handleNativeScroll, { passive: true });
    window.addEventListener('resize', update);

    let resizeObserver: ResizeObserver | null = null;

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(update);
      resizeObserver.observe(rail);
    }

    return () => {
      window.cancelAnimationFrame(rafOne);
      window.cancelAnimationFrame(rafTwo);
      window.clearTimeout(timeoutOne);
      window.clearTimeout(timeoutTwo);
      if (interactionTimerRef.current) {
        window.clearTimeout(interactionTimerRef.current);
      }
      if (scrollRafRef.current) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      rail.removeEventListener('scroll', handleNativeScroll);
      window.removeEventListener('resize', update);
      resizeObserver?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const scroll = (direction: 'left' | 'right') => {
    const rail = railRef.current;
    if (!rail || isAnimating) return;

    notifyRailArrowHover();
    setRailInteracting(true);
    setIsAnimating(true);

    const distance = Math.max(scrollAmount, Math.floor(rail.clientWidth * 0.72));

    rail.scrollBy({
      left: direction === 'right' ? distance : -distance,
      behavior: 'smooth',
    });

    window.setTimeout(updateScrollState, 80);
    window.setTimeout(updateScrollState, 260);
    window.setTimeout(() => {
      updateScrollState();
      setIsAnimating(false);
      endRailInteractionSoon(120);
    }, 520);
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
    if (maxScrollLeft <= 8) return;

    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

    if (!delta) return;

    const isAtStart = rail.scrollLeft <= 0;
    const isAtEnd = rail.scrollLeft >= maxScrollLeft - 1;

    if ((delta < 0 && isAtStart) || (delta > 0 && isAtEnd)) {
      return;
    }

    event.preventDefault();
    notifyRailArrowHover();
    setRailInteracting(true);

    rail.scrollLeft += delta * 1.08;
    endRailInteractionSoon(420);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    if (!rail) return;

    dragStateRef.current = {
      isPointerDown: true,
      startX: event.clientX,
      startScrollLeft: rail.scrollLeft,
      hasDragged: false,
    };

    setIsDragging(true);
    setRailInteracting(true);
    notifyRailArrowHover();

    try {
      rail.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers may not support pointer capture on this element.
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;
    const dragState = dragStateRef.current;

    if (!rail || !dragState.isPointerDown) return;

    const diff = event.clientX - dragState.startX;

    if (Math.abs(diff) > 5) {
      dragState.hasDragged = true;
    }

    if (!dragState.hasDragged) return;

    event.preventDefault();
    rail.scrollLeft = dragState.startScrollLeft - diff;
  };

  const stopDragging = (event?: ReactPointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;

    if (rail && event) {
      try {
        rail.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors.
      }
    }

    dragStateRef.current.isPointerDown = false;
    setIsDragging(false);
    endRailInteractionSoon(160);

    window.setTimeout(() => {
      dragStateRef.current.hasDragged = false;
    }, 0);
  };

  const handleClickCapture = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.hasDragged) return;

    event.preventDefault();
    event.stopPropagation();
  };

  return {
    railRef,
    isScrollable,
    canScrollLeft,
    canScrollRight,
    isAnimating,
    isDragging,
    isInteracting,
    scroll,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: stopDragging,
    handlePointerCancel: stopDragging,
    handlePointerLeave: stopDragging,
    handleClickCapture,
  };
}

function ShareDialog({
  item,
  isOpen,
  onClose,
}: {
  item: ShowCard;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const shareUrl = getClientShareUrl(item);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(item.title);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!copied) return;

    const timeout = window.setTimeout(() => setCopied(false), 1600);

    return () => window.clearTimeout(timeout);
  }, [copied]);

  if (!isOpen) return null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const shareOptions = [
    {
      label: 'Embed',
      icon: Code2,
      className: 'bg-white text-[#242424]',
      onClick: copyLink,
    },
    {
      label: 'X',
      textIcon: 'X',
      className: 'bg-black text-white',
      onClick: () =>
        window.open(
          `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
          '_blank'
        ),
    },
    {
      label: 'WhatsApp',
      textIcon: '☎',
      className: 'bg-[#25D366] text-white',
      onClick: () => window.open(`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`, '_blank'),
    },
    {
      label: 'Messages',
      icon: MessageCircle,
      className: 'bg-white text-[#315bea]',
      onClick: () => {
        window.location.href = `sms:?&body=${encodedTitle}%20${encodedUrl}`;
      },
    },
    {
      label: 'Facebook',
      textIcon: 'f',
      className: 'bg-[#31569a] text-white',
      onClick: () =>
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, '_blank'),
    },
    {
      label: 'Email',
      icon: Mail,
      className: 'bg-white text-[#242424]',
      onClick: () => {
        window.location.href = `mailto:?subject=${encodedTitle}&body=${encodedUrl}`;
      },
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center bg-black/70 px-4"
      onClick={event => {
        event.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[470px] rounded-xl bg-[#222] p-6 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        onClick={event => {
          event.stopPropagation();
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <p className="text-base font-medium text-white">Share</p>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-white"
            aria-label="Close share dialog"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="mt-4 flex gap-5 overflow-x-auto pb-1 scrollbar-hide">
          {shareOptions.map(({ label, icon: Icon, textIcon, className, onClick }) => (
            <button
              key={label}
              type="button"
              onClick={event => {
                event.preventDefault();
                event.stopPropagation();
                onClick();
              }}
              className="flex w-16 shrink-0 flex-col items-center gap-2 text-center text-xs text-white/90"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-full text-2xl font-black ${className}`}
              >
                {Icon ? <Icon className="h-7 w-7" /> : textIcon}
              </span>
              <span className="w-16 truncate">{label}</span>
            </button>
          ))}
        </div>

        <div className="mt-7 flex h-12 items-center rounded-xl border border-white/20 bg-[#111] pl-4">
          <p className="min-w-0 flex-1 truncate text-sm text-white">{shareUrl}</p>

          <button
            type="button"
            onClick={event => {
              event.preventDefault();
              event.stopPropagation();
              void copyLink();
            }}
            className="mr-2 inline-flex h-9 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-bold text-white transition hover:bg-white/10"
          >
            <Copy className="h-4 w-4" />
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
function CardOverflowMenu({
  item,
  onRequireAuthAction,
}: {
  item: ShowCard;
  onRequireAuthAction: ProtectedActionHandler;
}) {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [mounted, setMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const updateMenuPosition = () => {
      const button = buttonRef.current;
      if (!button) return;

      const rect = button.getBoundingClientRect();
      const menuWidth = 224;
      const viewportPadding = 12;
      const left = Math.min(
        window.innerWidth - menuWidth - viewportPadding,
        Math.max(viewportPadding, rect.right - menuWidth)
      );

      setMenuPosition({
        top: rect.bottom + 6,
        left,
      });
    };

    const handlePointerDown = (event: globalThis.MouseEvent) => {
      const target = event.target as Node;

      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) {
        setIsOpen(false);
      }
    };

    updateMenuPosition();
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', updateMenuPosition);
    window.addEventListener('scroll', updateMenuPosition, true);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', updateMenuPosition);
      window.removeEventListener('scroll', updateMenuPosition, true);
    };
  }, [isOpen]);

  const handleMenuAction = (action: () => void) => (event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    action();
    setIsOpen(false);
  };

  const menuItems = [
    {
      label: 'Add to Queue',
      icon: ListPlus,
      onClick: () => onRequireAuthAction(() => saveCardIdToList('murikaQueuedShows', item.id)),
    },
    {
      label: 'Save to Watch later',
      icon: Bookmark,
      onClick: () => onRequireAuthAction(() => saveCardIdToList('murikaWatchLaterShows', item.id)),
    },
    {
      label: 'Share',
      icon: Share2,
      onClick: () => setIsShareOpen(true),
    },
    {
      label: 'Report',
      icon: Flag,
      onClick: () => onRequireAuthAction(() => saveCardIdToList('murikaReportedShows', item.id)),
    },
  ];

  return (
    <div
      className="relative z-[80] shrink-0"
      onPointerDown={event => {
        event.stopPropagation();
      }}
      onMouseDown={event => {
        event.stopPropagation();
      }}
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="More actions"
        aria-expanded={isOpen}
        onClick={event => {
          event.preventDefault();
          event.stopPropagation();
          setIsOpen(current => !current);
        }}
        className="relative z-[90] flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
      >
        <MoreVertical className="h-5 w-5" />
      </button>

      {isOpen && mounted
        ? createPortal(
            <div
              ref={menuRef}
              className="fixed z-[100000] w-56 overflow-hidden rounded-xl bg-[#242424] py-2 text-sm font-semibold text-white shadow-[0_18px_42px_rgba(0,0,0,0.55)] ring-1 ring-white/10"
              style={{
                top: menuPosition.top,
                left: menuPosition.left,
              }}
              onPointerDown={event => {
                event.stopPropagation();
              }}
              onMouseDown={event => {
                event.stopPropagation();
              }}
              onClick={event => {
                event.preventDefault();
                event.stopPropagation();
              }}
            >
              {menuItems.map(({ label, icon: Icon, onClick }) => (
                <button
                  key={label}
                  type="button"
                  onClick={handleMenuAction(onClick)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition hover:bg-white/10"
                >
                  <Icon className="h-5 w-5 text-white/85" />
                  <span>{label}</span>
                </button>
              ))}
            </div>,
            document.body
          )
        : null}

      {mounted && (
        <ShareDialog item={item} isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      )}
    </div>
  );
}
function ShowRailCard({
  item,
  index,
  locale,
  isInMyShows,
  isLiked,
  onToggleMyShow,
  onToggleLike,
  onRequireAuthNavigate,
  onRequireAuthAction,
  showRank = false,
  variant = 'event',
}: {
  item: ShowCard;
  index?: number;
  locale: string;
  isInMyShows: boolean;
  isLiked: boolean;
  onToggleMyShow: (id: string) => void;
  onToggleLike: (id: string) => void;
  onRequireAuthNavigate: ProtectedNavigateHandler;
  onRequireAuthAction: ProtectedActionHandler;
  showRank?: boolean;
  variant?: RailCardVariant;
}) {
  const {
    cardRef,
    mounted,
    isPreviewOpen,
    hoverPosition,
    openPreview,
    scheduleClosePreview,
    closePreviewNow,
    clearCloseTimer,
  } = useHoverPreview();

  const navigationLockRef = useRef(false);
  const [isReminderSaved, setIsReminderSaved] = useState(false);
  const [displayedInterestedCount, setDisplayedInterestedCount] = useState(
    item.interestedCount ?? 0
  );

  const dateLabel = item.scheduledLabel || formatRailDateLabel(item.scheduledAt || item.date);
  const href = getShowHref(locale, item);
  const playerHref = getPlayerHref(locale, item);
  const playerOrDetailsHref = playerHref || href;

  const poster = getShowPoster(
    item,
    variant === 'replay' ? '/images/landing1.png' : '/images/hero-image.png'
  );

  const isReplayCard =
    variant === 'replay' || item.playbackKind === 'replay' || item.badge === 'Replay';
  const isRecentLiveCard = variant === 'recent-live';
  const isPaidWatchedCard = variant === 'paid-watched';
  const shouldShowLive = Boolean(item.isLive && !isReplayCard);
  const previewUrl =
    isReplayCard && item.playbackId
      ? `https://stream.mux.com/${item.playbackId}.m3u8`
      : getShowPreviewUrl({ ...item, isLive: shouldShowLive });

  const typeLabel = isReplayCard
    ? 'Replay'
    : isPaidWatchedCard
      ? 'Paid and Watched'
      : isRecentLiveCard
        ? 'Recent Live'
        : shouldShowLive
          ? 'Live'
          : 'Event';
  const subtitleLabel =
    variant === 'event'
      ? item.category || item.badge || 'Live event'
      : isPaidWatchedCard
        ? 'Paid and watched'
        : isRecentLiveCard
          ? item.category || 'Recent live stream'
          : item.category || item.artist;

  const description = isReplayCard
    ? 'Watch this replay on demand.'
    : isPaidWatchedCard
      ? 'Revisit a livestream you unlocked and watched.'
      : isRecentLiveCard
        ? 'Catch up on this recent Murika livestream.'
        : shouldShowLive
          ? 'Watch this live event on Murika.'
          : dateLabel
            ? `Starts ${dateLabel.toLowerCase()}.`
            : 'Discover this Murika event.';
  const eventMetaParts = [formatInterestedCount(displayedInterestedCount)].filter(Boolean);
  const shouldShowEventMeta = variant === 'event' && !item.isLive;

  useEffect(() => {
    const reminderSaved = Boolean(item.isNotifyMeEnabled) || isStreamReminderSaved(item.id);

    setIsReminderSaved(reminderSaved);
    setDisplayedInterestedCount(item.interestedCount ?? 0);
  }, [item.id, item.interestedCount, item.isNotifyMeEnabled]);

  const isInteractiveTarget = (target: EventTarget | null) => {
    const element = target as HTMLElement | null;

    return Boolean(
      element?.closest("button,a,input,textarea,select,[data-ignore-card-click='true']")
    );
  };

  const navigateOnce = (targetHref: string | null | undefined) => {
    if (!targetHref) return;
    if (navigationLockRef.current) return;

    navigationLockRef.current = true;
    closePreviewNow();
    onRequireAuthNavigate(targetHref);

    window.setTimeout(() => {
      navigationLockRef.current = false;
    }, 600);
  };

  const handleCardMouseDown = (event: ReactMouseEvent, targetHref: string) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (isInteractiveTarget(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    navigateOnce(targetHref);
  };

  const handleCardClick = (event: ReactMouseEvent, targetHref: string) => {
    if (isInteractiveTarget(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    navigateOnce(targetHref);
  };

  const handlePreviewPointerDownCapture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (isInteractiveTarget(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    navigateOnce(playerOrDetailsHref);
  };

  return (
    <>
      <div className="group relative block w-64 shrink-0 overflow-visible md:w-[302px]">
        <div
          ref={cardRef}
          role="button"
          tabIndex={0}
          className="murika-rail-card-media group/media relative h-[190px] cursor-pointer origin-top overflow-hidden rounded-xl border border-white/10 bg-[#111] transition-shadow duration-300 hover:z-30 hover:shadow-[0_20px_45px_rgba(0,0,0,0.75)] focus:outline-none focus:ring-2 focus:ring-primary/70 md:h-[226px]"
          onMouseEnter={openPreview}
          onMouseLeave={scheduleClosePreview}
          onMouseDown={event => handleCardMouseDown(event, playerOrDetailsHref)}
          onClick={event => handleCardClick(event, playerOrDetailsHref)}
          onKeyDown={event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            event.stopPropagation();

            navigateOnce(playerOrDetailsHref);
          }}
        >
          <img src={poster} alt={item.title} className="h-full w-full object-cover" />

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {shouldShowLive ? (
            <span className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full border border-white/25 bg-primary px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-[0_10px_20px_rgba(0,0,0,0.22)] backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
              Live on Murika
            </span>
          ) : dateLabel ? (
            <div className="absolute left-2.5 top-2.5">
              <RailDatePill label={dateLabel} />
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex min-h-[52px] items-start gap-2 px-0.5">
          <div
            role="button"
            tabIndex={0}
            className="min-w-0 flex-1 cursor-pointer rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/60"
            onMouseDown={event => handleCardMouseDown(event, playerOrDetailsHref)}
            onClick={event => handleCardClick(event, playerOrDetailsHref)}
            onKeyDown={event => {
              if (event.key !== 'Enter' && event.key !== ' ') return;

              event.preventDefault();
              event.stopPropagation();

              navigateOnce(playerOrDetailsHref);
            }}
          >
            <p className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg">
              {showRank && typeof index === 'number' && (
                <span className="mr-3 inline-block text-3xl font-black leading-none text-primary md:text-4xl">
                  {String(index + 1).padStart(2, '0')}
                </span>
              )}
              {item.title}
            </p>

            <p
              className={`mt-1 line-clamp-1 text-sm leading-5 ${
                variant === 'event'
                  ? 'font-black uppercase tracking-wider text-primary'
                  : 'font-medium text-white/55'
              }`}
            >
              {subtitleLabel}
            </p>

            {shouldShowLive && getWatchingLabel(item) && (
              <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                {getWatchingLabel(item)}
              </p>
            )}

            {(isReplayCard || isRecentLiveCard || isPaidWatchedCard) && (
              <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                {getReplayMetaLabel(item)}
              </p>
            )}

            {shouldShowEventMeta && (
              <>
                {(item.scheduledMetaLabel || eventMetaParts.length > 0) && (
                  <div className="mt-1 flex min-w-0 items-center gap-3 text-sm font-medium leading-5 text-white/55">
                    {item.scheduledMetaLabel && (
                      <span className="inline-flex min-w-0 items-center gap-1.5">
                        <CalendarClock className="h-3.5 w-3.5 shrink-0 text-white/45" />
                        <span className="truncate">{item.scheduledMetaLabel}</span>
                      </span>
                    )}
                    {eventMetaParts.length > 0 && (
                      <span className="truncate">{eventMetaParts.join(' • ')}</span>
                    )}
                  </div>
                )}

                <StreamNotifyButton
                  target={{
                    id: item.id,
                    streamId: item.streamRouteId,
                    title: item.title,
                    startAt: item.scheduledAt || item.date || null,
                    image: poster,
                    interestedCount: displayedInterestedCount,
                    isNotifyMeEnabled: item.isNotifyMeEnabled,
                  }}
                  initialSaved={isReminderSaved}
                  onSavedChange={setIsReminderSaved}
                  onCountChange={setDisplayedInterestedCount}
                  onRequireAuthAction={onRequireAuthAction}
                />
              </>
            )}
          </div>

          <CardOverflowMenu item={item} onRequireAuthAction={onRequireAuthAction} />
        </div>
      </div>

      {mounted && isPreviewOpen && hoverPosition
        ? createPortal(
            <div
              role="button"
              tabIndex={0}
              className="fixed z-[99999] cursor-pointer overflow-hidden rounded-[16px] border border-white/10 bg-[#181818] shadow-[0_24px_70px_rgba(0,0,0,0.95)] outline-none transition-transform duration-200"
              style={{
                top: hoverPosition.top,
                left: hoverPosition.left,
                width: hoverPosition.width,
              }}
              onMouseEnter={() => {
                clearCloseTimer();
                openPreview();
              }}
              onMouseLeave={scheduleClosePreview}
              onPointerDownCapture={handlePreviewPointerDownCapture}
              onMouseDown={event => handleCardMouseDown(event, playerOrDetailsHref)}
              onClick={event => handleCardClick(event, playerOrDetailsHref)}
              onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;

                event.preventDefault();
                event.stopPropagation();

                navigateOnce(playerOrDetailsHref);
              }}
            >
              <div className="relative h-[205px] bg-black">
                {previewUrl ? (
                  <PreviewVideo previewUrl={previewUrl} poster={poster} />
                ) : (
                  <img src={poster} alt={item.title} className="h-full w-full object-cover" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/10 to-transparent" />

                <div className="absolute left-4 top-4">
                  {shouldShowLive ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff1f5a] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff1f5a]/25">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                      Live on Murika
                    </span>
                  ) : dateLabel ? (
                    <span className="inline-flex rounded-xl bg-[#ff1f5a] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff1f5a]/25">
                      {dateLabel}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      data-ignore-card-click="true"
                      onClick={event => {
                        event.preventDefault();
                        event.stopPropagation();
                        navigateOnce(playerOrDetailsHref);
                      }}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-black transition hover:scale-110"
                      aria-label={
                        shouldShowLive
                          ? 'Watch live'
                          : isReplayCard || isRecentLiveCard || isPaidWatchedCard
                            ? 'Play replay'
                            : 'Open event'
                      }
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>

                    <button
                      type="button"
                      data-ignore-card-click="true"
                      onClick={event => {
                        event.preventDefault();
                        event.stopPropagation();
                        onRequireAuthAction(() => onToggleMyShow(item.id));
                      }}
                      className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white/35 bg-black/35 text-white transition hover:border-white hover:bg-white/10"
                      aria-label={isInMyShows ? 'Remove from My Shows' : 'Add to My Shows'}
                    >
                      {isInMyShows ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                    </button>

                    <button
                      type="button"
                      data-ignore-card-click="true"
                      onClick={event => {
                        event.preventDefault();
                        event.stopPropagation();
                        onRequireAuthAction(() => onToggleLike(item.id));
                      }}
                      className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 transition ${
                        isLiked
                          ? 'border-white bg-white text-black'
                          : 'border-white/35 bg-black/35 text-white hover:border-white hover:bg-white/10'
                      }`}
                      aria-label={isLiked ? 'Unlike' : 'Like'}
                    >
                      <ThumbsUp className="h-5 w-5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    data-ignore-card-click="true"
                    onClick={event => {
                      event.preventDefault();
                      event.stopPropagation();
                      navigateOnce(playerOrDetailsHref);
                    }}
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white/35 bg-black/35 text-white transition hover:border-white hover:bg-white/10"
                    aria-label="More details"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-black text-white/75">
                  <span className="rounded-md border border-white/35 px-2.5 py-1 uppercase">
                    {typeLabel}
                  </span>

                  {item.quality && (
                    <span className="rounded-md border border-white/25 px-2.5 py-1 text-xs uppercase">
                      {item.quality}
                    </span>
                  )}

                  <span>{item.isFree ? 'Free' : 'Premium'}</span>

                  {shouldShowLive && getWatchingLabel(item) && (
                    <span>{getWatchingLabel(item)}</span>
                  )}

                  {(isReplayCard || isRecentLiveCard || isPaidWatchedCard) && (
                    <span>{getReplayMetaLabel(item)}</span>
                  )}

                  {shouldShowEventMeta && item.scheduledMetaLabel && (
                    <span>{item.scheduledMetaLabel}</span>
                  )}

                  {shouldShowEventMeta &&
                    eventMetaParts.map(part => <span key={part}>{part}</span>)}
                </div>

                <h3 className="mt-4 line-clamp-1 text-2xl font-black uppercase text-primary">
                  {item.title}
                </h3>

                <p className="mt-3 line-clamp-2 text-base font-medium leading-7 text-white/65">
                  {item.artist || 'Murika creator event.'}
                </p>

                <p className="mt-4 line-clamp-2 text-sm font-semibold leading-6 text-white/80">
                  {description}
                </p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}
function RailArrow({
  direction,
  isScrollable,
  canScroll,
  isAnimating,
  onClick,
}: {
  direction: 'left' | 'right';
  isScrollable: boolean;
  canScroll: boolean;
  isAnimating: boolean;
  onClick: () => void;
}) {
  const Icon = direction === 'left' ? ChevronLeft : ChevronRight;

  if (!isScrollable) return null;

  return (
    <button
      type="button"
      onMouseEnter={notifyRailArrowHover}
      onFocus={notifyRailArrowHover}
      onClick={() => {
        notifyRailArrowHover();
        onClick();
      }}
      aria-label={`Scroll ${direction}`}
      disabled={!canScroll || isAnimating}
      className={`absolute top-[103px] z-[100000] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur transition-all duration-300 group-hover/row:opacity-100 md:top-[121px] md:inline-flex ${
        direction === 'left' ? 'left-[var(--page-gutter)]' : 'right-[var(--page-gutter)]'
      } ${
        canScroll
          ? 'hover:scale-105 hover:border-brand-red/60 hover:bg-brand-red/45'
          : 'cursor-not-allowed group-hover/row:opacity-35'
      }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

function RailShadow({ side, show }: { side: 'left' | 'right'; show: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 ${
        side === 'left'
          ? 'left-0 bg-[linear-gradient(to_right,var(--rail-fade-strong)_0%,var(--rail-fade-soft)_40%,transparent_100%)]'
          : 'right-0 bg-[linear-gradient(to_left,var(--rail-fade-strong)_0%,var(--rail-fade-soft)_40%,transparent_100%)]'
      } z-20 hidden w-[calc(var(--page-gutter)+4rem)] transition-opacity duration-300 sm:block ${
        show ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function InlineRail({
  title,
  ctaLabel,
  ctaOnClick,
  children,
  scrollAmount = 620,
  resetKey,
  hasMore = false,
  isLoadingMore = false,
  onReachEnd,
}: {
  title: string;
  ctaLabel?: string;
  ctaOnClick?: () => void;
  children: ReactNode;
  scrollAmount?: number;
  resetKey?: string | number;
  hasMore?: boolean;
  isLoadingMore?: boolean;
  onReachEnd?: () => void;
}) {
  const {
    railRef,
    isScrollable,
    canScrollLeft,
    canScrollRight,
    isAnimating,
    isDragging,
    isInteracting,
    scroll,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handlePointerLeave,
    handleClickCapture,
  } = useHorizontalRail(scrollAmount, [resetKey]);

  const edgePadding = 'var(--page-gutter)';

  const maybeLoadMore = useCallback(() => {
    const rail = railRef.current;

    if (!rail || !hasMore || isLoadingMore || !onReachEnd) return;

    const remainingScroll = rail.scrollWidth - rail.scrollLeft - rail.clientWidth;

    if (remainingScroll <= 520) {
      onReachEnd();
    }
  }, [hasMore, isLoadingMore, onReachEnd, railRef]);

  const handleRailScroll = () => {
    maybeLoadMore();
  };

  const handleArrowScroll = (direction: 'left' | 'right') => {
    scroll(direction);

    if (direction === 'right') {
      window.setTimeout(maybeLoadMore, 640);
    }
  };

  return (
    <section className="group/rail relative mb-10">
      <div className="mb-6 w-full px-[var(--page-gutter)] pt-6 lg:mb-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold uppercase tracking-wider text-primary sm:text-3xl md:text-4xl">
            {title}
          </h2>

          <div className="flex items-center gap-3">
            {ctaLabel && (
              <button
                type="button"
                onClick={ctaOnClick}
                className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:px-5 md:py-3"
              >
                {ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div
        className="group/row relative w-full"
        data-rail-interacting={isInteracting ? 'true' : 'false'}
      >
        <RailArrow
          direction="left"
          isScrollable={isScrollable}
          canScroll={canScrollLeft}
          isAnimating={isAnimating}
          onClick={() => handleArrowScroll('left')}
        />

        <RailArrow
          direction="right"
          isScrollable={isScrollable}
          canScroll={canScrollRight}
          isAnimating={isAnimating}
          onClick={() => handleArrowScroll('right')}
        />

        <RailShadow side="left" show={isScrollable && canScrollLeft} />
        <RailShadow side="right" show={isScrollable && canScrollRight} />

        <div
          ref={railRef}
          onScroll={handleRailScroll}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          onPointerLeave={handlePointerLeave}
          onClickCapture={handleClickCapture}
          className={`scrollbar-hide flex gap-4 overflow-x-auto overflow-y-visible pt-2 md:gap-6 lg:pb-16 [overscroll-behavior-x:contain] [scroll-behavior:auto] [touch-action:pan-x] ${
            isDragging ? 'cursor-grabbing select-none' : 'cursor-grab'
          }`}
          style={{
            paddingLeft: edgePadding,
            paddingRight: edgePadding,
            scrollPaddingLeft: edgePadding,
            scrollPaddingRight: edgePadding,
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {children}
        </div>
      </div>
    </section>
  );
}

function ErrorDisplay({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <RailUnavailableState
      title={title}
      message={message}
      icon={AlertCircle}
      actionLabel="Try again"
      onAction={onRetry}
      tone="error"
    />
  );
}

function RailUnavailableState({
  title,
  message,
  icon: Icon,
  actionLabel,
  onAction,
  tone = 'empty',
}: {
  title: string;
  message: string;
  icon: ComponentType<{ className?: string }>;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'empty' | 'error';
}) {
  return (
    <div className="landing-panel relative flex min-h-32 w-[calc(100vw-var(--page-gutter)*2)] max-w-none shrink-0 items-center overflow-hidden rounded-3xl border border-white/[0.11] bg-[linear-gradient(115deg,rgba(255,255,255,0.07),rgba(255,255,255,0.025)_58%,rgba(247,24,73,0.07))] p-5 shadow-lg shadow-black/15 backdrop-blur sm:p-7">
      <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-primary/[0.08] blur-3xl" />
      <div className="relative flex w-full flex-col gap-5 sm:flex-row sm:items-center">
        <div
          className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border shadow-inner ${
            tone === 'error'
              ? 'border-primary/35 bg-primary/15 text-primary'
              : 'border-white/15 bg-white/[0.07] text-white/90'
          }`}
        >
          <Icon className="h-6 w-6" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-bold tracking-tight text-white md:text-xl">{title}</h3>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65 md:text-base">{message}</p>
        </div>

        {onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-[#09070f]"
          >
            <RefreshCw className="h-4 w-4" />
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}

function EmptyRailMessage({
  title,
  message,
  icon,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  icon: ComponentType<{ className?: string }>;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <RailUnavailableState
      title={title}
      message={message}
      icon={icon}
      actionLabel={actionLabel}
      onAction={onAction}
    />
  );
}

function FeaturedArtistCard({ artist }: { artist: any }) {
  return (
    <article className="group w-36 shrink-0 cursor-pointer text-left md:w-40">
      <div className="relative mx-auto h-28 w-28 overflow-hidden rounded-full border-2 border-white/10 shadow-[0_8px_22px_rgba(0,0,0,0.32)] transition-all duration-300 group-hover:border-brand-red group-hover:shadow-[0_14px_30px_rgba(0,0,0,0.45)] md:h-32 md:w-32">
        <img
          src={artist.image}
          alt={artist.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </div>

      <h3 className="mt-3 line-clamp-2 text-center text-xs font-semibold leading-tight text-white transition group-hover:text-primary">
        {artist.name}
      </h3>
    </article>
  );
}

function CircleInlineRail({
  title,
  items,
  renderItem,
}: {
  title: string;
  items: any[];
  renderItem: (item: any) => ReactNode;
}) {
  if (!items || items.length === 0) return null;

  return (
    <InlineRail title={title} scrollAmount={520} resetKey={items.length}>
      {items.map(renderItem)}
    </InlineRail>
  );
}

function PromoBanner() {
  const t = useTranslations('browse');

  return (
    <div className="mx-auto max-w-7xl">
      <div className="relative overflow-hidden rounded-2xl border border-white/20 bg-[linear-gradient(120deg,rgba(8,8,16,0.97)_0%,rgba(14,10,28,0.95)_42%,rgba(8,8,16,0.97)_100%)] p-8 shadow-[0_22px_50px_rgba(0,0,0,0.35)]">
        <div className="pointer-events-none absolute inset-0 opacity-30 [background:repeating-linear-gradient(0deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_4px)]" />
        <div className="pointer-events-none absolute -right-12 -top-12 h-60 w-60 rounded-full bg-brand-red/22 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-24 h-56 w-56 rounded-full bg-murika-purple/24 blur-2xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-primary">
              {t('promo.label')}
            </p>

            <h3 className="text-2xl font-black leading-tight text-white md:text-3xl">
              {t('promo.title')}
              <br />
              {t('promo.titleLine2')}
            </h3>

            <p className="mt-2 text-sm text-white/78">{t('promo.description')}</p>
          </div>

          <div className="flex flex-col items-start gap-2">
            <button
              type="button"
              className="inline-flex h-12 items-center rounded-xl border-2 border-transparent bg-primary px-6 text-sm font-medium uppercase tracking-wide text-white transition-colors hover:bg-primary/90"
            >
              {t('promo.cta')}
            </button>

            <p className="pl-1 text-[11px] text-white/72">{t('promo.disclaimer')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function mapLivestreamToShowCard(ls: any): ShowCard {
  const event = ls?.event || {};

  const title = event.title || ls?.owner?.eventTitle || ls?.owner?.title || 'Untitled Stream';

  const artist = Array.isArray(event.creative_names)
    ? event.creative_names.join(', ')
    : event.creative_names || ls?.owner?.creative_names || 'Unknown Artist';

  const image =
    getStreamUrl(event.coverImageFileId) ||
    event.coverImageUrl ||
    ls?.owner?.coverImageUrl ||
    '/images/hero-image.png';

  const playbackId = extractPlaybackId(ls);
  const viewerCount = extractViewerCount(ls) ?? extractViewerCount(event);
  const category =
    extractLiveCategory(event) || extractLiveCategory(ls) || extractLiveCategory(ls?.owner);

  return {
    id: ls?.id || ls?.muxLiveStreamId || event.id || `stream-${title}`,

    /**
     * Real event id only. This is used by GET /api/v1/events/{eventId}.
     */
    eventId: event?.id || ls?.eventId || ls?.event_id || ls?.owner?.eventId || ls?.owner?.event_id,

    /**
     * Real stream id only. This is used by watch/pay APIs.
     */
    streamRouteId:
      ls?.id ||
      ls?.streamId ||
      ls?.stream_id ||
      ls?.liveStreamId ||
      ls?.live_stream_id ||
      ls?.muxLiveStreamId,

    title,
    artist,
    ownerImage: getOrganiserProfileImage(ls),
    category,
    image,
    badge: ls?.status === 'active' ? 'Live' : 'Upcoming',
    isLive: ls?.status === 'active',
    date: event.startAt
      ? new Date(event.startAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : undefined,
    isFree: true,
    playbackId,
    viewerCount,
  };
}
function mapRecordedAssetToShowCard(asset: any): ShowCard {
  const event = asset?.event || {};
  const playbackId = extractPlaybackId(asset);

  const title = event.title || asset?.owner?.eventTitle || asset?.owner?.title || 'Recorded Replay';

  const artist = Array.isArray(event.creative_names)
    ? event.creative_names.join(', ')
    : event.creative_names || asset?.owner?.creative_names || 'Murika Artist';

  const image =
    getStreamUrl(event.coverImageFileId) ||
    event.coverImageUrl ||
    asset?.owner?.coverImageUrl ||
    (playbackId
      ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`
      : '/images/landing1.png');

  const recordingId = asset?.id || asset?.muxAssetId;

  return {
    id: recordingId || asset?.liveStreamId || 'asset',

    /**
     * Real event id only.
     * This is useful for display and event context, but the replay player
     * must use recordingId with source=asset.
     */
    eventId:
      event?.id ||
      event?.eventId ||
      event?.event_id ||
      asset?.eventId ||
      asset?.event_id ||
      asset?.owner?.eventId ||
      asset?.owner?.event_id,

    /**
     * Recorded livestream asset identity.
     * This is used by:
     * GET /api/v1/events/assets/{id}
     */
    recordingId,
    muxAssetId: asset?.muxAssetId,

    /**
     * Keep streamRouteId only as metadata.
     * Do not use it for replay navigation.
     */
    streamRouteId:
      asset?.liveStreamId ||
      asset?.live_stream_id ||
      asset?.liveStream?.id ||
      asset?.streamId ||
      asset?.stream_id ||
      undefined,

    playbackKind: 'replay',
    title,
    artist,
    ownerImage: getOrganiserProfileImage(asset),
    image,
    badge: 'Replay',
    date: asset?.createdAt
      ? new Date(asset.createdAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : undefined,
    isFree: true,
    quality: asset?.duration ? `${Math.floor(asset.duration / 60)}m` : 'HD',
    playbackId,
    viewCount: getViewCount(asset),
    streamedAt:
      asset?.createdAt || asset?.readyAt || asset?.updatedAt || event.endAt || event.startAt,
  };
}

function getRecordingIdFromLivestream(ls: any) {
  const values = [
    ls?.recordingId,
    ls?.recording_id,
    ls?.assetId,
    ls?.asset_id,
    ls?.activeAssetId,
    ls?.active_asset_id,
    ls?.muxAssetId,
    ls?.mux_asset_id,
    ls?.latestAssetId,
    ls?.latest_asset_id,
    ls?.asset?.id,
    ls?.asset?.muxAssetId,
    ls?.activeAsset?.id,
    ls?.activeAsset?.muxAssetId,
    ls?.recording?.id,
    ls?.recording?.muxAssetId,
    Array.isArray(ls?.recentAssetIds) ? ls.recentAssetIds[0] : undefined,
    Array.isArray(ls?.recent_asset_ids) ? ls.recent_asset_ids[0] : undefined,
    Array.isArray(ls?.assets) ? ls.assets[0]?.id || ls.assets[0]?.muxAssetId : undefined,
    Array.isArray(ls?.recordings)
      ? ls.recordings[0]?.id || ls.recordings[0]?.muxAssetId
      : undefined,
  ];

  const recordingId = values.find(value => typeof value === 'string' && value.trim());

  return recordingId ? String(recordingId) : undefined;
}

function mapUpcomingToShowCard(ls: any): ShowCard {
  const event = ls?.event || {};

  const title = event.title || ls?.owner?.eventTitle || ls?.owner?.title || 'Upcoming Stream';

  const artist = Array.isArray(event.creative_names)
    ? event.creative_names.join(', ')
    : event.creative_names || ls?.owner?.creative_names || 'Various Artists';

  const image =
    getStreamUrl(event.coverImageFileId) ||
    event.coverImageUrl ||
    ls?.owner?.coverImageUrl ||
    '/images/hero-image.png';

  const startAt = event.startAt ? new Date(event.startAt) : null;
  const streamStatus = String(
    ls?.status || ls?.streamStatus || ls?.stream_status || ls?.appStatus || ''
  ).toLowerCase();
  const isActuallyLive = ['active', 'live', 'streaming'].includes(streamStatus);
  const viewerCount = extractViewerCount(ls) ?? extractViewerCount(event);
  const category =
    extractLiveCategory(event) || extractLiveCategory(ls) || extractLiveCategory(ls?.owner);
  const interestedCount =
    extractInterestedCount(ls) ??
    extractInterestedCount(event) ??
    extractInterestedCount(ls?.owner) ??
    0;
  const isNotifyMeEnabled =
    extractNotifyMeEnabled(ls) ??
    extractNotifyMeEnabled(event) ??
    extractNotifyMeEnabled(ls?.owner);
  const scheduledAt =
    event.startAt || ls?.startAt || ls?.scheduledAt || ls?.scheduled_at || ls?.owner?.startAt;
  const scheduledLabel = formatScheduledLabel(scheduledAt);
  const scheduledTimeLabel = formatScheduledTimeLabel(scheduledAt);
  const scheduledMetaLabel = formatScheduledMetaLabel(scheduledAt);

  return {
    id: ls?.id || ls?.muxLiveStreamId || event.id || `upcoming-${title}`,

    /**
     * Real event id only. This is used by GET /api/v1/events/{eventId}.
     */
    eventId: event?.id || ls?.eventId || ls?.event_id || ls?.owner?.eventId || ls?.owner?.event_id,

    /**
     * Real stream id only. This is used by watch/pay APIs.
     */
    streamRouteId:
      ls?.id ||
      ls?.streamId ||
      ls?.stream_id ||
      ls?.liveStreamId ||
      ls?.live_stream_id ||
      ls?.muxLiveStreamId,

    title,
    artist,
    ownerImage: getOrganiserProfileImage(ls),
    category,
    image,
    playbackKind: isActuallyLive ? 'live' : 'upcoming',
    badge: isActuallyLive ? 'Live' : 'Coming Soon',
    date: startAt
      ? startAt.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : undefined,
    isFree: true,
    isLive: isActuallyLive,
    playbackId: extractPlaybackId(ls),
    viewerCount,
    interestedCount,
    isNotifyMeEnabled,
    scheduledAt,
    scheduledLabel,
    scheduledTimeLabel,
    scheduledMetaLabel,
  };
}

function getVodImageFromSource(source: any) {
  const fileId =
    source?.coverImageFileId ||
    source?.cover_image_file_id ||
    source?.imageFileId ||
    source?.image_file_id ||
    source?.thumbnailFileId ||
    source?.thumbnail_file_id ||
    source?.owner?.coverImageFileId ||
    source?.owner?.cover_image_file_id;

  const streamedImage = fileId ? getStreamUrl(fileId) : '';

  if (streamedImage) return streamedImage;

  const direct =
    source?.coverImageUrl ||
    source?.cover_image_url ||
    source?.thumbnailUrl ||
    source?.thumbnail_url ||
    source?.imageUrl ||
    source?.image_url ||
    source?.owner?.coverImageUrl ||
    source?.owner?.cover_image_url ||
    source?.gallery?.[0]?.imageUrl ||
    source?.gallery?.[0]?.image_url;

  if (direct) return direct;

  const playbackId = extractPlaybackId(source);

  if (playbackId) {
    return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
  }

  return DEFAULT_HERO_IMAGE;
}

function getVodArtistName(source: any) {
  const name =
    source?.creative_names ||
    source?.creativeNames ||
    source?.creatorName ||
    source?.creator_name ||
    source?.owner?.creative_names ||
    source?.owner?.creativeNames ||
    source?.owner?.name ||
    source?.artist ||
    source?.profile?.headline ||
    source?.organiserProfile?.headline ||
    source?.organizerProfile?.headline;

  if (Array.isArray(name)) return name.filter(Boolean).join(', ');
  if (typeof name === 'string' && name.trim()) return name;

  return 'Murika Creator';
}

function slugifyCreatorKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getVodCreatorKey(source: any) {
  const profile =
    source?.organiserProfile ||
    source?.organizerProfile ||
    source?.creativeProfile ||
    source?.creative_profile ||
    source?.profile ||
    source?.userProfile ||
    source?.user_profile ||
    source?.owner?.organiserProfile ||
    source?.owner?.organizerProfile ||
    source?.owner?.creativeProfile ||
    source?.owner?.creative_profile ||
    source?.owner?.profile ||
    {};

  const key =
    source?.creatorId ||
    source?.creator_id ||
    source?.creativeProfileId ||
    source?.creative_profile_id ||
    source?.profileId ||
    source?.profile_id ||
    source?.ownerId ||
    source?.owner_id ||
    source?.userId ||
    source?.user_id ||
    source?.owner?.id ||
    source?.owner?.userId ||
    source?.owner?.user_id ||
    profile?.id ||
    profile?.username ||
    profile?.slug ||
    source?.owner?.username ||
    source?.creatorUsername ||
    source?.creator_username;

  if (typeof key === 'string' && key.trim()) return key.trim();
  if (typeof key === 'number' && Number.isFinite(key)) return String(key);

  return slugifyCreatorKey(getVodArtistName(source));
}

function getCreatorVideosHref(locale: string, creatorKey?: string) {
  if (!creatorKey) return '';

  return `/${locale}/browse/creators/${encodeURIComponent(creatorKey)}/videos`;
}

function mapVodToShowCard(source: any): ShowCard {
  const playbackId = extractPlaybackId(source);
  const title =
    source?.title ||
    source?.name ||
    source?.video?.title ||
    source?.asset?.title ||
    'Untitled video';
  const videoId =
    source?.id ||
    source?.videoId ||
    source?.video_id ||
    source?.muxAssetId ||
    source?.mux_asset_id ||
    title;

  return {
    id: String(videoId),
    videoId: String(videoId),
    playbackKind: 'vod',
    title,
    artist: getVodArtistName(source),
    creatorKey: getVodCreatorKey(source),
    description: source?.description || source?.summary || source?.video?.description || '',
    ownerImage: getOrganiserProfileImage(source),
    image: getVodImageFromSource(source),
    badge: 'Video on Demand',
    isLive: false,
    isFree: !isPaidVodVideo(source),
    playbackId,
    viewCount: getViewCount(source),
    date: source?.createdAt || source?.created_at || source?.updatedAt || source?.updated_at,
    quality: source?.quality || source?.resolution || 'HD',
  };
}

function mapRecentLivestreamToShowCard(ls: any): ShowCard {
  const item = mapLivestreamToShowCard(ls);
  const event = ls?.event || {};
  const recordingId = getRecordingIdFromLivestream(ls);

  return {
    ...item,
    recordingId,
    muxAssetId: ls?.muxAssetId || ls?.mux_asset_id || item.muxAssetId,
    playbackKind: recordingId ? 'replay' : 'event',
    badge: 'Recent Live',
    isLive: false,
    viewCount: getViewCount(ls) ?? getViewCount(event),
    streamedAt:
      ls?.endedAt ||
      ls?.ended_at ||
      ls?.updatedAt ||
      ls?.updated_at ||
      event?.endAt ||
      event?.end_at ||
      event?.startAt ||
      event?.start_at ||
      ls?.createdAt,
  };
}

function mapPaidWatchedStorageToShowCard(entry: any): ShowCard | null {
  const streamId = entry?.streamId || entry?.id;
  const title = entry?.title;

  if (!streamId || !title) return null;

  const recordingId =
    entry?.recordingId ||
    entry?.recording_id ||
    entry?.assetId ||
    entry?.asset_id ||
    entry?.activeAssetId ||
    entry?.active_asset_id ||
    entry?.muxAssetId ||
    entry?.mux_asset_id ||
    (Array.isArray(entry?.recentAssetIds) ? entry.recentAssetIds[0] : undefined) ||
    (Array.isArray(entry?.recent_asset_ids) ? entry.recent_asset_ids[0] : undefined);

  return {
    id: String(entry?.id || streamId),
    eventId: entry?.eventId || entry?.event_id,
    streamRouteId: streamId,
    recordingId,
    muxAssetId: entry?.muxAssetId || entry?.mux_asset_id,
    playbackKind: recordingId ? 'replay' : 'event',
    title: String(title),
    artist: entry?.artist || 'Murika Creator',
    ownerImage: entry?.ownerImage || entry?.organiserImage || entry?.artistImage,
    image: entry?.image || '/images/hero-image.png',
    badge: 'Paid and Watched',
    isLive: false,
    isFree: false,
    playbackId: entry?.playbackId,
    streamedAt: entry?.watchedAt || entry?.endAt || entry?.startAt,
    date: entry?.watchedAt
      ? new Date(entry.watchedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : undefined,
  };
}

function hasMatchingPlaybackContext(item: ShowCard, candidate: ShowCard) {
  const itemIds = [item.streamRouteId, item.eventId, item.recordingId, item.muxAssetId, item.id]
    .filter(Boolean)
    .map(value => String(value));

  const candidateIds = [
    candidate.streamRouteId,
    candidate.eventId,
    candidate.recordingId,
    candidate.muxAssetId,
    candidate.id,
  ]
    .filter(Boolean)
    .map(value => String(value));

  return itemIds.some(itemId => candidateIds.includes(itemId));
}

export default function BrowsePageClient({ locale }: BrowsePageClientProps) {
  const t = useTranslations('browse');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const queryClient = useQueryClient();
  const router = useRouter();
  const pendingAfterLoginActionRef = useRef<(() => void) | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const [muted, setMuted] = useState(true);
  const [myShows, setMyShows] = useState<Set<string>>(new Set());
  const [likedShows, setLikedShows] = useState<Set<string>>(new Set());
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [viewerCounts, setViewerCounts] = useState<Record<string, number>>({});
  const [paidWatchedStreams, setPaidWatchedStreams] = useState<ShowCard[]>([]);
  const [hasAuthToken, setHasAuthToken] = useState(false);

  useEffect(() => {
    const updateAuthState = () => setHasAuthToken(Boolean(getAuthToken()));
    updateAuthState();
    window.addEventListener('auth:changed', updateAuthState);
    window.addEventListener('murika:auth-changed', updateAuthState);

    return () => {
      window.removeEventListener('auth:changed', updateAuthState);
      window.removeEventListener('murika:auth-changed', updateAuthState);
    };
  }, []);

  const safeT = (key: string, fallback: string) => {
    try {
      const value = t(key as any);
      return value === key ? fallback : value;
    } catch {
      return fallback;
    }
  };

  const isAuthenticated = useCallback(() => {
    return Boolean(getAuthToken());
  }, []);

  const requireAuthAction = useCallback(
    (action: () => void) => {
      if (isAuthenticated()) {
        action();
        return;
      }

      pendingAfterLoginActionRef.current = action;
      setIsLoginModalOpen(true);
    },
    [isAuthenticated]
  );

  const requireAuthNavigate = useCallback(
    (href: string) => {
      requireAuthAction(() => router.push(href));
    },
    [requireAuthAction, router]
  );
  const handleLoginSuccess = useCallback(() => {
    setIsLoginModalOpen(false);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('murika:auth-changed'));
    }

    queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });

    const pendingAction = pendingAfterLoginActionRef.current;
    pendingAfterLoginActionRef.current = null;

    if (pendingAction) {
      pendingAction();
      return;
    }

    router.refresh();
  }, [queryClient, router]);
  const {
    data: livestreamPages,
    isLoading: isLoadingLive,
    error: livestreamError,
    fetchNextPage: fetchNextLivePage,
    hasNextPage: hasNextLivePage,
    isFetchingNextPage: isFetchingNextLivePage,
  } = useInfiniteQuery({
    queryKey: ['livestreams', 'active', LIVE_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      return (getLivestreams as any)({
        page,
        limit: LIVE_PAGE_SIZE,
        status: 'active',
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      getNextReplayPageParam(lastPage, allPages, allPages.length),
    enabled: hasAuthToken,
    staleTime: 300000,
    gcTime: 15 * 60_000,
    retry: retryLivestreamQuery,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const {
    data: recordedAssetsPages,
    isLoading: isLoadingAssets,
    error: assetsError,
    fetchNextPage: fetchNextReplayPage,
    hasNextPage: hasNextReplayPage,
    isFetchingNextPage: isFetchingNextReplayPage,
  } = useInfiniteQuery({
    queryKey: ['recordedAssets', 'ready', REPLAY_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      return (getRecordedAssets as any)({
        page,
        limit: REPLAY_PAGE_SIZE,
        status: 'ready',
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      getNextReplayPageParam(lastPage, allPages, allPages.length),
    // The replay rail is currently hidden. Don't fetch a page of replay assets
    // until that section is shown again.
    enabled: false,
    staleTime: 900000,
    gcTime: 15 * 60_000,
    retry: retryLivestreamQuery,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const {
    data: recentLivePages,
    isLoading: isLoadingRecentLive,
    error: recentLiveError,
    fetchNextPage: fetchNextRecentLivePage,
    hasNextPage: hasNextRecentLivePage,
    isFetchingNextPage: isFetchingNextRecentLivePage,
  } = useInfiniteQuery({
    queryKey: ['livestreams', 'ended', RECENT_LIVE_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      return (getLivestreams as any)({
        page,
        limit: RECENT_LIVE_PAGE_SIZE,
        appStatus: 'ended',
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      getNextReplayPageParam(lastPage, allPages, allPages.length),
    enabled: hasAuthToken,
    staleTime: 600000,
    gcTime: 15 * 60_000,
    retry: retryLivestreamQuery,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const {
    data: upcomingPages,
    isLoading: isLoadingUpcoming,
    error: upcomingError,
    fetchNextPage: fetchNextUpcomingPage,
    hasNextPage: hasNextUpcomingPage,
    isFetchingNextPage: isFetchingNextUpcomingPage,
  } = useInfiniteQuery({
    queryKey: ['upcomingEvents', 'scheduled', UPCOMING_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      return (getLivestreams as any)({
        page,
        limit: UPCOMING_PAGE_SIZE,
        appStatus: 'scheduled',
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      getNextReplayPageParam(lastPage, allPages, allPages.length),
    enabled: hasAuthToken,
    staleTime: 600000,
    gcTime: 15 * 60_000,
    retry: retryLivestreamQuery,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const { data: vodHeroData } = useQuery({
    queryKey: ['vod-videos', 'landing-hero', VOD_HERO_PAGE_SIZE],
    queryFn: () =>
      (listVodVideos as any)({
        page: 1,
        limit: VOD_HERO_PAGE_SIZE,
      }),
    staleTime: 600000,
    gcTime: 15 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const {
    data: featuredArtistPages,
    fetchNextPage: fetchNextArtistPage,
    hasNextPage: hasNextArtistPage,
    isFetchingNextPage: isFetchingNextArtistPage,
  } = useInfiniteQuery({
    queryKey: ['featuredArtists', ARTISTS_PAGE_SIZE],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      return (getFeaturedArtistLivestreams as any)({
        page,
        limit: ARTISTS_PAGE_SIZE,
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      getNextReplayPageParam(lastPage, allPages, allPages.length),
    staleTime: 900000,
    gcTime: 15 * 60_000,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const livestreamList = useMemo(() => {
    return livestreamPages?.pages.flatMap(page => normalizeArray(page)) || [];
  }, [livestreamPages]);

  const recordedAssetList = useMemo(() => {
    return recordedAssetsPages?.pages.flatMap(page => normalizeArray(page)) || [];
  }, [recordedAssetsPages]);

  const recentLiveList = useMemo(() => {
    return recentLivePages?.pages.flatMap(page => normalizeArray(page)) || [];
  }, [recentLivePages]);

  const upcomingList = useMemo(() => {
    return upcomingPages?.pages.flatMap(page => normalizeArray(page)) || [];
  }, [upcomingPages]);

  const vodHeroList = useMemo(() => {
    return normalizeArray(vodHeroData);
  }, [vodHeroData]);

  const mappedLivestreams: ShowCard[] = useMemo(() => {
    return livestreamList.map(mapLivestreamToShowCard).filter(Boolean);
  }, [livestreamList]);

  const mappedAssets: ShowCard[] = useMemo(() => {
    const unique = new Map<string, ShowCard>();

    recordedAssetList
      .filter((asset: any) => !asset?.status || asset?.status === 'ready')
      .map(mapRecordedAssetToShowCard)
      .filter(Boolean)
      .forEach((item: ShowCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values());
  }, [recordedAssetList]);

  const mappedRecentLivestreams: ShowCard[] = useMemo(() => {
    const unique = new Map<string, ShowCard>();

    recentLiveList
      .map(mapRecentLivestreamToShowCard)
      .filter(Boolean)
      .forEach((item: ShowCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values());
  }, [recentLiveList]);

  const enrichedPaidWatchedStreams = useMemo(() => {
    if (paidWatchedStreams.length === 0) return [];

    const replayCandidates = [...mappedRecentLivestreams, ...mappedAssets];

    return paidWatchedStreams.map(item => {
      const existingRecordingId = item.recordingId || item.muxAssetId;

      if (existingRecordingId) {
        return {
          ...item,
          recordingId: item.recordingId || existingRecordingId,
          playbackKind: 'replay' as const,
        };
      }

      const match = replayCandidates.find(candidate => hasMatchingPlaybackContext(item, candidate));
      const recordingId = match?.recordingId || match?.muxAssetId;

      if (!recordingId) return item;

      return {
        ...item,
        eventId: item.eventId || match?.eventId,
        streamRouteId: item.streamRouteId || match?.streamRouteId,
        recordingId,
        muxAssetId: item.muxAssetId || match?.muxAssetId,
        playbackKind: 'replay' as const,
        image: item.image || match?.image,
        ownerImage: item.ownerImage || match?.ownerImage,
      };
    });
  }, [mappedAssets, mappedRecentLivestreams, paidWatchedStreams]);

  const mappedUpcoming: ShowCard[] = useMemo(() => {
    return upcomingList
      .filter((ls: any) => {
        const event = ls?.event || {};
        const title = event?.title || ls?.owner?.eventTitle || ls?.owner?.title || ls?.title;
        const eventId =
          event?.id || ls?.eventId || ls?.event_id || ls?.owner?.eventId || ls?.owner?.event_id;

        return Boolean(title && eventId);
      })
      .map(mapUpcomingToShowCard)
      .filter(Boolean);
  }, [upcomingList]);

  const mappedVodHeroItems: ShowCard[] = useMemo(() => {
    const unique = new Map<string, ShowCard>();

    vodHeroList
      .map(mapVodToShowCard)
      .filter((item: ShowCard) => item.videoId && item.title)
      .forEach((item: ShowCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values());
  }, [vodHeroList]);

  const mappedLivestreamsWithViewerCounts = useMemo(() => {
    return mappedLivestreams.map(item => ({
      ...item,
      viewerCount:
        item.streamRouteId && viewerCounts[item.streamRouteId] !== undefined
          ? viewerCounts[item.streamRouteId]
          : item.viewerCount,
    }));
  }, [mappedLivestreams, viewerCounts]);

  const mappedUpcomingWithViewerCounts = useMemo(() => {
    return mappedUpcoming.map(item => ({
      ...item,
      viewerCount:
        item.streamRouteId && viewerCounts[item.streamRouteId] !== undefined
          ? viewerCounts[item.streamRouteId]
          : item.viewerCount,
    }));
  }, [mappedUpcoming, viewerCounts]);

  const featuredArtists = useMemo(() => {
    const events = featuredArtistPages?.pages.flatMap(page => normalizeArray(page)) || [];

    const map = new Map<string, any>();

    events.forEach((event: any) => {
      const profile = event?.organiserProfile || event?.organizerProfile || event?.profile;
      if (!profile?.id) return;

      if (!map.has(profile.id)) {
        map.set(profile.id, {
          id: profile.id,
          name:
            profile.stage_name ||
            profile.official_name ||
            event.creative_names ||
            profile.username ||
            'Artist',
          image:
            getStreamUrl(profile.profile_image_file_id) ||
            profile.profile_image_url ||
            '/images/hero-image.png',
        });
      }
    });

    return Array.from(map.values());
  }, [featuredArtistPages]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncPaidWatchedStreams = () => {
      try {
        const raw = localStorage.getItem(PAID_WATCHED_STREAMS_STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        const items = Array.isArray(parsed)
          ? parsed.map(mapPaidWatchedStorageToShowCard).filter(Boolean)
          : [];

        setPaidWatchedStreams(items as ShowCard[]);
      } catch {
        setPaidWatchedStreams([]);
      }
    };

    syncPaidWatchedStreams();

    window.addEventListener('storage', syncPaidWatchedStreams);
    window.addEventListener(
      'murika:paid-watched-streams-updated',
      syncPaidWatchedStreams as EventListener
    );

    return () => {
      window.removeEventListener('storage', syncPaidWatchedStreams);
      window.removeEventListener(
        'murika:paid-watched-streams-updated',
        syncPaidWatchedStreams as EventListener
      );
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncMyShows = () => {
      try {
        const raw = localStorage.getItem('murikaMyShows');
        const parsed = raw ? JSON.parse(raw) : [];
        setMyShows(new Set(Array.isArray(parsed) ? parsed : []));
      } catch {
        setMyShows(new Set());
      }
    };

    syncMyShows();

    window.addEventListener('storage', syncMyShows);
    window.addEventListener('murika:myshows-updated', syncMyShows as EventListener);

    return () => {
      window.removeEventListener('storage', syncMyShows);
      window.removeEventListener('murika:myshows-updated', syncMyShows as EventListener);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncLikedShows = () => {
      try {
        const raw = localStorage.getItem('murikaLikedShows');
        const parsed = raw ? JSON.parse(raw) : [];
        setLikedShows(new Set(Array.isArray(parsed) ? parsed : []));
      } catch {
        setLikedShows(new Set());
      }
    };

    syncLikedShows();

    window.addEventListener('storage', syncLikedShows);
    window.addEventListener('murika:likedshows-updated', syncLikedShows as EventListener);

    return () => {
      window.removeEventListener('storage', syncLikedShows);
      window.removeEventListener('murika:likedshows-updated', syncLikedShows as EventListener);
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const readStoredViewerCounts = () => {
      try {
        const raw = localStorage.getItem('murikaLivestreamViewerCounts');
        const parsed = raw ? JSON.parse(raw) : {};

        if (parsed && typeof parsed === 'object') {
          setViewerCounts(parsed);
        }
      } catch {
        setViewerCounts({});
      }
    };

    const handleViewerUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ streamId?: string; viewers?: number }>).detail;

      if (!detail?.streamId || typeof detail.viewers !== 'number') {
        readStoredViewerCounts();
        return;
      }

      setViewerCounts(current => ({
        ...current,
        [detail.streamId as string]: detail.viewers as number,
      }));
    };

    readStoredViewerCounts();

    window.addEventListener('storage', readStoredViewerCounts);
    window.addEventListener('murika:livestream-viewers', handleViewerUpdate as EventListener);

    return () => {
      window.removeEventListener('storage', readStoredViewerCounts);
      window.removeEventListener('murika:livestream-viewers', handleViewerUpdate as EventListener);
    };
  }, []);

  useEffect(() => {
    const subscriptions = new Map<string, { eventId?: string; streamId: string }>();

    [...mappedLivestreams, ...mappedUpcoming].forEach(item => {
      if (!item.streamRouteId) return;

      const subscription = {
        eventId: item.eventId,
        streamId: item.streamRouteId,
      };
      subscriptions.set(`${subscription.eventId || ''}:${subscription.streamId}`, subscription);
    });

    if (subscriptions.size === 0) return;

    const socket = io(getLivestreamSocketUrl(), { forceNew: true });

    socket.on('connect', () => {
      subscriptions.forEach(subscription => {
        socket.emit('livestream:subscribe', subscription);
      });
    });

    socket.on('livestream:status', (payload: LivestreamStatusUpdate) => {
      const queryKeys = [
        ['livestreams', 'active', LIVE_PAGE_SIZE],
        ['livestreams', 'ended', RECENT_LIVE_PAGE_SIZE],
        ['upcomingEvents', 'scheduled', UPCOMING_PAGE_SIZE],
      ];
      const currentStream = queryKeys
        .flatMap(queryKey => {
          const cached = queryClient.getQueryData<any>(queryKey);
          return cached?.pages?.flatMap((page: any) => normalizeArray(page)) || [];
        })
        .find(
          (stream: any) =>
            (payload.streamId && stream?.id === payload.streamId) ||
            (payload.eventId && stream?.eventId === payload.eventId)
        );

      if (
        !currentStream ||
        (currentStream.status === payload.status && currentStream.appStatus === payload.appStatus)
      ) {
        return;
      }

      void queryClient.invalidateQueries({ queryKey: ['livestreams'] });
      void queryClient.invalidateQueries({ queryKey: ['upcomingEvents'] });
    });

    socket.on('livestream:viewers', (payload: { streamId?: string; viewers?: number }) => {
      if (!payload?.streamId || typeof payload.viewers !== 'number') return;

      setViewerCounts(current => {
        const next = {
          ...current,
          [payload.streamId as string]: payload.viewers as number,
        };

        try {
          localStorage.setItem('murikaLivestreamViewerCounts', JSON.stringify(next));
          window.dispatchEvent(
            new CustomEvent('murika:livestream-viewers', {
              detail: {
                streamId: payload.streamId,
                viewers: payload.viewers,
              },
            })
          );
        } catch {
          // Non-critical viewer count cache.
        }

        return next;
      });
    });

    return () => {
      socket.disconnect();
    };
  }, [mappedLivestreams, mappedUpcoming, queryClient]);

  const toggleMyShow = (id: string) => {
    setMyShows(prev => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('murikaMyShows', JSON.stringify(Array.from(next)));
        window.dispatchEvent(new Event('murika:myshows-updated'));
      }
      return next;
    });
  };

  const toggleLikedShow = (id: string) => {
    setLikedShows(prev => {
      const next = new Set(prev);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('murikaLikedShows', JSON.stringify(Array.from(next)));
        window.dispatchEvent(new Event('murika:likedshows-updated'));
      }

      return next;
    });
  };

  const toggleMuted = () => {
    if (!videoRef.current) return;

    const nextMuted = !muted;
    videoRef.current.muted = nextMuted;
    setMuted(nextMuted);
  };

  const hasLiveStreams = mappedLivestreamsWithViewerCounts.length > 0;
  const hasUpcomingStreams = mappedUpcomingWithViewerCounts.length > 0;
  const hasVodHeroItems = mappedVodHeroItems.length > 0;
  const carouselItems = hasVodHeroItems
    ? mappedVodHeroItems
    : hasLiveStreams
      ? mappedLivestreamsWithViewerCounts
      : hasUpcomingStreams
        ? mappedUpcomingWithViewerCounts
        : [];

  const activeHeroIndexSafe = Math.min(activeHeroIndex, Math.max(0, carouselItems.length - 1));

  const fallbackHeroItem: ShowCard = {
    id: 'murika-fallback-hero',
    title: DEFAULT_HERO_TITLE,
    artist: DEFAULT_HERO_ARTIST,
    creatorKey: 'murika-creatives',
    image: DEFAULT_HERO_IMAGE,
    isFree: true,
  };

  const heroCtaItem = carouselItems[Math.max(0, activeHeroIndexSafe)] || fallbackHeroItem;
  const isFallbackHero = heroCtaItem.id === fallbackHeroItem.id;
  const heroIsVod = !isFallbackHero && heroCtaItem.playbackKind === 'vod';
  const heroCtaText = isFallbackHero
    ? 'Explore Murika'
    : heroIsVod
      ? safeT('watchNow', 'Watch Now')
      : heroCtaItem?.isFree
        ? safeT('watchNow', 'Watch Now')
        : safeT('getTicket', 'Get Ticket');
  const heroCtaHref = isFallbackHero ? `/${locale}/events` : getShowHref(locale, heroCtaItem);
  const heroCtaPlayerHref = isFallbackHero ? null : getPlayerHref(locale, heroCtaItem);
  const heroIsUpcoming =
    !isFallbackHero &&
    !heroIsVod &&
    (heroCtaItem.playbackKind === 'upcoming' || !heroCtaItem.isLive);
  const heroScheduleLabel =
    heroCtaItem.scheduledMetaLabel ||
    formatScheduledMetaLabel(heroCtaItem.scheduledAt || heroCtaItem.date) ||
    'Coming Soon';
  const heroUsesImage = !!heroCtaItem?.image;
  const heroBackgroundVideoUrl = heroIsVod ? getHeroBackgroundVideoUrl(heroCtaItem) : '';
  const heroViewerCount = heroCtaItem.streamRouteId
    ? (viewerCounts[heroCtaItem.streamRouteId] ??
      heroCtaItem.viewerCount ??
      (heroCtaItem.isLive ? 0 : undefined))
    : (heroCtaItem.viewerCount ?? (heroCtaItem.isLive ? 0 : undefined));
  const heroViewerLabel = formatViewerCount(heroViewerCount);
  const heroDateLabel = heroIsVod ? formatHeroDate(heroCtaItem.date) : '';
  const heroCreatorHref = getCreatorVideosHref(locale, heroCtaItem.creatorKey);
  const heroDescription =
    heroCtaItem.description ||
    (heroIsVod
      ? 'Stream this video anytime on Murika.'
      : 'Discover live broadcasts, creative shows, and cultural moments from Murika.');

  useEffect(() => {
    if (carouselItems.length <= 1) return;

    const interval = window.setInterval(() => {
      setActiveHeroIndex(prev => (prev + 1) % carouselItems.length);
    }, HERO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [carouselItems.length]);

  const renderRailSkeletons = (count = 4) => (
    <>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="h-[242px] w-64 shrink-0 animate-pulse rounded-xl bg-white/5 md:h-[282px] md:w-[302px]"
        />
      ))}
    </>
  );

  return (
    <main className="landing-page relative min-h-screen overflow-hidden bg-gradient-to-br from-[#05050b] via-[#0f0b10] to-[#120b0a] text-white [--page-gutter:1.5rem] sm:[--page-gutter:2rem] md:[--page-gutter:3rem] lg:[--page-gutter:max(4rem,calc((100vw-80rem)/2))]">
      <style jsx global>{`
        [data-rail-interacting='true'] .murika-rail-card-media {
          transform: none !important;
          box-shadow: none !important;
          z-index: auto !important;
          transition-property: none !important;
        }

        [data-rail-interacting='true'] .murika-rail-card-actions {
          opacity: 0 !important;
          pointer-events: none !important;
        }
      `}</style>
      <section className="relative z-10 h-screen w-screen overflow-hidden bg-black">
        {heroBackgroundVideoUrl ? (
          <>
            {heroUsesImage && (
              <img
                src={heroCtaItem.image}
                alt={heroCtaItem.title}
                className="absolute inset-0 h-full w-full object-cover object-center md:object-[68%_center]"
              />
            )}

            <HeroBackgroundVideo
              src={heroBackgroundVideoUrl}
              poster={heroCtaItem.image || DEFAULT_HERO_IMAGE}
            />
          </>
        ) : heroUsesImage ? (
          <img
            src={heroCtaItem.image}
            alt={heroCtaItem.title}
            className="absolute inset-0 h-full w-full object-cover object-center md:object-[68%_center]"
          />
        ) : (
          <video
            ref={videoRef}
            autoPlay
            loop
            muted={muted}
            playsInline
            className="absolute inset-0 h-full w-full object-cover object-center md:object-[68%_center]"
            poster="/images/hero-image.png"
          >
            <source src={HERO_VIDEO} type="video/mp4" />
          </video>
        )}

        <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_42%,rgba(247,24,73,0.12),transparent_30%),linear-gradient(90deg,rgba(0,0,0,0.97)_0%,rgba(0,0,0,0.9)_22%,rgba(0,0,0,0.58)_46%,rgba(0,0,0,0.18)_76%,rgba(0,0,0,0.06)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-black via-black/72 to-transparent" />

        {!heroUsesImage && !heroBackgroundVideoUrl && (
          <button
            type="button"
            onClick={toggleMuted}
            className="absolute bottom-8 right-6 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65 md:right-10"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
          >
            {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </button>
        )}

        <div className="absolute inset-0 z-20 flex items-center">
          <div className="w-full px-[var(--page-gutter)]">
            <div className="w-full">
              <div className="max-w-4xl">
                {heroIsVod && (
                  <div className="mb-5 inline-flex items-center gap-2 rounded-sm bg-primary px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-white">
                    <Clapperboard className="h-3.5 w-3.5" />
                    Video on Demand
                  </div>
                )}

                <h1
                  className="mb-5 max-w-3xl text-left text-3xl uppercase leading-[0.95] tracking-tight text-white sm:text-4xl md:text-5xl lg:text-6xl"
                  style={{ fontFamily: 'Glancyr' }}
                >
                  {heroCtaItem.title}
                </h1>

                <p className="mb-6 max-w-2xl text-sm font-semibold leading-6 text-white/78 md:text-base">
                  {heroDescription}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-sm font-black text-white/80 md:text-base">
                  <Link
                    href={heroCreatorHref || '#'}
                    aria-disabled={!heroCreatorHref}
                    className={`inline-flex items-center gap-2 rounded-full transition ${
                      heroCreatorHref
                        ? 'cursor-pointer hover:text-white'
                        : 'pointer-events-none cursor-default'
                    }`}
                  >
                    <span className="h-10 w-10 overflow-hidden rounded-full border border-white/20 bg-white/10">
                      <img
                        src={heroCtaItem.ownerImage || DEFAULT_HERO_IMAGE}
                        alt={heroCtaItem.artist}
                        className="h-full w-full object-cover"
                      />
                    </span>

                    {heroCtaItem.artist}
                  </Link>

                  {heroDateLabel && (
                    <span className="inline-flex items-center gap-2 text-white/70">
                      <CalendarDays className="h-4 w-4 text-primary" />
                      {heroDateLabel}
                    </span>
                  )}

                  {heroCtaItem.isLive && (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-black uppercase tracking-wide text-white">
                      <span className="h-2 w-2 rounded-full bg-white" />
                      Live
                    </span>
                  )}
                </div>

                {heroViewerLabel && (
                  <span className="inline-flex items-center gap-1.5 pt-4 text-xs font-black uppercase tracking-wide text-white/85">
                    <Users className="h-3.5 w-3.5 text-primary" />
                    {heroViewerLabel}
                  </span>
                )}

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  {heroIsUpcoming ? (
                    <>
                      <div className="inline-flex h-14 items-center justify-center rounded-full border border-[#f98d21]/45 bg-[#f98d21] px-8 text-base font-black text-black shadow-[0_18px_40px_rgba(249,141,33,0.28)]">
                        <CalendarClock className="mr-2 h-4 w-4" />
                        {heroScheduleLabel}
                      </div>

                      <StreamNotifyButton
                        target={{
                          id: heroCtaItem.id,
                          streamId: heroCtaItem.streamRouteId,
                          title: heroCtaItem.title,
                          startAt: heroCtaItem.scheduledAt || heroCtaItem.date,
                          image: heroCtaItem.image,
                          interestedCount: heroCtaItem.interestedCount,
                          isNotifyMeEnabled: heroCtaItem.isNotifyMeEnabled,
                        }}
                        variant="hero"
                        onRequireAuthAction={requireAuthAction}
                        stopPropagation={false}
                      />
                    </>
                  ) : heroIsVod ? (
                    <button
                      type="button"
                      onClick={() => router.push(heroCtaPlayerHref || heroCtaHref)}
                      className="inline-flex h-14 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-base font-black text-black shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition hover:bg-white/90"
                    >
                      <Play className="mr-2 h-4 w-4 fill-current" />
                      {heroCtaText}
                    </button>
                  ) : heroCtaItem.isFree ? (
                    <button
                      type="button"
                      onClick={() => requireAuthNavigate(heroCtaPlayerHref || heroCtaHref)}
                      className="inline-flex h-14 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-base font-black text-black shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition hover:bg-white/90"
                    >
                      <Play className="mr-2 h-4 w-4 fill-current" />
                      {heroCtaItem.isLive ? 'Watch live' : heroCtaText}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => requireAuthAction(() => setIsCartOpen(true))}
                      className="inline-flex h-14 cursor-pointer items-center justify-center rounded-full bg-white px-8 text-base font-black text-black shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition hover:bg-white/90"
                    >
                      {heroCtaText}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {carouselItems.length > 0 && (
          <div className="absolute bottom-8 left-0 right-0 z-30 px-[var(--page-gutter)]">
            <div className="w-full">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.24em] text-white/78">
                {hasVodHeroItems ? 'Videos on Demand' : 'Featured now'}
              </p>

              <div className="flex max-w-4xl items-end gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {carouselItems.slice(0, 5).map((item, index) => {
                  const isActive = index === activeHeroIndexSafe;
                  const thumb = item.image || '/images/hero-image.png';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveHeroIndex(index)}
                      className="group shrink-0 cursor-pointer text-left"
                      aria-label={`Show ${item.title}`}
                    >
                      <div
                        className={`relative h-16 w-28 overflow-hidden rounded-md border transition-all duration-300 md:h-20 md:w-40 ${
                          isActive
                            ? 'border-white/70 opacity-100'
                            : 'border-white/10 opacity-60 hover:opacity-90'
                        }`}
                      >
                        <img
                          src={thumb}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />

                        <div className="absolute inset-0 bg-black/10" />

                        {item.isLive && (
                          <div className="absolute left-2 top-2 rounded bg-primary px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                            Live
                          </div>
                        )}

                        {item.playbackKind === 'vod' && (
                          <div className="absolute left-2 top-2 rounded-sm bg-primary px-1.5 py-0.5 text-[9px] font-black uppercase text-white">
                            VOD
                          </div>
                        )}
                      </div>

                      <div
                        className={`mt-2 h-1 rounded-full transition-all duration-300 ${
                          isActive ? 'bg-primary' : 'bg-primary/0'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="landing-content relative z-10 bg-[linear-gradient(180deg,#05050b_0%,#07060f_28%,#09070f_100%)] pb-16 pt-6 sm:pb-20 sm:pt-8 lg:pb-24 lg:pt-10">
        <InlineRail
          title="Live on Murika"
          ctaLabel={safeT('top10.seeAll', 'View all')}
          ctaOnClick={() => router.push(`/${locale}/browse/see-all/live`)}
          resetKey={`${mappedLivestreamsWithViewerCounts.length}-${hasNextLivePage ? 'more' : 'done'}`}
          hasMore={Boolean(hasNextLivePage)}
          isLoadingMore={isFetchingNextLivePage}
          onReachEnd={() => {
            if (hasNextLivePage && !isFetchingNextLivePage) {
              void fetchNextLivePage();
            }
          }}
        >
          {isLoadingLive ? (
            renderRailSkeletons()
          ) : livestreamError ? (
            <ErrorDisplay
              title="No one is live right now"
              message="Check back soon or browse upcoming events below."
              onRetry={() =>
                queryClient.invalidateQueries({
                  queryKey: ['livestreams', 'active', LIVE_PAGE_SIZE],
                })
              }
            />
          ) : mappedLivestreamsWithViewerCounts.length > 0 ? (
            <>
              {mappedLivestreamsWithViewerCounts.map((item, index) => (
                <ShowRailCard
                  key={item.id}
                  item={item}
                  index={index}
                  locale={locale}
                  isInMyShows={myShows.has(item.id)}
                  isLiked={likedShows.has(item.id)}
                  onToggleMyShow={toggleMyShow}
                  onToggleLike={toggleLikedShow}
                  onRequireAuthNavigate={requireAuthNavigate}
                  onRequireAuthAction={requireAuthAction}
                  showRank
                  variant="live"
                />
              ))}

              {isFetchingNextLivePage && (
                <div className="flex h-[190px] w-64 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] md:h-[226px] md:w-[302px]">
                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                </div>
              )}
            </>
          ) : (
            <EmptyRailMessage
              title="Nothing live right now"
              message="Browse upcoming broadcasts and come back when a show goes live."
              icon={Radio}
              actionLabel="Browse upcoming"
              onAction={() => router.push(`/${locale}/browse/see-all/upcoming`)}
            />
          )}
        </InlineRail>

        <InlineRail
          title="Live Soon"
          ctaLabel={safeT('top10.seeAll', 'View all')}
          ctaOnClick={() => router.push(`/${locale}/browse/see-all/upcoming`)}
          resetKey={`${mappedUpcomingWithViewerCounts.length}-${hasNextUpcomingPage ? 'more' : 'done'}`}
          hasMore={Boolean(hasNextUpcomingPage)}
          isLoadingMore={isFetchingNextUpcomingPage}
          onReachEnd={() => {
            if (hasNextUpcomingPage && !isFetchingNextUpcomingPage) {
              void fetchNextUpcomingPage();
            }
          }}
        >
          {isLoadingUpcoming ? (
            renderRailSkeletons()
          ) : upcomingError ? (
            <ErrorDisplay
              title="Upcoming events are unavailable"
              message="We could not refresh the schedule right now. Try again in a moment."
              onRetry={() =>
                queryClient.invalidateQueries({
                  queryKey: ['upcomingEvents', 'scheduled', UPCOMING_PAGE_SIZE],
                })
              }
            />
          ) : mappedUpcomingWithViewerCounts.length > 0 ? (
            <>
              {mappedUpcomingWithViewerCounts.map((item, index) => (
                <ShowRailCard
                  key={item.id}
                  item={item}
                  index={index}
                  locale={locale}
                  isInMyShows={myShows.has(item.id)}
                  isLiked={likedShows.has(item.id)}
                  onToggleMyShow={toggleMyShow}
                  onToggleLike={toggleLikedShow}
                  onRequireAuthNavigate={requireAuthNavigate}
                  onRequireAuthAction={requireAuthAction}
                  variant="event"
                />
              ))}

              {isFetchingNextUpcomingPage && (
                <div className="flex h-[190px] w-64 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] md:h-[226px] md:w-[302px]">
                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                </div>
              )}
            </>
          ) : (
            <EmptyRailMessage
              title="No upcoming streams yet"
              message="New broadcasts will appear here as soon as they are scheduled."
              icon={CalendarClock}
            />
          )}
        </InlineRail>

        <div className="mb-10">
          <VideosOnDemandSection
            locale={locale}
            seeAllHref={`/${locale}/browse/see-all/vod`}
            title="Videos on Demand"
            subtitle={safeT('top10.seeAll', 'View all')}
            limit={10}
          />
        </div>

        <InlineRail
          title="Recent Live Streams"
          ctaOnClick={() => router.push(`/${locale}/browse/see-all/recent-live`)}
          ctaLabel={safeT('top10.seeAll', 'View all')}
          resetKey={`${mappedRecentLivestreams.length}-${hasNextRecentLivePage ? 'more' : 'done'}`}
          hasMore={Boolean(hasNextRecentLivePage)}
          isLoadingMore={isFetchingNextRecentLivePage}
          onReachEnd={() => {
            if (hasNextRecentLivePage && !isFetchingNextRecentLivePage) {
              void fetchNextRecentLivePage();
            }
          }}
        >
          {isLoadingRecentLive ? (
            renderRailSkeletons()
          ) : recentLiveError ? (
            <ErrorDisplay
              title="Recent live streams are unavailable"
              message="We could not refresh recent livestreams right now. Try again in a moment."
              onRetry={() =>
                queryClient.invalidateQueries({
                  queryKey: ['livestreams', 'ended', RECENT_LIVE_PAGE_SIZE],
                })
              }
            />
          ) : mappedRecentLivestreams.length > 0 ? (
            <>
              {mappedRecentLivestreams.map((item, index) => (
                <ShowRailCard
                  key={item.id}
                  item={item}
                  index={index}
                  locale={locale}
                  isInMyShows={myShows.has(item.id)}
                  isLiked={likedShows.has(item.id)}
                  onToggleMyShow={toggleMyShow}
                  onToggleLike={toggleLikedShow}
                  onRequireAuthNavigate={requireAuthNavigate}
                  onRequireAuthAction={requireAuthAction}
                  variant="recent-live"
                />
              ))}

              {isFetchingNextRecentLivePage && (
                <div className="flex h-[190px] w-64 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] md:h-[226px] md:w-[302px]">
                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                </div>
              )}
            </>
          ) : (
            <EmptyRailMessage
              title="No recent streams yet"
              message="Recently ended broadcasts will appear here after a show finishes."
              icon={Radio}
            />
          )}
        </InlineRail>

        {/* Paid and Watched / Watch history hidden for now. */}

        {/* Recent Replays hidden for now. */}

        {/* <CircleInlineRail
          title={safeT('venues.title', 'Featured Venues')}
          items={VENUES}
          renderItem={(venue) => <FeaturedVenueCard key={venue.id} venue={venue} />}
        /> */}
        {/* <InlineRail
          title="Featured Artists"
          ctaOnClick={() => router.push(`/${locale}/browse/see-all/artists`)}
          ctaLabel={safeT("top10.seeAll", "See all")}
          resetKey={`${featuredArtists.length}-${hasNextArtistPage ? "more" : "done"}`}
          hasMore={Boolean(hasNextArtistPage)}
          isLoadingMore={isFetchingNextArtistPage}
          onReachEnd={() => {
            if (hasNextArtistPage && !isFetchingNextArtistPage) {
              void fetchNextArtistPage();
            }
          }}
        >
          {featuredArtists.length > 0 ? (
            <>
              {featuredArtists.map((artist) => (
                <FeaturedArtistCard key={artist.id} artist={artist} />
              ))}

              {isFetchingNextArtistPage && (
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] md:h-32 md:w-32">
                  <Loader2 className="h-7 w-7 animate-spin text-primary" />
                </div>
              )}
            </>
          ) : (
            <EmptyRailMessage
              title="Content coming soon"
              message="Featured artists will appear here as soon as new profiles are ready to spotlight."
              icon={Users}
            />
          )}
        </InlineRail> */}
        {/* <div className="px-[var(--page-gutter)]">
          <button
            type="button"
            onClick={() => router.push(`/${locale}/browse/see-all/artists`)}
            className="-mt-6 mb-10 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-medium text-white transition hover:bg-primary/90"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </button>
        </div> */}
        {/* <PromoBanner /> */}
      </div>

      <BrowseCartOverlay
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        item={{
          id: heroCtaItem.id,
          title: heroCtaItem.title,
          artist: heroCtaItem.artist,
          image: heroCtaItem.image,
        }}
        ticketPrice={45000}
        locale={locale}
      />
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </main>
  );
}
