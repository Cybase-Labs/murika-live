"use client";

import { useEffect, useRef } from "react";
import Hls from "hls.js";

const HLS_LIVE_CONFIG = {
    enableWorker: true,
    lowLatencyMode: false,
    maxBufferLength: 30,
    maxMaxBufferLength: 120,
    liveSyncDurationCount: 4,
    liveMaxLatencyDurationCount: 30,
    maxLiveSyncPlaybackRate: 1,
    liveBackBufferLength: 600,
    fragLoadingTimeOut: 8000,
    fragLoadingMaxRetry: 6,
    fragLoadingRetryDelay: 500,
    manifestLoadingTimeOut: 8000,
    manifestLoadingMaxRetry: 3,
} as const;

export function usePlaybackSession({
    videoRef,
    playbackUrl,
    autoplay,
    muted,
    onFirstFrame,
    onBufferingChange,
}: {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    playbackUrl: string;
    autoplay: boolean;
    muted: boolean;
    onFirstFrame?: () => void;
    onBufferingChange?: (value: boolean) => void;
}) {
    const hlsRef = useRef<Hls | null>(null);

    useEffect(() => {
        const video = videoRef.current;

        if (!video || !playbackUrl) return;

        let destroyed = false;

        const isHls = playbackUrl.includes(".m3u8");

        const cleanup = () => {
            try {
                hlsRef.current?.destroy();
                hlsRef.current = null;
            } catch { }
        };

        cleanup();

        video.muted = muted;
        video.playsInline = true;

        const playIfNeeded = () => {
            if (!autoplay || destroyed) return;
            video.play().catch(() => { });
        };

        if (!isHls || !Hls.isSupported()) {
            video.src = playbackUrl;
            playIfNeeded();
            return cleanup;
        }

        const hls = new Hls(HLS_LIVE_CONFIG);
        hlsRef.current = hls;

        hls.loadSource(playbackUrl);
        hls.attachMedia(video);

        hls.once(Hls.Events.MANIFEST_PARSED, playIfNeeded);

        hls.on(Hls.Events.ERROR, (_, data) => {
            if (!data.fatal) return;

            if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
                return;
            }

            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                hls.startLoad();
                return;
            }

            cleanup();
        });

        return () => {
            destroyed = true;
            cleanup();
        };
    }, [autoplay, muted, playbackUrl, videoRef]);

    useEffect(() => {
        const video = videoRef.current;

        if (!video) return;

        const handleWaiting = () => onBufferingChange?.(true);
        const handlePlaying = () => {
            onBufferingChange?.(false);
            onFirstFrame?.();
        };
        const handleLoadedData = () => onFirstFrame?.();

        video.addEventListener("waiting", handleWaiting);
        video.addEventListener("playing", handlePlaying);
        video.addEventListener("canplay", handlePlaying);
        video.addEventListener("loadeddata", handleLoadedData);

        return () => {
            video.removeEventListener("waiting", handleWaiting);
            video.removeEventListener("playing", handlePlaying);
            video.removeEventListener("canplay", handlePlaying);
            video.removeEventListener("loadeddata", handleLoadedData);
        };
    }, [onBufferingChange, onFirstFrame, videoRef]);
}