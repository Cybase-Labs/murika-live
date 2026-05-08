// src/app/[locale]/(core)/browse/videos/[videoId]/page.tsx

"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Lock,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getAuthToken } from "@/services/auth";
import {
  getOpenVodVideo,
  getVodPlayback,
  getVodThumbnail,
  getVodVideo,
  watchVodVideo,
} from "@/services/vod";

type Props = {
  params: Promise<{
    locale: string;
    videoId: string;
  }>;
};

const PAID_STATUSES = new Set([
  "PAID",
  "SUCCESS",
  "SUCCESSFUL",
  "COMPLETED",
  "CONFIRMED",
  "APPROVED",
]);

const UNPAID_STATUSES = new Set([
  "PENDING",
  "PROCESSING",
  "INITIATED",
  "WAITING",
  "FAILED",
  "CANCELLED",
  "CANCELED",
  "EXPIRED",
  "UNPAID",
]);

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds)) return "0:00";

  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

function isValidUrl(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function getPlaybackUrlFromResponse(response: any) {
  const data = response?.data ?? response;

  const directUrl = [
    data?.signedPlaybackUrl,
    data?.publicPlaybackUrl,
    data?.watchUrl,
    data?.playbackUrl,
    data?.url,
  ].find(isValidUrl);

  if (directUrl) return directUrl;

  const publicPlaybackId =
    typeof data?.playbackIds?.public === "string"
      ? data.playbackIds.public
      : typeof data?.publicPlaybackId === "string"
        ? data.publicPlaybackId
        : "";

  if (publicPlaybackId) {
    return `https://stream.mux.com/${publicPlaybackId}.m3u8`;
  }

  return "";
}

function getVideoAmount(video: any) {
  return Number(video?.amount || 0);
}

function contentLooksPaid(video: any) {
  return Boolean(video?.isPaidContent) || getVideoAmount(video) > 0;
}

function getPaymentStatus(video: any) {
  const rawStatus =
    video?.paymentStatus ||
    video?.payment?.status ||
    video?.lastPayment?.status ||
    video?.vodPayment?.status ||
    video?.purchase?.status ||
    "";

  return String(rawStatus).toUpperCase();
}

function hasPaidAccess(video: any) {
  if (!video) return false;

  if (video.videoPaid === true) return true;
  if (video.hasPaid === true) return true;
  if (video.isPurchased === true) return true;
  if (video.accessGranted === true) return true;

  const status = getPaymentStatus(video);

  return PAID_STATUSES.has(status);
}

function hasKnownUnpaidStatus(video: any) {
  const status = getPaymentStatus(video);
  return Boolean(status) && UNPAID_STATUSES.has(status);
}

function isPaymentRequiredError(error: any) {
  const statusCode = error?.response?.status || error?.status;
  const message = String(
    error?.response?.data?.message || error?.message || ""
  ).toLowerCase();

  return statusCode === 403 && message.includes("payment required");
}

function getMuxPlaybackId(video: any) {
  if (video?.publicPlaybackId) return video.publicPlaybackId;
  if (video?.playbackId) return video.playbackId;

  if (typeof video?.playbackIds?.public === "string") {
    return video.playbackIds.public;
  }

  const playbackIds = Array.isArray(video?.playbackIds)
    ? video.playbackIds
    : [];

  const publicPlayback = playbackIds.find(
    (item: { id?: string; policy?: string }) => item?.policy === "public"
  );

  if (publicPlayback?.id) return publicPlayback.id;

  return null;
}

function getMuxPosterUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);
  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
}

