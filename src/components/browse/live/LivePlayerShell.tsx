"use client";

import Link from "next/link";
import {
    ArrowLeft,
    CalendarDays,
    Loader2,
    Lock,
    Radio,
    RefreshCw,
} from "lucide-react";
import type { LiveStream, StreamWatchResponse } from "@/services/live-events";
import LiveStreamCaptureProtection from "@/components/media/LiveStreamCaptureProtection";
import {
    formatLiveMoney,
    getStreamAmount,
    getStreamCurrency,
    isPaidStream,
} from "@/services/live-events";
import MuxHlsVideo from "./MuxHlsVideo";

type Props = {
    locale: string;
    stream: LiveStream;
    playback?: StreamWatchResponse | null;
    isLoadingPlayback?: boolean;
    playbackError?: any;
    onOpenPayment: () => void;
    onRetry: () => void;
};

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

function formatDate(date?: string) {
    if (!date) return "To be announced";

    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "To be announced";

    return new Intl.DateTimeFormat("en", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(parsed);
}

function isPaymentRequiredError(error: any) {
    const status = error?.response?.status || error?.status;
    const message = String(
        error?.response?.data?.message || error?.message || ""
    ).toLowerCase();

    return status === 403 && message.includes("payment");
}

export default function LivePlayerShell({
    locale,
    stream,
    playback,
    isLoadingPlayback,
    playbackError,
    onOpenPayment,
    onRetry,
}: Props) {
    const poster = getPoster(stream);
    const amount = getStreamAmount(stream);
    const currency = getStreamCurrency(stream);
    const paidStream = isPaidStream(stream);
    const paymentRequired = isPaymentRequiredError(playbackError);
    const playbackUrl = playback?.playbackUrl;

    return (
        <main className="min-h-screen bg-[#05050b] text-white">
            <section className="relative overflow-hidden">
                <div className="absolute inset-0">
                    <img
                        src={poster}
                        alt={stream.event?.title || "Livestream"}
                        className="h-full w-full object-cover opacity-25 blur-2xl"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-[#05050b]/95 to-[#05050b]" />
                </div>

                <div className="relative mx-auto max-w-[1500px] px-4 py-6 md:px-8">
                    <Link
                        href={`/${locale}/browse`}
                        className="mb-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-black text-white/80 transition hover:bg-white/15 hover:text-white"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to browse
                    </Link>

                    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_480px]">
                        <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-black shadow-[0_30px_100px_rgba(0,0,0,0.65)]">
                            <div className="relative aspect-video bg-black">
                                {isLoadingPlayback ? (
                                    <div className="flex h-full items-center justify-center">
                                        <div className="flex items-center gap-3 rounded-full bg-white/10 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-white/70">
                                            <Loader2 className="h-5 w-5 animate-spin text-[#f71849]" />
                                            Loading playback
                                        </div>
                                    </div>
                                ) : playbackUrl ? (
                                    <LiveStreamCaptureProtection className="h-full w-full">
                                        <MuxHlsVideo
                                            src={playbackUrl}
                                            poster={poster}
                                            controls
                                            muted={false}
                                            autoPlay
                                            className="h-full w-full object-contain"
                                        />
                                    </LiveStreamCaptureProtection>
                                ) : paymentRequired || paidStream ? (
                                    <div className="relative flex h-full items-center justify-center overflow-hidden">
                                        <img
                                            src={poster}
                                            alt={stream.event?.title || "Livestream"}
                                            className="absolute inset-0 h-full w-full object-cover opacity-40"
                                        />
                                        <div className="absolute inset-0 bg-black/70" />

                                        <div className="relative max-w-xl px-6 text-center">
                                            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-white/10 text-[#f71849] backdrop-blur">
                                                <Lock className="h-10 w-10" />
                                            </div>

                                            <h2 className="text-4xl font-black uppercase leading-tight md:text-5xl">
                                                Pay to watch this event
                                            </h2>

                                            <p className="mt-4 text-base font-semibold leading-7 text-white/60">
                                                This livestream requires payment before playback can be
                                                unlocked.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={onOpenPayment}
                                                className="mt-6 rounded-full bg-[#f71849] px-7 py-4 text-sm font-black text-white shadow-lg shadow-[#f71849]/25 transition hover:bg-[#de1642]"
                                            >
                                                Pay {formatLiveMoney(amount, currency)}
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="relative flex h-full items-center justify-center overflow-hidden">
                                        <img
                                            src={poster}
                                            alt={stream.event?.title || "Livestream"}
                                            className="absolute inset-0 h-full w-full object-cover opacity-45"
                                        />
                                        <div className="absolute inset-0 bg-black/65" />

                                        <div className="relative max-w-lg text-center">
                                            <Radio className="mx-auto h-14 w-14 text-[#f71849]" />
                                            <h2 className="mt-4 text-3xl font-black uppercase">
                                                Playback unavailable
                                            </h2>
                                            <p className="mt-3 text-sm font-semibold leading-7 text-white/60">
                                                The stream is not ready yet or playback could not be
                                                generated.
                                            </p>

                                            <button
                                                type="button"
                                                onClick={onRetry}
                                                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-black text-black"
                                            >
                                                <RefreshCw className="h-4 w-4" />
                                                Retry
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <aside className="rounded-[2rem] border border-white/10 bg-white/[0.06] p-6 backdrop-blur">
                            <p className="text-sm font-black uppercase tracking-[0.35em] text-[#f71849]">
                                {playback?.isLive ? "Live now" : "Livestream"}
                            </p>

                            <h1 className="mt-5 text-4xl font-black uppercase leading-tight md:text-5xl">
                                {stream.event?.title || "Murika Livestream"}
                            </h1>

                            <p className="mt-5 text-base font-semibold leading-8 text-white/60">
                                {stream.event?.description ||
                                    "Join this livestream on Murika."}
                            </p>

                            <div className="mt-6 flex flex-wrap gap-2">
                                <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-black uppercase text-white/70">
                                    {stream.appStatus || stream.status || "scheduled"}
                                </span>

                                <span className="rounded-full bg-[#f71849]/15 px-3 py-1.5 text-xs font-black uppercase text-[#f71849]">
                                    {paidStream ? formatLiveMoney(amount, currency) : "Free"}
                                </span>
                            </div>

                            <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] text-white/35">
                                        Creator
                                    </p>
                                    <p className="mt-1 text-lg font-black text-white">
                                        {stream.event?.creative_names || "Murika Creator"}
                                    </p>
                                </div>

                                <div>
                                    <p className="text-xs font-black uppercase tracking-[0.2em] text-white/35">
                                        Schedule
                                    </p>
                                    <p className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-white/70">
                                        <CalendarDays className="h-4 w-4 text-[#f71849]" />
                                        {formatDate(stream.event?.startAt)}
                                    </p>
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </section>
        </main>
    );
}
