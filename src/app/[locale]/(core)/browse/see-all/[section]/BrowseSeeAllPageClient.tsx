'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useInfiniteQuery } from '@tanstack/react-query';
import { CalendarDays, Film, Loader2, Play, Radio, Sparkles, UserRound, Video } from 'lucide-react';

import { getAuthToken } from '@/services/auth';
import LoginModal from '@/components/auth/LoginModal';
import StreamNotifyButton, { isStreamReminderSaved } from '@/components/browse/StreamNotifyButton';
import { getFeaturedArtistLivestreams, getLivestreams, getRecordedAssets } from '@/services/events';
import { isPaidVodVideo, listVodVideos } from '@/services/vod';
import { isLivestreamLive } from '@/lib/livestreamStatus';
import { getStreamUrl } from '@/utils/fileStreaming';
import BrowseSeeAllCard, { BrowseSeeAllCardItem } from '../../BrowseSeeAllCard';
import LiveSoonEventCard from '../../LiveSoonEventCard';

type Props = {
  locale: string;
  section: string;
};

type SectionKey = 'live' | 'upcoming' | 'recent-live' | 'vod' | 'replays' | 'artists';

const PAGE_SIZE = 10;
const FALLBACK_IMAGE = '/images/auth/122879.jpg.jpeg';
const HERO_SLIDE_INTERVAL_MS = 14000;

function retryBrowseQuery(failureCount: number, error: any) {
  const status = error?.response?.status;
  const message = String(error?.message || '').toLowerCase();
  if (
    status === 401 ||
    status === 403 ||
    message.includes('authentication required') ||
    message.includes('access denied')
  ) {
    return false;
  }

  return failureCount < 1;
}

const SECTION_CONFIG: Record<
  SectionKey,
  {
    title: string;
    eyebrow: string;
    description: string;
    icon: any;
  }
> = {
  live: {
    title: 'Live on Murika',
    eyebrow: 'Now streaming',
    description: 'Watch creators and events currently broadcasting on Murika.',
    icon: Radio,
  },
  upcoming: {
    title: 'Live Soon',
    eyebrow: 'Coming soon',
    description: 'Discover upcoming livestreams and events from Murika creators.',
    icon: Video,
  },
  'recent-live': {
    title: 'Recent Live Streams',
    eyebrow: 'Recently streamed',
    description: 'Browse livestreams that recently aired on Murika.',
    icon: Radio,
  },
  vod: {
    title: 'Videos on Demand',
    eyebrow: 'Watch anytime',
    description: 'Browse all on-demand videos uploaded by creators.',
    icon: Film,
  },
  replays: {
    title: 'Recent Replays',
    eyebrow: 'Streamed before',
    description: 'Catch up on events and livestreams you missed.',
    icon: Video,
  },
  artists: {
    title: 'Featured Artists',
    eyebrow: 'Creators',
    description: 'Explore featured creators and artists on Murika.',
    icon: UserRound,
  },
};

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

function getStableSourceId(source: any) {
  return String(
    source?.id ||
      source?.assetId ||
      source?.asset_id ||
      source?.recordingId ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      source?.event?.id ||
      source?.owner?.id ||
      source?.title ||
      JSON.stringify(source)
  );
}

function resolveNextPageParam(lastPage: any, allPages: any[], currentPageFallback: number) {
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
    ) || PAGE_SIZE;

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

  const previousPages = allPages.slice(0, -1);
  const previousIds = new Set(
    previousPages.flatMap(page => normalizeArray(page)).map((item: any) => getStableSourceId(item))
  );

  const lastIds = list.map((item: any) => getStableSourceId(item));
  const lastPageAlreadyLoaded =
    lastIds.length > 0 && lastIds.every((id: any) => previousIds.has(id));

  if (lastPageAlreadyLoaded) {
    return undefined;
  }

  /**
   * Important:
   * If the API returns more than PAGE_SIZE with no pagination metadata,
   * it probably ignored page/limit and returned an unpaginated list.
   * In that case, stop fetching to avoid repeated replay API calls.
   */
  if (list.length !== limit) {
    return undefined;
  }

  return currentPage + 1;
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

