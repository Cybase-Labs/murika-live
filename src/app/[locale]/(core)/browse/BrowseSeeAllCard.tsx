"use client";

import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
    Bookmark,
    CalendarDays,
    Check,
    ChevronDown,
    Code2,
    Copy,
    Eye,
    Flag,
    ListPlus,
    Mail,
    MessageCircle,
    MoreVertical,
    Play,
    Plus,
    Radio,
    Share2,
    ThumbsUp,
    UserRound,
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

export type BrowseSeeAllCardItem = {
    id: string;
    eventId?: string;
    streamRouteId?: string;
    videoId?: string;
    title: string;
    artist: string;
    description?: string;
    image: string;
    date?: string;
    isLive?: boolean;
    isFree?: boolean;
    quality?: string;
    playbackId?: string;
    viewCount?: number;
    viewerCount?: number;
    interestedCount?: number;
    isNotifyMeEnabled?: boolean;
    streamedAt?: string;
    type?: "live" | "upcoming" | "recent-live" | "replay" | "vod" | "artist";
};

type Props = {
    item: BrowseSeeAllCardItem;
    locale: string;
    onPreviewItem?: (item: BrowseSeeAllCardItem) => void;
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

function formatDate(value?: string) {
    if (!value) return "";

    const directDate = new Date(value);

    if (!Number.isNaN(directDate.getTime())) {
        return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
        }).format(directDate);
    }

    return value;
}

function formatFullDate(value?: string) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}

function formatCompactNumber(value?: number) {
    const num = Number(value || 0);

    if (!Number.isFinite(num) || num <= 0) return "";

    return new Intl.NumberFormat("en", {
        notation: "compact",
        maximumFractionDigits: 1,
    }).format(num);
}

function formatViewCount(count?: number) {
    if (!count || !Number.isFinite(count)) return "";
    return `${formatCompactNumber(count)} views`;
}

function formatViewerCount(count?: number) {
    if (typeof count !== "number" || !Number.isFinite(count)) return "";

    if (count >= 1000) {
        return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k watching`;
    }

    return `${count} watching`;
}

function formatStreamedAt(date?: string) {
    if (!date) return "Streamed recently";

    const streamedAt = new Date(date);

    if (Number.isNaN(streamedAt.getTime())) return "Streamed recently";

    const diffMs = Date.now() - streamedAt.getTime();
    const absMs = Math.max(0, diffMs);
    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;
    const month = 30 * day;
    const year = 365 * day;

    if (absMs < minute) return "Streamed just now";

    if (absMs < hour) {
        const minutes = Math.max(1, Math.round(absMs / minute));
        return `Streamed ${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
    }

    if (absMs < day) {
        const hours = Math.max(1, Math.round(absMs / hour));
        return `Streamed ${hours} ${hours === 1 ? "hour" : "hours"} ago`;
    }

    if (absMs < month) {
        const days = Math.max(1, Math.round(absMs / day));
        return `Streamed ${days} ${days === 1 ? "day" : "days"} ago`;
    }

    if (absMs < year) {
        const months = Math.max(1, Math.round(absMs / month));
        return `Streamed ${months} ${months === 1 ? "month" : "months"} ago`;
    }

    const years = Math.max(1, Math.round(absMs / year));
    return `Streamed ${years} ${years === 1 ? "year" : "years"} ago`;
}

function getPlayerHref(locale: string, item: BrowseSeeAllCardItem) {
    if (item.type === "vod" && item.videoId) {
        return `/${locale}/browse/videos/${item.videoId}`;
    }

    const params = new URLSearchParams({ autoplay: "1" });

    if (item.eventId) {
        params.set("eventId", item.eventId);
    }

    if (item.type === "upcoming" && item.eventId) {
        return `/${locale}/browse/events/${item.eventId}`;
    }

    if ((item.type === "live" || item.type === "recent-live") && item.streamRouteId) {
        return `/${locale}/browse/streams/${item.streamRouteId}/player?${params.toString()}`;
    }

    if (item.type === "replay" && item.streamRouteId) {
        const replayParams = new URLSearchParams({
            autoplay: "1",
            source: "asset",
        });

        if (item.eventId) {
            replayParams.set("eventId", item.eventId);
        }

        return `/${locale}/browse/streams/${item.streamRouteId}/player?${replayParams.toString()}`;
    }

    if (item.eventId) {
        return `/${locale}/browse/events/${item.eventId}`;
    }

    return `/${locale}/browse`;
}

function getDetailsHref(locale: string, item: BrowseSeeAllCardItem) {
    if (item.type === "vod" && item.videoId) {
        return `/${locale}/browse/videos/${item.videoId}`;
    }

    if (item.eventId) {
        return `/${locale}/browse/events/${item.eventId}`;
    }

    return getPlayerHref(locale, item);
}

function getClientShareUrl(locale: string, item: BrowseSeeAllCardItem) {
    if (typeof window === "undefined") return "";

    return `${window.location.origin}${getDetailsHref(locale, item)}`;
}

function getPoster(item: BrowseSeeAllCardItem) {
    if (item.image) return item.image;

    if (item.playbackId) {
        return `https://image.mux.com/${item.playbackId}/thumbnail.jpg?time=2`;
    }

    return "/images/hero-image.png";
}

function getPreviewUrl(item: BrowseSeeAllCardItem) {
    if (item.isLive) return "";

    if (item.playbackId) {
        return `https://stream.mux.com/${item.playbackId}.m3u8`;
    }

    return "";
}

function saveCardIdToList(storageKey: string, itemId: string) {
    if (typeof window === "undefined") return;

    try {
        const raw = window.localStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        const next = new Set<string>(Array.isArray(parsed) ? parsed : []);

        next.add(itemId);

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
    item,
    locale,
    isOpen,
    onClose,
}: {
    item: BrowseSeeAllCardItem;
    locale: string;
    isOpen: boolean;
    onClose: () => void;
}) {
    const [copied, setCopied] = useState(false);

    const shareUrl = getClientShareUrl(locale, item);
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedTitle = encodeURIComponent(item.title || "Murika");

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
    item,
    locale,
}: {
    item: BrowseSeeAllCardItem;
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

    const handleMenuAction =
        (action: () => void) => (event: ReactMouseEvent) => {
            event.preventDefault();
            event.stopPropagation();
            action();
            setIsOpen(false);
        };

    const typeKey = item.type || "browse";

    const menuItems = [
        {
            label: "Add to Queue",
            icon: ListPlus,
            onClick: () => saveCardIdToList(`murikaQueued-${typeKey}`, item.id),
        },
        {
            label: "Save to Watch later",
            icon: Bookmark,
            onClick: () => saveCardIdToList(`murikaWatchLater-${typeKey}`, item.id),
        },
        {
            label: "Share",
            icon: Share2,
            onClick: () => setIsShareOpen(true),
        },
        {
            label: "Report",
            icon: Flag,
            onClick: () => saveCardIdToList(`murikaReported-${typeKey}`, item.id),
        },
    ];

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
                    item={item}
                    locale={locale}
                    isOpen={isShareOpen}
                    onClose={() => setIsShareOpen(false)}
                />
            )}
        </div>
    );
}

