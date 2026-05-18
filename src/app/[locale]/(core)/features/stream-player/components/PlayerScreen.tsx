"use client";

import MuxPlayer from "@mux/mux-player-react";
import { Users } from "lucide-react";
import LiveStreamCaptureProtection from "@/components/media/LiveStreamCaptureProtection";
import type { PlaybackResponse, StreamEventInfo } from "../types";
import { formatViewerCount } from "../utils/formatting";
import {
    getMuxPlaybackIdFromUrl,
    getMuxPlaybackTokenFromUrl,
} from "../utils/mux";
import PlaybackStatusScreen from "./PlaybackStatusScreen";
import StreamGiftButton from "./StreamGiftButton";

export default function PlayerScreen({
    event,
    playback,
    autoplay,
    viewerCount,
    playbackActive,
    playbackBlockedMessage,
    playerRenderKey,
    streamId,
    currency,
    isReplay = false,
}: {
    event: StreamEventInfo;
    playback: PlaybackResponse;
    autoplay: boolean;
    viewerCount?: number;
    playbackActive: boolean;
    playbackBlockedMessage?: string;
    playerRenderKey: number;
    streamId: string;
    currency: string;
    isReplay?: boolean;
}) {
    const playbackUrl = playback.playbackUrl || "";
    const muxPlaybackId =
        playback.playbackId || getMuxPlaybackIdFromUrl(playbackUrl);
    const muxPlaybackToken = getMuxPlaybackTokenFromUrl(playbackUrl);
    const shouldUsePlaybackId = Boolean(muxPlaybackId && !muxPlaybackToken);
    const viewerLabel = formatViewerCount(viewerCount);

    if (!playbackActive || !playbackUrl) {
        return (
            <PlaybackStatusScreen
                event={event}
                viewerCount={viewerCount}
                blockedMessage={playbackBlockedMessage}
                isBlocked={Boolean(playbackBlockedMessage)}
            />
        );
    }

    return (
        <main className="fixed inset-0 z-[9999] h-[100dvh] w-screen overflow-hidden bg-black text-white">
            <LiveStreamCaptureProtection className="h-full w-full">
                <MuxPlayer
                    key={`${playerRenderKey}-${muxPlaybackId || "mux-src"}-${muxPlaybackToken ? "signed" : "public"
                        }`}
                    src={playbackUrl}
                    playbackId={shouldUsePlaybackId ? muxPlaybackId : undefined}
                    muted={false}
                    autoPlay={autoplay}
                    streamType={isReplay ? "on-demand" : "live"}
                    className="h-full w-full"
                    style={{
                        width: "100%",
                        height: "100%",
                        backgroundColor: "black",
                        ["--media-object-fit" as any]: "cover",
                    }}
                />
            </LiveStreamCaptureProtection>

            {!isReplay && viewerLabel && (
                <div className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-2xl backdrop-blur md:right-8 md:top-8">
                    <Users className="h-4 w-4 text-[#f71849]" />
                    {viewerLabel}
                </div>
            )}

            {!isReplay && (
                <StreamGiftButton streamId={streamId} currency={currency} />
            )}
        </main>
    );
}
