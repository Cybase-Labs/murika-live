// src/app/[locale]/(core)/browse/videos/[videoId]/page.tsx

'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Lock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import MuxPlayer from '@mux/mux-player-react';
import LoginModal from '@/components/auth/LoginModal';
import Header from '@/components/common/navbar';
import { getAuthToken } from '@/services/auth';
import {
  formatVodMoney,
  getOpenVodVideo,
  getVodPublicPlaybackUrl,
  getVodThumbnail,
  getVodPlayerData,
  isPaidVodVideo,
} from '@/services/vod';

type Props = {
  params: Promise<{
    locale: string;
    videoId: string;
  }>;
};

const PAID_STATUSES = new Set([
  'PAID',
  'SUCCESS',
  'SUCCESSFUL',
  'COMPLETED',
  'CONFIRMED',
  'APPROVED',
]);

const UNPAID_STATUSES = new Set([
  'PENDING',
  'PROCESSING',
  'INITIATED',
  'WAITING',
  'FAILED',
  'CANCELLED',
  'CANCELED',
  'EXPIRED',
  'UNPAID',
]);

function isValidUrl(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function getVideoAmount(video: any) {
  return Number(video?.amount || 0);
}

function contentLooksPaid(video: any) {
  return isPaidVodVideo(video);
}

function getPaymentStatus(video: any) {
  const rawStatus =
    video?.paymentStatus ||
    video?.payment?.status ||
    video?.lastPayment?.status ||
    video?.vodPayment?.status ||
    video?.purchase?.status ||
    '';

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

function isNotFoundError(error: any) {
  return (error?.response?.status || error?.status) === 404;
}

function getMuxPlaybackId(video: any) {
  if (video?.publicPlaybackId) return video.publicPlaybackId;
  if (video?.playbackId) return video.playbackId;

  if (typeof video?.playbackIds?.public === 'string') {
    return video.playbackIds.public;
  }

  const playbackIds = Array.isArray(video?.playbackIds) ? video.playbackIds : [];

  const publicPlayback = playbackIds.find(
    (item: { id?: string; policy?: string }) => item?.policy === 'public'
  );

  if (publicPlayback?.id) return publicPlayback.id;

  return null;
}

function getMuxPosterUrl(video: any) {
  const playbackId = getMuxPlaybackId(video);
  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2`;
}

function VodPosterPreview({ video, className = '' }: { video: any; className?: string }) {
  return (
    <img src={getMuxPosterUrl(video)} alt={video?.title || 'Video preview'} className={className} />
  );
}

function getMuxPlaybackIdFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return '';

  const match = playbackUrl.match(/stream\.mux\.com\/([A-Za-z0-9_-]+)(?:\.m3u8)?/);

  return match?.[1] || '';
}

function getMuxPlaybackTokenFromUrl(playbackUrl?: string) {
  if (!playbackUrl) return '';

  try {
    return new URL(playbackUrl).searchParams.get('token') || '';
  } catch {
    const match = playbackUrl.match(/[?&]token=([^&]+)/);
    return match?.[1] ? decodeURIComponent(match[1]) : '';
  }
}

export default function VodPlayerPage({ params }: Props) {
  const { locale, videoId } = use(params);
  const router = useRouter();

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [playbackUrl, setPlaybackUrl] = useState('');
  const [hasPlaybackError, setHasPlaybackError] = useState(false);
  const [loadingPlayback, setLoadingPlayback] = useState(false);
  const [isSignupModalOpen, setIsSignupModalOpen] = useState(false);

  const payHref = `/${locale}/browse/videos/${videoId}/pay`;

  useEffect(() => {
    const token = getAuthToken?.();

    setIsLoggedIn(Boolean(token));
    setAuthChecked(true);
  }, []);

  const playerQuery = useQuery({
    queryKey: ['vod-player', videoId],
    queryFn: () => getVodPlayerData(videoId),
    enabled: authChecked && isLoggedIn,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const openVideoQuery = useQuery({
    queryKey: ['vod-video-open', videoId],
    queryFn: () => getOpenVodVideo(videoId),
    enabled: authChecked && !isLoggedIn,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const video = isLoggedIn ? playerQuery.data : openVideoQuery.data;

  const userHasPaid = hasPaidAccess(video);
  const userKnownUnpaid = hasKnownUnpaidStatus(video);

  const shouldGoToPay =
    authChecked &&
    isLoggedIn &&
    ((Boolean(video) && contentLooksPaid(video) && !userHasPaid) ||
      (userKnownUnpaid && !userHasPaid));

  const shouldLoginFirst =
    authChecked &&
    !isLoggedIn &&
    Boolean(video) &&
    (contentLooksPaid(video) || !getVodPublicPlaybackUrl(video));

  useEffect(() => {
    if (!authChecked) return;

    if (shouldGoToPay) {
      router.replace(payHref);
    }
  }, [authChecked, shouldGoToPay, router, payHref]);

  const loadPlayback = async () => {
    setHasPlaybackError(false);
    setLoadingPlayback(true);

    const playerUrl =
      isLoggedIn && isValidUrl(playerQuery.data?.playbackUrl)
        ? playerQuery.data.playbackUrl
        : '';
    const directPublicUrl = !isLoggedIn ? getVodPublicPlaybackUrl(video) : '';

    if (playerUrl || directPublicUrl) {
      setPlaybackUrl(playerUrl || directPublicUrl);
      setLoadingPlayback(false);
      return;
    }

    setHasPlaybackError(true);
    setLoadingPlayback(false);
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
    (isLoggedIn && playerQuery.isFetching && !playerQuery.data) ||
    (!isLoggedIn && openVideoQuery.isFetching && !openVideoQuery.data);

  if (isInitialLoading || shouldGoToPay) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <Loader2 className="mx-auto h-9 w-9 animate-spin text-[#ff2b63]" />

          <h1
            className="mt-5 text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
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
    const priceLabel = formatVodMoney(video?.amount, video?.currency === 'USD' ? 'USD' : 'RWF');

    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,43,99,0.14),transparent_30%),linear-gradient(180deg,#070610_0%,#090913_50%,#06050c_100%)] px-4 py-8 text-white md:px-8 lg:px-16">
        <Header forceShow />

        <section className="mx-auto max-w-7xl">
          <div className="mt-36 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d0b16] shadow-2xl">
              <div className="relative aspect-video overflow-hidden">
                <VodPosterPreview video={video} className="h-full w-full object-cover opacity-80" />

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
                    style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
                  >
                    Sign in to watch
                  </h1>

                  <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/70">
                    Sign in or create an account to continue to this video. After that, we will
                    check whether payment is required.
                  </p>
                </div>
              </div>

              <div className="border-t border-white/10 bg-[#0b0a13] p-6">
                <h2
                  className="line-clamp-2 text-2xl font-black uppercase"
                  style={{ fontFamily: 'Glancyr' }}
                >
                  {video?.title || 'Video on demand'}
                </h2>

                <p className="mt-3 text-sm font-medium leading-7 text-white/60">
                  {video?.description || 'Watch this video on demand.'}
                </p>
              </div>
            </div>

            <aside className="h-fit rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(20,18,34,0.96)_0%,rgba(12,10,22,0.98)_100%)] p-6 shadow-2xl backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff2b63]">
                Account required
              </p>

              <h2
                className="mt-4 text-3xl font-black uppercase leading-tight"
                style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
              >
                {video?.title || 'Video on demand'}
              </h2>

              <p className="mt-4 text-sm font-medium leading-7 text-white/60">
                Sign in to unlock the next step for this video.
              </p>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-black text-white/50">Watch access</span>

                  <span className="rounded-full bg-[#ff2b63]/15 px-3 py-1 text-xs font-black uppercase text-[#ff8aa9]">
                    Sign in required
                  </span>
                </div>

                {getVideoAmount(video) > 0 ? (
                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <span className="text-sm font-black text-white/50">Amount</span>

                    <span className="text-xl font-black text-white">{priceLabel}</span>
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
    const videoError = isLoggedIn ? playerQuery.error : openVideoQuery.error;
    const isMissing = isNotFoundError(videoError);
    const isRetrying = playerQuery.isFetching || openVideoQuery.isFetching;

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <h1
            className="text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
          >
            {isMissing ? 'Video not found' : 'We could not load this video'}
          </h1>

          <p className="mt-3 text-sm font-medium text-white/50">
            {isMissing
              ? 'This video is no longer available.'
              : 'Something went wrong while checking your access.'}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!isMissing && (
              <button
                type="button"
                disabled={isRetrying}
                onClick={() => {
                  if (isLoggedIn) void playerQuery.refetch();
                  else void openVideoQuery.refetch();
                }}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff2b63] px-6 py-3 text-sm font-black text-white disabled:opacity-60"
              >
                {isRetrying ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {isRetrying ? 'Retrying' : 'Try again'}
              </button>
            )}

            <Link
              href={`/${locale}/browse/videos`}
              className="inline-flex rounded-full border border-white/15 px-6 py-3 text-sm font-black text-white/80"
            >
              Back to videos
            </Link>
          </div>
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
            key={`${videoId}-${muxPlaybackId || 'mux-src'}-${muxPlaybackToken ? 'signed' : 'public'}`}
            src={playbackUrl}
            playbackId={shouldUsePlaybackId ? muxPlaybackId : undefined}
            poster={getMuxPosterUrl(video)}
            streamType="on-demand"
            autoPlay
            className="absolute inset-0 h-full w-full bg-[#111116]"
            style={{
              width: '100%',
              height: '100%',
              backgroundColor: '#111116',
              ['--media-object-fit' as any]: 'cover',
            }}
            metadata={{
              video_id: String(videoId),
              video_title: video?.title || 'Video on demand',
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
                style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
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
