"use client";

import Link from "next/link";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import {
    Check,
    ChevronDown,
    Lock,
    Play,
    Plus,
    Radio,
    ThumbsUp,
} from "lucide-react";
import {
    formatLiveMoney,
    getStreamAmount,
    getStreamCurrency,
    isPaidStream,
    type LiveStream,
} from "@/services/live-events";
import MuxHlsVideo from "./MuxHlsVideo";
import type { HoverPosition } from "./LiveEventTypes";

type Props = {
    stream: LiveStream;
    locale: string;
    isSaved?: boolean;
    onToggleSave?: (streamId: string) => void;
};

const HOVER_WIDTH = 350;
const HOVER_IMAGE_HEIGHT = 230;

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max));
}

function formatDateLabel(date?: string) {
    if (!date) return "LIVE";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "LIVE";

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "2-digit",
    })
        .format(parsed)
        .toUpperCase();
}

function getPoster(stream: LiveStream) {
    if (stream.event?.coverImageUrl) return stream.event.coverImageUrl;

    const playbackId =
        stream.playbackId ||
        stream.playbackIds?.find((item) => item.policy === "public")?.id ||
        stream.playbackIds?.[0]?.id;

    if (playbackId) {
        return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
    }

    return "/images/hero-image.png";
}

function getPreviewUrl(stream: LiveStream) {
    const playbackId =
        stream.playbackId ||
        stream.playbackIds?.find((item) => item.policy === "public")?.id ||
        stream.playbackIds?.[0]?.id;

    if (!playbackId) return "";

    return `https://stream.mux.com/${playbackId}.m3u8`;
}

function getStatusLabel(stream: LiveStream) {
    const appStatus = String(stream.appStatus || "").toLowerCase();
    const status = String(stream.status || "").toLowerCase();

    if (appStatus === "live" || status === "active") return "LIVE";
    if (appStatus === "ended") return "REPLAY";
    return "UPCOMING";
}

function getHref(locale: string, stream: LiveStream) {
    return `/${locale}/browse/events/${stream.id}`;
}