export default function VodPlayerPage({ params }: Props) {
  const { locale, videoId } = use(params);
  const router = useRouter();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [playbackUrl, setPlaybackUrl] = useState("");
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [loadingPlayback, setLoadingPlayback] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);

  const payHref = `/${locale}/browse/videos/${videoId}/pay`;
  const loginHref = `/${locale}/login?redirectTo=${encodeURIComponent(payHref)}`;

  useEffect(() => {
    const token = getAuthToken?.();

    setIsLoggedIn(Boolean(token));
    setAuthChecked(true);
  }, []);

  /**
   * Protected endpoint:
   * - returns video if user can access it
   * - returns 403 Payment required if paid and unpaid
   */

  // Explicitly type the query result to fix error typing
  type VodVideo = Awaited<ReturnType<typeof getVodVideo>>;
  type VodVideoError = unknown; // Replace with actual error type if available

  const videoQuery = useQuery<VodVideo, VodVideoError>({
    queryKey: ["vod-video", videoId],
    queryFn: () => getVodVideo(videoId),
    enabled: authChecked && isLoggedIn,
    retry: false,
  }) as ReturnType<typeof useQuery<VodVideo, VodVideoError>>;

  /**
   * Open endpoint:
   * used as fallback for metadata, especially when protected endpoint returns 403.
   */

  type OpenVodVideo = Awaited<ReturnType<typeof getOpenVodVideo>>;
  type OpenVodVideoError = unknown; // Replace with actual error type if available

  const openVideoQuery = useQuery<OpenVodVideo, OpenVodVideoError>({
    queryKey: ["vod-video-open", videoId],
    queryFn: () => getOpenVodVideo(videoId),
    enabled:
      authChecked &&
      (!isLoggedIn ||
        videoQuery.isError ||
        Boolean((videoQuery as { error?: unknown }).error && isPaymentRequiredError((videoQuery as { error?: unknown }).error))),
    retry: false,
  });

  const protectedVideo = videoQuery.data;
  const openVideo = openVideoQuery.data;
  const video = protectedVideo || openVideo;

  const protectedPaymentRequired =
    videoQuery.isError && isPaymentRequiredError(videoQuery.error);

  const userHasPaid = hasPaidAccess(protectedVideo);
  const userKnownUnpaid = hasKnownUnpaidStatus(protectedVideo);

  /**
   * ACCESS DECISION:
   * We use payment/access status first.
   * Then we fall back to API 403.
   * Then we use content flags only to decide routing for clearly paid content.
   */
  const shouldGoToPay =
    authChecked &&
    isLoggedIn &&
    Boolean(video) &&
    !userHasPaid &&
    (protectedPaymentRequired ||
      userKnownUnpaid ||
      contentLooksPaid(protectedVideo) ||
      contentLooksPaid(openVideo));

  const shouldLoginFirst =
    authChecked && !isLoggedIn && Boolean(video) && contentLooksPaid(openVideo);

  useEffect(() => {
    if (!authChecked || !video) return;

    if (shouldLoginFirst) {
      router.replace(loginHref);
      return;
    }

    if (shouldGoToPay) {
      router.replace(payHref);
    }
  }, [
    authChecked,
    video,
    shouldLoginFirst,
    shouldGoToPay,
    router,
    loginHref,
    payHref,
  ]);

  const loadPlayback = async () => {
    setHasPlaybackError(false);
    setLoadingPlayback(true);

    try {
      const watchResponse = await watchVodVideo(videoId);
      const watchUrl = getPlaybackUrlFromResponse(watchResponse);

      if (watchUrl) {
        setPlaybackUrl(watchUrl);
        return;
      }

      const playbackResponse = await getVodPlayback(videoId);
      const fallbackUrl = getPlaybackUrlFromResponse(playbackResponse);

      if (!fallbackUrl) {
        throw new Error("No playback URL returned.");
      }

      setPlaybackUrl(fallbackUrl);
    } catch (error) {
      console.error("watch playback failed:", error);

      try {
        const playbackResponse = await getVodPlayback(videoId);
        const fallbackUrl = getPlaybackUrlFromResponse(playbackResponse);

        if (!fallbackUrl) {
          throw new Error("No playback URL returned.");
        }

        setPlaybackUrl(fallbackUrl);
      } catch (finalError) {
        console.error("fallback playback failed:", finalError);
        setHasPlaybackError(true);
      }
    } finally {
      setLoadingPlayback(false);
    }
  };

  useEffect(() => {
    if (!video || !authChecked) return;

    /**
     * Do not load playback while payment/login is still required.
     */
    if (shouldLoginFirst || shouldGoToPay) return;

    loadPlayback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video?.id, authChecked, shouldLoginFirst, shouldGoToPay]);

  useEffect(() => {
    const videoEl = videoRef.current;

    if (!videoEl || !playbackUrl) return;

    if (typeof playbackUrl !== "string") {
      setHasPlaybackError(true);
      return;
    }

    let hls: any;
    let cancelled = false;

    async function attachPlayback() {
      if (!videoEl) return;

      try {
        videoEl.volume = volume;
        videoEl.muted = muted;
        videoEl.playsInline = true;

        if (playbackUrl.includes(".m3u8")) {
          if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
            videoEl.src = playbackUrl;
          } else {
            const Hls = (await import("hls.js")).default;

            if (cancelled) return;

            if (Hls.isSupported()) {
              hls = new Hls({
                enableWorker: true,
                maxBufferLength: 60,
                maxMaxBufferLength: 600,
                lowLatencyMode: false,
              });

              hls.loadSource(playbackUrl);
              hls.attachMedia(videoEl);

              hls.on(Hls.Events.ERROR, (_event: any, data: any) => {
                console.error("HLS playback error:", data);

                if (data?.fatal) {
                  setHasPlaybackError(true);
                }
              });
            } else {
              videoEl.src = playbackUrl;
            }
          }
        } else {
          videoEl.src = playbackUrl;
        }

        videoEl.load();
      } catch (error) {
        console.error("attachPlayback failed:", error);
        setHasPlaybackError(true);
      }
    }

    attachPlayback();

    return () => {
      cancelled = true;

      try {
        if (hls) hls.destroy();
      } catch { }

      try {
        videoEl.pause();
        videoEl.removeAttribute("src");
        videoEl.load();
      } catch { }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playbackUrl]);

  useEffect(() => {
    const videoEl = videoRef.current;

    if (!videoEl) return;

    const onTime = () => setCurrentTime(videoEl.currentTime);
    const onMeta = () => setDuration(videoEl.duration || 0);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onVolume = () => {
      setVolume(videoEl.volume);
      setMuted(videoEl.muted);
    };

    videoEl.addEventListener("timeupdate", onTime);
    videoEl.addEventListener("loadedmetadata", onMeta);
    videoEl.addEventListener("durationchange", onMeta);
    videoEl.addEventListener("play", onPlay);
    videoEl.addEventListener("pause", onPause);
    videoEl.addEventListener("volumechange", onVolume);

    return () => {
      videoEl.removeEventListener("timeupdate", onTime);
      videoEl.removeEventListener("loadedmetadata", onMeta);
      videoEl.removeEventListener("durationchange", onMeta);
      videoEl.removeEventListener("play", onPlay);
      videoEl.removeEventListener("pause", onPause);
      videoEl.removeEventListener("volumechange", onVolume);
    };
  }, [playbackUrl]);

  useEffect(() => {
    let timer: number | undefined;

    if (playing && controlsVisible) {
      timer = window.setTimeout(() => setControlsVisible(false), 3000);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [playing, controlsVisible]);

  const progress = useMemo(() => {
    if (!duration) return 0;
    return Math.min(100, Math.max(0, (currentTime / duration) * 100));
  }, [currentTime, duration]);

  const togglePlay = () => {
    const videoEl = videoRef.current;

    if (!videoEl) return;

    if (videoEl.paused) {
      videoEl.play().catch((error) => console.error("play failed:", error));
    } else {
      videoEl.pause();
    }
  };

  const skip = (seconds: number) => {
    const videoEl = videoRef.current;

    if (!videoEl) return;

    videoEl.currentTime = Math.max(
      0,
      Math.min(duration || 0, videoEl.currentTime + seconds)
    );
  };

  const toggleMute = () => {
    const videoEl = videoRef.current;

    if (!videoEl) return;

    videoEl.muted = !videoEl.muted;
  };

  const handleVolume = (value: number) => {
    const videoEl = videoRef.current;

    if (!videoEl) return;

    videoEl.volume = value;
    videoEl.muted = value === 0;
  };

  const handleSeek = (value: number) => {
    const videoEl = videoRef.current;

    if (!videoEl || !duration) return;

    videoEl.currentTime = (value / 100) * duration;
  };

  const toggleFullscreen = () => {
    const shell = shellRef.current;

    if (!shell) return;

    if (!document.fullscreenElement) {
      shell.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const isInitialLoading =
    !authChecked ||
    (isLoggedIn && videoQuery.isLoading) ||
    (!isLoggedIn && openVideoQuery.isLoading);

  if (isInitialLoading || shouldLoginFirst || shouldGoToPay) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#ff2b63]" />

          <h1
            className="mt-5 text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: "Glancyr, Impact, sans-serif" }}
          >
            Checking access
          </h1>

          <p className="mt-3 text-sm font-medium text-white/50">
            We are checking your payment status before opening the player.
          </p>
        </div>
      </main>
    );
  }

  if (!video) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <h1
            className="text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: "Glancyr, Impact, sans-serif" }}
          >
            Video not found
          </h1>

          <Link
            href={`/${locale}/browse/videos`}
            className="mt-6 inline-flex rounded-full bg-[#ff2b63] px-6 py-3 text-sm font-black text-white"
          >
            Back to videos
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white">
      <section
        ref={shellRef}
        className="relative flex min-h-screen flex-col bg-black"
        onMouseMove={() => setControlsVisible(true)}
      >
        <video
          ref={videoRef}
          className="h-screen w-full bg-black object-contain"
          poster={getMuxPosterUrl(video)}
          playsInline
          onClick={togglePlay}
        />

        {loadingPlayback && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/70">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-10 w-10 animate-spin text-[#ff2b63]" />

              <p className="text-sm font-black uppercase tracking-[0.2em] text-white/50">
                Preparing playback
              </p>
            </div>
          </div>
        )}

        {hasPlaybackError && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/90 p-6 text-center">
            <div className="max-w-md">
              <h2
                className="text-2xl font-black uppercase md:text-4xl"
                style={{ fontFamily: "Glancyr, Impact, sans-serif" }}
              >
                Playback unavailable
              </h2>

              <p className="mt-3 text-sm font-medium leading-6 text-white/60">
                We could not start playback for this video. Please try again.
              </p>

              <button
                type="button"
                onClick={loadPlayback}
                className="mt-6 inline-flex rounded-full bg-[#ff2b63] px-6 py-3 text-sm font-black text-white"
              >
                Retry playback
              </button>
            </div>
          </div>
        )}

        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/75 to-transparent p-4 transition-opacity ${controlsVisible || !playing ? "opacity-100" : "opacity-0"
            }`}
        >
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(event) => handleSeek(Number(event.target.value))}
            className="mb-4 h-1 w-full accent-[#ff2b63]"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black transition hover:scale-105"
              >
                {playing ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="h-5 w-5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => skip(-10)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <RotateCcw className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => skip(10)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <RotateCw className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={toggleMute}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                {muted || volume === 0 ? (
                  <VolumeX className="h-5 w-5" />
                ) : (
                  <Volume2 className="h-5 w-5" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={muted ? 0 : volume}
                onChange={(event) => handleVolume(Number(event.target.value))}
                className="hidden w-24 accent-[#ff2b63] md:block"
              />

              <span className="text-xs font-black text-white/70">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden max-w-md text-right md:block">
                <p className="line-clamp-1 text-sm font-black">
                  {video.title}
                </p>

                <p className="line-clamp-1 text-xs text-white/50">
                  {video.description}
                </p>
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <Maximize2 className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <Link
          href={`/${locale}/browse/videos`}
          className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-black text-white backdrop-blur transition hover:bg-black/80"
        >
          <ArrowLeft className="h-8 w-8 text-white" />
        </Link>
      </section>
    </main>
  );
}