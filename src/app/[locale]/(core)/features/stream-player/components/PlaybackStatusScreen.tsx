"use client";

import { Loader2, Lock, Users } from "lucide-react";
import type { StreamEventInfo } from "../types";
import { formatViewerCount } from "../utils/formatting";

function getEventCover(event?: StreamEventInfo | null) {
    if (event?.coverImageUrl) return event.coverImageUrl;
    return "/images/hero-image.png";
}

export default function PlaybackStatusScreen({
    event,
    viewerCount,
    blockedMessage,
    isBlocked,
}: {
    event: StreamEventInfo;
    viewerCount?: number;
    blockedMessage?: string;
    isBlocked?: boolean;
}) {
    const poster = getEventCover(event || null);
    const title = event?.title || "Livestream";
    const description = event?.description || "";
    const viewerLabel = formatViewerCount(viewerCount);

    return (
        <main className="fixed inset-0 z-[9999] min-h-screen overflow-hidden bg-black text-white">
            <div className="absolute inset-0">
                <img
                    src={poster}
                    alt={title}
                    className="h-full w-full object-cover object-center"
                />
            </div>

            <div className="absolute inset-0 bg-black/70" />
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.94)_0%,rgba(0,0,0,0.86)_22%,rgba(0,0,0,0.58)_48%,rgba(0,0,0,0.72)_100%)]" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_40%,rgba(247,24,73,0.18),transparent_36%)]" />

            {viewerLabel && (
                <div className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-2xl backdrop-blur md:right-8 md:top-8">
                    <Users className="h-4 w-4 text-[#f71849]" />
                    {viewerLabel}
                </div>
            )}

            <div className="relative z-10 flex min-h-screen items-center">
                <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="max-w-2xl text-left">
                        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-2xl backdrop-blur-md">
                            {isBlocked ? (
                                <Lock className="h-10 w-10 text-[#f71849]" />
                            ) : (
                                <Loader2 className="h-10 w-10 animate-spin text-[#f71849]" />
                            )}
                        </div>

                        <p className="mb-4 text-xs font-black uppercase tracking-[0.45em] text-[#f71849] sm:text-sm">
                            {isBlocked ? "Playback stopped" : "Checking access"}
                        </p>

                        <h1
                            className="max-w-4xl text-left text-xl uppercase leading-[0.95] text-white sm:text-2xl md:text-3xl lg:text-4xl"
                            style={{ fontFamily: 'var(--font-body)' }}
                        >
                            {isBlocked
                                ? "This session is not active"
                                : "Confirming playback session"}
                        </h1>

                        <p className="mt-6 max-w-xl text-left text-lg font-semibold leading-8 text-white/80 sm:text-xl">
                            {isBlocked
                                ? blockedMessage ||
                                "Playback was stopped. Please refresh and try again."
                                : "Please wait while we validate your stream access."}
                        </p>

                        {title && (
                            <p className="mt-8 text-left text-base font-bold text-white/60 sm:text-lg">
                                {title}
                            </p>
                        )}

                        {description && (
                            <p className="mt-3 max-w-2xl text-left text-sm leading-7 text-white/55 sm:text-base">
                                {description}
                            </p>
                        )}

                        {isBlocked && (
                            <div className="mt-8 flex flex-wrap items-center gap-4">
                                <button
                                    type="button"
                                    onClick={() => window.location.reload()}
                                    className="inline-flex h-12 items-center justify-center rounded-full bg-white px-6 text-sm font-black text-black transition hover:bg-white/90"
                                >
                                    Refresh page
                                </button>

                                <button
                                    type="button"
                                    onClick={() => window.history.back()}
                                    className="inline-flex h-12 items-center justify-center rounded-full border border-white/20 bg-white/10 px-6 text-sm font-black text-white backdrop-blur-sm transition hover:bg-white/15"
                                >
                                    Go back
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}