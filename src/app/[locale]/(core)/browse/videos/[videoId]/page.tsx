// src/app/[locale]/(core)/browse/videos/[videoId]/page.tsx

"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import MuxPlayer from "@mux/mux-player-react";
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
