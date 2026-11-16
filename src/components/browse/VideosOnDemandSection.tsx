'use client';

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type DependencyList,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Copy,
  Flag,
  ListPlus,
  Loader2,
  Mail,
  MessageCircle,
  MoreVertical,
  Play,
  Plus,
  Share2,
  ThumbsUp,
  X,
} from 'lucide-react';

import { listVodVideos } from '@/services/vod';
import { getStreamUrl } from '@/utils/fileStreaming';

type Props = {
  locale: string;
  seeAllHref: string;
  title?: string;
  subtitle?: string;
  limit?: number;
};

type VodCard = {
  id: string;
  videoId?: string;
  title: string;
  artist: string;
  description?: string;
  image: string;
  date?: string;
  playbackId?: string;
  viewCount?: number;
  isFree?: boolean;
  quality?: string;
};

type HoverPosition = {
  top: number;
  left: number;
  width: number;
};

const RAIL_ARROW_HOVER_EVENT = 'murika:rail-arrow-hover';
const HOVER_WIDTH = 350;
const HOVER_IMAGE_HEIGHT = 250;

function notifyRailArrowHover() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(RAIL_ARROW_HOVER_EVENT));
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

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

function getStableVodId(source: any) {
  return String(
    source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      source?.title ||
      JSON.stringify(source)
  );
}

function getNextVodPageParam(
  lastPage: any,
  allPages: any[],
  currentPageFallback: number,
  pageSize: number
) {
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
    ) || pageSize;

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
      .map(item => getStableVodId(item))
  );

  const lastIds = list.map((item: any) => getStableVodId(item));
  const samePageReturned = lastIds.length > 0 && lastIds.every((id: string) => previousIds.has(id));

  if (samePageReturned) return undefined;
  if (list.length !== limit) return undefined;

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

  return '/images/auth/122879.jpg.jpeg';
}

function getArtistName(source: any) {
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

function mapVodToCard(source: any): VodCard {
  const playbackId = extractPlaybackId(source);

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
    artist: getArtistName(source),
    description: source?.description || source?.summary || '',
    image: getImageFromSource(source),
    date: source?.createdAt || source?.created_at || source?.updatedAt || source?.updated_at,
    viewCount: extractViewCount(source),
    playbackId,
    isFree: source?.isFree ?? source?.is_free ?? true,
    quality: source?.quality || source?.resolution || 'HD',
  };
}

function formatViewCount(count?: number) {
  if (typeof count !== 'number' || !Number.isFinite(count) || count <= 0) {
    return 'Watch now';
  }

  return `${new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count)} views`;
}

function getVideoHref(locale: string, item: VodCard) {
  return `/${locale}/browse/videos/${item.videoId || item.id}`;
}

function getVideoPoster(item: VodCard) {
  if (item.image) return item.image;

  if (item.playbackId) {
    return `https://image.mux.com/${item.playbackId}/thumbnail.jpg?time=2`;
  }

  return '/images/auth/122879.jpg.jpeg';
}

function getVideoPreviewUrl(item: VodCard) {
  if (!item.playbackId) return '';
  return `https://stream.mux.com/${item.playbackId}.m3u8`;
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

    if (isInteractingRef.current === active) return;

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
      if (scrollRafRef.current) return;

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

    if ((delta < 0 && isAtStart) || (delta > 0 && isAtEnd)) return;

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
      // ignore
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
        // ignore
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
    updateScrollState,
  };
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
          ? 'left-0 bg-[linear-gradient(to_right,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)]'
          : 'right-0 bg-[linear-gradient(to_left,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)]'
      } z-20 hidden w-[calc(var(--page-gutter)+4rem)] transition-opacity duration-300 sm:block ${
        show ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}