function getImageFromSource(source: any) {
  const event = source?.event || source;

  const fileId =
    event?.coverImageFileId ||
    event?.cover_image_file_id ||
    event?.imageFileId ||
    event?.image_file_id ||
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
    event?.coverImageUrl ||
    event?.cover_image_url ||
    event?.imageUrl ||
    event?.image_url ||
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

  return FALLBACK_IMAGE;
}

function getArtistName(source: any) {
  const event = source?.event || source;

  const name =
    event?.creative_names ||
    event?.creativeNames ||
    source?.creative_names ||
    source?.creativeNames ||
    source?.owner?.creative_names ||
    source?.owner?.creativeNames ||
    source?.owner?.name ||
    source?.artist ||
    source?.creatorName ||
    source?.creator_name ||
    source?.profile?.headline ||
    source?.organiserProfile?.headline ||
    source?.organizerProfile?.headline;

  if (Array.isArray(name)) return name.filter(Boolean).join(', ');
  if (typeof name === 'string' && name.trim()) return name;

  return 'Murika Creator';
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

    if (Number.isFinite(count) && count >= 0) return count;
  }

  return undefined;
}

function extractViewCount(source: any) {
  const value =
    source?.viewCount ??
    source?.viewsCount ??
    source?.views_count ??
    source?.views ??
    source?.playbackCount ??
    source?.playback_count ??
    source?.watchCount ??
    source?.watch_count ??
    source?.analytics?.viewCount ??
    source?.analytics?.view_count ??
    source?.stats?.viewCount ??
    source?.stats?.view_count;

  const count = Number(value);

  return Number.isFinite(count) && count >= 0 ? count : undefined;
}

