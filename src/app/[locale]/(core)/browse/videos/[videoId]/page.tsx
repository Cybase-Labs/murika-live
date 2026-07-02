// src/app/[locale]/(core)/browse/videos/[videoId]/page.tsx

"use client";

import { use, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Lock,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import MuxPlayer from "@mux/mux-player-react";
import LoginModal from "@/components/auth/LoginModal";
import Header from "@/components/common/navbar";
import { getAuthToken } from "@/services/auth";
import {
  formatVodMoney,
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

function getMuxPreviewUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);

  if (!playbackId) return "";

  return `https://stream.mux.com/${playbackId}.m3u8`;
}

function MuxPreviewVideo({
  video,
  className = "",
}: {
  video: any;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const previewUrl = useMemo(() => getMuxPreviewUrl(video), [video]);
  const posterUrl = useMemo(() => getMuxPosterUrl(video), [video]);

  useEffect(() => {
    const videoEl = videoRef.current;

    if (!videoEl || !previewUrl) return;

    let hls: any;
    let cancelled = false;

    async function attachPreview() {
      if (!videoEl) return;

      try {
        videoEl.muted = true;
        videoEl.loop = true;
        videoEl.playsInline = true;
        videoEl.autoplay = true;

        if (previewUrl.includes(".m3u8")) {
          if (videoEl.canPlayType("application/vnd.apple.mpegurl")) {
            videoEl.src = previewUrl;
          } else {
            const Hls = (await import("hls.js")).default;

            if (cancelled) return;

            if (Hls.isSupported()) {
              hls = new Hls({
                enableWorker: true,
                lowLatencyMode: false,
                maxBufferLength: 20,
              });

              hls.loadSource(previewUrl);
              hls.attachMedia(videoEl);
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

    attachPreview();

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
  }, [previewUrl]);

  if (!previewUrl) {
    return (
      <img
        src={posterUrl}
        alt={video?.title || "Video preview"}
        className={className}
      />
    );
  }

  return (
    <video
      ref={videoRef}
      poster={posterUrl}
      muted
      loop
      playsInline
      autoPlay
      className={className}
    />
  );
}

function getMuxPlaybackIdFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return "";

  const match = playbackUrl.match(/stream\.mux\.com\/([A-Za-z0-9_-]+)(?:\.m3u8)?/);

  return match?.[1] || "";
}

function getMuxPlaybackTokenFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return "";

  try {
    return new URL(playbackUrl).searchParams.get("token") || "";
  } catch {
    const match = playbackUrl.match(/[?&]token=([^&]+)/);
    return match?.[1] ? decodeURIComponent(match[1]) : "";
  }
}

export default function VodPlayerPage({ params }: Props) {
  const { locale, videoId } = use(params);
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [playbackUrl, setPlaybackUrl] = useState("");
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);

  const payHref = `/${locale}/browse/videos/${videoId}/pay`;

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
    authChecked &&
    !isLoggedIn &&
    Boolean(video) &&
    contentLooksPaid(openVideo);

  useEffect(() => {
    if (!authChecked || !video) return;

    if (shouldGoToPay) {
      router.replace(payHref);
    }
  }, [
    authChecked,
    video,
    shouldLoginFirst,
    shouldGoToPay,
    router,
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

  const isInitialLoading =
    !authChecked ||
    (isLoggedIn && videoQuery.isLoading) ||
    (!isLoggedIn && openVideoQuery.isLoading);

  if (isInitialLoading || shouldGoToPay) {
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

  if (shouldLoginFirst) {
    const priceLabel = formatVodMoney(
      video?.amount,
      video?.currency === "USD" ? "USD" : "RWF",
    );

    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,43,99,0.14),transparent_30%),linear-gradient(180deg,#070610_0%,#090913_50%,#06050c_100%)] px-4 py-8 text-white md:px-8 lg:px-16">
        <Header forceShow />

        <section className="mx-auto max-w-7xl">
          <div className="mt-36 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d0b16] shadow-2xl">
              <div className="relative aspect-video overflow-hidden">
                <MuxPreviewVideo
                  video={video}
                  className="h-full w-full object-cover opacity-80"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0912] via-black/45 to-black/10" />

                <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                  <span className="rounded-full bg-[#ff2b63] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff2b63]/30">
                    Sign in to watch
                  </span>

                  {getVideoAmount(video) > 0 ? (
                    <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-black uppercase text-white/85 backdrop-blur">
                      {priceLabel}
                    </span>
                  ) : null}
                </div>

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur">
                    <Lock className="h-9 w-9 text-[#ff2b63]" />
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  <h1
                    className="max-w-3xl text-3xl font-black uppercase leading-tight md:text-5xl"
                    style={{ fontFamily: "Glancyr, Impact, sans-serif" }}
                  >
                    Sign in to watch
                  </h1>

                  <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/70">
                    Sign in or create an account to continue to this video.
                    After that, we will check whether payment is required.
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 bg-[#0b0a13] p-6">
                <h2 className="line-clamp-2 text-2xl font-black uppercase">
                  {video?.title || "Video on demand"}
                </h2>

                <p className="mt-3 text-sm font-medium leading-7 text-white/60">
                  {video?.description || "Watch this video on demand."}
                </p>
              </div>
            </div>

            <aside className="h-fit rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(20,18,34,0.96)_0%,rgba(12,10,22,0.98)_100%)] p-6 shadow-2xl backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff2b63]">
                Account required
              </p>

              <h2
                className="mt-4 text-3xl font-black uppercase leading-tight"
                style={{ fontFamily: "Glancyr, Impact, sans-serif" }}
              >
                {video?.title || "Video on demand"}
              </h2>

              <p className="mt-4 text-sm font-medium leading-7 text-white/60">
                Sign in to unlock the next step for this video.
              </p>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-black text-white/50">
                    Watch access
                  </span>

                  <span className="rounded-full bg-[#ff2b63]/15 px-3 py-1 text-xs font-black uppercase text-[#ff8aa9]">
                    Sign in required
                  </span>
                </div>

                {getVideoAmount(video) > 0 ? (
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <span className="text-sm font-black text-white/50">
                      Amount
                    </span>

                    <span className="text-xl font-black text-white">
                      {priceLabel}
                    </span>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={() => setIsSignupModalOpen(true)}
                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#ff2b63] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#ff2b63]/25 transition hover:bg-[#e61e55]"
              >
                Sign in to watch
              </button>

              <Link
                href={`/${locale}/browse/videos`}
                className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-black text-white transition hover:bg-white/10"
              >
                Back to videos
              </Link>
            </aside>
          </div>
        </section>

        <LoginModal
          isOpen={isSignupModalOpen}
          onClose={() => setIsSignupModalOpen(false)}
          onLoginSuccess={() => {
            setIsSignupModalOpen(false);
            setIsLoggedIn(true);
            router.refresh();
          }}
        />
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

  const muxPlaybackId = getMuxPlaybackIdFromUrl(playbackUrl);
  const muxPlaybackToken = getMuxPlaybackTokenFromUrl(playbackUrl);
  const shouldUsePlaybackId = Boolean(muxPlaybackId && !muxPlaybackToken);

  return (
    <main className="fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#111116] text-white">
      <section className="relative h-full w-full overflow-hidden bg-[#111116]">
        {playbackUrl && !hasPlaybackError && (
          <MuxPlayer
            key={`${videoId}-${muxPlaybackId || "mux-src"}-${muxPlaybackToken ? "signed" : "public"}`}
            src={playbackUrl}
            playbackId={shouldUsePlaybackId ? muxPlaybackId : undefined}
            poster={getMuxPosterUrl(video)}
            streamType="on-demand"
            autoPlay
            className="absolute inset-0 h-full w-full bg-[#111116]"
            style={{
              width: "100%",
              height: "100%",
              backgroundColor: "#111116",
              ["--media-object-fit" as any]: "cover",
            }}
            metadata={{
              video_id: String(videoId),
              video_title: video?.title || "Video on demand",
            }}
            onError={() => setHasPlaybackError(true)}
          />
        )}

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

        <Link
          href={`/${locale}/browse/videos`}
          className="absolute left-4 top-4 z-20 inline-flex h-12 w-12 items-center justify-center rounded-full text-white/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] transition hover:scale-105 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70 md:left-6 md:top-6"
          aria-label="Back to videos"
        >
          <ArrowLeft className="h-9 w-9" strokeWidth={2.3} />
        </Link>
      </section>
    </main>
  );
}
