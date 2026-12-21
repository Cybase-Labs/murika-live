'use client';

import { API_BASE_URL } from '@/config/api';
import {
  MIKE_KAYIHURA_EVENT_DESCRIPTION,
  MIKE_KAYIHURA_EVENT_TITLE,
  MIKE_KAYIHURA_ORGANIZER_NAME,
  MIKE_KAYIHURA_PROFILE_IMAGE_URL,
  isMikeKayihuraStream,
} from '@/config/mikeKayihuraStream';
import { FormEvent, use, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  CalendarDays,
  Check,
  CreditCard,
  Gift,
  Heart,
  Loader2,
  ListVideo,
  Lock,
  MessageCircle,
  Phone,
  Radio,
  ShieldCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import MuxPlayer from '@mux/mux-player-react';
import { io } from 'socket.io-client';
import { formatCurrencyAmount } from '@/lib/currency';

import Header from '@/components/common/navbar';
import LoginModal from '@/components/auth/LoginModal';
import LiveStreamCaptureProtection from '@/components/media/LiveStreamCaptureProtection';
import {
  getIremboInvoiceNumber,
  getIremboPublicKey,
  openIremboPayWidget,
} from '@/components/payments/IremboPayCheckout';
import { getAuthToken, getProfileData } from '@/services/auth';
import { getLivestreamSocketUrl, type LivestreamStatusUpdate } from '@/services/livestream-socket';
import { getLivestreams, type LiveStream } from '@/services/live-events';
import {
  getVodThumbnail,
  listVodVideos,
  type VodVideo,
} from '@/services/vod';

const RAW_API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  API_BASE_URL;
type StreamPaymentProvider = 'irembo' | 'mobile_money';
const STREAM_PAYMENT_PROVIDER: StreamPaymentProvider =
  process.env.NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER === 'mobile_money' ? 'mobile_money' : 'irembo';
const PAYMENT_DEBUG_ENABLED = process.env.NEXT_PUBLIC_PAYMENT_DEBUG === 'true';

function buildApiUrl(path: string) {
  const base = RAW_API_BASE_URL.replace(/\/+$/, '');

  if (base.endsWith('/v1') && path.startsWith('/v1/')) {
    return `${base}${path.replace(/^\/v1/, '')}`;
  }

  return `${base}${path}`;
}

function createClientUuid(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getOrCreatePlaybackClientId() {
  if (typeof window === 'undefined') {
    return 'server';
  }

  const key = 'murikaPlaybackClientId';
  const existing = window.sessionStorage.getItem(key);

  if (existing) {
    return existing;
  }

  const next = createClientUuid('playback');

  window.sessionStorage.setItem(key, next);
  return next;
}

function getOrCreatePlaybackDeviceId() {
  if (typeof window === 'undefined') {
    return 'server-device';
  }

  const key = 'murikaPlaybackDeviceId';
  const existing = window.localStorage.getItem(key);

  if (existing) {
    return existing;
  }

  const next = createClientUuid('device');
  window.localStorage.setItem(key, next);
  return next;
}

function getAuthUserHint() {
  const token = getAuthToken?.();

  if (!token) return '';

  try {
    const [, rawPayload] = token.split('.');
    if (!rawPayload) return '';

    const normalized = rawPayload.replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(atob(normalized));

    return String(json?.sub || json?.userId || json?.user_id || json?.id || json?.uid || '');
  } catch {
    return '';
  }
}

function getViewerIdentityIds() {
  const ids = new Set<string>();
  const authHint = getAuthUserHint();

  if (authHint) ids.add(authHint.toLowerCase());

  try {
    const profile = getProfileData?.();

    for (const candidate of [
      profile?.user_id,
      profile?.userId,
      profile?.id,
      profile?.creative_profile_id,
      profile?.creativeProfileId,
      profile?.profile?.user_id,
    ]) {
      if (typeof candidate === 'string' && candidate) ids.add(candidate.toLowerCase());
    }
  } catch {
    // Ignore malformed cached profile data.
  }

  return Array.from(ids);
}

function getPlaybackLockKey(streamId: string) {
  return `murika:active-playback:${streamId}`;
}

const PAID_WATCHED_STREAMS_STORAGE_KEY = 'murikaPaidWatchedStreams';
const PAYMENT_CONFIRMATION_POLL_INTERVAL_MS = 2_000;
const PAYMENT_CONFIRMATION_MAX_POLLS = 20;
const STREAM_NOT_VIEWABLE_YET = 'The stream is not available for viewing yet';

function getDuplicatePlaybackMessage() {
  return 'This stream is already playing in another tab or device. Close the other playback session and refresh this page.';
}

function wait(milliseconds: number) {
  return new Promise(resolve => window.setTimeout(resolve, milliseconds));
}

type Props = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{
    autoplay?: string;
    token?: string;
    streamId?: string;
    eventId?: string;
    source?: string;
    title?: string;
    artist?: string;
    image?: string;
    startAt?: string;
  }>;
};

type OrganizerProfileDetails = {
  displayName?: string;
  name?: string;
  official_name?: string;
  stage_name?: string;
  username?: string;
  avatarUrl?: string;
  avatar_file_id?: string;
  avatarFileId?: string;
  profile_image_file_id?: string;
  profile_image_url?: string;
  avatar_url?: string;
  profileImageFileId?: string;
  profileImageUrl?: string;
};

type EventDetails = {
  id: string;
  eventId?: string;
  title: string;
  description?: string;
  startAt?: string;
  endAt?: string;
  format?: string;
  location?: string;
  onlineLink?: string;
  externalRegistrationLink?: string;
  isLivestream?: boolean;
  needsTechnicalSupport?: boolean;
  coverImageUrl?: string;
  coverImageFileId?: string;
  organiserUserId?: string;
  creative_profile_id?: string;
  creativeProfileId?: string;
  capacity?: number;
  registrationsCount?: number;
  ticketMode?: string;
  visibility?: string;
  status?: string;
  creative_names?: string | string[];
  organiserProfile?: OrganizerProfileDetails;
  organizerProfile?: EventDetails['organiserProfile'];
  ticketOptions?: Array<{
    id?: string;
    name?: string;
    price?: string | number;
    currency?: string;
  }>;
  streamPrice?: string | number;
  stream_price?: string | number;
  livestreamPrice?: string | number;
  livestream_price?: string | number;
  livestream?: {
    streamPrice?: string | number;
    stream_price?: string | number;
    price?: string | number;
    currency?: string;
    event?: EventDetails;
  };
};

type RecordedLivestreamAsset = {
  id?: string;
  muxAssetId?: string;
  status?: string;
  duration?: number;
  liveStreamId?: string;
  streamStatus?: string;
  playbackPolicy?: string;
  playbackId?: string;
  playbackIds?: Array<{
    id?: string;
    policy?: string;
  }>;
  event?: Partial<EventDetails> & {
    id?: string;
    eventId?: string;
    userId?: string;
    creative_names?: string | string[];
    coverImageUrl?: string;
    coverImageFileId?: string;
    streamPrice?: string | number;
  };
  createdAt?: string;
  updatedAt?: string;
  [key: string]: any;
};

type StreamWatchResponse = {
  playbackUrl?: string;
  playbackPolicy?: string;
  playbackId?: string;
  sessionId?: string;
  playbackSessionId?: string;
  playback_session_id?: string;
  session?: { id?: string; sessionId?: string };
  url?: string;
  hlsUrl?: string;
  streamUrl?: string;
  isLive?: boolean;
  isReplay?: boolean;
  status?: string;
  eventId?: string;
  event_id?: string;
  event?: EventDetails;
  streamPrice?: string | number;
  stream_price?: string | number;
  livestreamPrice?: string | number;
  livestream_price?: string | number;
  livestream?: {
    eventId?: string;
    event_id?: string;
    streamPrice?: string | number;
    stream_price?: string | number;
    price?: string | number;
    currency?: string;
    event?: EventDetails;
  };
  liveStream?: {
    eventId?: string;
    event_id?: string;
    streamPrice?: string | number;
    stream_price?: string | number;
    price?: string | number;
    currency?: string;
    event?: EventDetails;
  };
  asset?: RecordedLivestreamAsset;
  payment?: {
    hasPaid?: boolean;
    status?: string;
    paymentId?: string;
    payment_id?: string;
    message?: string;
    providerMessage?: string;
    failureReason?: string;
    reason?: string;
  } | null;
  [key: string]: any;
};

type StreamSignedUrlResponse = {
  url?: string;
  playbackUrl?: string;
  expiresAt?: string;
  expiresIn?: number;
  [key: string]: any;
};

type PaymentResponse = {
  id?: string;
  paymentId?: string;
  referenceType?: string;
  referenceId?: string;
  userId?: string;
  amount?: string | number;
  currency?: string;
  status?: string;
  provider?: string;
  providerPaymentId?: string;
  providerRaw?: any;
  phone?: string;
  paymentCode?: string;
  createdAt?: string;
  updatedAt?: string;
  data?: {
    id?: string;
    paymentId?: string;
    status?: string;
    [key: string]: any;
  };
  [key: string]: any;
};

type GiftResponse = {
  id?: string;
  status?: string;
  paymentStatus?: string;
  paymentId?: string;
  providerPaymentId?: string;
  streamId?: string;
  phoneNumber?: string;
  amount?: string | number;
  message?: string;
  createdAt?: string;
  payment?: {
    id?: string;
    status?: string;
    providerPaymentId?: string;
  };
  data?: {
    id?: string;
    status?: string;
    paymentStatus?: string;
    paymentId?: string;
    providerPaymentId?: string;
    streamId?: string;
    phoneNumber?: string;
    amount?: string | number;
    message?: string;
    createdAt?: string;
    payment?: {
      id?: string;
      status?: string;
      providerPaymentId?: string;
    };
    [key: string]: any;
  };
  [key: string]: any;
};

type GiftStatsResponse = {
  totalGifts?: number;
  totalAmount?: number;
  totalStars?: number;
  total_stars?: number;
  stars?: number;
  topSenders?: Array<{
    userId?: string;
    phoneNumber?: string;
    phone?: string;
    giftCount?: number;
    totalAmount?: number;
    amount?: number;
    message?: string;
    createdAt?: string;
  }>;
  recentGifts?: Array<{
    id?: string;
    phoneNumber?: string;
    phone?: string;
    amount?: number | string;
    message?: string;
    createdAt?: string;
    status?: string;
  }>;
  data?: {
    totalGifts?: number;
    totalAmount?: number;
    totalStars?: number;
    total_stars?: number;
    stars?: number;
    topSenders?: Array<{
      userId?: string;
      phoneNumber?: string;
      phone?: string;
      giftCount?: number;
      totalAmount?: number;
      amount?: number;
      message?: string;
      createdAt?: string;
    }>;
    recentGifts?: Array<{
      id?: string;
      phoneNumber?: string;
      phone?: string;
      amount?: number | string;
      message?: string;
      createdAt?: string;
      status?: string;
    }>;
  };
  [key: string]: any;
};

type GiftListResponse = {
  data?:
    | GiftResponse[]
    | {
        data?: GiftResponse[];
        gifts?: GiftResponse[];
        items?: GiftResponse[];
        rows?: GiftResponse[];
        results?: GiftResponse[];
        [key: string]: any;
      };
  gifts?: GiftResponse[];
  items?: GiftResponse[];
  rows?: GiftResponse[];
  results?: GiftResponse[];
  [key: string]: any;
};

async function apiFetch<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers);

  headers.set('Accept', 'application/json');

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (options.auth !== false && token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(buildApiUrl(path), {
    ...options,
    headers,
    cache: 'no-store',
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error: any = new Error(payload?.message || response.statusText || 'Request failed');

    error.status = response.status;
    error.statusCode = payload?.statusCode || response.status;
    error.data = payload;
    error.response = {
      status: response.status,
      data: payload,
    };

    throw error;
  }

  return (payload?.data ?? payload) as T;
}

function getPublicEventById(eventId: string, token?: string) {
  const params = new URLSearchParams();

  if (token) {
    params.set('token', token);
  }

  const queryString = params.toString();

  return apiFetch<EventDetails>(`/v1/events/${eventId}${queryString ? `?${queryString}` : ''}`, {
    auth: false,
  });
}

function getPublicCreatorProfile(profileId: string) {
  return apiFetch<OrganizerProfileDetails>(`/v1/profiles/${encodeURIComponent(profileId)}`, {
    auth: false,
  });
}

function getLivestreamEventInfo(eventId: string) {
  return apiFetch<any>(`/v1/events/${eventId}/livestream/eventInfo`);
}

function watchRecordedLivestreamAsset(assetId: string) {
  return apiFetch<StreamWatchResponse>(`/v1/events/assets/${assetId}/watch`);
}

function getAssetPlaybackId(asset?: RecordedLivestreamAsset | null) {
  if (!asset) return '';

  if (asset.playbackId) return asset.playbackId;
  if ((asset as any).publicPlaybackId) return (asset as any).publicPlaybackId;
  if ((asset as any).muxPlaybackId) return (asset as any).muxPlaybackId;

  const playbackIds = Array.isArray(asset.playbackIds)
    ? asset.playbackIds
    : Array.isArray((asset as any).playback_ids)
      ? (asset as any).playback_ids
      : [];

  const publicPlayback = playbackIds.find((playback: any) => playback?.policy === 'public');

  const signedPlayback = playbackIds.find((playback: any) => playback?.policy === 'signed');

  return publicPlayback?.id || signedPlayback?.id || playbackIds?.[0]?.id || '';
}

function getRouteEventFallback(
  query?: Props['searchParams'] extends Promise<infer Search> ? Search : never,
  fallbackId?: string
): EventDetails {
  return {
    id: query?.eventId || fallbackId || 'livestream',
    eventId: query?.eventId,
    title: query?.title || 'Livestream',
    description: '',
    startAt: query?.startAt,
    coverImageUrl: query?.image,
    creative_names: query?.artist || 'Murika Creator',
    status: 'scheduled',
    isLivestream: true,
    streamPrice: 0,
    ticketOptions: [],
  };
}

function buildRecordedReplayWatchData(
  watchResponse: StreamWatchResponse,
  assetId: string,
  fallbackEvent?: EventDetails
): StreamWatchResponse {
  const asset: RecordedLivestreamAsset = watchResponse.asset || {};
  const hasPaymentField = Object.prototype.hasOwnProperty.call(watchResponse, 'payment');
  const playbackId = getAssetPlaybackId(asset);
  const event = watchResponse.event || asset.event || fallbackEvent || {};
  const eventTitle = event.title || fallbackEvent?.title || 'Recorded Replay';
  const coverImageUrl =
    event.coverImageUrl ||
    (event.coverImageFileId ? buildApiUrl(`/v1/files/stream/id/${event.coverImageFileId}`) : '') ||
    fallbackEvent?.coverImageUrl ||
    (playbackId
      ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`
      : '/images/hero-image.png');

  const replayEvent: EventDetails = {
    id: event.id || event.eventId || asset.id || asset.muxAssetId || assetId || 'replay',
    eventId: event.eventId || event.id || fallbackEvent?.eventId || asset.id || asset.muxAssetId,
    title: eventTitle,
    description: event.description || '',
    startAt: event.startAt || asset.createdAt || fallbackEvent?.startAt,
    endAt: event.endAt || asset.updatedAt,
    coverImageUrl,
    coverImageFileId: event.coverImageFileId,
    creative_names:
      event.creative_names ||
      (Array.isArray((event as any).creativeNames) ? (event as any).creativeNames : undefined) ||
      'Murika Creator',
    status: event.status || asset.streamStatus || 'ended',
    isLivestream: false,
    streamPrice: 0,
    ticketOptions: [],
  };

  return {
    ...watchResponse,
    playbackUrl:
      watchResponse.playbackUrl ||
      watchResponse.hlsUrl ||
      watchResponse.streamUrl ||
      watchResponse.url ||
      (playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : ''),
    playbackPolicy: watchResponse.playbackPolicy || asset.playbackPolicy || 'signed',
    playbackId,
    isLive: false,
    isReplay: true,
    status: watchResponse.status || asset.status || 'ready',
    eventId: replayEvent.id,
    event: replayEvent,
    asset,
    payment: hasPaymentField
      ? watchResponse.payment
      : watchResponse.playbackUrl || watchResponse.hlsUrl || watchResponse.streamUrl || watchResponse.url
        ? {
            hasPaid: true,
            status: 'SUCCESS',
          }
        : null,
  };
}

function getStreamWatchAccess(
  streamId: string,
  options?: {
    clientPlaybackId?: string;
    deviceId?: string;
    userHint?: string;
  }
) {
  const params = new URLSearchParams({
    playbackPolicy: 'signed',
    singleActiveSession: 'true',
    oneDeviceOnly: 'true',
    replaceExisting: 'true',
    forceTakeover: 'true',
    takeoverPolicy: 'LATEST_WINS',
    sessionScope: 'USER_STREAM',
  });

  if (options?.clientPlaybackId) {
    params.set('clientPlaybackId', options.clientPlaybackId);
  }

  if (options?.deviceId) {
    params.set('deviceId', options.deviceId);
  }

  if (options?.userHint) {
    params.set('userHint', options.userHint);
  }

  return apiFetch<StreamWatchResponse>(`/v1/events/streams/${streamId}/watch?${params.toString()}`);
}

function getSignedStreamPlaybackUrl(streamId: string) {
  return apiFetch<StreamSignedUrlResponse>(`/v1/events/streams/${streamId}/signed-url`);
}

function payForLivestream(
  streamId: string,
  body: {
    phone?: string;
    provider?: StreamPaymentProvider;
  } = {}
) {
  return apiFetch<PaymentResponse>(`/v1/events/streams/${streamId}/pay`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

function sendStreamGift(
  streamId: string,
  body: {
    amount: number;
    phoneNumber?: string;
    message?: string;
    stars: number;
    provider?: StreamPaymentProvider;
  }
) {
  return apiFetch<GiftResponse>('/v1/gifts', {
    method: 'POST',
    body: JSON.stringify({
      streamId,
      phoneNumber: body.phoneNumber || undefined,
      amount: body.amount,
      message: body.message || undefined,
      stars: body.stars,
      provider: body.provider,
    }),
  });
}

function getStreamGiftStats(streamId: string) {
  return apiFetch<GiftStatsResponse>(`/v1/gifts/stream/${streamId}/stats`);
}

function getStreamGifts(streamId: string, page = 1, limit = 50) {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return apiFetch<GiftListResponse>(`/v1/gifts/stream/${streamId}?${params.toString()}`);
}

function getGiftPaymentId(gift?: GiftResponse | null) {
  return (
    gift?.paymentId ||
    gift?.payment?.id ||
    gift?.data?.paymentId ||
    gift?.data?.payment?.id ||
    gift?.id ||
    gift?.data?.id ||
    ''
  );
}

function getGiftStatus(gift?: GiftResponse | null) {
  return String(
    gift?.paymentStatus ||
      gift?.status ||
      gift?.payment?.status ||
      gift?.data?.paymentStatus ||
      gift?.data?.status ||
      gift?.data?.payment?.status ||
      ''
  ).toUpperCase();
}

function isGiftSuccess(gift?: GiftResponse | null) {
  const status = getGiftStatus(gift);

  return ['SUCCESS', 'SUCCESSFUL', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(status);
}

function isGiftFailed(gift?: GiftResponse | null) {
  const status = getGiftStatus(gift);

  return [
    'FAILED',
    'FAILURE',
    'CANCELLED',
    'CANCELED',
    'EXPIRED',
    'DECLINED',
    'REJECTED',
    'REFUNDED',
  ].includes(status);
}

function getGiftArrayFromSource(source: any): any[] {
  if (!source || typeof source !== 'object') return [];

  if (Array.isArray(source)) return source;

  const keys = ['recentGifts', 'recent_gifts', 'gifts', 'items', 'rows', 'results'];

  for (const key of keys) {
    if (Array.isArray(source[key])) return source[key];
  }

  if (source.data && source.data !== source) {
    return getGiftArrayFromSource(source.data);
  }

  return [];
}

function getDetailedGiftRows(items: any[]) {
  return items.flatMap(item => {
    const nestedGifts = getGiftArrayFromSource(item);

    if (nestedGifts.length) {
      return nestedGifts.map(gift => ({
        ...gift,
        phoneNumber: gift.phoneNumber || gift.phone || item.phoneNumber || item.phone,
        phone: gift.phone || gift.phoneNumber || item.phone || item.phoneNumber,
      }));
    }

    return [item];
  });
}

function getDetailedGiftRowsFromSenders(senders: any[]) {
  return senders.flatMap(sender =>
    getGiftArrayFromSource(sender).map(gift => ({
      ...gift,
      phoneNumber: gift.phoneNumber || gift.phone || sender.phoneNumber || sender.phone,
      phone: gift.phone || gift.phoneNumber || sender.phone || sender.phoneNumber,
    }))
  );
}

function expandAggregateSenderGifts(senders: any[]) {
  return senders.flatMap((sender, senderIndex) => {
    const giftCount = Number(sender.giftCount || sender.totalGifts || 0);

    if (!Number.isFinite(giftCount) || giftCount <= 1) return [];

    const amount = Number(sender.totalAmount || sender.amount || 0);
    const amountPerGift = Number.isFinite(amount) && amount > 0 ? amount / giftCount : 0;

    return Array.from({ length: giftCount }, (_, giftIndex) => ({
      ...sender,
      id: `${sender.userId || sender.phoneNumber || sender.phone || senderIndex}-${giftIndex}`,
      amount: amountPerGift,
      totalAmount: undefined,
      message: `Gift ${giftIndex + 1} of ${giftCount}`,
      createdAt: sender.createdAt,
    }));
  });
}

function normalizeGiftStats(stats?: GiftStatsResponse | null) {
  const data = stats?.data || stats || {};
  const totalAmount = Number(data?.totalAmount || 0);
  const explicitTotalStars = Number(data?.totalStars || data?.total_stars || data?.stars || 0);

  return {
    totalGifts: Number(data?.totalGifts || 0),
    totalAmount,
    totalStars:
      Number.isFinite(explicitTotalStars) && explicitTotalStars > 0
        ? explicitTotalStars
        : getStarsForGiftAmount(totalAmount),
    topSenders: Array.isArray(data?.topSenders) ? data.topSenders : [],
    recentGifts: getDetailedGiftRows(getGiftArrayFromSource(data)),
  };
}

function maskGiftPhone(value?: string) {
  if (!value) return 'Supporter';

  const clean = value.replace(/\s+/g, '');

  if (clean.length <= 5) return clean;

  return `${clean.slice(0, 3)}***${clean.slice(-3)}`;
}

function logPaymentDebug(label: string, data: Record<string, any>) {
  if (!PAYMENT_DEBUG_ENABLED) return;

  console.debug(`[STREAM PAYMENT DEBUG] ${label}`, {
    at: new Date().toISOString(),
    ...data,
  });
}

function pollPaymentStatus(paymentId: string) {
  const endpoint = `/v1/payments/status/${paymentId}`;

  return apiFetch<PaymentResponse>(endpoint)
    .then(response => {
      logPaymentDebug('backend payment status response', {
        endpoint,
        paymentId,
        parsedStatus: getPaymentStatus(response),
        response,
      });

      return response;
    })
    .catch(error => {
      logPaymentDebug('backend payment status error', {
        endpoint,
        paymentId,
        status: error?.status || error?.response?.status,
        data: error?.data || error?.response?.data,
        message: error?.message,
      });

      throw error;
    });
}

function normalizePhone(phone: string) {
  const value = phone.trim().replace(/\s+/g, '');

  if (value.startsWith('+250')) return value.replace('+', '');
  if (value.startsWith('250')) return value;
  if (value.startsWith('0')) return value;

  return value;
}

function getSavedPaymentPhone() {
  if (typeof window === 'undefined') return '';

  const readPhone = (value: any): string => {
    if (!value) return '';

    if (typeof value === 'string' || typeof value === 'number') {
      return normalizePhone(String(value));
    }

    if (typeof value !== 'object') return '';

    return readPhone(
      value.phone ||
        value.phoneNumber ||
        value.phone_number ||
        value.mobileMoneyPhone ||
        value.mobile_money_phone ||
        value.user?.phone ||
        value.user?.phoneNumber ||
        value.profile?.phone ||
        value.profile?.phoneNumber
    );
  };

  const storageKeys = [
    'signupPhone',
    'userPhone',
    'phone',
    'fullProfile',
    'profile',
    'user',
    'authUser',
  ];

  for (const key of storageKeys) {
    const rawValue = window.localStorage.getItem(key) || window.sessionStorage.getItem(key);

    if (!rawValue) continue;

    try {
      const parsedPhone = readPhone(JSON.parse(rawValue));

      if (parsedPhone) return parsedPhone;
    } catch {
      const plainPhone = readPhone(rawValue);

      if (plainPhone) return plainPhone;
    }
  }

  return '';
}

function normalizeCreativeNames(value?: string | string[]) {
  if (Array.isArray(value)) return value.join(', ');
  return value || '';
}

function formatMoney(amount?: number | string, currency = 'RWF') {
  const value = Number(amount || 0);

  if (value <= 0) return 'Free';

  return formatCurrencyAmount(value, currency);
}

function formatDate(value?: string) {
  if (!value) return 'To be announced';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'To be announced';

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getEventCover(event?: EventDetails | null) {
  if (event?.coverImageFileId) {
    return buildApiUrl(`/v1/files/stream/id/${event.coverImageFileId}`);
  }

  if (event?.coverImageUrl) {
    return event.coverImageUrl;
  }

  return '/images/hero-image.png';
}

function getOrganiserProfileImage(event?: EventDetails | null) {
  const profile = event?.organiserProfile || event?.organizerProfile;
  const fileId =
    profile?.profile_image_file_id ||
    profile?.profileImageFileId ||
    profile?.avatar_file_id ||
    profile?.avatarFileId;
  const streamedImage = fileId ? `/api/files/stream/id/${encodeURIComponent(fileId)}` : '';

  return (
    streamedImage ||
    profile?.profile_image_url ||
    profile?.profileImageUrl ||
    profile?.avatar_url ||
    profile?.avatarUrl ||
    ''
  );
}

function getRecordingIdFromWatchData(watchData?: StreamWatchResponse | null) {
  const data = watchData as any;
  const values = [
    data?.recordingId,
    data?.recording_id,
    data?.assetId,
    data?.asset_id,
    data?.activeAssetId,
    data?.active_asset_id,
    data?.muxAssetId,
    data?.mux_asset_id,
    Array.isArray(data?.recentAssetIds) ? data.recentAssetIds[0] : undefined,
    Array.isArray(data?.recent_asset_ids) ? data.recent_asset_ids[0] : undefined,
    data?.asset?.id,
    data?.asset?.muxAssetId,
    data?.asset?.mux_asset_id,
    data?.livestream?.activeAssetId,
    data?.livestream?.active_asset_id,
    Array.isArray(data?.livestream?.recentAssetIds)
      ? data.livestream.recentAssetIds[0]
      : undefined,
    data?.liveStream?.activeAssetId,
    data?.liveStream?.active_asset_id,
    Array.isArray(data?.liveStream?.recentAssetIds)
      ? data.liveStream.recentAssetIds[0]
      : undefined,
  ];

  const recordingId = values.find(value => typeof value === 'string' && value.trim());

  return recordingId ? String(recordingId) : '';
}

function savePaidWatchedStream(item: {
  streamId: string;
  event?: EventDetails | null;
  playbackId?: string;
  recordingId?: string;
}) {
  if (typeof window === 'undefined' || !item.streamId || !item.event) return;

  try {
    const raw = window.localStorage.getItem(PAID_WATCHED_STREAMS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed : [];
    const event = item.event;
    const filtered = list.filter((entry: any) => entry?.streamId !== item.streamId);

    window.localStorage.setItem(
      PAID_WATCHED_STREAMS_STORAGE_KEY,
      JSON.stringify(
        [
          {
            id: item.streamId,
            streamId: item.streamId,
            eventId: event.id || event.eventId || '',
            title: event.title || 'Livestream',
            artist: getOrganizerName(event),
            ownerImage: getOrganiserProfileImage(event),
            image: getEventCover(event),
            playbackId: item.playbackId || '',
            recordingId: item.recordingId || '',
            assetId: item.recordingId || '',
            watchedAt: new Date().toISOString(),
            startAt: event.startAt || '',
            endAt: event.endAt || '',
            ticketMode: event.ticketMode || 'PAID',
          },
          ...filtered,
        ].slice(0, 20)
      )
    );

    window.dispatchEvent(new Event('murika:paid-watched-streams-updated'));
  } catch {
    // Non-critical local library cache.
  }
}

function getOrganizerName(event?: EventDetails | null) {
  if (isMikeKayihuraStream(event?.id || event?.eventId, event?.eventId)) {
    return MIKE_KAYIHURA_ORGANIZER_NAME;
  }

  return (
    normalizeCreativeNames(event?.creative_names) ||
    event?.organizerProfile?.displayName ||
    event?.organizerProfile?.name ||
    event?.organizerProfile?.official_name ||
    event?.organizerProfile?.stage_name ||
    event?.organiserProfile?.displayName ||
    event?.organiserProfile?.name ||
    event?.organiserProfile?.official_name ||
    event?.organiserProfile?.stage_name ||
    'Murika'
  );
}

function getOrganizerAvatar(event?: EventDetails | null) {
  if (isMikeKayihuraStream(event?.id || event?.eventId, event?.eventId)) {
    return MIKE_KAYIHURA_PROFILE_IMAGE_URL;
  }

  return getOrganiserProfileImage(event);
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0])
      .join('')
      .toUpperCase() || 'M'
  );
}

function getEventDescription(event?: EventDetails | null) {
  if (event?.description) return event.description;

  if (isMikeKayihuraStream(event?.id || event?.eventId, event?.eventId)) {
    return MIKE_KAYIHURA_EVENT_DESCRIPTION;
  }

  return '';
}

function getStreamPrice(event?: EventDetails | null) {
  const directPrice = Number(
    event?.streamPrice ??
      event?.stream_price ??
      event?.livestreamPrice ??
      event?.livestream_price ??
      event?.livestream?.streamPrice ??
      event?.livestream?.stream_price ??
      event?.livestream?.price ??
      0
  );

  if (Number.isFinite(directPrice) && directPrice > 0) {
    return directPrice;
  }

  return 0;
}

function getRawStreamPrice(event?: EventDetails | null) {
  return (
    event?.streamPrice ??
    event?.stream_price ??
    event?.livestreamPrice ??
    event?.livestream_price ??
    event?.livestream?.streamPrice ??
    event?.livestream?.stream_price ??
    event?.livestream?.price
  );
}

function getRawStreamPriceFromStream(source?: any) {
  return (
    source?.streamPrice ??
    source?.stream_price ??
    source?.livestreamPrice ??
    source?.livestream_price ??
    source?.price ??
    source?.livestream?.streamPrice ??
    source?.livestream?.stream_price ??
    source?.livestream?.price ??
    source?.liveStream?.streamPrice ??
    source?.liveStream?.stream_price ??
    source?.liveStream?.price
  );
}

function getCurrency(event?: EventDetails | null) {
  return event?.livestream?.currency || event?.ticketOptions?.[0]?.currency || 'RWF';
}

function mergeEventDetails(
  primary?: EventDetails | null,
  ...fallbacks: Array<EventDetails | null | undefined>
): EventDetails | null {
  const source = primary || fallbacks.find(Boolean);

  if (!source) return null;

  const merged = {
    ...fallbacks
      .filter(Boolean)
      .reduce((current, fallback) => ({ ...current, ...fallback }), {} as Partial<EventDetails>),
    ...source,
  } as EventDetails;
  const streamPrice = [primary, ...fallbacks]
    .map(item => getRawStreamPrice(item || null))
    .find(value => value !== undefined && value !== null && value !== '');

  return {
    ...merged,
    id: merged.id || source.id,
    title: merged.title || source.title || 'Livestream',
    ...(streamPrice !== undefined ? { streamPrice } : {}),
    ticketOptions: primary?.ticketOptions?.length
      ? primary.ticketOptions
      : fallbacks.find(item => item?.ticketOptions?.length)?.ticketOptions || merged.ticketOptions,
  };
}

function getPaymentPriceLabel(event?: EventDetails | null) {
  const amount = getStreamPrice(event);
  const currency = getCurrency(event);

  if (amount > 0) return formatMoney(amount, currency);

  return 'Payment required';
}

function requiresStreamPayment(event?: EventDetails | null) {
  if (!event?.isLivestream) return false;

  return getStreamPrice(event) > 0;
}

function getApiErrorStatus(error: any) {
  return (
    error?.response?.status ||
    error?.response?.data?.statusCode ||
    error?.data?.statusCode ||
    error?.status ||
    error?.statusCode
  );
}

function getApiErrorMessage(error: any) {
  return error?.response?.data?.message || error?.data?.message || error?.message || '';
}

function getWatchResponseMessage(watchData?: StreamWatchResponse | null) {
  return (
    watchData?.message ||
    watchData?.payment?.message ||
    watchData?.payment?.providerMessage ||
    watchData?.payment?.failureReason ||
    watchData?.payment?.reason ||
    ''
  );
}

function isRecordedAssetPaymentRequired(watchData?: StreamWatchResponse | null) {
  if (!watchData?.isReplay) return false;
  if (watchData.payment == null) return true;

  const message = getWatchResponseMessage(watchData).toLowerCase();

  return (
    message.includes('payment required') ||
    message.includes('required to watch') ||
    message.includes('pay')
  );
}

function isPaymentRequiredError(error: any) {
  const status = Number(getApiErrorStatus(error));
  const message = String(getApiErrorMessage(error)).toLowerCase();

  return (
    status === 403 &&
    (message.includes('payment required') ||
      message.includes('required to watch') ||
      message.includes('pay'))
  );
}

function isStreamNotLiveYetError(error: any) {
  const status = Number(getApiErrorStatus(error));
  const message = String(getApiErrorMessage(error)).toLowerCase();

  if (!message) return false;

  const notLiveMessage =
    message.includes('not available for watching') ||
    message.includes('not available for viewing') ||
    message.includes('has not started') ||
    message.includes('not started yet') ||
    message.includes('not live yet') ||
    message.includes('not currently live') ||
    message.includes('not currently streaming');

  if (!notLiveMessage) return false;

  return !Number.isFinite(status) || status === 400 || status === 404 || status === 409;
}

function isUnauthorizedError(error: any) {
  const status = Number(getApiErrorStatus(error));
  const message = String(getApiErrorMessage(error)).toLowerCase();

  return status === 401 || message.includes('unauthorized');
}

function getWatchPayment(watchData?: StreamWatchResponse | null) {
  return watchData?.payment || null;
}

function hasPaidFromWatchApi(watchData?: StreamWatchResponse | null) {
  const payment = getWatchPayment(watchData);

  if (payment?.hasPaid === true) return true;

  const status = String(payment?.status || '').toUpperCase();

  return ['PAID', 'SUCCESS', 'SUCCESSFUL', 'COMPLETED', 'CONFIRMED'].includes(status);
}

function getPlaybackUrl(watchData?: StreamWatchResponse | null) {
  return (
    watchData?.playbackUrl || watchData?.hlsUrl || watchData?.streamUrl || watchData?.url || ''
  );
}

function getSignedPlaybackUrl(response?: StreamSignedUrlResponse | null) {
  return response?.url || response?.playbackUrl || '';
}

function getSignedPlaybackRefreshDelay(response?: StreamSignedUrlResponse | null) {
  const minimumDelay = 10_000;
  const fallbackDelay = 45_000;

  if (!response) return fallbackDelay;

  if (typeof response.expiresIn === 'number' && Number.isFinite(response.expiresIn)) {
    return Math.max(minimumDelay, Math.floor(response.expiresIn * 1000 * 0.75));
  }

  if (response.expiresAt) {
    const expiresAtMs = new Date(response.expiresAt).getTime();

    if (Number.isFinite(expiresAtMs)) {
      return Math.max(minimumDelay, expiresAtMs - Date.now() - 15_000);
    }
  }

  return fallbackDelay;
}

function isStreamLive(watchData?: StreamWatchResponse | null) {
  if (watchData?.isReplay) return false;
  if (typeof watchData?.isLive === 'boolean') return watchData.isLive;

  const status = String(watchData?.status || '').toLowerCase();

  return ['active', 'live', 'streaming'].includes(status);
}

function isMuxBroadcastNotReadyError(error: any) {
  const detail = error?.detail ?? error;
  const muxCode = Number(detail?.muxCode ?? detail?.error?.muxCode ?? NaN);

  if (muxCode === 2412000) {
    return true;
  }

  const parts = [
    detail?.message,
    detail?.errorMessage,
    detail?.reason,
    detail?.context,
  ];

  if (Array.isArray(detail?.messages)) {
    parts.push(...detail.messages);
  }

  if (typeof detail === 'string') {
    parts.push(detail);
  }

  const text = parts.filter(Boolean).join(' ').toLowerCase();

  return (
    text.includes('not currently available') ||
    text.includes('no one is currently streaming')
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

function getEventFromWatchData(watchData?: StreamWatchResponse | null) {
  const event =
    watchData?.event || watchData?.livestream?.event || watchData?.liveStream?.event || null;

  const streamPrice = getRawStreamPriceFromStream(watchData);
  const currency =
    watchData?.livestream?.currency || watchData?.liveStream?.currency || watchData?.currency;

  if (!event && streamPrice === undefined) return null;

  return {
    ...(event || {
      id: getEventIdFromWatchData(watchData) || 'livestream',
      title: 'Livestream',
      isLivestream: true,
    }),
    ...(streamPrice !== undefined ? { streamPrice } : {}),
    livestream: {
      ...(event?.livestream || {}),
      ...(streamPrice !== undefined ? { streamPrice } : {}),
      ...(currency ? { currency } : {}),
    },
  } as EventDetails;
}

function getEventFromLivestreamInfo(info?: any) {
  if (!info) return null;

  const event = info?.event || info?.livestream?.event || info?.liveStream?.event || info;
  const streamPrice = getRawStreamPriceFromStream(info);
  const currency = info?.livestream?.currency || info?.liveStream?.currency || info?.currency;

  if (!event && streamPrice === undefined) return null;

  return {
    ...(event || {
      id: info?.eventId || info?.event_id || 'livestream',
      title: 'Livestream',
      isLivestream: true,
    }),
    isLivestream: event?.isLivestream ?? true,
    ...(streamPrice !== undefined ? { streamPrice } : {}),
    livestream: {
      ...(event?.livestream || info?.livestream || info?.liveStream || {}),
      ...(streamPrice !== undefined ? { streamPrice } : {}),
      ...(currency ? { currency } : {}),
    },
  } as EventDetails;
}

function getEventIdFromWatchData(watchData?: StreamWatchResponse | null) {
  return (
    watchData?.eventId ||
    watchData?.event_id ||
    watchData?.event?.id ||
    watchData?.livestream?.eventId ||
    watchData?.livestream?.event_id ||
    watchData?.livestream?.event?.id ||
    watchData?.liveStream?.eventId ||
    watchData?.liveStream?.event_id ||
    watchData?.liveStream?.event?.id ||
    ''
  );
}

function getEventFromApiError(error: any) {
  const data = error?.response?.data?.data || error?.data?.data || error?.data;
  const event = data?.event || data?.livestream?.event || data?.liveStream?.event || null;
  const streamPrice = getRawStreamPriceFromStream(data);
  const currency = data?.livestream?.currency || data?.liveStream?.currency || data?.currency;

  if (!event && streamPrice === undefined) return null;

  return {
    ...(event || {
      id: getEventIdFromApiError(error) || 'livestream',
      title: 'Livestream',
      isLivestream: true,
    }),
    ...(streamPrice !== undefined ? { streamPrice } : {}),
    livestream: {
      ...(event?.livestream || {}),
      ...(streamPrice !== undefined ? { streamPrice } : {}),
      ...(currency ? { currency } : {}),
    },
  } as EventDetails;
}

function getEventIdFromApiError(error: any) {
  const data = error?.response?.data?.data || error?.data?.data || error?.data;

  return (
    data?.eventId ||
    data?.event_id ||
    data?.event?.id ||
    data?.livestream?.eventId ||
    data?.livestream?.event_id ||
    data?.livestream?.event?.id ||
    data?.liveStream?.eventId ||
    data?.liveStream?.event_id ||
    data?.liveStream?.event?.id ||
    ''
  );
}

function getPaymentId(payment?: PaymentResponse | null) {
  return payment?.id || payment?.paymentId || payment?.data?.id || '';
}

function getPaymentStatus(payment?: PaymentResponse | null) {
  return String(
    payment?.status || payment?.data?.status || payment?.providerRaw?.[0]?.payment_status || ''
  ).toUpperCase();
}

function getWatchSessionId(watchData?: StreamWatchResponse | null) {
  return (
    watchData?.sessionId ||
    watchData?.playbackSessionId ||
    watchData?.playback_session_id ||
    watchData?.session?.id ||
    watchData?.session?.sessionId ||
    ''
  );
}

function formatViewerCount(count?: number) {
  if (typeof count !== 'number' || !Number.isFinite(count)) return '';

  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k watching`;
  }

  return `${count} watching`;
}

function extractViewerCount(source: any) {
  const possibleValues = [
    source?.viewerCount,
    source?.viewers,
    source?.activeViewers,
    source?.active_viewers,
    source?.liveViewers,
    source?.live_viewers,
    source?.currentViewers,
    source?.current_viewers,
    source?.stats?.viewers,
    source?.metrics?.viewers,
  ];

  for (const value of possibleValues) {
    const count = Number(value);

    if (Number.isFinite(count) && count >= 0) {
      return count;
    }
  }

  return undefined;
}

function persistViewerCount(streamId: string, viewers: number) {
  if (typeof window === 'undefined' || !streamId) return;

  try {
    const raw = localStorage.getItem('murikaLivestreamViewerCounts');
    const current = raw ? JSON.parse(raw) : {};
    const next = {
      ...(current && typeof current === 'object' ? current : {}),
      [streamId]: viewers,
    };

    localStorage.setItem('murikaLivestreamViewerCounts', JSON.stringify(next));
    window.dispatchEvent(
      new CustomEvent('murika:livestream-viewers', {
        detail: { streamId, viewers },
      })
    );
  } catch {
    // Ignore storage errors.
  }
}

function isPaymentSuccess(payment?: PaymentResponse | null) {
  const status = getPaymentStatus(payment);

  return ['SUCCESS', 'SUCCESSFUL', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(status);
}

function isPaymentFailed(payment?: PaymentResponse | null) {
  const status = getPaymentStatus(payment);

  return ['FAILED', 'FAILURE', 'CANCELLED', 'CANCELED', 'EXPIRED', 'DECLINED', 'REJECTED'].includes(
    status
  );
}

function PaymentGate({
  event,
  isVerifying,
  paymentStatusLabel,
  paymentError,
  paymentButtonLabel,
  paymentRequiredMessage,
  accessLabel = 'Livestream access',
  hasPaymentStarted,
  provider,
  onStartPayment,
  onVerify,
}: {
  event: EventDetails;
  isVerifying: boolean;
  paymentStatusLabel?: string;
  paymentError?: string;
  paymentButtonLabel?: string;
  paymentRequiredMessage?: string;
  accessLabel?: string;
  hasPaymentStarted?: boolean;
  provider: StreamPaymentProvider;
  onStartPayment: (phone?: string) => void;
  onVerify: () => void;
}) {
  const [phone, setPhone] = useState('');
  const poster = getEventCover(event);
  const priceLabel = getPaymentPriceLabel(event);
  const isIrembo = provider === 'irembo';
  const paymentActionLabel = paymentRequiredMessage
    ? paymentRequiredMessage
    : priceLabel !== 'Payment required'
      ? `Pay ${priceLabel} ${isIrembo ? 'with IremboPay' : 'to watch'}`
      : isIrembo
        ? 'Pay with IremboPay'
        : 'Pay to watch';
  const requiredCopy =
    paymentRequiredMessage ||
    getEventDescription(event) ||
    'Complete your stream payment to unlock the player and start watching.';

  const submit = (eventForm: FormEvent<HTMLFormElement>) => {
    eventForm.preventDefault();

    if (!isIrembo && !phone.trim()) {
      toast.error('Please enter your payment phone number.');
      return;
    }

    onStartPayment(isIrembo ? undefined : normalizePhone(phone));
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#05050b] text-white">
      <Header forceShow />

      <img
        src={poster}
        alt={event.title}
        className="absolute inset-0 h-full w-full object-cover opacity-25"
      />

      <div className="absolute inset-0 bg-black/80" />
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/40" />

      <section className="relative z-10 flex min-h-screen items-center px-4 pb-10 pt-28 md:px-8 md:pt-32 lg:px-16">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.05fr_460px] xl:grid-cols-[1.15fr_500px]">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/15 px-5 py-3 text-xs font-black uppercase tracking-[0.28em] text-[#f71849]">
            <Lock className="h-4 w-4" />
            Payment required
          </div>

          <h1
            className="mt-6 max-w-5xl text-2xl font-bold uppercase leading-[0.86] tracking-wide text-white md:text-4xl lg:text-5xl"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {event.title}
          </h1>

          <p className="mt-6 max-w-3xl text-base leading-8 text-white/55 md:text-lg">
            {requiredCopy}
          </p>

          <div className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
              <CalendarDays className="h-5 w-5 text-[#f71849]" />
              <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                Schedule
              </p>
              <p className="mt-2 text-sm font-black text-white/75">{formatDate(event.startAt)}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
              <Video className="h-5 w-5 text-[#f98d21]" />
              <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                Access
              </p>
              <p className="mt-2 text-sm font-black text-white/75">{accessLabel}</p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
              <Lock className="h-5 w-5 text-[#aee50b]" />
              <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                Status
              </p>
              <p className="mt-2 text-sm font-black text-white/75">
                {paymentStatusLabel || paymentRequiredMessage || 'Payment required'}
              </p>
            </div>
          </div>
        </div>

        <form
          onSubmit={submit}
          className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#17171c]/95 shadow-2xl backdrop-blur"
        >
          <div className="relative h-72 overflow-hidden bg-black">
            <img src={poster} alt={event.title} className="h-full w-full object-cover" />

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

            <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-xs font-black uppercase tracking-[0.22em] text-white backdrop-blur">
              <Lock className="h-4 w-4 text-[#f71849]" />
              {isIrembo ? 'IremboPay checkout' : 'Mobile Money payment'}
            </div>

            <div className="absolute bottom-6 left-6">
              <p className="text-xs font-black uppercase tracking-[0.28em] text-white/55">
                {accessLabel}
              </p>

              <p className="mt-1 text-4xl font-black tracking-tight text-white">{priceLabel}</p>
            </div>
          </div>

          <div className="p-6">
            <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#aee50b]" />

                <div>
                  <p className="text-sm font-black text-white">
                    {isIrembo ? 'Secure IremboPay checkout' : 'Secure Mobile Money payment'}
                  </p>

                  <p className="mt-2 text-sm font-semibold leading-6 text-white/55">
                    {isIrembo
                      ? 'We will open the IremboPay widget here to complete checkout. After payment, we will verify access and unlock the player.'
                      : 'Enter your Mobile Money number and complete the payment prompt on your phone. After 30 seconds, we will check the payment status and unlock the player if payment succeeded.'}
                  </p>
                </div>
              </div>
            </div>

            {paymentStatusLabel && !paymentError && paymentStatusLabel !== 'Payment required' && (
              <div className="mt-4 rounded-2xl border border-[#f98d21]/25 bg-[#f98d21]/10 p-4">
                <p className="text-sm font-black text-[#f98d21]">{paymentStatusLabel}</p>

                <p className="mt-1 text-sm font-semibold text-white/60">
                  Keep this page open. We are checking the payment provider and will unlock the
                  player as soon as payment is confirmed.
                </p>
              </div>
            )}

            {paymentError && (
              <div className="mt-4 rounded-2xl border border-[#f71849]/30 bg-[#f71849]/10 p-4">
                <p className="text-sm font-black text-[#f71849]">Still checking payment</p>

                <p className="mt-1 text-sm font-semibold text-white/60">{paymentError}</p>
              </div>
            )}

            {!isIrembo && (
              <label className="mt-5 block">
                <span className="text-sm font-black text-white">Mobile Money phone number</span>

                <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-4 transition focus-within:border-[#f71849] focus-within:bg-black/50">
                  <Phone className="h-5 w-5 text-white/40" />

                  <input
                    value={phone}
                    onChange={event => setPhone(event.target.value)}
                    placeholder="0788123456"
                    disabled={isVerifying}
                    className="w-full bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </div>
              </label>
            )}

            <button
              type="submit"
              disabled={isVerifying}
              className={`${isIrembo ? 'mt-6' : 'mt-6'} inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black uppercase tracking-wide text-white shadow-lg shadow-[#f71849]/25 transition hover:scale-[1.01] hover:bg-[#de1642] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {isVerifying ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4" />
              )}
              {isVerifying ? paymentButtonLabel || 'Checking payment...' : paymentActionLabel}
            </button>

            {(!isIrembo || hasPaymentStarted) && (
              <button
                type="button"
                disabled={isVerifying}
                onClick={onVerify}
                className="mt-3 inline-flex w-full items-center justify-center rounded-full border border-white/10 bg-white/5 px-5 py-4 text-sm font-black text-white/70 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isIrembo ? 'Check payment status' : 'I have paid, check payment'}
              </button>
            )}
          </div>
        </form>
        </div>
      </section>
    </main>
  );
}

function LoginRequiredGate({
  event,
  isOpen,
  onOpenLogin,
  onCloseLogin,
  onLoginSuccess,
}: {
  event: EventDetails;
  isOpen: boolean;
  onOpenLogin: () => void;
  onCloseLogin: () => void;
  onLoginSuccess: () => void;
}) {
  const poster = getEventCover(event);

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#05050b] text-white">
      <Header forceShow />

      <img
        src={poster}
        alt={event.title || 'Livestream'}
        className="absolute inset-0 h-full w-full object-cover opacity-25"
      />

      <div className="absolute inset-0 bg-black/80" />
      <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/40" />

      <section className="relative z-10 flex min-h-screen items-center px-4 pb-10 pt-28 md:px-8 md:pt-32 lg:px-16">
        <div className="mx-auto w-full max-w-7xl">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/15 px-5 py-3 text-xs font-black uppercase tracking-[0.28em] text-[#f71849]">
            <Lock className="h-4 w-4" />
            Login required
          </div>

          <h1
            className="mt-6 max-w-4xl text-2xl font-bold uppercase leading-[0.9] tracking-wide text-white md:text-4xl lg:text-5xl"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {event.title || 'Livestream'}
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-white/65 md:text-lg">
            You need to be logged in to pay for and watch this livestream.
          </p>

          <button
            type="button"
            onClick={onOpenLogin}
            className="mt-8 inline-flex h-14 items-center justify-center rounded-full bg-white px-8 text-sm font-black uppercase tracking-wide text-black shadow-2xl transition hover:bg-white/90"
          >
            Login to continue
          </button>
        </div>
        </div>
      </section>

      <LoginModal isOpen={isOpen} onClose={onCloseLogin} onLoginSuccess={onLoginSuccess} />
    </main>
  );
}

function StreamGiftTicker({ streamId, currency }: { streamId: string; currency: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const statsQuery = useQuery({
    queryKey: ['stream-gift-stats', streamId],
    queryFn: () => getStreamGiftStats(streamId),
    enabled: Boolean(streamId),
    retry: false,
    staleTime: 10_000,
    refetchInterval: 20_000,
    refetchOnWindowFocus: false,
  });

  const stats = normalizeGiftStats(statsQuery.data);

  const paidGifts = useMemo(() => {
    const recent = stats.recentGifts
      .filter((gift: any) => {
        const status = String(gift?.status || '').toUpperCase();

        return (
          !status || ['SUCCESS', 'SUCCESSFUL', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(status)
        );
      })
      .map((gift: any) => ({
        id: gift.id || `${gift.phoneNumber || gift.phone || 'supporter'}-${gift.createdAt}`,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        message: gift.message || 'sent a gift',
      }));

    if (recent.length) return recent;

    const senderGifts = getDetailedGiftRowsFromSenders(stats.topSenders);

    if (senderGifts.length) {
      return senderGifts.map((gift: any, index: number) => ({
        id:
          gift.id || `${gift.phoneNumber || gift.phone || 'supporter'}-${gift.createdAt || index}`,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        message: gift.message || 'sent a gift',
      }));
    }

    const aggregateGifts = expandAggregateSenderGifts(stats.topSenders);

    if (aggregateGifts.length) {
      return aggregateGifts.map((gift: any) => ({
        id: gift.id,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        message: gift.message || 'sent a gift',
      }));
    }

    return stats.topSenders.map((sender: any, index: number) => ({
      id: sender.userId || sender.phoneNumber || sender.phone || String(index),
      name: maskGiftPhone(sender.phoneNumber || sender.phone),
      amount: Number(sender.totalAmount || sender.amount || 0),
      message: Number(sender.giftCount || 0) > 1 ? `sent ${sender.giftCount} gifts` : 'sent a gift',
    }));
  }, [stats.recentGifts, stats.topSenders]);

  useEffect(() => {
    if (!paidGifts.length) {
      setIsVisible(false);
      return;
    }

    let hideTimer: number;
    let nextTimer: number;

    const showGift = () => {
      setIsVisible(true);

      hideTimer = window.setTimeout(() => {
        setIsVisible(false);
      }, 3200);

      nextTimer = window.setTimeout(() => {
        setActiveIndex(current => (current + 1) % paidGifts.length);
      }, 6200);
    };

    const startTimer = window.setTimeout(showGift, 1200);

    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(nextTimer);
    };
  }, [activeIndex, paidGifts.length]);

  useEffect(() => {
    if (!paidGifts.length) return;

    setActiveIndex(current => {
      if (current >= paidGifts.length) return 0;
      return current;
    });
  }, [paidGifts.length]);

  if (!paidGifts.length) return null;

  const activeGift = paidGifts[activeIndex % paidGifts.length];

  return (
    <div
      className={[
        'pointer-events-none absolute left-4 top-[88px] z-20 w-fit max-w-[calc(100vw-2rem)] transition-all duration-500 sm:left-6 sm:top-[96px]',
        isVisible
          ? 'translate-x-0 translate-y-0 opacity-100'
          : '-translate-x-4 translate-y-2 opacity-0',
      ].join(' ')}
    >
      <div className="relative flex max-w-[280px] items-center gap-2 rounded-full border border-white/10 bg-black/62 px-2.5 py-2 pr-3 text-white shadow-[0_14px_42px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-[#f71849]/20 via-[#f98d21]/10 to-transparent" />

        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f71849] shadow-[0_8px_24px_rgba(247,24,73,0.35)]">
          <Gift className="h-4 w-4 text-white" />

          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-black bg-[#aee50b]" />
        </div>

        <div className="relative min-w-0 flex-1">
          <p className="truncate text-[12px] font-black leading-4 text-white">{activeGift.name}</p>

          <p className="truncate text-[10px] font-bold leading-4 text-white/50">
            {activeGift.message}
          </p>
        </div>

        <div className="relative shrink-0 rounded-full bg-white/10 px-2 py-1 text-[10px] font-black text-white">
          {formatMoney(activeGift.amount, currency)}
        </div>
      </div>
    </div>
  );
}

const GIFT_STAR_OPTIONS = [
  { amount: 100, stars: 1 },
  { amount: 500, stars: 2 },
  { amount: 1000, stars: 3 },
  { amount: 2500, stars: 5 },
  { amount: 5000, stars: 10 },
  { amount: 10000, stars: 25 },
];

const GIFT_AMOUNTS = GIFT_STAR_OPTIONS.map(option => option.amount);

function getStarsForGiftAmount(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;

  if (amount >= 10000) return 25;
  if (amount >= 5000) return 10;
  if (amount >= 2500) return 5;
  if (amount >= 1000) return 3;
  if (amount >= 500) return 2;
  if (amount >= 100) return 1;

  return 0;
}

function formatStarsLabel(stars: number) {
  return `${stars} ${stars === 1 ? 'star' : 'stars'}`;
}

function getGiftItemStars(item: any) {
  const explicitStars = Number(item?.stars || item?.totalStars || item?.total_stars || 0);

  if (Number.isFinite(explicitStars) && explicitStars > 0) {
    return explicitStars;
  }

  return getStarsForGiftAmount(Number(item?.totalAmount || item?.amount || 0));
}

function getGiftRowsTotalStars(gifts: any[]) {
  return gifts.reduce((total, gift) => {
    const status = String(gift?.status || '').toUpperCase();

    if (status && !['SUCCESS', 'SUCCESSFUL', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(status)) {
      return total;
    }

    return total + getGiftItemStars(gift);
  }, 0);
}

function getGiftItemTimeLabel(value?: string) {
  if (!value) return '';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function StreamGiftsSidebar({
  isOpen,
  onClose,
  onSendGift,
  stats,
  gifts,
  currency,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSendGift: () => void;
  stats: ReturnType<typeof normalizeGiftStats>;
  gifts?: any[];
  currency: string;
  isLoading?: boolean;
}) {
  const recentGiftItems = useMemo(() => {
    const giftRows = gifts?.length ? getDetailedGiftRows(gifts) : stats.recentGifts;
    const recent = giftRows
      .filter((gift: any) => {
        const status = String(gift?.status || '').toUpperCase();

        return (
          !status || ['SUCCESS', 'SUCCESSFUL', 'PAID', 'COMPLETED', 'CONFIRMED'].includes(status)
        );
      })
      .map((gift: any) => ({
        id:
          gift.id ||
          `${gift.phoneNumber || gift.phone || 'supporter'}-${gift.createdAt || Math.random()}`,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        stars: getGiftItemStars(gift),
        message: gift.message || 'Sent a gift',
        createdAt: gift.createdAt,
      }));

    if (recent.length) return recent;

    const senderGifts = getDetailedGiftRowsFromSenders(stats.topSenders);

    if (senderGifts.length) {
      return senderGifts.map((gift: any, index: number) => ({
        id:
          gift.id || `${gift.phoneNumber || gift.phone || 'supporter'}-${gift.createdAt || index}`,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        stars: getGiftItemStars(gift),
        message: gift.message || 'Sent a gift',
        createdAt: gift.createdAt,
      }));
    }

    const aggregateGifts = expandAggregateSenderGifts(stats.topSenders);

    if (aggregateGifts.length) {
      return aggregateGifts.map((gift: any) => ({
        id: gift.id,
        name: maskGiftPhone(gift.phoneNumber || gift.phone),
        amount: Number(gift.amount || 0),
        stars: getGiftItemStars(gift),
        message: gift.message || 'Sent a gift',
        createdAt: gift.createdAt,
      }));
    }

    return stats.topSenders.map((sender: any, index: number) => ({
      id: sender.userId || sender.phoneNumber || sender.phone || String(index),
      name: maskGiftPhone(sender.phoneNumber || sender.phone),
      amount: Number(sender.totalAmount || sender.amount || 0),
      stars: getGiftItemStars(sender),
      message: Number(sender.giftCount || 0) > 1 ? `Sent ${sender.giftCount} gifts` : 'Sent a gift',
      createdAt: sender.createdAt,
    }));
  }, [gifts, stats.recentGifts, stats.topSenders]);

  return (
    <div
      className={[
        'pointer-events-none absolute inset-0 z-40 overflow-hidden transition',
        isOpen ? 'bg-black/45' : 'bg-transparent',
      ].join(' ')}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        aria-label="Close gifts list"
        onClick={onClose}
        className={[
          'absolute inset-0 h-full w-full transition-opacity',
          isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      />

      <aside
        className={[
          'pointer-events-auto absolute right-0 top-0 flex h-full w-full max-w-[390px] flex-col border-l border-white/10 bg-[#101015]/96 text-white shadow-[0_30px_100px_rgba(0,0,0,0.85)] backdrop-blur-xl transition-transform duration-300 ease-out sm:max-w-[420px]',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        <div className="shrink-0 border-b border-white/10 px-5 py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f71849] shadow-[0_10px_30px_rgba(247,24,73,0.28)]">
                <Gift className="h-5 w-5 text-white" />
              </div>

              <div className="min-w-0">
                <p className="truncate text-base font-black">Gifts list</p>
                <p className="truncate text-xs font-semibold text-white/45">
                  Recent livestream support
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onSendGift}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#f71849] px-4 text-xs font-black text-white shadow-[0_10px_30px_rgba(247,24,73,0.22)] transition hover:bg-[#de1642] active:scale-[0.98]"
              >
                <Gift className="h-4 w-4" />
                Send gift
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close gifts list"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-2 gap-3 border-b border-white/10 px-5 py-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">
              Total gifts
            </p>

            <p className="mt-2 text-2xl font-black text-white">{stats.totalGifts}</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">
              Total stars
            </p>

            <p className="mt-2 text-lg font-black text-white">
              ⭐ {formatStarsLabel(stats.totalStars)}
            </p>

            <p className="mt-1 text-xs font-bold text-white/40">
              {formatMoney(stats.totalAmount, currency)}
            </p>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-black uppercase tracking-[0.18em] text-white/40">
              Recent gifts
            </p>

            {isLoading ? <Loader2 className="h-4 w-4 animate-spin text-white/40" /> : null}
          </div>

          {recentGiftItems.length > 0 ? (
            <div className="space-y-3">
              {recentGiftItems.map(gift => (
                <div
                  key={gift.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f71849]/20 text-[#f71849]">
                      <Heart className="h-5 w-5 fill-[#f71849]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-black text-white">{gift.name}</p>

                          {gift.createdAt ? (
                            <p className="mt-0.5 text-[11px] font-semibold text-white/35">
                              {getGiftItemTimeLabel(gift.createdAt)}
                            </p>
                          ) : null}
                        </div>

                        <div className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-black text-white">
                          ⭐ {formatStarsLabel(gift.stars)}
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs font-semibold leading-5 text-white/55">
                        {gift.message}
                      </p>

                      <p className="mt-3 text-xs font-black text-white">
                        {formatMoney(gift.amount, currency)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[260px] flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-white/[0.03] px-6 text-center">
              <Gift className="h-12 w-12 text-white/25" />
              <p className="mt-4 text-sm font-black text-white">No gifts yet</p>
              <p className="mt-2 text-xs font-semibold leading-5 text-white/45">
                Gifts sent during this livestream will appear here.
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

function StreamGiftButton({ streamId, currency }: { streamId: string; currency: string }) {
  const queryClient = useQueryClient();
  const giftPollTimerRef = useRef<number | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [isGiftsSidebarOpen, setIsGiftsSidebarOpen] = useState(false);
  const [amount, setAmount] = useState(GIFT_AMOUNTS[1]);
  const [customAmount, setCustomAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [giftMessage, setGiftMessage] = useState('');
  const [giftError, setGiftError] = useState('');
  const [isSendingGift, setIsSendingGift] = useState(false);
  const [isPollingGiftPayment, setIsPollingGiftPayment] = useState(false);
  const [giftButtonLabel, setGiftButtonLabel] = useState('');

  const giftAmount = Number(customAmount || amount || 0);
  const giftStars = getStarsForGiftAmount(giftAmount);
  const isIremboGift = STREAM_PAYMENT_PROVIDER === 'irembo';

  const statsQuery = useQuery({
    queryKey: ['stream-gift-stats', streamId],
    queryFn: () => getStreamGiftStats(streamId),
    enabled: Boolean(streamId),
    retry: false,
    staleTime: 10_000,
    refetchInterval: 20_000,
    refetchOnWindowFocus: false,
  });

  const giftsQuery = useQuery({
    queryKey: ['stream-gifts', streamId],
    queryFn: () => getStreamGifts(streamId, 1, 50),
    enabled: Boolean(streamId) && isGiftsSidebarOpen,
    retry: false,
    staleTime: 10_000,
    refetchInterval: isGiftsSidebarOpen ? 20_000 : false,
    refetchOnWindowFocus: false,
  });

  const stats = normalizeGiftStats(statsQuery.data);
  const gifts = getDetailedGiftRows(getGiftArrayFromSource(giftsQuery.data));
  const giftRowsTotalStars = getGiftRowsTotalStars(gifts);
  const displayStats = {
    ...stats,
    totalStars: giftRowsTotalStars > 0 ? giftRowsTotalStars : stats.totalStars,
  };

  const clearGiftPollTimer = useCallback(() => {
    if (giftPollTimerRef.current) {
      window.clearTimeout(giftPollTimerRef.current);
      giftPollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearGiftPollTimer();
  }, [clearGiftPollTimer]);

  const resetStatus = () => {
    clearGiftPollTimer();
    setGiftError('');
    setIsPollingGiftPayment(false);
    setGiftButtonLabel('');
  };

  const resetFormAfterSuccess = useCallback(() => {
    clearGiftPollTimer();
    setIsOpen(false);
    setGiftMessage('');
    setCustomAmount('');
    setGiftError('');
    setIsSendingGift(false);
    setIsPollingGiftPayment(false);
    setGiftButtonLabel('');
  }, [clearGiftPollTimer]);

  const stopGiftVerification = useCallback(
    (message?: string) => {
      clearGiftPollTimer();
      setIsSendingGift(false);
      setIsPollingGiftPayment(false);
      setGiftButtonLabel('');

      if (message) {
        setGiftError(message);
      }
    },
    [clearGiftPollTimer]
  );

  const pollGiftPaymentAfterDelay = useCallback(
    (paymentIdToPoll: string, delayMs = 2_000) => {
      if (!paymentIdToPoll) return;

      clearGiftPollTimer();
      if (!isIremboGift) {
        setIsOpen(false);
      }
      setIsPollingGiftPayment(true);
      setGiftError('');
      setGiftButtonLabel(delayMs > 0 ? 'Waiting for confirmation...' : 'Checking payment...');

      giftPollTimerRef.current = window.setTimeout(async () => {
        setGiftButtonLabel('Checking payment...');

        try {
          const payment = await pollPaymentStatus(paymentIdToPoll);

          if (isPaymentSuccess(payment)) {
            toast.success('Gift sent successfully. Thank you for supporting the stream.');

            queryClient.invalidateQueries({
              queryKey: ['stream-gift-stats', streamId],
            });
            queryClient.invalidateQueries({
              queryKey: ['stream-gifts', streamId],
            });

            statsQuery.refetch();
            giftsQuery.refetch();
            resetFormAfterSuccess();
            return;
          }

          if (isPaymentFailed(payment)) {
            const message =
              payment?.message ||
              (isIremboGift
                ? 'The gift payment failed. Please try again.'
                : 'The gift payment failed. Please confirm the phone number and try again.');

            stopGiftVerification(message);
            toast.error(message);
            return;
          }

          pollGiftPaymentAfterDelay(paymentIdToPoll, 2_000);
        } catch (error: any) {
          const message =
            error?.response?.data?.message ||
            error?.data?.message ||
            error?.message ||
            'Could not check gift payment status.';

          stopGiftVerification(message);
          toast.error(message);
        }
      }, delayMs);
    },
    [
      clearGiftPollTimer,
      isIremboGift,
      queryClient,
      resetFormAfterSuccess,
      statsQuery,
      stopGiftVerification,
      streamId,
    ]
  );

  const submitGift = async (eventForm: FormEvent<HTMLFormElement>) => {
    eventForm.preventDefault();
    resetStatus();

    if (!streamId) {
      toast.error('This stream is not ready to receive gifts.');
      return;
    }

    if (!Number.isFinite(giftAmount) || giftAmount <= 0) {
      toast.error('Choose a gift amount.');
      return;
    }

    if (giftStars <= 0) {
      toast.error('Choose at least 100 RWF to send a star gift.');
      return;
    }

    const normalizedPhone = isIremboGift ? '' : normalizePhone(phone);

    if (!isIremboGift && !normalizedPhone) {
      toast.error('Enter your Mobile Money number.');
      return;
    }

    setIsSendingGift(true);
    setGiftError('');
    setGiftButtonLabel(isIremboGift ? 'Creating IremboPay invoice...' : 'Sending gift...');

    try {
      const response = await sendStreamGift(streamId, {
        amount: giftAmount,
        phoneNumber: normalizedPhone,
        message: giftMessage.trim() || undefined,
        stars: giftStars,
        provider: STREAM_PAYMENT_PROVIDER,
      });

      queryClient.invalidateQueries({
        queryKey: ['stream-gift-stats', streamId],
      });
      queryClient.invalidateQueries({
        queryKey: ['stream-gifts', streamId],
      });

      if (isGiftSuccess(response)) {
        toast.success('Gift sent. Thank you for supporting the stream.');
        statsQuery.refetch();
        giftsQuery.refetch();
        resetFormAfterSuccess();
        return;
      }

      if (isGiftFailed(response)) {
        const message =
          response?.message ||
          response?.data?.message ||
          'The gift payment failed. Please try again.';

        setGiftError(message);
        toast.error(message);
        return;
      }

      const paymentIdToPoll = getGiftPaymentId(response);

      if (isIremboGift) {
        const invoiceNumber = getIremboInvoiceNumber(response);
        const iremboPublicKey = getIremboPublicKey(response);

        toast.success('Gift invoice ready. Complete checkout in IremboPay.');

        if (!invoiceNumber) {
          setGiftError('Gift request was created, but no IremboPay invoice number was returned.');
          setGiftButtonLabel('');
          return;
        }

        if (!iremboPublicKey) {
          throw new Error('IremboPay public key is not configured.');
        }

        if (paymentIdToPoll) {
          setGiftButtonLabel('Opening IremboPay...');
        }

        setIsPollingGiftPayment(true);

        await openIremboPayWidget({
          invoiceNumber,
          publicKey: iremboPublicKey,
          onDebug: logPaymentDebug,
          onSuccess: () => {
            toast.success('IremboPay confirmed gift checkout.');

            if (paymentIdToPoll) {
              setGiftButtonLabel('Checking gift payment...');
              pollGiftPaymentAfterDelay(paymentIdToPoll, 0);
              return;
            }

            queryClient.invalidateQueries({
              queryKey: ['stream-gift-stats', streamId],
            });
            queryClient.invalidateQueries({
              queryKey: ['stream-gifts', streamId],
            });
            statsQuery.refetch();
            giftsQuery.refetch();
            resetFormAfterSuccess();
          },
          onError: error => {
            const message =
              error?.message ||
              error?.data?.message ||
              'IremboPay could not complete this gift payment.';

            setGiftError(message);
            setGiftButtonLabel('');
            setIsPollingGiftPayment(false);
            toast.error(message);
          },
        });

        setGiftButtonLabel('Waiting for IremboPay...');
        return;
      }

      toast.success('Gift request sent. Complete the Mobile Money prompt.');

      if (paymentIdToPoll) {
        setIsOpen(false);
        pollGiftPaymentAfterDelay(paymentIdToPoll);
        return;
      }

      setGiftError('Gift request was sent, but no payment ID was returned for verification.');
      setGiftButtonLabel('');
    } catch (error: any) {
      const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.data?.message ||
        error?.message ||
        'Could not send gift.';

      setGiftError(message);
      setGiftButtonLabel('');
      toast.error(message);
    } finally {
      setIsSendingGift(false);
    }
  };

  const isBusy = isSendingGift || isPollingGiftPayment;

  const floatingButtonLabel = isBusy ? giftButtonLabel || 'Checking payment...' : 'Send gift';

  const submitButtonLabel = isSendingGift
    ? giftButtonLabel || 'Sending gift...'
    : giftStars > 0
      ? isIremboGift
        ? `Pay ${formatMoney(giftAmount, currency)} with IremboPay`
        : `Send ${formatStarsLabel(giftStars)} Gift`
      : `Send ${formatMoney(giftAmount, currency)} Gift`;

  return (
    <>
      <StreamGiftTicker streamId={streamId} currency={currency} />

      <button
        type="button"
        onClick={() => {
          statsQuery.refetch();
          giftsQuery.refetch();
          setIsGiftsSidebarOpen(true);
        }}
        className="absolute top-20 right-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-3 text-xs font-black text-white shadow-[0_18px_55px_rgba(0,0,0,0.55)] backdrop-blur-xl transition hover:scale-[1.02] hover:bg-black/75 active:scale-[0.98] sm:top-20 sm:right-7 sm:px-5 sm:text-sm"
      >
        <Gift className="h-5 w-5 text-[#f71849]" />
        Gifts
        {stats.totalGifts > 0 ? (
          <span className="ml-0.5 rounded-full bg-[#f71849] px-2 py-0.5 text-[10px] font-black leading-none text-white">
            {stats.totalGifts}
          </span>
        ) : null}
      </button>

      <button
        type="button"
        disabled={isBusy}
        onClick={() => {
          resetStatus();
          setIsOpen(true);
        }}
        className="absolute bottom-5 right-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#f71849] px-4 py-3 text-xs font-black text-white shadow-[0_18px_55px_rgba(0,0,0,0.55)] transition hover:scale-[1.02] hover:bg-[#de1642] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-70 sm:bottom-7 sm:right-7 sm:px-5 sm:text-sm"
      >
        {isBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Gift className="h-5 w-5" />}
        {floatingButtonLabel}
      </button>

      <StreamGiftsSidebar
        isOpen={isGiftsSidebarOpen}
        onClose={() => setIsGiftsSidebarOpen(false)}
        onSendGift={() => {
          resetStatus();
          setIsGiftsSidebarOpen(false);
          setIsOpen(true);
        }}
        stats={displayStats}
        gifts={gifts}
        currency={currency}
        isLoading={statsQuery.isFetching || giftsQuery.isFetching}
      />

      {isOpen && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/75 px-3 py-6 sm:px-5 sm:py-8">
          <form
            onSubmit={submitGift}
            className="flex max-h-[calc(100dvh-3rem)] w-full max-w-[560px] flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#121216]/98 text-white shadow-[0_30px_100px_rgba(0,0,0,0.85)] sm:max-h-[calc(100dvh-4rem)]"
          >
            <div className="shrink-0 border-b border-white/10 px-4 py-4 sm:px-5">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#f71849]">
                    <Heart className="h-5 w-5 fill-white text-white" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-base font-black">Send a gift</p>
                    <p className="truncate text-xs font-semibold text-white/45">
                      Support this livestream
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (isBusy) return;
                    setIsOpen(false);
                  }}
                  disabled={isBusy}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-5">
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">
                      Total gifts
                    </p>

                    <p className="mt-2 text-2xl font-black text-white">{stats.totalGifts}</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">
                      Total stars
                    </p>

                    <p className="mt-2 text-lg font-black text-white">
                      ⭐ {formatStarsLabel(displayStats.totalStars || giftStars)}
                    </p>

                    <p className="mt-1 text-xs font-bold text-white/40">
                      {formatMoney(stats.totalAmount || giftAmount, currency)}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-white/40">
                    Stars
                  </p>

                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {GIFT_STAR_OPTIONS.map(giftOption => (
                      <button
                        key={giftOption.amount}
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setAmount(giftOption.amount);
                          setCustomAmount('');
                        }}
                        className={`rounded-2xl border px-4 py-3 text-left text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          !customAmount && amount === giftOption.amount
                            ? 'border-[#f71849] bg-[#f71849]/18 text-white'
                            : 'border-white/10 bg-white/[0.04] text-white/68 hover:bg-white/[0.08]'
                        }`}
                      >
                        <span className="block">⭐ {formatStarsLabel(giftOption.stars)}</span>

                        <span className="mt-1 block text-xs text-white/45">
                          {formatMoney(giftOption.amount, currency)}
                        </span>
                      </button>
                    ))}
                  </div>

                  <input
                    value={customAmount}
                    onChange={event => setCustomAmount(event.target.value)}
                    disabled={isBusy}
                    inputMode="numeric"
                    placeholder="Custom amount"
                    className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none transition placeholder:text-white/30 focus:border-[#f71849] disabled:cursor-not-allowed disabled:opacity-50"
                  />

                  <p className="mt-3 text-xs font-bold text-white/45">
                    ⭐ {formatStarsLabel(giftStars)} selected
                  </p>
                </div>

                {!isIremboGift && (
                  <label className="block">
                    <span className="text-sm font-black text-white">Mobile Money phone</span>

                    <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 transition focus-within:border-[#f71849]">
                      <Phone className="h-5 w-5 shrink-0 text-white/40" />

                      <input
                        value={phone}
                        onChange={event => setPhone(event.target.value)}
                        disabled={isBusy}
                        placeholder="0788123456"
                        className="w-full min-w-0 bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                    </div>
                  </label>
                )}

                <label className="block">
                  <span className="text-sm font-black text-white">Message</span>

                  <div className="mt-2 flex items-start gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 transition focus-within:border-[#f71849]">
                    <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />

                    <textarea
                      value={giftMessage}
                      onChange={event => setGiftMessage(event.target.value)}
                      disabled={isBusy}
                      maxLength={120}
                      rows={3}
                      placeholder="Great stream, keep it up"
                      className="w-full min-w-0 resize-none bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>

                  <p className="mt-1 text-right text-xs font-semibold text-white/30">
                    {giftMessage.length}/120
                  </p>
                </label>

                {giftError && (
                  <div className="rounded-2xl border border-[#f71849]/30 bg-[#f71849]/10 p-3 text-sm font-semibold text-white/75">
                    {giftError}
                  </div>
                )}

                {stats.topSenders.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-white/40">
                      Top supporters
                    </p>

                    <div className="mt-3 space-y-2">
                      {stats.topSenders.slice(0, 3).map((sender: any, index: number) => (
                        <div
                          key={`${sender.userId || sender.phoneNumber || sender.phone || index}`}
                          className="flex items-center justify-between gap-3 rounded-xl bg-black/25 px-3 py-2"
                        >
                          <span className="min-w-0 truncate text-sm font-bold text-white/70">
                            #{index + 1} {maskGiftPhone(sender.phoneNumber || sender.phone)}
                          </span>

                          <span className="shrink-0 text-xs font-black text-white">
                            {formatMoney(
                              Number(sender.totalAmount || sender.amount || 0),
                              currency
                            )}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="shrink-0 border-t border-white/10 bg-[#121216] px-4 py-4 sm:px-5">
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black uppercase tracking-wide text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1642] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Gift className="h-4 w-4" />
                )}

                {submitButtonLabel}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function StreamNotifyButton({ event }: { event?: EventDetails | null }) {
  const reminderId = event?.id || event?.title || '';
  const [isReminded, setIsReminded] = useState(false);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);

  useEffect(() => {
    if (!reminderId || typeof window === 'undefined') return;

    try {
      const rawReminders = localStorage.getItem('murikaStreamReminders');
      const reminders = rawReminders ? JSON.parse(rawReminders) : [];
      const reminderList = Array.isArray(reminders) ? reminders : [];

      setIsReminded(
        reminderList.some((reminder: any) =>
          typeof reminder === 'string' ? reminder === reminderId : reminder?.id === reminderId
        )
      );
    } catch {
      setIsReminded(false);
    }
  }, [reminderId]);

  const saveReminder = () => {
    if (!reminderId || typeof window === 'undefined') return;

    try {
      const rawReminders = localStorage.getItem('murikaStreamReminders');
      const reminders = rawReminders ? JSON.parse(rawReminders) : [];
      const reminderList = Array.isArray(reminders) ? reminders : [];
      const filteredReminders = reminderList.filter((reminder: any) =>
        typeof reminder === 'string' ? reminder !== reminderId : reminder?.id !== reminderId
      );

      localStorage.setItem(
        'murikaStreamReminders',
        JSON.stringify([
          ...filteredReminders,
          {
            id: reminderId,
            title: event?.title || 'Livestream',
            startAt: event?.startAt || null,
            savedAt: new Date().toISOString(),
          },
        ])
      );

      setIsReminded(true);
    } catch {
      setIsReminded(true);
    }
  };

  const enableNotification = async () => {
    if (!reminderId) return;

    setIsRequestingPermission(true);

    try {
      let permission: NotificationPermission | 'unsupported' = 'unsupported';

      if (typeof window !== 'undefined' && 'Notification' in window) {
        permission =
          Notification.permission === 'default'
            ? await Notification.requestPermission()
            : Notification.permission;
      }

      saveReminder();

      if (permission === 'granted') {
        new Notification('Reminder enabled', {
          body: `${event?.title || 'This livestream'} is saved in your reminders.`,
          icon: getEventCover(event || null),
        });
      }

      toast.success('We will remind you when this stream is ready.');
    } catch {
      saveReminder();
      toast.success('Reminder saved.');
    } finally {
      setIsRequestingPermission(false);
    }
  };

  if (!reminderId) return null;

  return (
    <button
      type="button"
      onClick={enableNotification}
      disabled={isRequestingPermission || isReminded}
      className={`inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-black shadow-2xl transition ${
        isReminded ? 'bg-[#aee50b] text-black' : 'bg-white text-black hover:bg-white/90'
      } disabled:cursor-default disabled:opacity-90`}
    >
      {isReminded ? <Check className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
      {isRequestingPermission ? 'Saving...' : isReminded ? 'Reminder set' : 'Notify me'}
    </button>
  );
}

function StreamUnavailableHero({
  event,
  badge = 'Not available',
  description,
  actionLabel = 'Event unavailable',
}: {
  event?: EventDetails | null;
  badge?: string;
  description?: string;
  actionLabel?: string;
}) {
  const [avatarFailed, setAvatarFailed] = useState(false);
  const poster = getEventCover(event || null);
  const organizerName = getOrganizerName(event || null);
  const organizerAvatar = getOrganizerAvatar(event || null);
  const title = event?.title || 'Event unavailable';
  const eventDescription = getEventDescription(event || null);
  const shouldShowStatusDescription =
    Boolean(description) &&
    !/stream is not available for watching yet|stream is not available for viewing yet/i.test(
      description || ''
    );
  const shouldOfferReminder =
    badge === 'Not live yet' ||
    /not available for watching yet|not available for viewing yet|not live yet|check back/i.test(
      description || ''
    );

  useEffect(() => {
    setAvatarFailed(false);
  }, [organizerAvatar]);

  return (
    <main className="relative min-h-screen overflow-hidden bg-black text-white">
      <Header forceShow />

      <img src={poster} alt={title} className="absolute inset-0 h-full w-full object-cover" />

      <div className="absolute inset-0 bg-black/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/10" />
      <div className="absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-black/90 via-black/35 to-transparent" />

      <section className="relative z-10 flex min-h-screen items-end px-4 pb-12 pt-28 sm:pb-16 md:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-7xl">
        <div className="w-full max-w-3xl">
          <div className="flex items-center gap-3 text-xs font-black uppercase tracking-[0.2em] text-white/75">
            <span className="h-2.5 w-2.5 rounded-full bg-[#f71849] shadow-[0_0_16px_rgba(247,24,73,0.8)]" />
            {badge}
          </div>

          <h1
            className="mt-4 max-w-2xl text-3xl font-black uppercase leading-[0.95] tracking-tight text-white drop-shadow-[0_3px_18px_rgba(0,0,0,0.95)] sm:text-4xl"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {title}
          </h1>

          <div className="mt-6 flex items-center gap-4">
            <div
              role="img"
              aria-label={`${organizerName} profile`}
              className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#f71849] to-[#ff8c35] text-base font-black text-white shadow-[0_2px_18px_rgba(0,0,0,0.8)]"
            >
              {organizerAvatar && !avatarFailed ? (
                <img
                  src={organizerAvatar}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                  onError={() => setAvatarFailed(true)}
                />
              ) : (
                <span aria-hidden="true">{getInitials(organizerName)}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/80 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
                Presented by
              </p>
              <p className="mt-1 truncate text-base font-black text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-lg">
                {organizerName}
              </p>
            </div>
          </div>

          {eventDescription && (
            <p className="mt-4 line-clamp-2 max-w-2xl text-xs leading-5 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] sm:text-sm sm:leading-6">
              {eventDescription}
            </p>
          )}

          {shouldShowStatusDescription && (
            <p className="mt-3 max-w-2xl text-sm leading-5 text-white/90 drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)]">
              {description}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {actionLabel !== 'Stream unavailable' && actionLabel !== STREAM_NOT_VIEWABLE_YET && (
              <div className="inline-flex min-h-11 items-center gap-2 rounded-full bg-murika-orange px-4 py-2 text-sm font-black text-black shadow-lg">
                <CalendarDays className="h-4 w-4" />
                {actionLabel}
              </div>
            )}

            {shouldOfferReminder && <StreamNotifyButton event={event} />}
          </div>
        </div>
        </div>
      </section>
    </main>
  );
}

function PlaybackStatusScreen({
  event,
  viewerCount,
  blockedMessage,
  isBlocked,
  liveStarting = false,
}: {
  event: EventDetails;
  viewerCount?: number;
  blockedMessage?: string;
  isBlocked?: boolean;
  liveStarting?: boolean;
}) {
  const poster = getEventCover(event || null);
  const title = event?.title || 'Livestream';
  const description = getEventDescription(event || null);
  const viewerLabel = formatViewerCount(viewerCount);

  return (
    <main className="fixed inset-0 z-[9999] min-h-screen overflow-hidden bg-black text-white">
      <Header forceShow />

      <div className="absolute inset-0">
        <img src={poster} alt={title} className="h-full w-full object-cover object-center" />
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

      <div className="relative z-10 flex min-h-screen items-center px-4 md:px-8 lg:px-16">
        <div className="mx-auto w-full max-w-7xl">
          <div className="max-w-2xl text-left">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-2xl backdrop-blur-md">
              {isBlocked ? (
                <Lock className="h-10 w-10 text-[#f71849]" />
              ) : liveStarting ? (
                <Radio className="h-10 w-10 animate-pulse text-[#f71849]" />
              ) : (
                <Loader2 className="h-10 w-10 animate-spin text-[#f71849]" />
              )}
            </div>

            <p className="mb-4 text-xs font-black uppercase tracking-[0.45em] text-[#f71849] sm:text-sm">
              {isBlocked ? 'Playback stopped' : liveStarting ? 'Going live' : 'Checking access'}
            </p>

            <h1
              className="max-w-4xl text-left text-xl uppercase leading-[0.95] text-white sm:text-2xl md:text-3xl lg:text-4xl"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {isBlocked
                ? 'This session is not active'
                : liveStarting
                  ? 'The broadcast is starting'
                  : 'Confirming playback session'}
            </h1>

            <p className="mt-6 max-w-xl text-left text-lg font-semibold leading-8 text-white/80 sm:text-xl">
              {isBlocked
                ? blockedMessage || 'Playback was stopped. Please refresh and try again.'
                : liveStarting
                  ? "You're in the right place. Playback will begin automatically as soon as the stream is ready."
                  : 'Please wait while we validate your stream access.'}
            </p>

            {title && (
              <p className="mt-8 text-left text-base font-bold text-white/60 sm:text-lg">{title}</p>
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

function BroadcastWaitingOverlay({
  event,
  viewerCount,
}: {
  event: EventDetails;
  viewerCount?: number;
}) {
  const poster = getEventCover(event || null);
  const title = event?.title || 'Livestream';
  const viewerLabel = formatViewerCount(viewerCount);

  return (
    <div className="absolute inset-0 z-30 overflow-hidden bg-black text-white">
      <img src={poster} alt={title} className="absolute inset-0 h-full w-full object-cover" />

      <div className="absolute inset-0 bg-black/70" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.94)_0%,rgba(0,0,0,0.86)_22%,rgba(0,0,0,0.58)_48%,rgba(0,0,0,0.72)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_40%,rgba(247,24,73,0.18),transparent_36%)]" />

      {viewerLabel && (
        <div className="absolute right-5 top-5 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-2xl backdrop-blur md:right-8 md:top-8">
          <Users className="h-4 w-4 text-[#f71849]" />
          {viewerLabel}
        </div>
      )}

      <div className="relative z-10 flex h-full items-center">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-left">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/15 bg-white/10 shadow-2xl backdrop-blur-md">
              <Radio className="h-10 w-10 animate-pulse text-[#f71849]" />
            </div>

            <p className="mb-4 text-xs font-black uppercase tracking-[0.45em] text-[#f71849] sm:text-sm">
              Waiting for broadcast
            </p>

            <h1
              className="max-w-4xl text-left text-xl uppercase leading-[0.95] text-white sm:text-2xl md:text-3xl lg:text-4xl"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {title}
            </h1>

            <p className="mt-6 max-w-xl text-left text-lg font-semibold leading-8 text-white/80 sm:text-xl">
              The broadcast has not started yet or the encoder is reconnecting.
              This page will begin playing automatically as soon as the stream
              goes live.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

type PlayerRecommendation = {
  id: string;
  title: string;
  creator: string;
  thumbnail: string;
  href: string;
  kind: 'vod' | 'live';
};

function normalizeRecommendationVideos(response: any): VodVideo[] {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  if (Array.isArray(response?.items)) return response.items;
  if (Array.isArray(response?.data?.items)) return response.data.items;
  return [];
}

function getRecommendationCreatorName(source: any) {
  const profile =
    source?.creatorProfile ||
    source?.creator_profile ||
    source?.creator ||
    source?.owner ||
    source?.profile ||
    {};
  const directName = [
    normalizeCreativeNames(source?.creative_names),
    source?.creatorName,
    source?.creator_name,
    source?.artistName,
    source?.artist_name,
    source?.ownerName,
    source?.owner_name,
    profile?.displayName,
    profile?.display_name,
    profile?.fullName,
    profile?.full_name,
    profile?.name,
    profile?.username,
  ].find(value => typeof value === 'string' && value.trim());

  if (directName) return String(directName).trim();

  return 'Murika creator';
}

function getRecommendationCreatorKeys(source: any) {
  const details = source?.event && typeof source.event === 'object' ? source.event : source;
  const profile =
    details?.organiserProfile ||
    details?.organizerProfile ||
    details?.creatorProfile ||
    details?.creator_profile ||
    details?.creator ||
    details?.owner ||
    details?.profile ||
    {};
  const idValues = [
    details?.organiserUserId,
    details?.organizerUserId,
    details?.creative_profile_id,
    details?.creativeProfileId,
    details?.creatorProfileId,
    details?.creator_profile_id,
    details?.creatorId,
    details?.creator_id,
    details?.ownerId,
    details?.owner_id,
    details?.userId,
    details?.user_id,
    profile?.id,
    profile?.userId,
    profile?.user_id,
  ];
  const ids = idValues
    .filter(value => value !== undefined && value !== null && String(value).trim())
    .map(value => `id:${String(value).trim().toLowerCase()}`);
  const names = [
    normalizeCreativeNames(details?.creative_names),
    details?.creatorName,
    details?.creator_name,
    details?.artistName,
    details?.artist_name,
    details?.ownerName,
    details?.owner_name,
    profile?.displayName,
    profile?.display_name,
    profile?.official_name,
    profile?.stage_name,
    profile?.fullName,
    profile?.full_name,
    profile?.name,
    profile?.username,
  ]
    .filter(value => typeof value === 'string' && value.trim())
    .map(value => String(value).trim().toLowerCase().replace(/\s+/g, ' '))
    .filter(value => value !== 'murika' && value !== 'murika creator');

  return {
    ids: Array.from(new Set(ids)),
    names: Array.from(new Set(names)),
  };
}

function isSameRecommendationCreator(left: any, right: any) {
  const leftKeys = getRecommendationCreatorKeys(left);
  const rightKeys = getRecommendationCreatorKeys(right);

  if (leftKeys.ids.length > 0 && rightKeys.ids.length > 0) {
    if (leftKeys.ids.some(key => rightKeys.ids.includes(key))) return true;
  }

  return leftKeys.names.some(name => rightKeys.names.includes(name));
}

function isCurrentlyLive(stream: any) {
  if (stream?.isLive === true || stream?.is_live === true) return true;

  const statuses = [stream?.status, stream?.appStatus, stream?.event?.status]
    .map(value => String(value || '').toLowerCase().replace(/[\s-]+/g, '_'));

  return statuses.some(status =>
    ['live', 'active', 'on_air', 'broadcasting', 'streaming'].includes(status)
  );
}

function PlayerScreen({
  event,
  playbackUrl,
  autoplay,
  viewerCount,
  playbackActive,
  playbackBlockedMessage,
  playerRenderKey,
  streamId,
  locale,
  currency,
  isReplay = false,
  muxWaitingForBroadcast = false,
  onPlaybackError,
  onPlaybackResumed,
}: {
  event: EventDetails;
  playbackUrl: string;
  autoplay: boolean;
  viewerCount?: number;
  playbackActive: boolean;
  playbackBlockedMessage?: string;
  playerRenderKey: number;
  streamId: string;
  locale: string;
  currency: string;
  isReplay?: boolean;
  muxWaitingForBroadcast?: boolean;
  onPlaybackError?: (error: any) => void;
  onPlaybackResumed?: () => void;
}) {
  const muxPlaybackId = getMuxPlaybackIdFromUrl(playbackUrl);
  const muxPlaybackToken = getMuxPlaybackTokenFromUrl(playbackUrl);
  const shouldUsePlaybackId = Boolean(muxPlaybackId && !muxPlaybackToken);
  const viewerLabel = formatViewerCount(viewerCount);
  const creatorName = getOrganizerName(event);

  const vodRecommendationsQuery = useQuery({
    queryKey: ['stream-player-vod-recommendations'],
    queryFn: async () => normalizeRecommendationVideos(await listVodVideos({ page: 1, limit: 96 })),
    enabled: playbackActive,
    staleTime: 60_000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const liveRecommendationsQuery = useQuery({
    queryKey: ['stream-player-live-recommendations'],
    queryFn: async () => {
      const response = await getLivestreams({ page: 1, limit: 60 });
      return Array.isArray(response?.data) ? response.data : [];
    },
    enabled: playbackActive && !isReplay,
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const recommendationSelection = useMemo(() => {
    const vodVideos = (vodRecommendationsQuery.data || []).filter(
      candidate => String(candidate.id) !== String(streamId) && String(candidate.id) !== String(event.id)
    );
    const creatorVods = vodVideos.filter(candidate => isSameRecommendationCreator(candidate, event));
    const otherVods = vodVideos.filter(candidate => !isSameRecommendationCreator(candidate, event));
    const liveStreams = (liveRecommendationsQuery.data || []).filter(
      (candidate: LiveStream & { isLive?: boolean }) =>
        String(candidate.id) !== String(streamId) &&
        String(candidate.eventId || candidate.event?.id || '') !== String(event.id) &&
        isCurrentlyLive(candidate)
    );
    const creatorLives = liveStreams.filter(candidate => isSameRecommendationCreator(candidate, event));
    const otherLives = liveStreams.filter(candidate => !isSameRecommendationCreator(candidate, event));

    const toVodRecommendation = (candidate: VodVideo): PlayerRecommendation => ({
      id: String(candidate.id),
      title: candidate.title || 'Video on demand',
      creator: getRecommendationCreatorName(candidate),
      thumbnail: getVodThumbnail(candidate),
      href: `/${locale}/browse/videos/${candidate.id}`,
      kind: 'vod' as const,
    });

    const toLiveRecommendation = (
      candidate: LiveStream & { isLive?: boolean }
    ): PlayerRecommendation => ({
      id: String(candidate.id),
      title: candidate.event?.title || 'Livestream',
      creator: getOrganizerName(candidate.event as EventDetails),
      thumbnail: getEventCover(candidate.event as EventDetails),
      href: `/${locale}/browse/streams/${candidate.id}/player?autoplay=1&eventId=${encodeURIComponent(candidate.eventId || candidate.event?.id || '')}`,
      kind: 'live' as const,
    });

    const creatorRecommendations: PlayerRecommendation[] = [
      ...creatorVods.map(toVodRecommendation),
      ...creatorLives.map(toLiveRecommendation),
    ];
    const otherVodRecommendations = otherVods.map(toVodRecommendation);
    const otherLiveRecommendations = otherLives.map(toLiveRecommendation);

    const primary = isReplay
      ? [...creatorRecommendations, ...otherVodRecommendations]
      : [
          ...creatorRecommendations,
          ...otherLiveRecommendations,
          ...otherVodRecommendations,
        ];
    const uniqueItems: PlayerRecommendation[] = [];
    const seen = new Set<string>();

    for (const item of primary) {
      const key = `${item.kind}-${item.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueItems.push(item);
      if (uniqueItems.length >= 8) break;
    }

    const loading =
      uniqueItems.length === 0 &&
      (vodRecommendationsQuery.isPending ||
        (!isReplay && liveRecommendationsQuery.isPending));

    if (uniqueItems.length > 0) {
      const creatorCount = uniqueItems.filter(item =>
        [...creatorVods, ...creatorLives].some(
          candidate => String(candidate.id) === item.id
        )
      ).length;

      return {
        items: uniqueItems,
        fromCreator: creatorCount === uniqueItems.length,
        mixed: creatorCount > 0 && creatorCount < uniqueItems.length,
        loading: false,
      };
    }

    return {
      items: uniqueItems,
      fromCreator: false,
      mixed: false,
      loading,
    };
  }, [
    event,
    isReplay,
    liveRecommendationsQuery.data,
    liveRecommendationsQuery.isPending,
    locale,
    streamId,
    vodRecommendationsQuery.data,
    vodRecommendationsQuery.isPending,
  ]);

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
    <main className="min-h-screen bg-[#05050b] pb-16 pt-24 text-white md:pt-28">
      <div className="mx-auto w-full max-w-[1600px] px-4 md:px-8">
        <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0">
            <div className="relative">
              <section className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
                <LiveStreamCaptureProtection className="absolute inset-0">
                  <MuxPlayer
                    key={`${playerRenderKey}-${muxPlaybackId || 'mux-src'}-${
                      muxPlaybackToken ? 'signed' : 'public'
                    }`}
                    src={playbackUrl}
                    playbackId={shouldUsePlaybackId ? muxPlaybackId : undefined}
                    poster={getEventCover(event)}
                    muted={false}
                    autoPlay={autoplay}
                    accentColor="#f71749"
                    streamType={isReplay ? 'on-demand' : 'live'}
                    onError={onPlaybackError}
                    onPlay={onPlaybackResumed}
                    onPlaying={onPlaybackResumed}
                    onCanPlay={onPlaybackResumed}
                    className="h-full w-full"
                    style={{
                      width: '100%',
                      height: '100%',
                      backgroundColor: 'black',
                      ['--media-object-fit' as any]: 'contain',
                    }}
                  />
                </LiveStreamCaptureProtection>

                {!isReplay && (
                  <div className="pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-2 rounded-full bg-black/65 px-3 py-1.5 text-[11px] font-black uppercase tracking-wide text-white backdrop-blur sm:left-6 sm:top-6">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-[#f71849]" />
                    Live{viewerLabel ? ` · ${viewerLabel}` : ''}
                  </div>
                )}

                {muxWaitingForBroadcast && !isReplay && (
                  <BroadcastWaitingOverlay event={event} viewerCount={viewerCount} />
                )}
              </section>
              {!isReplay && <StreamGiftButton streamId={streamId} currency={currency} />}
            </div>

            <div className="mt-5">
              <h1 className="text-2xl font-black leading-tight md:text-3xl">
                {event.title || 'Livestream'}
              </h1>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-murika-orange text-xs font-black text-white">
                    {getOrganiserProfileImage(event) ? (
                      <img src={getOrganiserProfileImage(event)} alt="" className="h-full w-full object-cover" />
                    ) : (
                      getInitials(creatorName)
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{creatorName}</p>
                    <p className="text-xs text-white/50">{isReplay ? 'Replay' : 'Live on Murika'}</p>
                  </div>
                </div>
                <div className="rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-bold text-white/65">
                  {isReplay ? 'Replay' : 'LIVE'}
                </div>
              </div>
              {getEventDescription(event) && (
                <p className="mt-5 whitespace-pre-line text-sm leading-7 text-white/70">
                  {getEventDescription(event)}
                </p>
              )}
            </div>
          </div>

          <aside className="min-w-0">
            <div className="mb-4 flex items-center gap-2">
              <ListVideo className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-black uppercase tracking-[0.16em] text-white/65">
                {recommendationSelection.fromCreator
                  ? `More from ${creatorName}`
                  : recommendationSelection.mixed
                    ? 'Related videos'
                    : isReplay
                      ? 'Up next'
                      : recommendationSelection.items.some(item => item.kind === 'live')
                        ? 'Live now'
                        : 'Up next'}
              </h2>
            </div>

            {recommendationSelection.loading && recommendationSelection.items.length === 0 ? (
              <div className="rounded-xl bg-white/[0.04] px-4 py-6 text-sm text-white/50">
                Loading recommendations…
              </div>
            ) : recommendationSelection.items.length === 0 ? (
              <div className="rounded-xl bg-white/[0.04] px-4 py-6 text-sm text-white/50">
                No other videos are available right now.
              </div>
            ) : (
              <div className="space-y-3">
                {recommendationSelection.items.map(item => (
                  <Link
                    key={`${item.kind}-${item.id}`}
                    href={item.href}
                    className="group flex gap-3 rounded-xl p-1 transition hover:bg-white/[0.05]"
                  >
                    <div className="relative aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-black">
                      <img
                        src={item.thumbnail}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        {item.kind === 'live' ? 'Live' : 'Video'}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1 py-0.5">
                      <p className="line-clamp-2 text-sm font-bold leading-snug text-white transition group-hover:text-primary">
                        {item.title}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-white/50">
                        {item.kind === 'live' ? (
                          <Radio className="h-3 w-3 shrink-0 text-primary" />
                        ) : (
                          <Video className="h-3 w-3 shrink-0" />
                        )}
                        {item.creator}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function StreamPlayerPage({ params, searchParams }: Props) {
  const { id, locale } = use(params);
  const query = use(searchParams);
  const queryClient = useQueryClient();

  const isReplayAssetRoute = query?.source === 'asset';
  const isUpcomingRoute = query?.source === 'upcoming';

  const [accessGranted, setAccessGranted] = useState(false);
  const [paidWatchData, setPaidWatchData] = useState<StreamWatchResponse | null>(null);
  const [paymentId, setPaymentId] = useState('');
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [paymentStatusLabel, setPaymentStatusLabel] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [paymentButtonLabel, setPaymentButtonLabel] = useState('Checking payment...');
  const [authToken, setAuthToken] = useState(() =>
    typeof window !== 'undefined' ? getAuthToken() || '' : ''
  );
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [viewerCount, setViewerCount] = useState<number | undefined>(undefined);
  const [playbackActive, setPlaybackActive] = useState(false);
  const [activePlaybackUrl, setActivePlaybackUrl] = useState('');
  const [signedPlaybackUrl, setSignedPlaybackUrl] = useState('');
  const [playbackBlockedMessage, setPlaybackBlockedMessage] = useState('');
  const [remoteLivestreamStatus, setRemoteLivestreamStatus] =
    useState<LivestreamStatusUpdate | null>(null);
  const [hasEventStarted, setHasEventStarted] = useState(false);
  const [playerRenderKey, setPlayerRenderKey] = useState(0);
  const [muxWaitingForBroadcast, setMuxWaitingForBroadcast] = useState(false);
  const socketRef = useRef<ReturnType<typeof io> | null>(null);
  const signedPlaybackRefreshTimerRef = useRef<number | null>(null);
  const signedPlaybackRefreshInFlightRef = useRef(false);
  const lastSignedPlaybackRefreshAtRef = useRef(0);
  const loginRedirectStartedRef = useRef(false);

  const hardStopPlayback = useCallback((message: string) => {
    setPlaybackActive(false);
    setActivePlaybackUrl('');
    setPlaybackBlockedMessage(message);
    setPlayerRenderKey(current => current + 1);

    try {
      socketRef.current?.disconnect();
    } catch {
      // Ignore disconnect errors.
    }

    socketRef.current = null;
  }, []);

  const keepPlaybackActive = useCallback((url: string) => {
    if (!url) return;

    setPlaybackActive(true);
    setActivePlaybackUrl(url);
    setPlaybackBlockedMessage('');
  }, []);

  const routeStreamId = id;
  const routeAssetId = routeStreamId;
  const streamId = isReplayAssetRoute ? routeAssetId : query?.streamId || routeStreamId;
  const initialEventId = query?.eventId || '';
  const isAuthenticated = Boolean(authToken);

  const redirectToLogin = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (loginRedirectStartedRef.current) return;

    loginRedirectStartedRef.current = true;

    const redirectTo = `${window.location.pathname}${window.location.search}`;
    window.location.assign(`/${locale}/login?redirectTo=${encodeURIComponent(redirectTo)}`);
  }, [locale]);

  const clearSignedPlaybackRefreshTimer = useCallback(() => {
    if (signedPlaybackRefreshTimerRef.current === null) return;

    window.clearTimeout(signedPlaybackRefreshTimerRef.current);
    signedPlaybackRefreshTimerRef.current = null;
  }, []);

  const fetchSignedPlaybackUrl = useCallback(
    async (reason: 'initial' | 'refresh' | 'player-error' = 'refresh') => {
      if (isReplayAssetRoute || !streamId || !isAuthenticated) return null;
      if (signedPlaybackRefreshInFlightRef.current) return null;

      signedPlaybackRefreshInFlightRef.current = true;

      try {
        const response = await getSignedStreamPlaybackUrl(streamId);
        const nextUrl = getSignedPlaybackUrl(response);

        if (!nextUrl) return response;

        setSignedPlaybackUrl(nextUrl);
        keepPlaybackActive(nextUrl);

        logPaymentDebug('signed playback url refreshed', {
          reason,
          streamId,
          expiresAt: response?.expiresAt,
          expiresIn: response?.expiresIn,
        });

        return response;
      } catch (error: any) {
        logPaymentDebug('signed playback url refresh failed', {
          reason,
          streamId,
          status: error?.status || error?.response?.status,
          data: error?.data || error?.response?.data,
          message: error?.message,
        });

        if (isUnauthorizedError(error)) {
          redirectToLogin();
        }

        return null;
      } finally {
        signedPlaybackRefreshInFlightRef.current = false;
      }
    },
    [isAuthenticated, isReplayAssetRoute, keepPlaybackActive, redirectToLogin, streamId]
  );

  const playbackClientIdRef = useRef('');
  const playbackDeviceIdRef = useRef('');
  const authUserHintRef = useRef('');

  if (typeof window !== 'undefined') {
    if (!playbackClientIdRef.current) {
      playbackClientIdRef.current = getOrCreatePlaybackClientId();
    }

    if (!playbackDeviceIdRef.current) {
      playbackDeviceIdRef.current = getOrCreatePlaybackDeviceId();
    }

    if (!authUserHintRef.current) {
      authUserHintRef.current = getAuthUserHint();
    }
  }

  useEffect(() => {
    const syncAuthToken = () => {
      setAuthToken(getAuthToken() || '');
    };

    syncAuthToken();

    window.addEventListener('auth:changed', syncAuthToken);
    window.addEventListener('storage', syncAuthToken);

    return () => {
      window.removeEventListener('auth:changed', syncAuthToken);
      window.removeEventListener('storage', syncAuthToken);
    };
  }, []);

  useEffect(() => {
    // media-chrome can reject an async attribute update after a player remount
    // when the state receiver is already detached; it is harmless teardown noise.
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      if (
        reason instanceof TypeError &&
        String(reason.message || '').includes("reading 'isConnected'")
      ) {
        event.preventDefault();
      }
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  useEffect(() => {
    if (isReplayAssetRoute || !streamId) return;

    const socket = io(getLivestreamSocketUrl());

    const subscribe = () => {
      socket.emit('livestream:subscribe', {
        eventId: initialEventId || undefined,
        streamId,
      });
    };
    const handleStatusUpdate = (payload: LivestreamStatusUpdate) => {
      if (
        (payload.eventId && initialEventId && payload.eventId !== initialEventId) ||
        (payload.streamId && payload.streamId !== streamId)
      ) {
        return;
      }

      setRemoteLivestreamStatus(payload);

      const nextStatus = String(payload.appStatus || payload.status || '').toLowerCase();

      if (nextStatus === 'active' || nextStatus === 'live' || nextStatus === 'streaming') {
        void queryClient.invalidateQueries({
          queryKey: ['stream-watch-payment-access', streamId],
        });
      }
    };

    socket.on('connect', subscribe);
    socket.on('livestream:status', handleStatusUpdate);

    return () => {
      socket.disconnect();
    };
  }, [initialEventId, isReplayAssetRoute, queryClient, streamId]);

  const watchQuery = useQuery({
    queryKey: [
      isReplayAssetRoute ? 'recorded-asset-watch' : 'stream-watch-payment-access',
      streamId,
      isReplayAssetRoute,
      isUpcomingRoute,
    ],
    queryFn: async () => {
      if (isReplayAssetRoute) {
        const watchResponse = await watchRecordedLivestreamAsset(routeAssetId);
        return buildRecordedReplayWatchData(
          watchResponse,
          routeAssetId,
          getRouteEventFallback(query, routeAssetId)
        );
      }

      return getStreamWatchAccess(streamId, {
        clientPlaybackId: playbackClientIdRef.current,
        deviceId: playbackDeviceIdRef.current,
        userHint: authUserHintRef.current,
      });
    },
    enabled:
      Boolean(streamId) &&
      isAuthenticated &&
      (!isUpcomingRoute ||
        hasEventStarted ||
        remoteLivestreamStatus?.appStatus === 'live'),
    retry: false,
    staleTime: 0,
    gcTime: 5 * 60 * 1000,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchInterval: query => {
      if (!streamId || !isAuthenticated || isReplayAssetRoute) return false;
      if (getPlaybackUrl(paidWatchData)) return false;

      const data = query.state.data as StreamWatchResponse | undefined;
      const error = query.state.error;

      if (
        error &&
        !isStreamNotLiveYetError(error) &&
        !isPaymentRequiredError(error) &&
        !isUnauthorizedError(error)
      ) {
        return false;
      }

      if (isPaymentRequiredError(error) || isUnauthorizedError(error)) return false;

      const queryIsLive =
        remoteLivestreamStatus?.appStatus === 'live' || isStreamLive(data);
      const queryPlaybackUrl = getPlaybackUrl(data);

      if (queryIsLive && queryPlaybackUrl) return false;
      if (queryPlaybackUrl && !error) return false;

      const liveStarted = hasEventStarted || queryIsLive;
      if (!liveStarted) return false;

      return 4000;
    },
  });

  const watchData = paidWatchData || watchQuery.data;
  const eventIdFromWatch = getEventIdFromWatchData(watchData);
  const eventIdFromError = getEventIdFromApiError(watchQuery.error);
  const resolvedEventId = initialEventId || eventIdFromWatch || eventIdFromError;

  const eventQuery = useQuery({
    queryKey: ['public-event-details', resolvedEventId, query?.token],
    queryFn: () => getPublicEventById(resolvedEventId, query?.token),
    enabled: Boolean(resolvedEventId) && !isReplayAssetRoute,
    retry: false,
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const livestreamInfoQuery = useQuery({
    queryKey: ['livestream-event-info', resolvedEventId],
    queryFn: () => getLivestreamEventInfo(resolvedEventId),
    enabled: false,
    retry: false,
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const event = eventQuery.data as EventDetails | undefined;
  const eventFromLivestreamInfo = getEventFromLivestreamInfo(livestreamInfoQuery.data);
  const eventFromWatch = getEventFromWatchData(watchData);
  const eventFromError = getEventFromApiError(watchQuery.error);
  const creatorProfileId =
    event?.creative_profile_id ||
    event?.creativeProfileId ||
    eventFromLivestreamInfo?.creative_profile_id ||
    eventFromLivestreamInfo?.creativeProfileId ||
    eventFromWatch?.creative_profile_id ||
    eventFromWatch?.creativeProfileId ||
    eventFromError?.creative_profile_id ||
    eventFromError?.creativeProfileId ||
    '';
  const creatorProfileQuery = useQuery({
    queryKey: ['public-creator-profile', creatorProfileId],
    queryFn: () => getPublicCreatorProfile(creatorProfileId),
    enabled: Boolean(creatorProfileId) && !isReplayAssetRoute,
    retry: false,
    staleTime: 30 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const watchResponseMessage = getWatchResponseMessage(watchData);
  const watchPayment = getWatchPayment(watchData);
  const watchPaymentId = watchPayment?.paymentId || '';
  const watchPaymentHasAccess = hasPaidFromWatchApi(watchData);
  const watchPaymentPending = Boolean(watchPayment) && !watchPaymentHasAccess;

  const displayEvent: EventDetails = useMemo(() => {
    const mergedEvent = mergeEventDetails(
      event,
      eventFromLivestreamInfo,
      eventFromWatch,
      eventFromError
    );
    const isMikeStream = isMikeKayihuraStream(streamId, resolvedEventId || mergedEvent?.eventId);
    const baseEvent: EventDetails =
      mergedEvent || {
        id: resolvedEventId || streamId,
        title: isReplayAssetRoute ? 'Recorded Replay' : 'Livestream',
        isLivestream: !isReplayAssetRoute,
      };
    const creatorProfile = creatorProfileQuery.data;
    const organizerProfile = creatorProfile
      ? {
          ...(baseEvent.organizerProfile || {}),
          ...(baseEvent.organiserProfile || {}),
          ...creatorProfile,
        }
      : undefined;
    const eventWithCreatorProfile = organizerProfile
      ? {
          ...baseEvent,
          organiserProfile: organizerProfile,
          organizerProfile,
        }
      : baseEvent;

    if (isUpcomingRoute && !mergedEvent) {
      return {
        ...getRouteEventFallback(query, streamId),
        ...(creatorProfile
          ? {
              organiserProfile: creatorProfile,
              organizerProfile: creatorProfile,
            }
          : {}),
      };
    }

    if (!isMikeStream) return eventWithCreatorProfile;

    return {
      ...eventWithCreatorProfile,
      title:
        !eventWithCreatorProfile.title || eventWithCreatorProfile.title === 'Livestream'
          ? MIKE_KAYIHURA_EVENT_TITLE
          : eventWithCreatorProfile.title,
      description: eventWithCreatorProfile.description || MIKE_KAYIHURA_EVENT_DESCRIPTION,
      creative_names: eventWithCreatorProfile.creative_names || MIKE_KAYIHURA_ORGANIZER_NAME,
      organiserProfile: {
        ...(eventWithCreatorProfile.organiserProfile || {}),
        displayName:
          eventWithCreatorProfile.organiserProfile?.displayName || MIKE_KAYIHURA_ORGANIZER_NAME,
        profileImageUrl:
          eventWithCreatorProfile.organiserProfile?.profileImageUrl ||
          MIKE_KAYIHURA_PROFILE_IMAGE_URL,
      },
    };
  }, [
    event,
    eventFromLivestreamInfo,
    eventFromWatch,
    eventFromError,
    creatorProfileQuery.data,
    resolvedEventId,
    streamId,
    isReplayAssetRoute,
    isUpcomingRoute,
    query,
  ]);

  useEffect(() => {
    const startsAt = Date.parse(displayEvent.startAt || '');
    if (!Number.isFinite(startsAt)) {
      setHasEventStarted(false);
      return;
    }

    const updateStartedState = () => setHasEventStarted(startsAt <= Date.now());
    updateStartedState();

    const timer = window.setTimeout(
      updateStartedState,
      Math.max(0, startsAt - Date.now() + 1)
    );

    return () => window.clearTimeout(timer);
  }, [displayEvent.startAt]);

  const effectiveStreamId = streamId;
  const paymentStreamId =
    isReplayAssetRoute
      ? query?.streamId ||
        watchData?.asset?.liveStreamId ||
        watchData?.asset?.live_stream_id ||
        watchData?.asset?.liveStream?.id ||
        watchData?.asset?.streamId ||
        watchData?.asset?.stream_id ||
        ''
      : effectiveStreamId;
  const replayPaymentRequired =
    isReplayAssetRoute && !paidWatchData && isRecordedAssetPaymentRequired(watchData);
  const watchPaymentRequired =
    replayPaymentRequired ||
    (!isReplayAssetRoute && !paidWatchData && isPaymentRequiredError(watchQuery.error));
  const playbackUrl = getPlaybackUrl(watchData);
  const sessionId = getWatchSessionId(watchData);
  const isLive =
    remoteLivestreamStatus?.appStatus === 'live' || isStreamLive(watchData);
  const playerPlaybackUrl = isReplayAssetRoute
    ? playbackUrl
    : signedPlaybackUrl || activePlaybackUrl || playbackUrl;

  const isStreamOwner = useMemo(() => {
    if (!isAuthenticated) return false;

    const viewerIds = getViewerIdentityIds();

    if (!viewerIds.length) return false;

    const ownerIds = [
      displayEvent?.organiserUserId,
      displayEvent?.creative_profile_id,
      displayEvent?.creativeProfileId,
    ]
      .filter((value): value is string => typeof value === 'string' && value.length > 0)
      .map(value => value.toLowerCase());

    return ownerIds.some(ownerId => viewerIds.includes(ownerId));
  }, [displayEvent, isAuthenticated]);

  const userHasPaid = isReplayAssetRoute
    ? accessGranted || Boolean(paidWatchData) || watchPaymentHasAccess
    : accessGranted ||
      watchPaymentHasAccess ||
      isStreamOwner ||
      (!watchPaymentPending && Boolean(playbackUrl));

  const eventNeedsPayment =
    !isReplayAssetRoute && (watchPaymentRequired || requiresStreamPayment(displayEvent || null));
  const shouldShowPaymentGate =
    !isStreamOwner && (watchPaymentRequired || watchPaymentPending || (eventNeedsPayment && !userHasPaid));

  const resolvedViewerCount =
    viewerCount ??
    extractViewerCount(watchData) ??
    extractViewerCount(displayEvent) ??
    (!isReplayAssetRoute && (playbackActive || playbackUrl) ? 1 : undefined);

  useEffect(() => {
    clearSignedPlaybackRefreshTimer();
    setSignedPlaybackUrl('');

    if (
      isReplayAssetRoute ||
      !isAuthenticated ||
      !userHasPaid ||
      !isLive ||
      (!playbackUrl && !isStreamOwner)
    ) {
      return;
    }

    let cancelled = false;

    const refreshSignedUrl = async (reason: 'initial' | 'refresh') => {
      const response = await fetchSignedPlaybackUrl(reason);

      if (cancelled) return;

      const delay = getSignedPlaybackRefreshDelay(response);
      signedPlaybackRefreshTimerRef.current = window.setTimeout(() => {
        void refreshSignedUrl('refresh');
      }, delay);
    };

    void refreshSignedUrl('initial');

    return () => {
      cancelled = true;
      clearSignedPlaybackRefreshTimer();
    };
  }, [
    clearSignedPlaybackRefreshTimer,
    fetchSignedPlaybackUrl,
    isAuthenticated,
    isLive,
    isReplayAssetRoute,
    isStreamOwner,
    playbackUrl,
    userHasPaid,
  ]);

  const refreshSignedPlaybackAfterPlayerError = useCallback(() => {
    if (isReplayAssetRoute || !isAuthenticated || !streamId) return;

    const now = Date.now();

    if (now - lastSignedPlaybackRefreshAtRef.current < 5_000) return;

    lastSignedPlaybackRefreshAtRef.current = now;
    void fetchSignedPlaybackUrl('player-error');
  }, [fetchSignedPlaybackUrl, isAuthenticated, isReplayAssetRoute, streamId]);

  const muxWaitingRef = useRef(false);

  const handleMuxPlayerError = useCallback(
    (error: any) => {
      if (isMuxBroadcastNotReadyError(error)) {
        muxWaitingRef.current = true;
        setMuxWaitingForBroadcast(true);
        return;
      }

      muxWaitingRef.current = false;
      setMuxWaitingForBroadcast(false);
      refreshSignedPlaybackAfterPlayerError();
    },
    [refreshSignedPlaybackAfterPlayerError]
  );

  const handleMuxPlaybackResumed = useCallback(() => {
    muxWaitingRef.current = false;
    setMuxWaitingForBroadcast(false);
  }, []);

  useEffect(() => {
    if (!muxWaitingRef.current) return;

    muxWaitingRef.current = false;
    setMuxWaitingForBroadcast(false);
    setPlayerRenderKey(current => current + 1);
  }, [playerPlaybackUrl, isLive]);

  useEffect(() => {
    if (!muxWaitingForBroadcast) return;

    const timer = window.setInterval(() => {
      setPlayerRenderKey(current => current + 1);
    }, 12_000);

    return () => window.clearInterval(timer);
  }, [muxWaitingForBroadcast]);

  useEffect(() => {
    const initialViewerCount = extractViewerCount(watchData) ?? extractViewerCount(displayEvent);

    if (typeof initialViewerCount === 'number') {
      setViewerCount(initialViewerCount);
    }
  }, [displayEvent, watchData]);

  useEffect(() => {
    if (isReplayAssetRoute || !effectiveStreamId || !userHasPaid) return;

    savePaidWatchedStream({
      streamId: effectiveStreamId,
      event: displayEvent,
      playbackId: getMuxPlaybackIdFromUrl(playbackUrl),
      recordingId: getRecordingIdFromWatchData(watchData),
    });
  }, [displayEvent, effectiveStreamId, isReplayAssetRoute, playbackUrl, userHasPaid, watchData]);

  useEffect(() => {
    if (isReplayAssetRoute) return;
    if (typeof window === 'undefined') return;
    if (!playbackUrl || !sessionId || !effectiveStreamId) return;

    const clientPlaybackId = playbackClientIdRef.current || getOrCreatePlaybackClientId();
    const deviceId = playbackDeviceIdRef.current || getOrCreatePlaybackDeviceId();
    const userHint = authUserHintRef.current || getAuthUserHint();
    const lockKey = getPlaybackLockKey(effectiveStreamId);
    const channel =
      'BroadcastChannel' in window ? new BroadcastChannel('murika-playback-lock') : null;

    const claim = {
      type: 'claim-playback',
      streamId: effectiveStreamId,
      sessionId,
      clientPlaybackId,
      deviceId,
      userHint,
      at: Date.now(),
    };

    const blockIfDifferentClient = (incoming: any) => {
      if (!incoming || incoming.type !== 'claim-playback') return;
      if (incoming.streamId !== effectiveStreamId) return;
      if (incoming.clientPlaybackId === clientPlaybackId) return;

      hardStopPlayback(getDuplicatePlaybackMessage());
    };

    const handleChannelMessage = (event: MessageEvent) => {
      blockIfDifferentClient(event.data);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== lockKey || !event.newValue) return;

      try {
        blockIfDifferentClient(JSON.parse(event.newValue));
      } catch {
        // Ignore malformed lock values.
      }
    };

    try {
      window.localStorage.setItem(lockKey, JSON.stringify(claim));
    } catch {
      // Storage can be unavailable in private modes.
    }

    channel?.addEventListener('message', handleChannelMessage);
    channel?.postMessage(claim);
    window.addEventListener('storage', handleStorage);

    return () => {
      channel?.removeEventListener('message', handleChannelMessage);
      channel?.close();
      window.removeEventListener('storage', handleStorage);

      try {
        const raw = window.localStorage.getItem(lockKey);
        const current = raw ? JSON.parse(raw) : null;

        if (current?.clientPlaybackId === clientPlaybackId) {
          window.localStorage.removeItem(lockKey);
        }
      } catch {
        // Non-critical cleanup.
      }
    };
  }, [effectiveStreamId, playbackUrl, sessionId, hardStopPlayback, isReplayAssetRoute]);

  useEffect(() => {
    setPlaybackBlockedMessage('');
    setActivePlaybackUrl('');

    if (!playbackUrl) {
      setPlaybackActive(false);
      return;
    }

    if (isReplayAssetRoute && !userHasPaid) {
      setPlaybackActive(false);
      setActivePlaybackUrl('');
      return;
    }

    if (isReplayAssetRoute) {
      setPlaybackActive(true);
      setActivePlaybackUrl(playbackUrl);
      setPlaybackBlockedMessage('');
      return;
    }

    if (!sessionId) {
      setPlaybackActive(false);
      setActivePlaybackUrl('');
      setPlaybackBlockedMessage(
        'Playback session is missing. Please refresh this page and try again.'
      );
      return;
    }

    const token = getAuthToken();
    const clientPlaybackId = playbackClientIdRef.current || getOrCreatePlaybackClientId();
    const deviceId = playbackDeviceIdRef.current || getOrCreatePlaybackDeviceId();
    const userHint = authUserHintRef.current || getAuthUserHint();
    let receivedPlaybackDecision = false;

    const socket = io(getLivestreamSocketUrl(), {
      transports: ['websocket'],
      forceNew: true,
      auth: token ? { token } : undefined,
      query: {
        sessionId,
        streamId: effectiveStreamId,
        eventId: displayEvent?.id,
        clientPlaybackId,
        deviceId,
        userHint,
        playbackPolicy: 'signed',
        singleActiveSession: 'true',
        oneDeviceOnly: 'true',
        sessionScope: 'USER_STREAM',
        replaceExisting: 'true',
        forceTakeover: 'true',
      },
    });

    socketRef.current = socket;

    const validationTimer = window.setTimeout(() => {
      if (receivedPlaybackDecision) return;

      keepPlaybackActive(playbackUrl);
    }, 15000);

    socket.on('connect', () => {
      const startPlaybackPayload = {
        sessionId,
        streamId: effectiveStreamId,
        eventId: displayEvent?.id,
        clientPlaybackId,
        deviceId,
        userHint,
        playbackPolicy: 'signed',
        singleActiveSession: true,
        oneDeviceOnly: true,
        sessionScope: 'USER_STREAM',
        replaceExisting: true,
        forceTakeover: true,
      };

      socket.emit('start-playback', startPlaybackPayload);
    });

    socket.on('connect_error', () => {
      receivedPlaybackDecision = true;
      window.clearTimeout(validationTimer);
      keepPlaybackActive(playbackUrl);
    });

    socket.on('playback:active', (payload: { sessionId?: string }) => {
      if (payload?.sessionId && payload.sessionId !== sessionId) return;

      receivedPlaybackDecision = true;
      window.clearTimeout(validationTimer);
      setPlaybackActive(true);
      setActivePlaybackUrl(playbackUrl);
      setPlaybackBlockedMessage('');
    });

    socket.on('playback:force-stop', (payload: { reason?: string; message?: string }) => {
      receivedPlaybackDecision = true;
      window.clearTimeout(validationTimer);

      if (payload?.reason === 'DUPLICATE_SESSION') {
        hardStopPlayback(
          payload?.message ||
            'This stream is active on another device. Close the other session, then reload this page.'
        );
        return;
      }

      keepPlaybackActive(playbackUrl);
    });

    socket.on('playback:error', (payload: { code?: string; message?: string }) => {
      receivedPlaybackDecision = true;
      window.clearTimeout(validationTimer);
      keepPlaybackActive(playbackUrl);
    });

    socket.on('livestream:viewers', (payload: { streamId?: string; viewers?: number }) => {
      if (!payload?.streamId || payload.streamId !== effectiveStreamId) return;
      if (typeof payload.viewers !== 'number') return;

      setViewerCount(payload.viewers);
      persistViewerCount(payload.streamId, payload.viewers);
    });

    const disconnectSocket = () => {
      socket.disconnect();
    };

    window.addEventListener('pagehide', disconnectSocket);
    window.addEventListener('beforeunload', disconnectSocket);

    return () => {
      window.clearTimeout(validationTimer);
      window.removeEventListener('pagehide', disconnectSocket);
      window.removeEventListener('beforeunload', disconnectSocket);
      socket.disconnect();

      if (socketRef.current?.id === socket.id) {
        socketRef.current = null;
      }
    };
  }, [
    displayEvent?.id,
    effectiveStreamId,
    playbackUrl,
    sessionId,
    hardStopPlayback,
    keepPlaybackActive,
    isReplayAssetRoute,
    userHasPaid,
  ]);

  useEffect(() => {
    if (accessGranted || !watchPaymentId) return;

    setPaymentId(currentPaymentId => currentPaymentId || watchPaymentId);
  }, [accessGranted, watchPaymentId]);

  const fetchPlaybackAfterSuccessfulPayment = useCallback(async () => {
    const endpoint = isReplayAssetRoute
      ? `/v1/events/assets/${routeAssetId}/watch`
      : `/v1/events/streams/${effectiveStreamId}/watch`;
    let freshWatchData: StreamWatchResponse;

    try {
      if (isReplayAssetRoute) {
        const watchResponse = await watchRecordedLivestreamAsset(routeAssetId);
        freshWatchData = buildRecordedReplayWatchData(
          watchResponse,
          routeAssetId,
          displayEvent
        );
      } else {
        freshWatchData = await getStreamWatchAccess(effectiveStreamId, {
          clientPlaybackId: playbackClientIdRef.current,
          deviceId: playbackDeviceIdRef.current,
          userHint: authUserHintRef.current,
        });
      }
    } catch (error: any) {
      logPaymentDebug('backend watch access error after payment', {
        endpoint,
        streamId: isReplayAssetRoute ? undefined : effectiveStreamId,
        assetId: isReplayAssetRoute ? routeAssetId : undefined,
        status: error?.status || error?.response?.status,
        data: error?.data || error?.response?.data,
        message: error?.message,
      });

      throw error;
    }

    const freshPlaybackUrl = getPlaybackUrl(freshWatchData);

    logPaymentDebug('backend watch access response after payment', {
      endpoint,
      streamId: effectiveStreamId,
      hasPlaybackUrl: Boolean(freshPlaybackUrl),
      response: freshWatchData,
    });

    if (!freshPlaybackUrl) {
      setPaymentError(
        getWatchResponseMessage(freshWatchData) ||
          `Payment was confirmed, but the ${isReplayAssetRoute ? 'recording' : 'livestream'} access is not ready yet. Please check again.`
      );
      return false;
    }

    setPaidWatchData(freshWatchData);
    setAccessGranted(true);
    setPaymentStatusLabel('Payment confirmed');
    setPaymentError('');
    keepPlaybackActive(freshPlaybackUrl);

    queryClient.setQueryData(
      [
        isReplayAssetRoute ? 'recorded-asset-watch' : 'stream-watch-payment-access',
        isReplayAssetRoute ? routeAssetId : effectiveStreamId,
        isReplayAssetRoute,
        false,
      ],
      freshWatchData
    );

    toast.success('Payment confirmed. Loading player...');
    setPlayerRenderKey(current => current + 1);
    return true;
  }, [
    displayEvent,
    effectiveStreamId,
    isReplayAssetRoute,
    keepPlaybackActive,
    queryClient,
    routeAssetId,
  ]);

  const pollPaymentOnce = useCallback(
    async (idToPoll: string): Promise<'success' | 'failed' | 'pending'> => {
      const paymentStatus = await pollPaymentStatus(idToPoll);
      const status = getPaymentStatus(paymentStatus);

      if (isPaymentSuccess(paymentStatus)) {
        setPaymentStatusLabel('Payment confirmed');
        setPaymentError('');
        const playerUnlocked = await fetchPlaybackAfterSuccessfulPayment();
        return playerUnlocked ? 'success' : 'pending';
      }

      if (isPaymentFailed(paymentStatus)) {
        setPaymentStatusLabel('Payment failed');
        setPaymentError('The payment failed. Please confirm your phone number and try again.');
        return 'failed';
      }

      setPaymentStatusLabel(status ? `Payment ${status}` : 'Payment pending');
      setPaymentError('');

      return 'pending';
    },
    [fetchPlaybackAfterSuccessfulPayment]
  );

  const pollPaymentUntilResolved = useCallback(
    async (idToPoll: string): Promise<'success' | 'failed' | 'pending'> => {
      setIsVerifyingPayment(true);
      setPaymentError('');
      setPaymentButtonLabel('Checking payment...');

      try {
        for (let attempt = 1; attempt <= PAYMENT_CONFIRMATION_MAX_POLLS; attempt += 1) {
          const result = await pollPaymentOnce(idToPoll);

          if (result !== 'pending') {
            return result;
          }

          setPaymentButtonLabel('Waiting for confirmation...');

          if (attempt < PAYMENT_CONFIRMATION_MAX_POLLS) {
            await wait(PAYMENT_CONFIRMATION_POLL_INTERVAL_MS);
            setPaymentButtonLabel('Checking payment...');
          }
        }

        setPaymentStatusLabel('Payment pending');
        setPaymentError(
          'IremboPay confirmed checkout, but stream access is still being prepared. Please check payment status again.'
        );

        return 'pending';
      } catch (error: any) {
        const message = getApiErrorMessage(error) || 'Could not check payment status.';

        setPaymentStatusLabel('Payment required');
        setPaymentError(message);
        toast.error(message);

        return 'pending';
      } finally {
        setIsVerifyingPayment(false);
        setPaymentButtonLabel('Checking payment...');
      }
    },
    [pollPaymentOnce]
  );

  const checkPaymentWithPollApi = useCallback(async () => {
    if (!paymentId) {
      setPaymentError('Please click Pay to watch first so we can create a payment request.');
      return;
    }

    setIsVerifyingPayment(true);
    setPaymentError('');
    setPaymentButtonLabel('Checking payment...');

    try {
      await pollPaymentUntilResolved(paymentId);
    } catch (error: any) {
      const message = getApiErrorMessage(error) || 'Could not check payment status.';

      setPaymentStatusLabel('Payment required');
      setPaymentError(message);
      toast.error(message);
    } finally {
      setIsVerifyingPayment(false);
      setPaymentButtonLabel('Checking payment...');
    }
  }, [paymentId, pollPaymentUntilResolved]);

  const startPayment = useCallback(
    async (phone?: string) => {
      const paymentReferenceId = isReplayAssetRoute ? paymentStreamId : effectiveStreamId;

      if (!paymentReferenceId) {
        toast.error(
          `${isReplayAssetRoute ? 'Recording' : 'Stream'} payment is not available for this event yet.`
        );
        return;
      }

      setIsVerifyingPayment(true);
      setPaymentStatusLabel('Payment required');
      setPaymentError('');
      setPaymentButtonLabel('Starting payment...');

      try {
        const paymentPhone =
          STREAM_PAYMENT_PROVIDER === 'irembo' ? '' : normalizePhone(phone || '');

        if (STREAM_PAYMENT_PROVIDER === 'mobile_money' && !paymentPhone) {
          throw new Error('Please enter your payment phone number.');
        }

        const paymentBody = {
          provider: STREAM_PAYMENT_PROVIDER,
          ...(paymentPhone ? { phone: paymentPhone } : {}),
        };

        const payment = await payForLivestream(paymentReferenceId, paymentBody);

        const createdPaymentId = getPaymentId(payment);

        logPaymentDebug('backend create payment response', {
          endpoint: `/v1/events/streams/${paymentReferenceId}/pay`,
          paymentId: createdPaymentId,
          streamId: paymentReferenceId,
          assetId: isReplayAssetRoute ? routeAssetId : undefined,
          provider: STREAM_PAYMENT_PROVIDER,
          response: payment,
        });

        if (!createdPaymentId) {
          throw new Error('Payment was created, but no payment ID was returned.');
        }

        setPaymentId(createdPaymentId);
        setPaymentStatusLabel('Payment pending');

        if (STREAM_PAYMENT_PROVIDER === 'mobile_money') {
          toast.success('Payment request sent. Complete the Mobile Money prompt.');
          setPaymentButtonLabel('Checking payment automatically...');
          void pollPaymentUntilResolved(createdPaymentId);
          return;
        }

        const invoiceNumber = getIremboInvoiceNumber(payment);
        const iremboPublicKey = getIremboPublicKey(payment);

        toast.success('Payment invoice ready. Complete checkout in IremboPay.');

        if (!invoiceNumber) {
          throw new Error('Payment was created, but no IremboPay invoice number was returned.');
        }

        if (!iremboPublicKey) {
          throw new Error('IremboPay public key is not configured.');
        }

        if (invoiceNumber && iremboPublicKey) {
          setPaymentButtonLabel('Opening IremboPay...');

          await openIremboPayWidget({
            invoiceNumber,
            publicKey: iremboPublicKey,
            onDebug: logPaymentDebug,
            onSuccess: () => {
              setPaymentStatusLabel('Checking payment...');
              setPaymentButtonLabel('Checking payment...');
              void pollPaymentUntilResolved(createdPaymentId);
            },
            onError: error => {
              const message =
                error?.errors?.[0]?.detail ||
                error?.message ||
                'IremboPay could not complete this payment.';

              setPaymentStatusLabel('Payment required');
              setPaymentError(message);
              toast.error(message);
            },
          });

          setPaymentButtonLabel('Waiting for IremboPay...');
          return;
        }
      } catch (error: any) {
        const rawMessage = getApiErrorMessage(error);
        const message =
          STREAM_PAYMENT_PROVIDER === 'irembo' &&
          rawMessage.toLowerCase().includes('required field')
            ? 'IremboPay invoice creation is missing a required backend field. The /pay endpoint should create an Irembo invoice without requiring a phone number, then return invoiceNumber.'
            : rawMessage || 'Could not start payment.';

        setPaymentStatusLabel('Payment required');
        setPaymentError(message);
        toast.error(message);
      } finally {
        setIsVerifyingPayment(false);
        setPaymentButtonLabel('Checking payment...');
      }
    },
    [
      effectiveStreamId,
      isReplayAssetRoute,
      paymentStreamId,
      pollPaymentOnce,
      pollPaymentUntilResolved,
      routeAssetId,
    ]
  );

  const handleLoginSuccess = useCallback(() => {
    const nextToken = getAuthToken() || '';

    setAuthToken(nextToken);
    setIsLoginModalOpen(false);
    setPaymentError('');

    if (nextToken && streamId) {
      void queryClient.invalidateQueries({
        queryKey: [
          isReplayAssetRoute ? 'recorded-asset-watch' : 'stream-watch-payment-access',
          streamId,
          isReplayAssetRoute,
          isUpcomingRoute,
        ],
      });
    }
  }, [isReplayAssetRoute, isUpcomingRoute, queryClient, streamId]);

  const shouldRequireLogin =
    (!isUpcomingRoute || isLive) &&
    (!isAuthenticated || Boolean(watchQuery.error && isUnauthorizedError(watchQuery.error)));

  useEffect(() => {
    if (shouldRequireLogin) {
      redirectToLogin();
    }
  }, [redirectToLogin, shouldRequireLogin]);

  if (shouldRequireLogin) {
    return (
      <LoginRequiredGate
        event={displayEvent}
        isOpen={isLoginModalOpen}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        onCloseLogin={() => setIsLoginModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  if (watchQuery.isLoading) {
    return <PlaybackStatusScreen event={displayEvent} viewerCount={resolvedViewerCount} />;
  }

  if (shouldShowPaymentGate) {
    return (
      <PaymentGate
        event={displayEvent}
        isVerifying={isVerifyingPayment}
        paymentStatusLabel={
          paymentStatusLabel ||
          watchResponseMessage ||
          (watchPaymentPending ? 'Payment pending' : 'Payment required')
        }
        paymentError={paymentError}
        paymentButtonLabel={paymentButtonLabel}
        paymentRequiredMessage={
          watchResponseMessage || (watchPaymentPending ? 'Complete payment to unlock the player.' : '')
        }
        accessLabel={isReplayAssetRoute ? 'Recording access' : 'Livestream access'}
        hasPaymentStarted={Boolean(paymentId)}
        provider={STREAM_PAYMENT_PROVIDER}
        onStartPayment={startPayment}
        onVerify={checkPaymentWithPollApi}
      />
    );
  }

  if (!isReplayAssetRoute && event && event.isLivestream === false) {
    return (
      <StreamUnavailableHero
        event={event}
        badge="Not a livestream"
        description="This event is available as an event listing, but livestream access is not enabled for it."
        actionLabel="Livestream unavailable"
      />
    );
  }

  const watchErrorIsNotLiveYet = isStreamNotLiveYetError(watchQuery.error);

  if (watchQuery.isError && !paidWatchData && !isStreamOwner && !watchErrorIsNotLiveYet) {
    return (
      <StreamUnavailableHero
        event={displayEvent}
        badge={isReplayAssetRoute ? 'Replay unavailable' : STREAM_NOT_VIEWABLE_YET}
        description={
          getApiErrorMessage(watchQuery.error) ||
          (isReplayAssetRoute
            ? 'We could not load this recorded replay right now. Please try again later.'
            : 'We could not load the livestream right now. Please try again later.')
        }
        actionLabel={isReplayAssetRoute ? 'Replay unavailable' : STREAM_NOT_VIEWABLE_YET}
      />
    );
  }

  if (isReplayAssetRoute && !playbackUrl) {
    return (
      <StreamUnavailableHero
        event={displayEvent}
        badge="Replay not ready"
        description="This replay is still preparing or does not have a playable asset yet."
        actionLabel="Replay not ready"
      />
    );
  }

  if (!isReplayAssetRoute && isLive && !playerPlaybackUrl) {
    return (
      <PlaybackStatusScreen
        event={displayEvent}
        viewerCount={resolvedViewerCount}
        liveStarting
      />
    );
  }

  if (!isReplayAssetRoute && !isLive) {
    const liveAtLabel = formatDate(displayEvent?.startAt);
    const waitingForObs =
      hasEventStarted &&
      remoteLivestreamStatus?.status?.toLowerCase() === 'idle';

    return (
      <StreamUnavailableHero
        event={displayEvent}
        badge={hasEventStarted ? 'Going live soon' : 'Not live yet'}
        description={
          waitingForObs
            ? 'Murika has not received an OBS signal yet. Confirm the RTMP server URL and stream key in OBS, then start streaming.'
            : hasEventStarted
              ? 'The broadcast is about to begin. This page will start playing automatically as soon as the creator goes live.'
              : 'The broadcast has not started yet. This page will start playing automatically at the scheduled time.'
        }
        actionLabel={liveAtLabel}
      />
    );
  }

  return (
    <PlayerScreen
      event={displayEvent}
      playbackUrl={playerPlaybackUrl}
      autoplay={query?.autoplay === '1'}
      viewerCount={resolvedViewerCount}
      playbackActive={playbackActive}
      playbackBlockedMessage={playbackBlockedMessage}
      playerRenderKey={playerRenderKey}
      streamId={effectiveStreamId}
      locale={locale}
      currency={getCurrency(displayEvent)}
      isReplay={isReplayAssetRoute}
      muxWaitingForBroadcast={muxWaitingForBroadcast}
      onPlaybackError={handleMuxPlayerError}
      onPlaybackResumed={handleMuxPlaybackResumed}
    />
  );
}