export default function LiveStreamCard({
    stream,
    locale,
    isSaved = false,
    onToggleSave,
}: Props) {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const closeTimerRef = useRef<number | null>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [hoverPosition, setHoverPosition] = useState<HoverPosition | null>(null);
    const [mounted, setMounted] = useState(false);

    const href = getHref(locale, stream);
    const poster = useMemo(() => getPoster(stream), [stream]);
    const previewUrl = useMemo(() => getPreviewUrl(stream), [stream]);
    const amount = getStreamAmount(stream);
    const currency = getStreamCurrency(stream);
    const paid = isPaidStream(stream);
    const priceLabel = paid ? formatLiveMoney(amount, currency) : "FREE";
    const statusLabel = getStatusLabel(stream);
    const dateLabel = formatDateLabel(stream.event?.startAt || stream.createdAt);

    useEffect(() => {
        setMounted(true);
    }, []);

    const updateHoverPosition = () => {
        const card = cardRef.current;
        if (!card) return;

        const rect = card.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const hoverWidth = Math.min(HOVER_WIDTH, viewportWidth - 32);

        const left = clamp(
            rect.left + rect.width / 2 - hoverWidth / 2,
            16,
            viewportWidth - hoverWidth - 16
        );

        const estimatedHeight = HOVER_IMAGE_HEIGHT + 220;
        const top = clamp(rect.top - 34, 16, viewportHeight - estimatedHeight - 16);

        setHoverPosition({ top, left, width: hoverWidth });
    };

    const clearCloseTimer = () => {
        if (closeTimerRef.current) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const openPreview = () => {
        clearCloseTimer();
        updateHoverPosition();
        setIsOpen(true);
    };

    const closePreview = () => {
        clearCloseTimer();
        closeTimerRef.current = window.setTimeout(() => setIsOpen(false), 120);
    };

    useEffect(() => {
        if (!isOpen) return;

        const handler = () => updateHoverPosition();

        window.addEventListener("scroll", handler, true);
        window.addEventListener("resize", handler);

        return () => {
            window.removeEventListener("scroll", handler, true);
            window.removeEventListener("resize", handler);
        };
    }, [isOpen]);

    return (
        <>
            <div
                ref={cardRef}
                className="relative w-[292px] shrink-0 snap-start overflow-visible md:w-[320px]"
                onMouseEnter={openPreview}
                onMouseLeave={closePreview}
            >
                <Link href={href} className="block">
                    <div className="relative h-[210px] overflow-hidden rounded-[20px] bg-[#111] shadow-[0_10px_30px_rgba(0,0,0,0.35)] md:h-[235px]">
                        <img
                            src={poster}
                            alt={stream.event?.title || "Livestream"}
                            className="h-full w-full object-cover transition duration-500"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                        <div className="absolute left-3 top-3">
                            <span className="inline-flex rounded-md bg-[#f71849] px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-white shadow-lg shadow-[#f71849]/20">
                                {dateLabel}
                            </span>
                        </div>

                        <div className="absolute right-3 top-3">
                            <span className="inline-flex items-center gap-1 rounded-md bg-black/65 px-2.5 py-1.5 text-[10px] font-black uppercase text-white backdrop-blur">
                                {paid ? <Lock className="h-3 w-3" /> : null}
                                {priceLabel}
                            </span>
                        </div>

                        <div className="absolute bottom-3 left-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-3 py-1.5 text-[10px] font-black uppercase text-white">
                                <Radio className="h-3 w-3 text-[#f71849]" />
                                {statusLabel}
                            </span>
                        </div>
                    </div>

                    <div className="mt-4">
                        <p className="line-clamp-1 text-lg font-black text-white transition hover:text-[#f71849]">
                            {stream.event?.title || "Murika Livestream"}
                        </p>

                        <p className="mt-1 line-clamp-1 text-sm font-semibold text-white/45">
                            {stream.event?.creative_names || "Murika Creator"}
                        </p>
                    </div>
                </Link>
            </div>

            {mounted && isOpen && hoverPosition
                ? createPortal(
                    <div
                        className="fixed z-[2500] overflow-hidden rounded-xl border border-white/10 bg-[#181818] text-white opacity-100 shadow-[0_28px_80px_rgba(0,0,0,0.9)]"
                        style={{
                            top: hoverPosition.top,
                            left: hoverPosition.left,
                            width: hoverPosition.width,
                        }}
                        onMouseEnter={openPreview}
                        onMouseLeave={closePreview}
                    >
                        <Link href={href} className="block">
                            <div className="relative h-[230px] bg-black">
                                {previewUrl ? (
                                    <MuxHlsVideo
                                        src={previewUrl}
                                        poster={poster}
                                        muted
                                        autoPlay
                                        loop
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <img
                                        src={poster}
                                        alt={stream.event?.title || "Livestream"}
                                        className="h-full w-full object-cover"
                                    />
                                )}

                                <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-transparent to-transparent" />
                            </div>
                        </Link>

                        <div className="p-5">
                            <div className="flex items-center gap-3">
                                <Link
                                    href={href}
                                    className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
                                >
                                    <Play className="h-5 w-5 fill-current" />
                                </Link>

                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.preventDefault();
                                        event.stopPropagation();
                                        onToggleSave?.(stream.id);
                                    }}
                                    className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/35 bg-black/25 text-white transition hover:border-white"
                                >
                                    {isSaved ? (
                                        <Check className="h-5 w-5" />
                                    ) : (
                                        <Plus className="h-5 w-5" />
                                    )}
                                </button>

                                <button
                                    type="button"
                                    className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/35 bg-black/25 text-white transition hover:border-white"
                                >
                                    <ThumbsUp className="h-5 w-5" />
                                </button>

                                <Link
                                    href={href}
                                    className="ml-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/35 bg-black/25 text-white transition hover:border-white"
                                >
                                    <ChevronDown className="h-5 w-5" />
                                </Link>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center gap-3">
                                <span className="rounded border border-white/30 px-2 py-1 text-xs font-black uppercase text-white/80">
                                    {statusLabel}
                                </span>

                                <span className="text-sm font-black text-white/70">
                                    {priceLabel}
                                </span>

                                <span className="rounded border border-white/30 px-2 py-1 text-xs font-black uppercase text-white/80">
                                    HD
                                </span>
                            </div>

                            <h3 className="mt-4 line-clamp-1 text-xl font-black uppercase">
                                {stream.event?.title || "Murika Livestream"}
                            </h3>

                            <p className="mt-2 line-clamp-2 text-sm font-semibold leading-6 text-white/60">
                                {stream.event?.description ||
                                    "Watch this livestream on Murika."}
                            </p>

                            <p className="mt-3 line-clamp-1 text-sm font-black text-white/70">
                                {stream.event?.creative_names || "Murika Creator"}
                            </p>
                        </div>
                    </div>,
                    document.body
                )
                : null}
        </>
    );
}