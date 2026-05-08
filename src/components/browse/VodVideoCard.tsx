"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Flag,
  ListPlus,
  Mail,
  MessageCircle,
  MoreVertical,
  Play,
  Plus,
  Share2,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { getVodThumbnail, type VodVideo } from "@/services/vod";

type Props = {
  video: VodVideo;
  locale: string;
  isSaved?: boolean;
  onToggleSave?: () => void;
};

type HoverPosition = {
  top: number;
  left: number;
  width: number;
};

const HOVER_WIDTH = 350;
const HOVER_IMAGE_HEIGHT = 250;
const RAIL_ARROW_HOVER_EVENT = "murika:rail-arrow-hover";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function normalizeId(video: any) {
  return String(video?.id || video?.videoId || video?.muxAssetId || "");
}

function getVideoHref(locale: string, video: any) {
  const id = normalizeId(video);
  return id ? `/${locale}/browse/videos/${id}` : `/${locale}/browse`;
}

function getVideoTitle(video: any) {
  return video?.title || "Untitled video";
}

function getVideoArtist(video: any) {
  return (
    video?.creative_names ||
    video?.creatorName ||
    video?.owner?.creative_names ||
    video?.owner?.name ||
    "Murika Creator"
  );
}

function getPlaybackId(video: any) {
  if (!video) return "";

  if (video.publicPlaybackId) return video.publicPlaybackId;
  if (video.playbackId) return video.playbackId;
  if (video.muxPlaybackId) return video.muxPlaybackId;

  const playbackIds = Array.isArray(video.playbackIds)
    ? video.playbackIds
    : Array.isArray(video.playback_ids)
      ? video.playback_ids
      : [];

  const publicPlayback = playbackIds.find(
    (item: any) => item?.policy === "public",
  );

  return publicPlayback?.id || playbackIds?.[0]?.id || "";
}

function getPoster(video: any) {
  const thumbFromService = getVodThumbnail?.(video);

  if (thumbFromService) return thumbFromService;

  const playbackId = getPlaybackId(video);

  return (
    video?.thumbnailUrl ||
    video?.coverImageUrl ||
    video?.imageUrl ||
    video?.gallery?.[0]?.imageUrl ||
    (playbackId
      ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`
      : "/images/hero-image.png")
  );
}

function getPreviewUrl(video: any) {
  const playbackId = getPlaybackId(video);

  if (!playbackId) return "";

  return `https://stream.mux.com/${playbackId}.m3u8`;
}

function formatCompactNumber(value?: number) {
  const num = Number(value || 0);

  if (!Number.isFinite(num) || num <= 0) return "";

  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(num);
}

function getViewCount(video: any) {
  const value =
    video?.viewCount ??
    video?.viewsCount ??
    video?.views ??
    video?.playbackCount ??
    video?.watchCount ??
    video?.analytics?.viewCount ??
    video?.stats?.viewCount;

  const count = Number(value);

  return Number.isFinite(count) && count > 0 ? count : undefined;
}

function getClientShareUrl(locale: string, video: any) {
  if (typeof window === "undefined") return "";

  return `${window.location.origin}${getVideoHref(locale, video)}`;
}

function saveVideoIdToList(storageKey: string, videoId: string) {
  if (typeof window === "undefined") return;

  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    const next = new Set<string>(Array.isArray(parsed) ? parsed : []);

    next.add(videoId);
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(next)));
  } catch {
    // Local preference only.
  }
}

