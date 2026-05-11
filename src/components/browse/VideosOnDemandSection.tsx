"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Play,
  Sparkles,
} from "lucide-react";

import { listVodVideos } from "@/services/vod";
import { getStreamUrl } from "@/utils/fileStreaming";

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
};

const RAIL_ARROW_HOVER_EVENT = "murika:rail-arrow-hover";

function notifyRailArrowHover() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(RAIL_ARROW_HOVER_EVENT));
  }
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
    JSON.stringify(source),
  );
}

function getNextVodPageParam(
  lastPage: any,
  allPages: any[],
  currentPageFallback: number,
  pageSize: number,
) {
  const list = normalizeArray(lastPage);
  const meta = getPaginationMeta(lastPage);

  const currentPage =
    readNumber(
      meta?.currentPage,
      meta?.current_page,
      meta?.page,
      lastPage?.page,
      lastPage?.data?.page,
    ) || currentPageFallback;

  const totalPages = readNumber(
    meta?.totalPages,
    meta?.total_pages,
    meta?.pages,
    meta?.lastPage,
    meta?.last_page,
    lastPage?.totalPages,
    lastPage?.data?.totalPages,
  );

  const totalItems = readNumber(
    meta?.total,
    meta?.totalItems,
    meta?.total_items,
    meta?.count,
    lastPage?.total,
    lastPage?.data?.total,
  );

  const limit =
    readNumber(
      meta?.limit,
      meta?.pageSize,
      meta?.page_size,
      lastPage?.limit,
      lastPage?.data?.limit,
    ) || pageSize;

  const hasNext =
    meta?.hasNextPage ??
    meta?.has_next_page ??
    meta?.hasNext ??
    meta?.has_next ??
    lastPage?.hasNextPage ??
    lastPage?.data?.hasNextPage;

  if (typeof hasNext === "boolean") {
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
      .flatMap((page) => normalizeArray(page))
      .map((item) => getStableVodId(item)),
  );

  const lastIds = list.map((item: any) => getStableVodId(item));
  const samePageReturned =
    lastIds.length > 0 && lastIds.every((id: string) => previousIds.has(id));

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

  const publicPlayback = playbackIds.find(
    (item: any) => item?.policy === "public",
  );

  const signedPlayback = playbackIds.find(
    (item: any) => item?.policy === "signed",
  );

  return (
    publicPlayback?.id ||
    signedPlayback?.id ||
    playbackIds?.[0]?.id ||
    undefined
  );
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

  const streamedImage = fileId ? getStreamUrl(fileId) : "";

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

  return "/images/auth/122879.jpg.jpeg";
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

  if (Array.isArray(name)) return name.filter(Boolean).join(", ");
  if (typeof name === "string" && name.trim()) return name;

  return "Murika Creator";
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
    "Untitled video";

  return {
    id: String(
      source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id ||
      title,
    ),
    videoId:
      source?.id ||
      source?.videoId ||
      source?.video_id ||
      source?.muxAssetId ||
      source?.mux_asset_id,
    title,
    artist: getArtistName(source),
    description: source?.description || source?.summary || "",
    image: getImageFromSource(source),
    date:
      source?.createdAt ||
      source?.created_at ||
      source?.updatedAt ||
      source?.updated_at,
    viewCount: extractViewCount(source),
    playbackId,
  };
}

function formatViewCount(count?: number) {
  if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
    return "Watch now";
  }

  return `${new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count)} views`;
}

function RailArrow({
  direction,
  isScrollable,
  canScroll,
  isAnimating,
  onClick,
}: {
  direction: "left" | "right";
  isScrollable: boolean;
  canScroll: boolean;
  isAnimating: boolean;
  onClick: () => void;
}) {
  const Icon = direction === "left" ? ChevronLeft : ChevronRight;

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
      className={`absolute top-[103px] z-[100000] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur transition-all duration-300 group-hover/row:opacity-100 md:top-[121px] md:inline-flex ${direction === "left"
          ? "left-[var(--page-gutter)]"
          : "right-[var(--page-gutter)]"
        } ${canScroll
          ? "hover:scale-105 hover:border-brand-red/60 hover:bg-brand-red/45"
          : "cursor-not-allowed group-hover/row:opacity-35"
        }`}
    >
      <Icon className="h-5 w-5" />
    </button>
  );
}

