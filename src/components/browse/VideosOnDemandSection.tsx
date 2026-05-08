"use client";

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import VodVideoCard from "@/components/browse/VodVideoCard";
import { listVodVideos, type VodVideo } from "@/services/vod";

type Props = {
  locale: string;
  title?: string;
  subtitle?: string;
  limit?: number;
  seeAllHref?: string;
};

const RAIL_ARROW_HOVER_EVENT = "murika:rail-arrow-hover";

function notifyRailArrowHover() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(RAIL_ARROW_HOVER_EVENT));
  }
}

function normalizeVodResponse(response: any): VodVideo[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  return [];
}

export default function VideosOnDemandSection({
  locale,
  title = "Videos on Demand",
  subtitle,
  limit = 14,
  seeAllHref,
}: Props) {
  const queryClient = useQueryClient();
  const railRef = useRef<HTMLDivElement | null>(null);
  const interactionTimerRef = useRef<number | null>(null);
  const scrollRafRef = useRef<number | null>(null);
  const isInteractingRef = useRef(false);
  const dragStateRef = useRef({
    isPointerDown: false,
    startX: 0,
    startScrollLeft: 0,
    hasDragged: false,
  });

  const [savedVideos, setSavedVideos] = useState<Set<string>>(new Set());
  const [isScrollable, setIsScrollable] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["vodVideos", "browse", limit],
    queryFn: () => listVodVideos(),
    staleTime: 1000 * 60 * 5,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const videos = normalizeVodResponse(data);
  const visibleVideos = videos.slice(0, limit);

  const setRailInteracting = (active: boolean) => {
    if (interactionTimerRef.current) {
      window.clearTimeout(interactionTimerRef.current);
      interactionTimerRef.current = null;
    }

    if (isInteractingRef.current === active) return;

    isInteractingRef.current = active;

    if (typeof window !== "undefined") {
      (window as any).__murikaRailInteracting = active;
      window.dispatchEvent(
        new CustomEvent("murika:rail-interacting", {
          detail: { active },
        }),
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

  const updateScrollState = () => {
    const rail = railRef.current;
    if (!rail) return;

    const maxScrollLeft = Math.max(0, rail.scrollWidth - rail.clientWidth);

    setIsScrollable(maxScrollLeft > 8);
    setCanScrollLeft(rail.scrollLeft > 8);
    setCanScrollRight(rail.scrollLeft < maxScrollLeft - 8);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncSavedVideos = () => {
      try {
        const raw = localStorage.getItem("murikaSavedVodVideos");
        const parsed = raw ? JSON.parse(raw) : [];
        setSavedVideos(new Set(Array.isArray(parsed) ? parsed : []));
      } catch {
        setSavedVideos(new Set());
      }
    };

    syncSavedVideos();

    window.addEventListener("storage", syncSavedVideos);
    window.addEventListener(
      "murika:vod-saved-updated",
      syncSavedVideos as EventListener,
    );

    return () => {
      window.removeEventListener("storage", syncSavedVideos);
      window.removeEventListener(
        "murika:vod-saved-updated",
        syncSavedVideos as EventListener,
      );
    };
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
      Array.from(rail.children).forEach((child) => resizeObserver?.observe(child));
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
  }, [visibleVideos.length]);

  const scrollRail = (direction: "left" | "right") => {
    const rail = railRef.current;
    if (!rail || isAnimating) return;

    notifyRailArrowHover();
    setRailInteracting(true);
    setIsAnimating(true);

    const distance = Math.max(620, Math.floor(rail.clientWidth * 0.72));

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
  };

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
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

    if ((delta < 0 && isAtStart) || (delta > 0 && isAtEnd)) return;

    event.preventDefault();
    notifyRailArrowHover();
    setRailInteracting(true);

    rail.scrollLeft += delta * 1.08;
    updateScrollState();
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
    } catch { }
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
    updateScrollState();
  };

  const stopDragging = (event?: ReactPointerEvent<HTMLDivElement>) => {
    const rail = railRef.current;

    if (rail && event) {
      try {
        rail.releasePointerCapture(event.pointerId);
      } catch { }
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

  const toggleSave = (videoId: string) => {
    setSavedVideos((prev) => {
      const next = new Set(prev);

      if (next.has(videoId)) next.delete(videoId);
      else next.add(videoId);

      if (typeof window !== "undefined") {
        localStorage.setItem(
          "murikaSavedVodVideos",
          JSON.stringify(Array.from(next)),
        );
        window.dispatchEvent(new Event("murika:vod-saved-updated"));
      }

      return next;
    });
  };

  const ArrowButton = ({
    direction,
    canScroll,
  }: {
    direction: "left" | "right";
    canScroll: boolean;
  }) => {
    const Icon = direction === "left" ? ChevronLeft : ChevronRight;

    if (!isScrollable) return null;

    return (
      <button
        type="button"
        onMouseEnter={notifyRailArrowHover}
        onFocus={notifyRailArrowHover}
        onClick={() => scrollRail(direction)}
        aria-label={`Scroll videos ${direction}`}
        disabled={!canScroll || isAnimating}
        className={`hidden h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur transition-all duration-300 group-hover/rail:opacity-100 md:inline-flex ${canScroll
          ? "hover:scale-105 hover:border-brand-red/60 hover:bg-brand-red/45"
          : "cursor-not-allowed group-hover/rail:opacity-35"
          }`}
      >
        <Icon className="h-5 w-5" />
      </button>
    );
  };

  const Header = () => (
    <div className="mb-6 w-full px-[var(--page-gutter)] pt-6 lg:mb-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-semibold uppercase tracking-wider text-primary sm:text-3xl md:text-4xl">
          {title}
        </h2>

        <div className="flex items-center gap-3">
          {!isLoading && !error && visibleVideos.length > 0 && (
            <>
              <ArrowButton direction="left" canScroll={canScrollLeft} />
              <ArrowButton direction="right" canScroll={canScrollRight} />
            </>
          )}

          {subtitle && seeAllHref ? (
            <Link
              href={seeAllHref}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:px-5 md:py-3"
            >
              {subtitle}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : subtitle ? (
            <button
              type="button"
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 md:px-5 md:py-3"
            >
              {subtitle}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );

  const edgePadding = "var(--page-gutter)";

  if (isLoading) {
    return (
      <section className="group/rail relative mb-10">
        <Header />

        <div className="w-full px-[var(--page-gutter)]">
          <div className="flex gap-4 overflow-hidden md:gap-6">
            {[1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-[242px] w-64 shrink-0 animate-pulse rounded-xl bg-white/5 md:h-[282px] md:w-[302px]"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="mb-10 px-[var(--page-gutter)]">
        <Header />

        <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/70">
          Failed to load videos on demand.
          <button
            type="button"
            onClick={() =>
              queryClient.invalidateQueries({
                queryKey: ["vodVideos", "browse", limit],
              })
            }
            className="ml-3 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white"
          >
            Try again
          </button>
        </div>
      </section>
    );
  }

  if (!visibleVideos.length) {
    return (
      <section className="mb-10">
        <Header />

        <div className="px-[var(--page-gutter)]">
          <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-sm text-white/70">
            No videos on demand are available yet.
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="group/rail relative mb-10">
      <Header />

      <div className="relative w-full">
        <div
          ref={railRef}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          onPointerLeave={stopDragging}
          onClickCapture={handleClickCapture}
          data-rail-interacting={isInteractingRef.current ? "true" : "false"}
          className={`[scrollbar-width:none] flex gap-4 overflow-x-auto overflow-y-visible pt-2 md:gap-6 lg:pb-16 [overscroll-behavior-x:contain] [scroll-behavior:auto] [touch-action:pan-x] [&::-webkit-scrollbar]:hidden ${isDragging ? "cursor-grabbing select-none" : "cursor-grab"
            }`}
          style={{
            paddingLeft: edgePadding,
            paddingRight: edgePadding,
            scrollPaddingLeft: edgePadding,
            scrollPaddingRight: edgePadding,
            WebkitOverflowScrolling: "touch",
          }}
        >
          {visibleVideos.map((video: any) => {
            const videoId = String(video?.id || video?.videoId || video?.muxAssetId || "");

            return (
              <VodVideoCard
                key={videoId}
                video={video}
                locale={locale}
                isSaved={savedVideos.has(videoId)}
                onToggleSave={() => toggleSave(videoId)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}