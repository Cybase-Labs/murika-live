// src/app/[locale]/(core)/browse/videos/[videoId]/pay/page.tsx

'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, CreditCard, Loader2, Lock, RefreshCcw } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { getAuthToken } from '@/services/auth';
import {
  getIremboInvoiceNumber,
  getIremboPublicKey,
  openIremboPayWidget,
} from '@/components/payments/IremboPayCheckout';
import {
  getPaymentStatus as readPaymentStatus,
  pollPayment,
} from '@/app/[locale]/(core)/features/stream-player/api/payments';
import {
  formatVodMoney,
  getOpenVodVideo,
  getVodThumbnail,
  getVodPlayerData,
  isPaidVodVideo,
  payForVodVideo,
} from '@/services/vod';

type Props = {
  params: Promise<{ locale: string; videoId: string }>;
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

type VodPaymentProvider = 'irembo' | 'mobile_money';

const VOD_PAYMENT_PROVIDER: VodPaymentProvider =
  process.env.NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER === 'mobile_money' ? 'mobile_money' : 'irembo';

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

function getPaymentId(payment: any) {
  return (
    payment?.id ||
    payment?.paymentId ||
    payment?.payment_id ||
    payment?.data?.id ||
    payment?.data?.paymentId ||
    ''
  );
}

function isSuccessStatus(status: string) {
  return PAID_STATUSES.has(String(status || '').toUpperCase());
}

function isFailedStatus(status: string) {
  return ['FAILED', 'CANCELLED', 'CANCELED', 'EXPIRED'].includes(
    String(status || '').toUpperCase()
  );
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
  const message = String(error?.response?.data?.message || error?.message || '').toLowerCase();

  return statusCode === 403 && message.includes('payment required');
}

function getErrorMessage(error: any, fallback: string) {
  const raw = error?.response?.data?.message ?? error?.message;
  const text = Array.isArray(raw) ? raw.join(' ') : String(raw || '');

  return text.trim() || fallback;
}

function isNotFoundError(error: any) {
  return (error?.response?.status || error?.status) === 404;
}

function normalizePhone(value: string) {
  const cleaned = value.replace(/\s+/g, '').replace(/-/g, '');

  if (cleaned.startsWith('+250')) return `250${cleaned.slice(4)}`;
  if (cleaned.startsWith('250')) return cleaned;
  if (cleaned.startsWith('0')) return `250${cleaned.slice(1)}`;

  return cleaned;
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

export default function VodPaymentPage({ params }: Props) {
  const { locale, videoId } = use(params);

  const router = useRouter();
  const queryClient = useQueryClient();

  const [authChecked, setAuthChecked] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [phone, setPhone] = useState('');
  const [paymentCreated, setPaymentCreated] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentId, setPaymentId] = useState('');
  const [paymentButtonLabel, setPaymentButtonLabel] = useState('Pay now');

  const isIremboPayment = VOD_PAYMENT_PROVIDER === 'irembo';
  const isPhoneValid = isValidPhoneNumber(normalizePhone(phone), 'RW');

  const playerHref = `/${locale}/browse/videos/${videoId}`;
  const loginHref = `/${locale}/login?redirectTo=${encodeURIComponent(
    `/${locale}/browse/videos/${videoId}/pay`
  )}`;

  useEffect(() => {
    const token = getAuthToken?.();

    setIsLoggedIn(Boolean(token));
    setAuthChecked(true);
  }, []);

  /**
   * Open endpoint for display.
   * This avoids 403 before payment.
   */
  const playerQuery = useQuery({
    queryKey: ['vod-player', videoId, 'access'],
    queryFn: () => getVodPlayerData(videoId, false),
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
  const displayVideo = video;
  const accessGranted = hasPaidAccess(video);
  const openVideoLooksPaid = contentLooksPaid(video);
  const accessKnownUnpaid = hasKnownUnpaidStatus(video) || (isLoggedIn && openVideoLooksPaid && !accessGranted);

  const shouldSkipPay =
    authChecked &&
    Boolean(video) &&
    (!openVideoLooksPaid || (isLoggedIn && accessGranted));

  useEffect(() => {
    if (!authChecked) return;

    if (shouldSkipPay) {
      router.replace(playerHref);
    }
  }, [authChecked, shouldSkipPay, router, playerHref]);

  const paymentMutation = useMutation({
    mutationFn: async () => {
      const formattedPhone = isIremboPayment ? '' : normalizePhone(phone);

      if (!isIremboPayment) {
        if (!formattedPhone) {
          throw new Error('Enter the mobile money number to charge.');
        }

        if (!isValidPhoneNumber(formattedPhone, 'RW')) {
          throw new Error('Enter a valid Rwandan mobile money number, for example 0788123456.');
        }
      }

      return payForVodVideo(videoId, {
        provider: VOD_PAYMENT_PROVIDER,
        ...(formattedPhone ? { phone: formattedPhone } : {}),
      });
    },
    onMutate: () => {
      setPaymentError('');
      setPaymentButtonLabel(
        isIremboPayment ? 'Creating IremboPay invoice...' : 'Starting payment...'
      );
    },
    onSuccess: async (payment: any) => {
      setPaymentCreated(true);

      await queryClient.invalidateQueries({ queryKey: ['vod-player', videoId] });
      await queryClient.invalidateQueries({
        queryKey: ['vod-video-open', videoId],
      });
      await queryClient.invalidateQueries({ queryKey: ['vod-videos'] });

      const createdPaymentId = getPaymentId(payment);
      setPaymentId(createdPaymentId);

      if (!isIremboPayment) {
        setPaymentButtonLabel('Check payment status');
        return;
      }

      const invoiceNumber = getIremboInvoiceNumber(payment);
      const iremboPublicKey = getIremboPublicKey(payment);

      if (!createdPaymentId) {
        throw new Error('Payment was created, but no payment ID was returned.');
      }

      if (!invoiceNumber) {
        throw new Error('Payment was created, but no IremboPay invoice number was returned.');
      }

      if (!iremboPublicKey) {
        throw new Error('IremboPay public key is not configured.');
      }

      setPaymentButtonLabel('Opening IremboPay...');

      await openIremboPayWidget({
        invoiceNumber,
        publicKey: iremboPublicKey,
        onSuccess: () => {
          setPaymentButtonLabel('Checking payment...');
          void checkPaymentStatus(createdPaymentId);
        },
        onError: (error: any) => {
          const message =
            error?.errors?.[0]?.detail ||
            error?.message ||
            'IremboPay could not complete this payment.';

          setPaymentError(message);
          setPaymentButtonLabel('Pay with IremboPay');
        },
      });

      setPaymentButtonLabel('Waiting for IremboPay...');
    },
    onError: (error: any) => {
      setPaymentError(getErrorMessage(error, 'We could not start the payment. Please try again.'));
      setPaymentButtonLabel(isIremboPayment ? 'Pay with IremboPay' : 'Pay now');
    },
  });

  const checkPaymentStatus = async (paymentIdToPoll = paymentId) => {
    setCheckingPayment(true);
    setPaymentError('');

    try {
      if (paymentIdToPoll) {
        let paymentStatus = await readPaymentStatus(paymentIdToPoll);
        let status = getPaymentStatus(paymentStatus);
        if (!isSuccessStatus(status) && !isFailedStatus(status)) {
          paymentStatus = await pollPayment(paymentIdToPoll);
          status = getPaymentStatus(paymentStatus);
        }

        if (isSuccessStatus(status)) {
          router.push(playerHref);
          return;
        }

        if (status === 'EXPIRED') {
          setPaymentCreated(false);
          setPaymentId('');
          setPaymentError('This payment request expired. Start a new payment to unlock the video.');
          setPaymentButtonLabel(isIremboPayment ? 'Pay with IremboPay' : 'Pay now');
          return;
        }

        if (isFailedStatus(status)) {
          setPaymentError('The payment failed. Please try again or choose another payment method.');
          return;
        }
      }

      const result = await playerQuery.refetch();
      const freshVideo = result.data;

      if (hasPaidAccess(freshVideo)) {
        router.push(playerHref);
        return;
      }

      if (hasKnownUnpaidStatus(freshVideo)) {
        setPaymentError(
          `Payment status is ${getPaymentStatus(
            freshVideo
          )}. Complete the prompt on your phone, then check again.`
        );
        return;
      }

      setPaymentError(
        'Payment is still processing. This page will continue checking automatically.'
      );
    } catch (error: any) {
      if (isPaymentRequiredError(error)) {
        setPaymentError(
          'Payment is not confirmed yet. Complete the prompt on your phone, then check again.'
        );
      } else {
        setPaymentError(
          getErrorMessage(error, 'Could not check payment status. Please try again.')
        );
      }
    } finally {
      setCheckingPayment(false);
    }
  };

  useEffect(() => {
    if (!paymentCreated || !paymentId) return;

    let stopped = false;
    let timer: number | undefined;
    let attempts = 0;

    const checkWebhookStatus = async () => {
      try {
        const payment = await readPaymentStatus(paymentId);
        const status = getPaymentStatus(payment);

        if (isSuccessStatus(status)) {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: ['vod-player', videoId] }),
            queryClient.invalidateQueries({ queryKey: ['vod-video-open', videoId] }),
            queryClient.invalidateQueries({ queryKey: ['vod-videos'] }),
          ]);
          if (!stopped) router.replace(playerHref);
          return;
        }

        if (isFailedStatus(status)) {
          if (!stopped) {
            setPaymentError(
              'The payment did not complete. Please try again or choose another payment method.'
            );
            setPaymentButtonLabel(isIremboPayment ? 'Pay with IremboPay' : 'Pay now');
          }
          return;
        }
      } catch {
        // Keep checking: payment notifications can arrive while the user is on
        // this page, and transient network errors should not stop confirmation.
      }

      attempts += 1;
      if (!stopped && attempts < 150) {
        timer = window.setTimeout(checkWebhookStatus, 2_000);
      } else if (!stopped) {
        setPaymentButtonLabel('Check payment status');
      }
    };

    timer = window.setTimeout(checkWebhookStatus, 500);
    return () => {
      stopped = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [isIremboPayment, paymentCreated, paymentId, playerHref, queryClient, router, videoId]);

  const loading =
    !authChecked ||
    (isLoggedIn && playerQuery.isFetching && !playerQuery.data) ||
    (!isLoggedIn && openVideoQuery.isFetching && !openVideoQuery.data);

  if (loading || shouldSkipPay) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] text-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-9 w-9 animate-spin text-[#ff2b63]" />
          <p className="text-sm font-black uppercase tracking-[0.2em] text-white/40">
            Checking access
          </p>
        </div>
      </main>
    );
  }

  const videoLoadError = isLoggedIn ? playerQuery.error : openVideoQuery.error;
  if (videoLoadError || !displayVideo) {
    const isMissing = isNotFoundError(videoLoadError);
    const isRetrying = isLoggedIn ? playerQuery.isFetching : openVideoQuery.isFetching;

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#070610] px-4 text-white">
        <div className="max-w-lg text-center">
          <h1
            className="text-3xl font-black uppercase md:text-5xl"
            style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
          >
            {isMissing ? 'Video not found' : 'We could not load this video'}
          </h1>

          <p className="mt-3 text-sm font-medium leading-6 text-white/50">
            {isMissing
              ? 'It may have been removed or made private.'
              : 'There was a problem reaching the video service.'}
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
                <Loader2 className={`h-4 w-4 ${isRetrying ? 'animate-spin' : 'hidden'}`} />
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

  if (!isLoggedIn) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,43,99,0.14),transparent_30%),linear-gradient(180deg,#070610_0%,#090913_50%,#06050c_100%)] px-4 py-8 text-white md:px-8 lg:px-16">
        <section className="mx-auto max-w-7xl">
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d0b16] shadow-2xl">
              <div className="relative aspect-video overflow-hidden">
                <VodPosterPreview
                  video={displayVideo}
                  className="h-full w-full object-cover opacity-80"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0912] via-black/45 to-black/10" />

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur">
                    <Lock className="h-9 w-9 text-[#ff2b63]" />
                  </div>
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8">
                  <h1
                    className="text-3xl font-black uppercase leading-tight md:text-5xl"
                    style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
                  >
                    Login before payment
                  </h1>

                  <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/70">
                    You need to sign in before paying for this video.
                  </p>
                </div>
              </div>
            </div>

            <aside className="h-fit rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur">
              <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff2b63]">
                Account required
              </p>

              <h2
                className="mt-4 text-3xl font-black uppercase leading-tight"
                style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
              >
                {displayVideo.title}
              </h2>

              <p className="mt-4 text-sm font-medium leading-7 text-white/60">
                {displayVideo.description}
              </p>

              <p className="mt-6 text-4xl font-black text-[#ff2b63]">
                {formatVodMoney(displayVideo.amount, displayVideo.currency)}
              </p>

              <Link
                href={loginHref}
                className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-[#ff2b63] px-6 py-4 text-sm font-black text-white shadow-lg shadow-[#ff2b63]/25 transition hover:bg-[#e61e55]"
              >
                Login to pay
              </Link>
            </aside>
          </div>
        </section>
      </main>
    );
  }

  const currentStatus = getPaymentStatus(video);
  const statusLabel = accessGranted
    ? 'Access granted'
    : currentStatus
      ? `Status: ${currentStatus}`
      : accessKnownUnpaid
        ? 'Payment required'
        : 'Payment required';

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(255,43,99,0.14),transparent_30%),linear-gradient(180deg,#070610_0%,#090913_50%,#06050c_100%)] px-4 py-8 text-white md:px-8 lg:px-16">
      <section className="mx-auto max-w-7xl">
        <div className="mt-36 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#0d0b16] shadow-2xl">
            <div className="relative aspect-video overflow-hidden">
              <VodPosterPreview
                video={displayVideo}
                className="h-full w-full object-cover opacity-80"
              />

              <div className="absolute inset-0 bg-gradient-to-t from-[#0a0912] via-black/45 to-black/10" />

              <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#ff2b63] px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg shadow-[#ff2b63]/30">
                  Pay to watch
                </span>

                <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1.5 text-xs font-black uppercase text-white/85 backdrop-blur">
                  {formatVodMoney(displayVideo.amount, displayVideo.currency)}
                </span>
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
                  Unlock this video
                </h1>

                <p className="mt-3 max-w-xl text-sm font-medium leading-6 text-white/70">
                  Pay first to access the player. After payment succeeds, check your access and
                  continue watching.
                </p>
              </div>
            </div>

            <div className="border-t border-white/10 bg-[#0b0a13] p-6">
              <h2
                className="line-clamp-2 text-2xl font-black uppercase"
                style={{ fontFamily: 'Glancyr' }}
              >
                {displayVideo.title}
              </h2>

              <p className="mt-3 text-sm font-medium leading-7 text-white/60">
                {displayVideo.description}
              </p>
            </div>
          </div>

          <aside className="h-fit rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,rgba(20,18,34,0.96)_0%,rgba(12,10,22,0.98)_100%)] p-6 shadow-2xl backdrop-blur">
            {paymentCreated ? (
              <div className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-500/10 text-green-400">
                  <CheckCircle2 className="h-8 w-8" />
                </div>

                <h2
                  className="mt-5 text-2xl font-black uppercase"
                  style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
                >
                  Payment initiated
                </h2>

                <p className="mt-3 text-sm leading-6 text-white/60">
                  Complete the{' '}
                  {isIremboPayment ? 'IremboPay checkout' : 'mobile money prompt on your phone'}. We
                  check for confirmation automatically and will open the player as soon as it
                  arrives.
                </p>

                {paymentError ? (
                  <div className="mt-5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-left">
                    <p className="text-sm font-bold leading-6 text-red-200">{paymentError}</p>
                  </div>
                ) : null}

                <button
                  type="button"
                  disabled={checkingPayment}
                  onClick={() => checkPaymentStatus()}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff2b63] px-5 py-4 text-sm font-black text-white transition hover:bg-[#e61e55] disabled:opacity-50"
                >
                  {checkingPayment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCcw className="h-4 w-4" />
                  )}
                  {checkingPayment ? 'Checking payment…' : 'Check payment status now'}
                </button>

                <Link
                  href={playerHref}
                  className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-black text-white transition hover:bg-white/10"
                >
                  Go to player
                </Link>
              </div>
            ) : (
              <>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff2b63]">
                  Payment required
                </p>

                <h2
                  className="mt-4 text-3xl font-black uppercase leading-tight"
                  style={{ fontFamily: 'Glancyr, Impact, sans-serif' }}
                >
                  {displayVideo.title}
                </h2>

                <p className="mt-4 text-sm font-medium leading-7 text-white/60">
                  Pay with {isIremboPayment ? 'IremboPay' : 'mobile money'} to unlock this video.
                </p>

                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-black text-white/50">Payment access</span>

                    <span className="rounded-full bg-[#ff2b63]/15 px-3 py-1 text-xs font-black uppercase text-[#ff8aa9]">
                      {statusLabel}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <span className="text-sm font-black text-white/50">Amount</span>

                    <span className="text-xl font-black text-white">
                      {formatVodMoney(displayVideo.amount, displayVideo.currency)}
                    </span>
                  </div>
                </div>

                {!isIremboPayment && (
                  <label className="mt-7 block">
                    <span className="text-sm font-black text-white/80">Mobile money phone</span>

                    <input
                      value={phone}
                      onChange={event => setPhone(event.target.value)}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="079 or 250788123456"
                      className="mt-2 h-12 w-full rounded-2xl border border-white/10 bg-white/10 px-4 text-sm font-bold text-white outline-none placeholder:text-white/30 focus:border-[#ff2b63] focus:ring-4 focus:ring-[#ff2b63]/10"
                    />

                    {phone.trim() && !isPhoneValid ? (
                      <span className="mt-2 block text-xs font-medium text-red-300">
                        Enter a valid Rwandan number, for example 0788123456.
                      </span>
                    ) : null}
                  </label>
                )}

                {paymentError ? (
                  <div className="mt-4 rounded-2xl border border-red-500/20 bg-red-500/10 p-4">
                    <p className="text-sm font-bold leading-6 text-red-200">{paymentError}</p>
                  </div>
                ) : null}

                <button
                  type="button"
                  disabled={(!isIremboPayment && !isPhoneValid) || paymentMutation.isPending}
                  onClick={() => paymentMutation.mutate()}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff2b63] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#ff2b63]/25 transition hover:bg-[#e61e55] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {paymentMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4" />
                  )}
                  {paymentMutation.isPending
                    ? paymentButtonLabel
                    : isIremboPayment
                      ? 'Pay with IremboPay'
                      : 'Pay now'}
                </button>

                <button
                  type="button"
                  disabled={checkingPayment}
                  onClick={() => checkPaymentStatus()}
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-black text-white transition hover:bg-white/10 disabled:opacity-50"
                >
                  {checkingPayment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCcw className="h-4 w-4" />
                  )}
                  Check payment status
                </button>
              </>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}