function ShareDialog({
  item,
  locale,
  isOpen,
  onClose,
}: {
  item: VodCard;
  locale: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window === 'undefined' ? '' : `${window.location.origin}${getVideoHref(locale, item)}`;
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(item.title || 'Murika');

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

function VodOverflowMenu({ item, locale }: { item: VodCard; locale: string }) {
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
      onClick: () => saveCardIdToList('murikaQueuedVideos', item.id),
    },
    {
      label: 'Save to Watch later',
      icon: Bookmark,
      onClick: () => saveCardIdToList('murikaWatchLaterVideos', item.id),
    },
    {
      label: 'Share',
      icon: Share2,
      onClick: () => setIsShareOpen(true),
    },
    {
      label: 'Report',
      icon: Flag,
      onClick: () => saveCardIdToList('murikaReportedVideos', item.id),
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
        <ShareDialog
          item={item}
          locale={locale}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}

function VodRailCard({ item, locale }: { item: VodCard; locale: string }) {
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
  const [isInMyShows, setIsInMyShows] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  const href = getVideoHref(locale, item);
  const poster = getVideoPoster(item);
  const previewUrl = getVideoPreviewUrl(item);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const rawMyShows = localStorage.getItem('murikaMyShows');
      const parsedMyShows = rawMyShows ? JSON.parse(rawMyShows) : [];
      setIsInMyShows(Array.isArray(parsedMyShows) && parsedMyShows.includes(item.id));

      const rawLikedShows = localStorage.getItem('murikaLikedShows');
      const parsedLikedShows = rawLikedShows ? JSON.parse(rawLikedShows) : [];
      setIsLiked(Array.isArray(parsedLikedShows) && parsedLikedShows.includes(item.id));
    } catch {
      setIsInMyShows(false);
      setIsLiked(false);
    }
  }, [item.id]);

  const toggleStoredSet = (storageKey: string, itemId: string) => {
    if (typeof window === 'undefined') return false;

    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      const next = new Set<string>(Array.isArray(parsed) ? parsed : []);

      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }

      localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));

      return next.has(itemId);
    } catch {
      return false;
    }
  };

  const isInteractiveTarget = (target: EventTarget | null) => {
    const element = target as HTMLElement | null;

    return Boolean(
      element?.closest("button,a,input,textarea,select,[data-ignore-card-click='true']")
    );
  };

  const navigateOnce = (targetHref: string) => {
    if (!targetHref) return;
    if (navigationLockRef.current) return;

    navigationLockRef.current = true;
    closePreviewNow();

    window.location.href = targetHref;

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

    navigateOnce(href);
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
          onMouseDown={event => handleCardMouseDown(event, href)}
          onClick={event => handleCardClick(event, href)}
          onKeyDown={event => {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            event.stopPropagation();

            navigateOnce(href);
          }}
        >
          <img src={poster} alt={item.title} className="h-full w-full object-cover" />

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
            VOD
          </span>

          <span className="absolute bottom-3 left-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-110">
            <Play className="h-4 w-4 fill-current" />
          </span>
        </div>

        <div className="mt-4 flex min-h-[52px] items-start gap-2 px-0.5">
          <div
            role="button"
            tabIndex={0}
            className="min-w-0 flex-1 cursor-pointer rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/60"
            onMouseDown={event => handleCardMouseDown(event, href)}
            onClick={event => handleCardClick(event, href)}
            onKeyDown={event => {
              if (event.key !== 'Enter' && event.key !== ' ') return;

              event.preventDefault();
              event.stopPropagation();

              navigateOnce(href);
            }}
          >
            <p
              className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg"
              style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
            >
              {item.title}
            </p>

            <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
              {item.artist}
            </p>

            <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
              {formatViewCount(item.viewCount)}
            </p>
          </div>

          <VodOverflowMenu item={item} locale={locale} />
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
              onMouseDown={event => handleCardMouseDown(event, href)}
              onClick={event => handleCardClick(event, href)}
              onKeyDown={event => {
                if (event.key !== 'Enter' && event.key !== ' ') return;

                event.preventDefault();
                event.stopPropagation();

                navigateOnce(href);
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
                  <span className="inline-flex rounded-xl bg-[#ff1f5a] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff1f5a]/25">
                    VOD
                  </span>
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
                        navigateOnce(href);
                      }}
                      className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-black transition hover:scale-110"
                      aria-label="Play video"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>

                    <button
                      type="button"
                      data-ignore-card-click="true"
                      onClick={event => {
                        event.preventDefault();
                        event.stopPropagation();

                        const next = toggleStoredSet('murikaMyShows', item.id);
                        setIsInMyShows(next);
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

                        const next = toggleStoredSet('murikaLikedShows', item.id);
                        setIsLiked(next);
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
                      navigateOnce(href);
                    }}
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white/35 bg-black/35 text-white transition hover:border-white hover:bg-white/10"
                    aria-label="More details"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-black text-white/75">
                  <span className="rounded-md border border-white/35 px-2.5 py-1 uppercase">
                    VOD
                  </span>

                  {item.quality ? (
                    <span className="rounded-md border border-white/25 px-2.5 py-1 text-xs uppercase">
                      {item.quality}
                    </span>
                  ) : null}

                  <span>{item.isFree ? 'Free' : 'Premium'}</span>
                  <span>{formatViewCount(item.viewCount)}</span>
                </div>

                <h3
                  className="mt-4 line-clamp-1 font-black uppercase text-primary"
                  style={{ fontFamily: 'Glancyr, Impact, sans-serif', fontSize:'20px' }}
                >
                  {item.title}
                </h3>

                <p className="mt-3 line-clamp-2 text-base font-medium leading-7 text-white/65">
                  {item.artist || 'Murika Creator'}
                </p>

                <p className="mt-4 line-clamp-2 text-sm font-semibold leading-6 text-white/80">
                  {item.description || 'Watch this video on demand.'}
                </p>
              </div>
            </div>,
            document.body
          )
        : null}
    </>
  );
}