function useHoverPreview() {
  const previewId = useId();
  const mediaRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [mounted, setMounted] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [hoverPosition, setHoverPosition] = useState<HoverPosition | null>(
    null,
  );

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
    const media = mediaRef.current;

    if (!media) return;

    const rect = media.getBoundingClientRect();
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

    if (
      typeof window !== "undefined" &&
      (window as any).__murikaRailInteracting
    ) {
      closePreviewNow();
      return;
    }

    window.dispatchEvent(
      new CustomEvent("murika:card-preview-open", {
        detail: { id: previewId },
      }),
    );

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

    window.addEventListener(
      "murika:card-preview-open",
      closeOtherPreview as EventListener,
    );

    return () => {
      window.removeEventListener(
        "murika:card-preview-open",
        closeOtherPreview as EventListener,
      );
    };
  }, [previewId]);

  useEffect(() => {
    const closeDuringRailInteraction = (event: Event) => {
      const customEvent = event as CustomEvent<{ active?: boolean }>;

      if (customEvent.detail?.active) {
        closePreviewNow();
      }
    };

    window.addEventListener(
      "murika:rail-interacting",
      closeDuringRailInteraction as EventListener,
    );

    return () => {
      window.removeEventListener(
        "murika:rail-interacting",
        closeDuringRailInteraction as EventListener,
      );
    };
  }, []);

  useEffect(() => {
    if (!isPreviewOpen) return;

    const handleScrollOrResize = () => updateHoverPosition();

    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isPreviewOpen]);

  return {
    mediaRef,
    mounted,
    isPreviewOpen,
    hoverPosition,
    openPreview,
    scheduleClosePreview,
    closePreviewNow,
    clearCloseTimer,
  };
}