function extractInterestedCount(source: any) {
  const value =
    source?.interestedCount ??
    source?.interested_count ??
    source?.notifyMeCount ??
    source?.notify_me_count ??
    source?.remindersCount ??
    source?.reminders_count ??
    source?.stats?.interestedCount ??
    source?.stats?.interested_count ??
    source?.metrics?.interestedCount ??
    source?.metrics?.interested_count ??
    source?.counts?.interestedCount;

  const count = Number(value);

  return Number.isFinite(count) && count >= 0 ? count : undefined;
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

function mapLivestreamToCard(ls: any): BrowseSeeAllCardItem {
  const event = ls?.event || {};
  const title =
    event?.title || ls?.title || ls?.owner?.eventTitle || ls?.owner?.title || 'Untitled Stream';

  return {
    id: String(ls?.id || ls?.muxLiveStreamId || event?.id || title),
    eventId: event?.id || ls?.eventId || ls?.event_id || ls?.owner?.eventId || ls?.owner?.event_id,
    streamRouteId:
      ls?.id ||
      ls?.streamId ||
      ls?.stream_id ||
      ls?.liveStreamId ||
      ls?.live_stream_id ||
      ls?.muxLiveStreamId,
    title,
    artist: getArtistName(ls),
    ownerImage: getOrganiserProfileImage(ls),
    description: event?.description || ls?.description || '',
    image: getImageFromSource(ls),
    date: event?.startAt || event?.start_at || ls?.startAt || ls?.start_at || ls?.createdAt,
    isLive: isLivestreamLive(ls),
    playbackId: extractPlaybackId(ls),
    viewerCount: extractViewerCount(ls) ?? extractViewerCount(event),
    type: 'live',
  };
}

function mapUpcomingToCard(ls: any): BrowseSeeAllCardItem {
  const event = ls?.event || {};
  const title =
    event?.title || ls?.title || ls?.owner?.eventTitle || ls?.owner?.title || 'Upcoming Stream';
  const scheduledAt =
    event?.startAt || event?.start_at || ls?.startAt || ls?.start_at || ls?.createdAt;

  return {
    id: String(ls?.id || ls?.muxLiveStreamId || event?.id || title),
    eventId: event?.id || ls?.eventId || ls?.event_id || ls?.owner?.eventId || ls?.owner?.event_id,
    streamRouteId:
      ls?.id ||
      ls?.streamId ||
      ls?.stream_id ||
      ls?.liveStreamId ||
      ls?.live_stream_id ||
      ls?.muxLiveStreamId,
    title,
    artist: getArtistName(ls),
    ownerImage: getOrganiserProfileImage(ls),
    description: event?.description || ls?.description || '',
    image: getImageFromSource(ls),
    date: scheduledAt,
    scheduledAt,
    isLive: isLivestreamLive(ls),
    playbackId: extractPlaybackId(ls),
    viewerCount: extractViewerCount(ls) ?? extractViewerCount(event),
    interestedCount: extractInterestedCount(ls) ?? extractInterestedCount(event),
    isNotifyMeEnabled: extractNotifyMeEnabled(ls) ?? extractNotifyMeEnabled(event),
    type: 'upcoming',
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

function mapRecentLiveToCard(ls: any): BrowseSeeAllCardItem {
  const item = mapLivestreamToCard(ls);
  const event = ls?.event || {};
  const recordingId = getRecordingIdFromLivestream(ls);

  return {
    ...item,
    recordingId,
    muxAssetId: ls?.muxAssetId || ls?.mux_asset_id || item.muxAssetId,
    isLive: false,
    date:
      ls?.endedAt ||
      ls?.ended_at ||
      ls?.updatedAt ||
      ls?.updated_at ||
      event?.endAt ||
      event?.end_at ||
      event?.startAt ||
      event?.start_at ||
      item.date,
    viewCount: extractViewCount(ls) ?? extractViewCount(event),
    streamedAt:
      ls?.endedAt ||
      ls?.ended_at ||
      ls?.updatedAt ||
      ls?.updated_at ||
      event?.endAt ||
      event?.end_at ||
      event?.startAt ||
      event?.start_at ||
      item.date,
    type: 'recent-live',
  };
}

function mapReplayToCard(source: any): BrowseSeeAllCardItem {
  const title = source?.title || source?.owner?.title || source?.event?.title || 'Replay';
  const recordingId =
    source?.id || source?.assetId || source?.asset_id || source?.recordingId || source?.muxAssetId;

  return {
    id: String(recordingId || title),
    eventId: source?.eventId || source?.event_id || source?.event?.id || source?.owner?.eventId,
    recordingId,
    muxAssetId: source?.muxAssetId || source?.mux_asset_id,
    streamRouteId:
      source?.liveStreamId || source?.live_stream_id || source?.streamId || source?.stream_id,
    title,
    artist: getArtistName(source),
    ownerImage: getOrganiserProfileImage(source),
    description:
      source?.description || source?.owner?.description || source?.event?.description || '',
    image: getImageFromSource(source),
    date:
      source?.createdAt ||
      source?.created_at ||
      source?.updatedAt ||
      source?.updated_at ||
      source?.event?.startAt,
    isLive: false,
    playbackId: extractPlaybackId(source),
    viewCount: extractViewCount(source),
    streamedAt:
      source?.createdAt ||
      source?.created_at ||
      source?.readyAt ||
      source?.ready_at ||
      source?.updatedAt ||
      source?.updated_at ||
      source?.event?.endAt ||
      source?.event?.startAt,
    type: 'replay',
  };
}

function mapVodToCard(source: any): BrowseSeeAllCardItem {
  const playbackId = extractPlaybackId(source);

  const image =
    getImageFromSource(source) ||
    source?.thumbnailUrl ||
    source?.thumbnail_url ||
    source?.coverImageUrl ||
    source?.cover_image_url ||
    source?.imageUrl ||
    source?.image_url ||
    source?.gallery?.[0]?.imageUrl ||
    source?.gallery?.[0]?.image_url ||
    (playbackId ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2` : '');

  const title =
    source?.title ||
    source?.name ||
    source?.video?.title ||
    source?.asset?.title ||
    'Untitled video';

  return {
    id: String(
      source?.id ||
        source?.videoId ||
        source?.video_id ||
        source?.muxAssetId ||
        source?.mux_asset_id ||
        title
    ),
    videoId:
      source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id,
    title,
    artist:
      getArtistName(source) ||
      source?.creative_names ||
      source?.creatorName ||
      source?.creator_name ||
      source?.owner?.creative_names ||
      'Murika Creator',
    creatorKey: getVodCreatorKey(source),
    description: source?.description || source?.summary || '',
    image: image || FALLBACK_IMAGE,
    date: source?.createdAt || source?.created_at || source?.updatedAt || source?.updated_at,
    viewCount: extractViewCount(source),
    playbackId,
    isFree: !isPaidVodVideo(source),
    type: 'vod',
  };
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

  return slugifyCreatorKey(getArtistName(source));
}

function getCreatorVideosHref(locale: string, creatorKey?: string) {
  if (!creatorKey) return '';

  return `/${locale}/browse/creators/${encodeURIComponent(creatorKey)}/videos`;
}

function mapArtistToCard(source: any): BrowseSeeAllCardItem {
  const profile =
    source?.organiserProfile ||
    source?.organizerProfile ||
    source?.profile ||
    source?.creativeProfile ||
    source;

  const fileImage =
    profile?.profile_image_file_id || profile?.profileImageFileId
      ? getStreamUrl(profile.profile_image_file_id || profile.profileImageFileId)
      : '';

  const image =
    fileImage ||
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatar_url ||
    profile?.avatarUrl ||
    source?.image ||
    FALLBACK_IMAGE;

  return {
    id: String(profile?.id || source?.id || profile?.username || profile?.stage_name || 'artist'),
    title:
      profile?.stage_name ||
      profile?.stageName ||
      profile?.official_name ||
      profile?.officialName ||
      profile?.full_name ||
      profile?.fullName ||
      source?.creative_names ||
      'Murika Artist',
    artist: profile?.headline || profile?.username || 'Featured creator',
    description: profile?.bio || profile?.short_bio || profile?.shortBio || '',
    image,
    type: 'artist',
  };
}

function getSectionKey(section: string): SectionKey {
  const normalized = section.toLowerCase();

  if (normalized === 'live') return 'live';
  if (normalized === 'upcoming') return 'upcoming';
  if (normalized === 'recent-live' || normalized === 'recent-live-streams') {
    return 'recent-live';
  }
  if (normalized === 'vod' || normalized === 'videos-on-demand') return 'vod';
  if (normalized === 'replays' || normalized === 'recent-replays') {
    return 'replays';
  }
  if (normalized === 'artists' || normalized === 'featured-artists') {
    return 'artists';
  }

  return 'live';
}

function dedupeItems(items: BrowseSeeAllCardItem[]) {
  const unique = new Map<string, BrowseSeeAllCardItem>();

  items.forEach(item => {
    if (!unique.has(item.id)) unique.set(item.id, item);
  });

  return Array.from(unique.values());
}

function getHeroActionHref(locale: string, item?: BrowseSeeAllCardItem | null) {
  if (!item) return '';

  if (item.type === 'vod' && item.videoId) {
    return `/${locale}/browse/videos/${item.videoId}`;
  }

  if (item.eventId) {
    return `/${locale}/browse/events/${item.eventId}`;
  }

  return '';
}

function getHeroBackgroundVideoUrl(item?: BrowseSeeAllCardItem | null) {
  if (!item) return '';
  if (item.type !== 'vod' || !item.playbackId) return '';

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

export default function BrowseSeeAllPageClient({ locale, section }: Props) {
  const sectionKey = getSectionKey(section);
  const config = SECTION_CONFIG[sectionKey];

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const pendingAfterLoginActionRef = useRef<(() => void) | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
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

  const requireAuthAction = useCallback((action: () => void) => {
    if (getAuthToken()) {
      action();
      return;
    }

    pendingAfterLoginActionRef.current = action;
    setIsLoginModalOpen(true);
  }, []);

  const handleLoginSuccess = useCallback(() => {
    setIsLoginModalOpen(false);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('murika:auth-changed'));
    }

    const pendingAction = pendingAfterLoginActionRef.current;
    pendingAfterLoginActionRef.current = null;

    if (pendingAction) {
      pendingAction();
    }
  }, []);

  const query = useInfiniteQuery({
    queryKey: ['browse-see-all', sectionKey, PAGE_SIZE],
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      const page = Number(pageParam) || 1;

      if (sectionKey === 'live') {
        return getLivestreams({
          page,
          limit: PAGE_SIZE,
          appStatus: 'live',
        });
      }

      if (sectionKey === 'upcoming') {
        return getLivestreams({
          page,
          limit: PAGE_SIZE,
          appStatus: 'scheduled',
        });
      }

      if (sectionKey === 'recent-live') {
        return getLivestreams({
          page,
          limit: PAGE_SIZE,
          appStatus: 'ended',
        });
      }

      if (sectionKey === 'vod') {
        return (listVodVideos as any)({
          page,
          limit: PAGE_SIZE,
        });
      }

      if (sectionKey === 'replays') {
        return (getRecordedAssets as any)({
          page,
          limit: PAGE_SIZE,
          status: 'ready',
        });
      }

      return (getFeaturedArtistLivestreams as any)({
        page,
        limit: PAGE_SIZE,
      });
    },
    getNextPageParam: (lastPage, allPages) =>
      resolveNextPageParam(lastPage, allPages, allPages.length),
    enabled:
      sectionKey === 'live' ||
      hasAuthToken ||
      !['live', 'upcoming', 'recent-live', 'replays'].includes(sectionKey),
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: retryBrowseQuery,
    refetchInterval: sectionKey === 'live' ? 30_000 : false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const rawList = useMemo(() => {
    return query.data?.pages.flatMap(page => normalizeArray(page)) || [];
  }, [query.data]);

  const items = useMemo(() => {
    if (sectionKey === 'live') {
      return dedupeItems(rawList.map((item: any) => mapLivestreamToCard(item)));
    }

    if (sectionKey === 'upcoming') {
      return dedupeItems(rawList.map((item: any) => mapUpcomingToCard(item)));
    }

    if (sectionKey === 'recent-live') {
      return dedupeItems(rawList.map((item: any) => mapRecentLiveToCard(item)));
    }

    if (sectionKey === 'vod') {
      return dedupeItems(rawList.map((item: any) => mapVodToCard(item)));
    }

    if (sectionKey === 'replays') {
      return dedupeItems(rawList.map((item: any) => mapReplayToCard(item)));
    }

    return dedupeItems(rawList.map((item: any) => mapArtistToCard(item)));
  }, [rawList, sectionKey]);

  const [heroItem, setHeroItem] = useState<BrowseSeeAllCardItem | null>(null);
  const [activeHeroIndex, setActiveHeroIndex] = useState(0);
  const [isHeroReminderSaved, setIsHeroReminderSaved] = useState(false);
  const isUpcomingSection = sectionKey === 'upcoming';
  const isVodSection = sectionKey === 'vod';
  const usesHeroCarousel = isUpcomingSection || isVodSection;
  const heroCarouselItems = useMemo(
    () => (usesHeroCarousel ? items.slice(0, 5) : []),
    [usesHeroCarousel, items]
  );
  const activeHeroIndexSafe = Math.min(activeHeroIndex, Math.max(0, heroCarouselItems.length - 1));
  const activeCarouselHeroItem = heroCarouselItems[activeHeroIndexSafe] || null;

  useEffect(() => {
    if (!items.length) {
      setHeroItem(null);
      return;
    }

    setHeroItem((current: any) => {
      if (current && items.some((item: any) => item.id === current.id)) {
        return current;
      }

      return items[0];
    });
  }, [items]);

  useEffect(() => {
    if (activeHeroIndex < heroCarouselItems.length) return;

    setActiveHeroIndex(Math.max(0, heroCarouselItems.length - 1));
  }, [activeHeroIndex, heroCarouselItems.length]);

  useEffect(() => {
    if (!usesHeroCarousel || heroCarouselItems.length <= 1) return;

    const interval = window.setInterval(() => {
      setActiveHeroIndex(current => (current + 1) % heroCarouselItems.length);
    }, HERO_SLIDE_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [usesHeroCarousel, heroCarouselItems.length]);

  useEffect(() => {
    const element = loadMoreRef.current;

    if (!element) return;
    if (!query.hasNextPage) return;
    if (query.isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      entries => {
        const firstEntry = entries[0];

        if (
          firstEntry?.isIntersecting &&
          query.hasNextPage &&
          !query.isFetchingNextPage &&
          !query.isFetching
        ) {
          void query.fetchNextPage();
        }
      },
      {
        root: null,
        rootMargin: '500px',
        threshold: 0,
      }
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, [query.hasNextPage, query.isFetching, query.isFetchingNextPage, query.fetchNextPage]);

  const displayHeroItem = usesHeroCarousel ? activeCarouselHeroItem : heroItem;
  const heroImage = displayHeroItem?.image || FALLBACK_IMAGE;
  const heroTitle = displayHeroItem?.title || config.title;
  const heroArtist = displayHeroItem?.artist || config.eyebrow;
  const heroDateLabel = formatHeroDate(displayHeroItem?.date);
  const heroActionHref = getHeroActionHref(locale, displayHeroItem);
  const heroCreatorHref =
    isVodSection && displayHeroItem ? getCreatorVideosHref(locale, displayHeroItem.creatorKey) : '';
  const heroDescription =
    displayHeroItem?.description ||
    (isVodSection ? 'Stream this video anytime on Murika.' : config.description);
  const heroBackgroundVideoUrl = isVodSection ? getHeroBackgroundVideoUrl(displayHeroItem) : '';

  useEffect(() => {
    setIsHeroReminderSaved(
      Boolean(displayHeroItem?.isNotifyMeEnabled) || isStreamReminderSaved(displayHeroItem?.id)
    );
  }, [displayHeroItem?.id, displayHeroItem?.isNotifyMeEnabled]);

  return (
    <main className="min-h-screen bg-[#05050b] text-white">
      <section className="relative min-h-screen overflow-hidden border-b border-white/5">
        <img
          src={heroImage}
          alt={displayHeroItem?.title || config.title}
          className="absolute inset-0 h-full w-full object-cover object-center md:object-[68%_center]"
        />

        {heroBackgroundVideoUrl && (
          <HeroBackgroundVideo src={heroBackgroundVideoUrl} poster={heroImage} />
        )}

        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_68%_42%,rgba(247,24,73,0.12),transparent_30%),linear-gradient(90deg,rgba(0,0,0,0.97)_0%,rgba(0,0,0,0.9)_22%,rgba(0,0,0,0.58)_46%,rgba(0,0,0,0.18)_76%,rgba(0,0,0,0.06)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black via-black/65 to-transparent" />

        <div className="absolute inset-0 z-10 flex items-center">
          <div className="w-full px-4 sm:px-6 md:px-8">
            <div className="mx-auto w-full max-w-7xl">
              <div className="max-w-4xl">
                <p className="text-xs font-black uppercase tracking-[0.22em] text-primary">
                  {config.eyebrow}
                </p>

                <h1
                  className="mt-4 max-w-4xl font-black uppercase leading-[0.92] tracking-wide text-white sm:text-5xl md:text-6xl lg:text-[4rem]"
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {heroTitle}
                </h1>

                <p className="mt-5 max-w-2xl text-sm font-semibold leading-6 text-white/72 md:text-base">
                  {heroDescription}
                </p>

                {displayHeroItem && (isUpcomingSection || isVodSection) && (
                  <div className="mt-6 flex flex-wrap items-center gap-4 text-sm font-black text-white/80">
                    <Link
                      href={heroCreatorHref || '#'}
                      aria-disabled={!heroCreatorHref}
                      className={`inline-flex items-center gap-2 rounded-full transition ${
                        heroCreatorHref
                          ? 'cursor-pointer hover:text-white'
                          : 'pointer-events-none cursor-default'
                      }`}
                    >
                      <span className="h-9 w-9 overflow-hidden rounded-full border border-white/20 bg-white/10">
                        <img
                          src={displayHeroItem.ownerImage || FALLBACK_IMAGE}
                          alt={heroArtist}
                          className="h-full w-full object-cover"
                        />
                      </span>
                      {heroArtist}
                    </Link>

                    {heroDateLabel && (
                      <span className="inline-flex items-center gap-2 text-white/70">
                        <CalendarDays className="h-4 w-4 text-primary" />
                        {heroDateLabel}
                      </span>
                    )}
                  </div>
                )}

                {isUpcomingSection && displayHeroItem && (
                  <StreamNotifyButton
                    variant="hero"
                    target={{
                      id: displayHeroItem.id,
                      streamId: displayHeroItem.streamRouteId,
                      title: displayHeroItem.title,
                      startAt: displayHeroItem.date || null,
                      image: displayHeroItem.image || FALLBACK_IMAGE,
                      interestedCount: displayHeroItem.interestedCount,
                      isNotifyMeEnabled: displayHeroItem.isNotifyMeEnabled,
                    }}
                    initialSaved={isHeroReminderSaved}
                    onSavedChange={setIsHeroReminderSaved}
                    onRequireAuthAction={requireAuthAction}
                    iconClassName="mr-2 h-4 w-4"
                    className={`mt-8 inline-flex h-14 items-center justify-center rounded-full px-8 text-base font-black shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition ${
                      isHeroReminderSaved
                        ? 'cursor-default bg-[#aee50b] text-black'
                        : 'cursor-pointer bg-white text-black hover:bg-white/90'
                    } disabled:opacity-95`}
                  />
                )}

                {sectionKey === 'vod' && displayHeroItem && heroActionHref && (
                  <Link
                    href={heroActionHref}
                    className="mt-8 inline-flex h-14 cursor-pointer items-center justify-center gap-3 rounded-full bg-white px-8 text-base font-black uppercase tracking-wide text-black shadow-[0_18px_40px_rgba(0,0,0,0.35)] transition hover:bg-white/90"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    Watch now
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>

        {usesHeroCarousel && heroCarouselItems.length > 0 && (
          <div className="absolute bottom-8 left-0 right-0 z-20 px-4 sm:px-6 md:px-8">
            <div className="mx-auto w-full max-w-7xl">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.24em] text-white/78">
                {isVodSection ? 'Videos on Demand' : 'Coming soon'}
              </p>

              <div className="flex max-w-4xl items-end gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {heroCarouselItems.map((item, index) => {
                  const isActive = index === activeHeroIndexSafe;
                  const thumb = item.image || FALLBACK_IMAGE;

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

                        {item.type === 'vod' && (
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

      <div className="px-4 py-10 sm:px-6 md:px-8 md:py-14">
        <section className="mx-auto max-w-7xl">
          {query.isLoading ? (
            <div className="flex min-h-[320px] items-center justify-center">
              <Loader2 className="h-10 w-10 animate-spin text-primary" />
            </div>
          ) : query.isError ? (
            <div className="rounded-[2rem] border border-primary/20 bg-primary/10 p-8 text-center">
              {/* <Sparkles className="mx-auto h-10 w-10 text-primary" /> */}

              <h2 className="mt-4 text-2xl font-black uppercase text-white">Failed to load</h2>

              <p className="mt-2 text-sm font-semibold text-white/50">
                Please try refreshing the page.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-12 text-center">
              {/* <Sparkles className="mx-auto h-10 w-10 text-white/30" /> */}

              <h2 className="mt-4 text-2xl font-black uppercase text-white">Nothing here yet</h2>

              <p className="mt-2 text-sm font-semibold text-white/45">
                New items from the API will appear here automatically.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
                {items.map((item: BrowseSeeAllCardItem) =>
                  sectionKey === 'upcoming' ? (
                    <LiveSoonEventCard
                      key={`${sectionKey}-${item.id}`}
                      item={item}
                      locale={locale}
                      onPreviewItem={setHeroItem}
                      onRequireAuthAction={requireAuthAction}
                    />
                  ) : (
                    <BrowseSeeAllCard
                      key={`${sectionKey}-${item.id}`}
                      item={item}
                      locale={locale}
                      onPreviewItem={setHeroItem}
                    />
                  )
                )}
              </div>

              <div ref={loadMoreRef} className="h-12 w-full" />

              {query.isFetchingNextPage && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </div>
              )}
            </>
          )}
        </section>
      </div>
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </main>
  );
}