export default function BrowseSeeAllCard({
    item,
    locale,
    onPreviewItem,
}: Props) {
    const router = useRouter();

    const href = getPlayerHref(locale, item);
    const detailsHref = getDetailsHref(locale, item);
    const poster = getPoster(item);
    const previewUrl = getPreviewUrl(item);
    const isLive = item.type === "live" || item.isLive;
    const isRecentLive = item.type === "recent-live";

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

    const [isSaved, setIsSaved] = useState(false);
    const [isLiked, setIsLiked] = useState(false);

    useEffect(() => {
        try {
            const savedRaw = localStorage.getItem("murikaSeeAllSaved");
            const likedRaw = localStorage.getItem("murikaSeeAllLiked");

            const savedParsed = savedRaw ? JSON.parse(savedRaw) : [];
            const likedParsed = likedRaw ? JSON.parse(likedRaw) : [];

            setIsSaved(Array.isArray(savedParsed) && savedParsed.includes(item.id));
            setIsLiked(Array.isArray(likedParsed) && likedParsed.includes(item.id));
        } catch {
            setIsSaved(false);
            setIsLiked(false);
        }
    }, [item.id]);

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

    const toggleLocalList = (key: string, setter: (value: boolean) => void) => {
        try {
            const raw = localStorage.getItem(key);
            const parsed = raw ? JSON.parse(raw) : [];
            const next = new Set<string>(Array.isArray(parsed) ? parsed : []);
            const nextValue = !next.has(item.id);

            if (nextValue) next.add(item.id);
            else next.delete(item.id);

            localStorage.setItem(key, JSON.stringify(Array.from(next)));
            setter(nextValue);
        } catch {
            setter(true);
        }
    };

    const handleMediaHover = () => {
        onPreviewItem?.(item);
        openPreview();
    };

    const typeLabel = isLive
        ? "Live"
        : isRecentLive
            ? "Recent Live"
        : item.type === "replay"
            ? "Replay"
            : item.type === "vod"
                ? "Video"
                : "Event";

    const metaLabel =
        isLive && item.viewerCount
            ? formatViewerCount(item.viewerCount)
            : isRecentLive
                ? `${formatViewCount(item.viewCount) || "Live stream"} • ${formatStreamedAt(
                    item.streamedAt,
                )}`
            : item.type === "replay"
                ? `${formatViewCount(item.viewCount) || "Replay"} • ${formatStreamedAt(
                    item.streamedAt,
                )}`
                : item.viewCount
                    ? formatViewCount(item.viewCount)
                    : "";

    return (
        <>
            <article className="group relative block overflow-visible rounded-[28px]">
                <div
                    ref={mediaRef}
                    role="button"
                    tabIndex={0}
                    className="murika-rail-card-media relative aspect-[16/10] cursor-pointer overflow-hidden rounded-t-[28px] border border-b-0 border-white/10 bg-black shadow-[0_20px_60px_rgba(0,0,0,0.22)] transition duration-300 hover:z-30 hover:border-primary/55 hover:shadow-[0_28px_90px_rgba(247,24,73,0.18)] focus:outline-none focus:ring-2 focus:ring-primary/70"
                    onMouseEnter={handleMediaHover}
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
                    <img
                        src={poster}
                        alt={item.title}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

                    <div className="absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
                        {isLive ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white shadow-lg shadow-primary/30">
                                <Radio className="h-3 w-3" />
                                Live now
                            </span>
                        ) : item.type === "vod" ? (
                            <span className="rounded-full bg-murika-purple px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">
                                Video
                            </span>
                        ) : item.type === "replay" ? (
                            <span className="rounded-full bg-murika-orange px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white">
                                Replay
                            </span>
                        ) : (
                            <span className="rounded-full bg-white/15 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-white backdrop-blur">
                                Coming soon
                            </span>
                        )}
                    </div>
                </div>

                <div className="relative z-20 py-5">
                    <div className="flex items-start gap-3">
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
                            <h3 className="line-clamp-2 text-xl font-black uppercase leading-tight text-white transition group-hover:text-primary">
                                {item.title}
                            </h3>

                            <div className="mt-3 flex items-center gap-2 text-sm font-bold text-white/55">
                                <UserRound className="h-4 w-4 text-primary" />
                                <span className="line-clamp-1">
                                    {item.artist || "Murika Creator"}
                                </span>
                            </div>
                        </div>

                        <CardOverflowMenu item={item} locale={locale} />
                    </div>

                    {item.description ? (
                        <p className="mt-3 line-clamp-2 text-sm font-semibold leading-6 text-white/45">
                            {item.description}
                        </p>
                    ) : null}

                    <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-black uppercase tracking-wide text-white/45">
                        {item.date ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5">
                                <CalendarDays className="h-3.5 w-3.5" />
                                {formatFullDate(item.date)}
                            </span>
                        ) : null}

                        {item.viewerCount ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5">
                                <Eye className="h-3.5 w-3.5" />
                                {formatCompactNumber(item.viewerCount)} watching
                            </span>
                        ) : item.viewCount ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-3 py-1.5">
                                <Eye className="h-3.5 w-3.5" />
                                {formatCompactNumber(item.viewCount)} views
                            </span>
                        ) : null}
                    </div>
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
                                    alt={item.title}
                                    className="h-full w-full object-cover"
                                />
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/10 to-transparent" />

                            <div className="absolute left-4 top-4">
                                {isLive ? (
                                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff1f5a] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff1f5a]/25">
                                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                                        Live Now
                                    </span>
                                ) : item.type === "vod" ? (
                                    <span className="inline-flex rounded-xl bg-murika-purple px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-murika-purple/25">
                                        Video
                                    </span>
                                ) : item.type === "replay" ? (
                                    <span className="inline-flex rounded-xl bg-murika-orange px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-murika-orange/25">
                                        Replay
                                    </span>
                                ) : (
                                    <span className="inline-flex rounded-xl bg-[#ff1f5a] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff1f5a]/25">
                                        {formatDate(item.date) || "Coming Soon"}
                                    </span>
                                )}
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
                                    >
                                        <Play className="h-4 w-4 fill-current" />
                                    </button>

                                    <button
                                        type="button"
                                        data-ignore-card-click="true"
                                        onClick={(event) => {
                                            event.preventDefault();
                                            event.stopPropagation();
                                            toggleLocalList("murikaSeeAllSaved", setIsSaved);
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
                                            toggleLocalList("murikaSeeAllLiked", setIsLiked);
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
                                        navigateOnce(detailsHref);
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

                                <span className="rounded-md border border-white/25 px-2.5 py-1 text-xs uppercase">
                                    {item.quality || "HD"}
                                </span>

                                <span>{item.isFree === false ? "Premium" : "Free"}</span>

                                {metaLabel ? <span>{metaLabel}</span> : null}
                            </div>

                            <h3 className="mt-4 line-clamp-1 text-2xl font-black uppercase text-primary">
                                {item.title}
                            </h3>

                            <p className="mt-3 line-clamp-2 text-base font-medium leading-7 text-white/65">
                                {item.artist || "Murika Creator"}
                            </p>

                            {item.description ? (
                                <p className="mt-4 line-clamp-2 text-sm font-semibold leading-6 text-white/80">
                                    {item.description}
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