function PreviewVideo({
  previewUrl,
  poster,
}: {
  previewUrl: string;
  poster: string;
}) {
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
        videoEl.preload = "metadata";

        if (previewUrl.includes(".m3u8")) {
          if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
            videoEl.src = previewUrl;
          } else {
            const Hls = (await import("hls.js")).default;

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

        await videoEl.play().catch(() => { });
      } catch {
        // Keep poster fallback.
      }
    }

    startPreview();

    return () => {
      active = false;

      try {
        hlsInstance?.destroy();
      } catch { }

      try {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      } catch { }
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

function ShareDialog({
  video,
  locale,
  isOpen,
  onClose,
}: {
  video: any;
  locale: string;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const shareUrl = getClientShareUrl(locale, video);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(getVideoTitle(video));

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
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
      label: "Embed",
      icon: Code2,
      className: "bg-white text-[#242424]",
      onClick: copyLink,
    },
    {
      label: "X",
      textIcon: "X",
      className: "bg-black text-white",
      onClick: () =>
        window.open(
          `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
          "_blank",
        ),
    },
    {
      label: "WhatsApp",
      textIcon: "☎",
      className: "bg-[#25D366] text-white",
      onClick: () =>
        window.open(
          `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
          "_blank",
        ),
    },
    {
      label: "Messages",
      icon: MessageCircle,
      className: "bg-white text-[#315bea]",
      onClick: () => {
        window.location.href = `sms:?&body=${encodedTitle}%20${encodedUrl}`;
      },
    },
    {
      label: "Facebook",
      textIcon: "f",
      className: "bg-[#31569a] text-white",
      onClick: () =>
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
          "_blank",
        ),
    },
    {
      label: "Email",
      icon: Mail,
      className: "bg-white text-[#242424]",
      onClick: () => {
        window.location.href = `mailto:?subject=${encodedTitle}&body=${encodedUrl}`;
      },
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center bg-black/70 px-4"
      onClick={(event) => {
        event.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-[470px] rounded-xl bg-[#222] p-6 text-white shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        onClick={(event) => event.stopPropagation()}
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

        <div className="mt-4 flex gap-5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {shareOptions.map(
            ({ label, icon: Icon, textIcon, className, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={(event) => {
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
            ),
          )}
        </div>

        <div className="mt-7 flex h-12 items-center rounded-xl border border-white/20 bg-[#111] pl-4">
          <p className="min-w-0 flex-1 truncate text-sm text-white">
            {shareUrl}
          </p>

          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              void copyLink();
            }}
            className="mr-2 inline-flex h-9 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-bold text-white transition hover:bg-white/10"
          >
            <Copy className="h-4 w-4" />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function CardOverflowMenu({
  video,
  locale,
}: {
  video: any;
  locale: string;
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
        Math.max(viewportPadding, rect.right - menuWidth),
      );

      setMenuPosition({
        top: rect.bottom + 6,
        left,
      });
    };

    const handlePointerDown = (event: globalThis.MouseEvent) => {
      const target = event.target as Node;

      if (
        !menuRef.current?.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    updateMenuPosition();

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("resize", updateMenuPosition);
    window.addEventListener("scroll", updateMenuPosition, true);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("resize", updateMenuPosition);
      window.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [isOpen]);

  const videoId = normalizeId(video);

  const menuItems = [
    {
      label: "Add to Queue",
      icon: ListPlus,
      onClick: () => saveVideoIdToList("murikaQueuedVodVideos", videoId),
    },
    {
      label: "Save to Watch later",
      icon: Bookmark,
      onClick: () => saveVideoIdToList("murikaWatchLaterVodVideos", videoId),
    },
    {
      label: "Share",
      icon: Share2,
      onClick: () => setIsShareOpen(true),
    },
    {
      label: "Report",
      icon: Flag,
      onClick: () => saveVideoIdToList("murikaReportedVodVideos", videoId),
    },
  ];

  const handleMenuAction =
    (action: () => void) => (event: ReactMouseEvent) => {
      event.preventDefault();
      event.stopPropagation();
      action();
      setIsOpen(false);
    };

  return (
    <div
      className="relative z-[80] shrink-0"
      data-ignore-card-click="true"
      onPointerDown={(event) => event.stopPropagation()}
      onMouseDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        aria-label="More actions"
        aria-expanded={isOpen}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setIsOpen((current) => !current);
        }}
        className="relative z-[90] flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/65 transition hover:bg-white/10 hover:text-white"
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
            data-ignore-card-click="true"
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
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
          document.body,
        )
        : null}

      {mounted && (
        <ShareDialog
          video={video}
          locale={locale}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}
    </div>
  );
}

export default function VodVideoCard({
  video,
  locale,
  isSaved = false,
  onToggleSave,
}: Props) {
  const router = useRouter();

  const href = getVideoHref(locale, video);
  const poster = getPoster(video);
  const previewUrl = getPreviewUrl(video);
  const title = getVideoTitle(video);
  const artist = getVideoArtist(video);
  const description = (video as any)?.description || "";
  const viewCount = getViewCount(video);
  const isPaid =
    Boolean((video as any)?.isPaidContent) ||
    Number((video as any)?.amount || 0) > 0;

  const {
    mediaRef,
    mounted,
    isPreviewOpen,
    hoverPosition,
    openPreview,
    scheduleClosePreview,
    closePreviewNow,
    clearCloseTimer,
  } = useHoverPreview();

  const navigationLockRef = useRef(false);
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("murikaLikedVodVideos");
      const parsed = raw ? JSON.parse(raw) : [];
      setIsLiked(Array.isArray(parsed) && parsed.includes(normalizeId(video)));
    } catch {
      setIsLiked(false);
    }
  }, [video]);

  const isInteractiveTarget = (target: EventTarget | null) => {
    const element = target as HTMLElement | null;

    return Boolean(
      element?.closest(
        "button,a,input,textarea,select,[data-ignore-card-click='true']",
      ),
    );
  };

  const navigateOnce = (targetHref: string | null | undefined) => {
    if (!targetHref) return;
    if (navigationLockRef.current) return;

    navigationLockRef.current = true;
    closePreviewNow();
    router.push(targetHref);

    window.setTimeout(() => {
      navigationLockRef.current = false;
    }, 600);
  };

  const handleCardMouseDown = (
    event: ReactMouseEvent,
    targetHref: string,
  ) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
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

  const handlePreviewPointerDownCapture = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    if (isInteractiveTarget(event.target)) return;

    event.preventDefault();
    event.stopPropagation();

    navigateOnce(href);
  };

  const toggleLiked = () => {
    const videoId = normalizeId(video);

    try {
      const raw = localStorage.getItem("murikaLikedVodVideos");
      const parsed = raw ? JSON.parse(raw) : [];
      const next = new Set<string>(Array.isArray(parsed) ? parsed : []);
      const nextValue = !next.has(videoId);

      if (nextValue) next.add(videoId);
      else next.delete(videoId);

      localStorage.setItem(
        "murikaLikedVodVideos",
        JSON.stringify(Array.from(next)),
      );
      setIsLiked(nextValue);
    } catch {
      setIsLiked(true);
    }
  };

  return (
    <>
      <article className="group relative block w-64 shrink-0 overflow-visible md:w-[302px]">
        <div
          ref={mediaRef}
          role="button"
          tabIndex={0}
          className="murika-rail-card-media group/media relative h-[190px] cursor-pointer origin-top overflow-hidden rounded-xl border border-white/10 bg-[#111] transition-shadow duration-300 hover:z-30 hover:shadow-[0_20px_45px_rgba(0,0,0,0.75)] focus:outline-none focus:ring-2 focus:ring-primary/70 md:h-[226px]"
          onMouseEnter={openPreview}
          onMouseLeave={scheduleClosePreview}
          onMouseDown={(event) => handleCardMouseDown(event, href)}
          onClick={(event) => handleCardClick(event, href)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;

            event.preventDefault();
            event.stopPropagation();

            navigateOnce(href);
          }}
        >
          <img src={poster} alt={title} className="h-full w-full object-cover" />

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

          <span className="absolute left-2.5 top-2.5 rounded-full bg-murika-purple px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
            Video
          </span>

          {isPaid ? (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
              Premium
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex min-h-[52px] items-start gap-2 px-0.5">
          <div
            role="button"
            tabIndex={0}
            className="min-w-0 flex-1 cursor-pointer rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/60"
            onMouseDown={(event) => handleCardMouseDown(event, href)}
            onClick={(event) => handleCardClick(event, href)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;

              event.preventDefault();
              event.stopPropagation();

              navigateOnce(href);
            }}
          >
            <p className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg">
              {title}
            </p>

            <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
              {artist}
            </p>

            {viewCount ? (
              <p className="mt-1 line-clamp-1 text-sm font-medium leading-5 text-white/55">
                {formatCompactNumber(viewCount)} views
              </p>
            ) : null}
          </div>

          <CardOverflowMenu video={video} locale={locale} />
        </div>
      </article>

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
            onMouseDown={(event) => handleCardMouseDown(event, href)}
            onClick={(event) => handleCardClick(event, href)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== " ") return;

              event.preventDefault();
              event.stopPropagation();

              navigateOnce(href);
            }}
          >
            <div className="relative h-[250px] bg-black">
              {previewUrl ? (
                <PreviewVideo previewUrl={previewUrl} poster={poster} />
              ) : (
                <img
                  src={poster}
                  alt={title}
                  className="h-full w-full object-cover"
                />
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/10 to-transparent" />

              <div className="absolute left-4 top-4">
                <span className="inline-flex rounded-xl bg-murika-purple px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-murika-purple/25">
                  Video
                </span>
              </div>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    data-ignore-card-click="true"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      navigateOnce(href);
                    }}
                    className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white text-black transition hover:scale-110"
                    aria-label="Watch video"
                  >
                    <Play className="h-4 w-4 fill-current" />
                  </button>

                  <button
                    type="button"
                    data-ignore-card-click="true"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onToggleSave?.();
                    }}
                    className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 border-white/35 bg-black/35 text-white transition hover:border-white hover:bg-white/10"
                    aria-label={isSaved ? "Remove from saved" : "Save"}
                  >
                    {isSaved ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <Plus className="h-5 w-5" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-ignore-card-click="true"
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      toggleLiked();
                    }}
                    className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-2 transition ${isLiked
                      ? "border-white bg-white text-black"
                      : "border-white/35 bg-black/35 text-white hover:border-white hover:bg-white/10"
                      }`}
                    aria-label={isLiked ? "Unlike" : "Like"}
                  >
                    <ThumbsUp className="h-5 w-5" />
                  </button>
                </div>

                <button
                  type="button"
                  data-ignore-card-click="true"
                  onClick={(event) => {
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
                  Video
                </span>

                <span className="rounded-md border border-white/25 px-2.5 py-1 text-xs uppercase">
                  HD
                </span>

                <span>{isPaid ? "Premium" : "Free"}</span>

                {viewCount ? (
                  <span>{formatCompactNumber(viewCount)} views</span>
                ) : null}
              </div>

              <h3 className="mt-4 line-clamp-1 text-2xl font-black uppercase text-primary">
                {title}
              </h3>

              <p className="mt-3 line-clamp-2 text-base font-medium leading-7 text-white/65">
                {artist}
              </p>

              {description ? (
                <p className="mt-4 line-clamp-2 text-sm font-semibold leading-6 text-white/80">
                  {description}
                </p>
              ) : null}
            </div>
          </div>,
          document.body,
        )
        : null}
    </>
  );
}