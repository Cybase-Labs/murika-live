"use client";

import { useEffect, useRef } from "react";

type Props = {
    src?: string;
    poster?: string;
    autoPlay?: boolean;
    muted?: boolean;
    controls?: boolean;
    loop?: boolean;
    className?: string;
};

export default function MuxHlsVideo({
    src,
    poster,
    autoPlay = true,
    muted = true,
    controls = false,
    loop = false,
    className = "",
}: Props) {
    const videoRef = useRef<HTMLVideoElement | null>(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !src) return;

        let hls: any = null;
        let mounted = true;

        async function setup() {
            if (!video || !src) return;
            try {
                video.muted = muted;
                video.playsInline = true;
                video.preload = "metadata";
                video.loop = loop;

                if (src.includes(".m3u8")) {
                    if (video.canPlayType("application/vnd.apple.mpegurl")) {
                        video.src = src;
                    } else {
                        const Hls = (await import("hls.js")).default;

                        if (!mounted) return;

                        if (Hls.isSupported()) {
                            hls = new Hls({
                                enableWorker: true,
                                lowLatencyMode: true,
                                backBufferLength: 30,
                            });

                            hls.loadSource(src);
                            hls.attachMedia(video);
                        } else {
                            video.src = src;
                        }
                    }
                } else {
                    video.src = src;
                }

                if (autoPlay) {
                    await video.play().catch(() => { });
                }
            } catch {
                // Keep poster visible.
            }
        }

        setup();

        return () => {
            mounted = false;

            try {
                if (hls) hls.destroy();
            } catch { }

            try {
                video.pause();
                video.removeAttribute("src");
                video.load();
            } catch { }
        };
    }, [src, muted, autoPlay, loop]);

    return (
        <video
            ref={videoRef}
            poster={poster}
            controls={controls}
            controlsList="nodownload noplaybackrate noremoteplayback"
            disablePictureInPicture
            disableRemotePlayback
            playsInline
            draggable={false}
            className={className}
        />
    );
}