function RailShadow({ side, show }: { side: "left" | "right"; show: boolean }) {
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 ${side === "left"
          ? "left-0 bg-[linear-gradient(to_right,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)]"
          : "right-0 bg-[linear-gradient(to_left,rgba(5,5,11,0.95)_0%,rgba(5,5,11,0.6)_40%,transparent_100%)]"
        } z-20 hidden w-[calc(var(--page-gutter)+4rem)] transition-opacity duration-300 sm:block ${show ? "opacity-100" : "opacity-0"
        }`}
    />
  );
}

function useHorizontalRail(scrollAmount = 620, resetKey?: string | number) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef({
    isPointerDown: false,
    startX: 0,
    startScrollLeft: 0,
    hasDragged: false,
  });
  const interactionTimerRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  const [isScrollable, setIsScrollable] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const updateScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);

    setIsScrollable(maxScrollLeft > 8);
    setCanScrollLeft(rail.scrollLeft > 8);
    setCanScrollRight(rail.scrollLeft < maxScrollLeft - 8);
  }, []);

  const endRailInteractionSoon = useCallback((delay = 220) => {
    if (interactionTimerRef.current) {
      window.clearTimeout(interactionTimerRef.current);
    }

    interactionTimerRef.current = window.setTimeout(() => {
      if (typeof window !== "undefined") {
        (window as any).__murikaRailInteracting = false;
        window.dispatchEvent(
          new CustomEvent("murika:rail-interacting", {
            detail: { active: false },
          }),
        );
      }
    }, delay);
  }, []);

  const setRailInteracting = useCallback((active: boolean) => {
    if (typeof window === "undefined") return;

    (window as any).__murikaRailInteracting = active;
    window.dispatchEvent(
      new CustomEvent("murika:rail-interacting", {
        detail: { active },
      }),
    );
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    rail.scrollLeft = 0;

    const update = () => updateScrollState();

    const rafOne = window.requestAnimationFrame(update);
    const rafTwo = window.requestAnimationFrame(() =>
      window.requestAnimationFrame(update),
    );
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

    rail.addEventListener("scroll", handleNativeScroll, { passive: true });
    window.addEventListener("resize", update);

    let resizeObserver: ResizeObserver | null = null;

    if (typeof ResizeObserver !== "undefined") {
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

      rail.removeEventListener("scroll", handleNativeScroll);
      window.removeEventListener("resize", update);
      resizeObserver?.disconnect();
    };
  }, [resetKey, updateScrollState, setRailInteracting, endRailInteractionSoon]);

  const scroll = useCallback(
    (direction: "left" | "right") => {
      const rail = railRef.current;
      if (!rail || isAnimating) return;

      notifyRailArrowHover();
      setRailInteracting(true);
      setIsAnimating(true);

      const distance = Math.max(
        scrollAmount,
        Math.floor(rail.clientWidth * 0.72),
      );

      rail.scrollBy({
        left: direction === "right" ? distance : -distance,
        behavior: "smooth",
      });

      window.setTimeout(updateScrollState, 80);
      window.setTimeout(updateScrollState, 260);
      window.setTimeout(() => {
        updateScrollState();
        setIsAnimating(false);
        endRailInteractionSoon(120);
      }, 520);
    },
    [
      scrollAmount,
      isAnimating,
      updateScrollState,
      setRailInteracting,
      endRailInteractionSoon,
    ],
  );

  const handleWheel = useCallback(
    (event: ReactWheelEvent<HTMLDivElement>) => {
      const rail = railRef.current;
      if (!rail) return;

      const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);
      if (maxScrollLeft <= 8) return;

      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.deltaY;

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
    },
    [setRailInteracting, endRailInteractionSoon],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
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
    },
    [setRailInteracting],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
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
    },
    [],
  );

  const stopDragging = useCallback(
    (event?: ReactPointerEvent<HTMLDivElement>) => {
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
    },
    [endRailInteractionSoon],
  );

  const handleClickCapture = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (!dragStateRef.current.hasDragged) return;

      event.preventDefault();
      event.stopPropagation();
    },
    [],
  );

  return {
    railRef,
    isScrollable,
    canScrollLeft,
    canScrollRight,
    isAnimating,
    isDragging,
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

export default function VideosOnDemandSection({
  locale,
  seeAllHref,
  title = "Videos on Demand",
  subtitle = "See all",
  limit = 10,
}: Props) {
  const pageSize = Math.max(1, limit || 10);

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ["vod-videos", "browse", pageSize],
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
      .flatMap((page) => normalizeArray(page))
      .map((item: any) => mapVodToCard(item))
      .filter((item: VodCard) => Boolean(item.id && item.title))
      .forEach((item: VodCard) => {
        if (!unique.has(item.id)) unique.set(item.id, item);
      });

    return Array.from(unique.values());
  }, [data]);

  const {
    railRef,
    isScrollable,
    canScrollLeft,
    canScrollRight,
    isAnimating,
    isDragging,
    scroll,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handlePointerCancel,
    handlePointerLeave,
    handleClickCapture,
    updateScrollState,
  } = useHorizontalRail(620, `${items.length}-${hasNextPage ? "more" : "done"}`);

  const maybeLoadMore = useCallback(() => {
    const rail = railRef.current;

    if (!rail || !hasNextPage || isFetchingNextPage) return;

    const remainingScroll =
      rail.scrollWidth - rail.scrollLeft - rail.clientWidth;

    if (remainingScroll <= 520) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, railRef]);

  const handleRailScroll = useCallback(() => {
    updateScrollState();
    maybeLoadMore();
  }, [maybeLoadMore, updateScrollState]);

  const handleArrowScroll = useCallback(
    (direction: "left" | "right") => {
      scroll(direction);

      if (direction === "right") {
        window.setTimeout(maybeLoadMore, 640);
      }
    },
    [maybeLoadMore, scroll],
  );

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
    <section className="group/rail relative mb-10">
      <div className="mb-6 w-full px-[var(--page-gutter)] pt-6 lg:mb-8">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold uppercase tracking-wider text-primary sm:text-3xl md:text-4xl">
            {title}
          </h2>

          <Link
            href={seeAllHref}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:px-5 md:py-3"
          >
            {subtitle}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="group/row relative w-full">
        <RailArrow
          direction="left"
          isScrollable={isScrollable}
          canScroll={canScrollLeft}
          isAnimating={isAnimating}
          onClick={() => handleArrowScroll("left")}
        />

        <RailArrow
          direction="right"
          isScrollable={isScrollable}
          canScroll={canScrollRight || Boolean(hasNextPage)}
          isAnimating={isAnimating}
          onClick={() => handleArrowScroll("right")}
        />

        <RailShadow side="left" show={isScrollable && canScrollLeft} />
        <RailShadow
          side="right"
          show={isScrollable && (canScrollRight || Boolean(hasNextPage))}
        />

        {isError ? (
          <div className="px-[var(--page-gutter)]">
            <div className="flex min-h-[180px] flex-col items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 p-6 text-center">
              <Sparkles className="h-8 w-8 text-primary" />

              <p className="mt-3 text-sm font-bold text-white">
                Failed to load videos.
              </p>

              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-black text-black"
              >
                Retry
              </button>
            </div>
          </div>
        ) : items.length === 0 && !isLoading ? (
          <div className="px-[var(--page-gutter)]">
            <div className="flex min-h-[180px] items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center">
              <p className="text-sm font-semibold text-white/55">
                No videos on demand are available yet.
              </p>
            </div>
          </div>
        ) : (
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
            className={`scrollbar-hide flex gap-4 overflow-x-auto overflow-y-visible pt-2 md:gap-6 lg:pb-16 [overscroll-behavior-x:contain] [scroll-behavior:auto] [touch-action:pan-x] ${isDragging ? "cursor-grabbing select-none" : "cursor-grab"
              }`}
            style={{
              paddingLeft: "var(--page-gutter)",
              paddingRight: "var(--page-gutter)",
              scrollPaddingLeft: "var(--page-gutter)",
              scrollPaddingRight: "var(--page-gutter)",
              WebkitOverflowScrolling: "touch",
            }}
          >
            {isLoading
              ? renderSkeletons()
              : items.map((item) => {
                const href = `/${locale}/browse/videos/${item.videoId || item.id
                  }`;

                return (
                  <Link
                    key={item.id}
                    href={href}
                    className="group block w-64 shrink-0 overflow-visible md:w-[302px]"
                  >
                    <div className="relative h-[190px] overflow-hidden rounded-xl border border-white/10 bg-[#111] transition-shadow duration-300 group-hover:shadow-[0_20px_45px_rgba(0,0,0,0.75)] md:h-[226px]">
                      <img
                        src={item.image || "/images/auth/122879.jpg.jpeg"}
                        alt={item.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />

                      <span className="absolute left-2.5 top-2.5 rounded-full border border-white/20 bg-black/55 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white backdrop-blur-md">
                        VOD
                      </span>

                      <span className="absolute bottom-3 left-3 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-black shadow-lg transition group-hover:scale-110">
                        <Play className="h-4 w-4 fill-current" />
                      </span>
                    </div>

                    <div className="mt-4 min-h-[52px] px-0.5">
                      <p className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg">
                        {item.title}
                      </p>

                      <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                        {item.artist}
                      </p>

                      <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                        {formatViewCount(item.viewCount)}
                      </p>
                    </div>
                  </Link>
                );
              })}

            {isFetchingNextPage && (
              <div className="flex h-[190px] w-64 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] md:h-[226px] md:w-[302px]">
                <Loader2 className="h-7 w-7 animate-spin text-primary" />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}