function InlineVodRail({
  title,
  ctaLabel,
  ctaHref,
  children,
  scrollAmount = 620,
  resetKey,
  hasMore = false,
  isLoadingMore = false,
  onReachEnd,
}: {
  title: string;
  ctaLabel?: string;
  ctaHref?: string;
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

          {ctaLabel && ctaHref ? (
            <Link
              href={ctaHref}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:px-5 md:py-3"
            >
              {ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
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
          canScroll={canScrollRight || hasMore}
          isAnimating={isAnimating}
          onClick={() => handleArrowScroll('right')}
        />

        <RailShadow side="left" show={isScrollable && canScrollLeft} />
        <RailShadow side="right" show={isScrollable && (canScrollRight || hasMore)} />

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

export default function VideosOnDemandSection({
  locale,
  seeAllHref,
  title = 'Videos on Demand',
  subtitle = 'View all',
  limit = 10,
}: Props) {
  const pageSize = Math.max(1, limit || 10);

  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ['vod-videos', 'browse', pageSize],
      initialPageParam: 1,
      queryFn: ({ pageParam }) => {
        const page = Number(pageParam) || 1;

        return (listVodVideos as any)({
          page,
          limit: pageSize,
        });
      },
      getNextPageParam: (lastPage, allPages) =>
        getNextVodPageParam(lastPage, allPages, allPages.length, pageSize),
      staleTime: 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    });

  const items = useMemo(() => {
    const unique = new Map<string, VodCard>();

    data?.pages
      .flatMap(page => normalizeArray(page))
      .map((item: any) => mapVodToCard(item))
      .filter((item: VodCard) => Boolean(item.id && item.title))
      .forEach((item: VodCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values());
  }, [data]);

  const renderSkeletons = () => (
    <>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-[242px] w-64 shrink-0 animate-pulse rounded-xl bg-white/5 md:h-[282px] md:w-[302px]"
        />
      ))}
    </>
  );

  return (
    <InlineVodRail
      title={title}
      ctaLabel={subtitle}
      ctaHref={seeAllHref}
      resetKey={`${items.length}-${hasNextPage ? 'more' : 'done'}`}
      hasMore={Boolean(hasNextPage)}
      isLoadingMore={isFetchingNextPage}
      onReachEnd={() => {
        if (hasNextPage && !isFetchingNextPage) {
          void fetchNextPage();
        }
      }}
    >
      {isLoading ? (
        renderSkeletons()
      ) : isError ? (
        <div className="w-[calc(100vw-var(--page-gutter)*2)] max-w-3xl shrink-0 rounded-2xl border border-primary/20 bg-primary/[0.08] p-5">
          <p className="text-base font-semibold text-white">
            Videos are unavailable
          </p>

          <p className="mt-1.5 text-sm text-white/65">
            We could not refresh videos on demand right now.
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-black"
          >
            Try again
          </button>
        </div>
      ) : items.length > 0 ? (
        <>
          {items.map(item => (
            <VodRailCard key={item.id} item={item} locale={locale} />
          ))}

          {isFetchingNextPage && (
            <div className="flex h-[190px] w-64 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] md:h-[226px] md:w-[302px]">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            </div>
          )}
        </>
      ) : (
        <div className="flex w-[calc(100vw-var(--page-gutter)*2)] max-w-3xl shrink-0 flex-col gap-4 rounded-2xl border border-white/10 bg-[linear-gradient(135deg,rgba(255,255,255,0.06),rgba(255,255,255,0.025))] p-4 sm:flex-row sm:items-center sm:p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.06] text-white/75">
            <Play className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-white">No videos yet</p>
            <p className="mt-1.5 text-sm leading-5 text-white/65">
              Replays will appear here after creators publish them.
            </p>
          </div>
          <Link
            href={seeAllHref}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-white transition hover:bg-white/[0.09]"
          >
            View library <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </InlineVodRail>
  );
}
