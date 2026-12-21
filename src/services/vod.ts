import { API_BASE_URL } from '@/config/api';
// src/services/vod.ts

import axios from 'axios';
import { getAuthToken, refreshAccessToken } from '@/services/auth';
import { formatCurrencyAmount } from '@/lib/currency';

const vodApi = axios.create({
  baseURL: `${API_BASE_URL}/v1/events/videos`,
});

vodApi.interceptors.request.use(config => {
  const token = getAuthToken?.();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

vodApi.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error?.config;

    if (error?.response?.status !== 401 || !originalRequest || originalRequest._isRetry) {
      return Promise.reject(error);
    }

    originalRequest._isRetry = true;

    const newToken = await refreshAccessToken();

    if (!newToken) return Promise.reject(error);

    originalRequest.headers = {
      ...originalRequest.headers,
      Authorization: `Bearer ${newToken}`,
    };

    return vodApi(originalRequest);
  }
);

export type VodVisibility = 'public' | 'unlisted' | 'private';
export type VodCurrency = 'RWF' | 'USD';
export type VodSeriesPricing = 'per_episode' | 'whole_series';

export type VodCreatorProfile = {
  id: string;
  user_id: string;
  username?: string | null;
  official_name?: string | null;
  stage_name?: string | null;
  profile_image_file_id?: string | null;
  profile_image_url?: string | null;
  user_type?: string | null;
};

export type VodVideo = {
  id: string;
  muxAssetId: string;
  muxUploadId?: string;
  userId: string;
  creatorName?: string | null;
  creatorProfile?: VodCreatorProfile | null;
  title: string;
  description: string;
  visibility: VodVisibility;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
  publicPlaybackId?: string | null;
  signedPlaybackId?: string | null;
  playbackIds?: Array<{ id: string; policy: 'public' | 'signed' }>;
  seriesId?: string | null;
  seriesTitle?: string | null;
  seriesPricing?: VodSeriesPricing | null;
  episodeNumber?: number | null;
  captionsVtt?: string | null;
  captionsLanguage?: string | null;
  videoPaid?: boolean;
  paymentStatus?: string;
  paymentId?: string;
  createdAt: string;
  updatedAt: string;
};

export type VodDirectUpload = {
  uploadId: string;
  status: string;
  uploadUrl: string;
  timeout: number;
};

export type VodUploadStatus = {
  uploadId: string;
  status: string;
  muxAssetId?: string;
  ready: boolean;
  timeout?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateVodMetadataPayload = {
  muxUploadId?: string;
  muxAssetId?: string;
  title: string;
  description: string;
  visibility: VodVisibility;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
  seriesId?: string;
  seriesTitle?: string;
  seriesPricing?: VodSeriesPricing;
  episodeNumber?: number;
  captionsVtt?: string;
  captionsLanguage?: string;
};

export type UpdateVodPayload = Partial<{
  title: string;
  description: string;
  visibility: VodVisibility;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
  seriesTitle: string;
  seriesPricing: VodSeriesPricing;
  episodeNumber: number;
  captionsVtt: string;
  captionsLanguage: string;
}>;

export type VodPlayback = {
  videoId: string;
  muxAssetId: string;
  status: string;
  playbackPolicy?: string;
  playbackUrl?: string | null;
  playbackId?: string | null;
  visibility: VodVisibility;
  publicPlaybackUrl?: string | null;
  signedPlaybackUrl?: string | null;
  playbackIds?: {
    public?: string | null;
    signed?: string | null;
  };
  availablePolicies?: string[];
};

export type VodPayment = {
  id: string;
  userId: string;
  referenceType: 'VOD';
  referenceId: string;
  amount: number;
  currency: string;
  status: string;
  phone: string;
  createdAt: string;
};

export type VodPaymentProvider = 'irembo' | 'mobile_money';

export type VodVideoPayment = {
  id: string;
  userId?: string | null;
  payerName?: string | null;
  payerEmail?: string | null;
  payerPhone?: string | null;
  amount: number;
  currency: string;
  status: string;
  paymentMethod?: string | null;
  provider?: string | null;
  paymentCode?: string | null;
  createdAt: string;
};

export type VodVideoPayments = {
  videoId: string;
  title?: string | null;
  isPaidContent: boolean;
  amount: number;
  currency: string;
  summary: {
    totalCount: number;
    completedCount: number;
    totalEarned: number;
    currency: string;
  };
  payments: VodVideoPayment[];
};

export type VodVideoPaymentSummary = {
  videoId: string;
  buyersCount: number;
  completedCount: number;
  pendingCount: number;
  totalEarned: number;
  pendingAmount: number;
  currency: string;
};

export type VodPaymentsSummary = {
  totalVideos: number;
  paidVideos: number;
  buyersCount: number;
  summary: {
    totalCount: number;
    completedCount: number;
    pendingCount: number;
    failedCount: number;
    totalEarned: number;
    pendingAmount: number;
    currency: string;
  };
  videoSummaries: VodVideoPaymentSummary[];
};

export type PayVodPayload = {
  phone?: string;
  provider?: VodPaymentProvider;
};

function unwrap<T>(response: any): T {
  return response.data?.data ?? response.data;
}

export function formatVodMoney(amount?: number, currency: VodCurrency = 'RWF') {
  return formatCurrencyAmount(amount, currency);
}

export function getVodPlaybackId(video?: Partial<VodVideo>) {
  return video?.publicPlaybackId || video?.signedPlaybackId || video?.playbackIds?.[0]?.id || '';
}

export function getVodThumbnail(video?: Partial<VodVideo>) {
  const playbackId = getVodPlaybackId(video);

  if (!playbackId) {
    return '/images/events-knowledgehub.jpeg';
  }

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`;
}

export function getVodAnimatedPreview(video?: Partial<VodVideo>) {
  const playbackId = getVodPlaybackId(video);

  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/animated.gif?start=1&end=4&width=640`;
}

export function isPaidVodVideo(video?: any) {
  if (!video) return false;

  const price = Number(
    video.amount ?? video.price ?? video.videoPrice ?? video.vodPrice ?? video.paymentAmount ?? 0
  );

  return Boolean(video.isPaidContent || video.isPaid || (Number.isFinite(price) && price > 0));
}

export function getVodPublicPlaybackId(video?: any) {
  if (video?.publicPlaybackId) return video.publicPlaybackId;
  if (typeof video?.playbackIds?.public === 'string') {
    return video.playbackIds.public;
  }

  const playbackIds = Array.isArray(video?.playbackIds)
    ? video.playbackIds
    : Array.isArray(video?.playback_ids)
      ? video.playback_ids
      : [];

  const publicPlayback = playbackIds.find(
    (item: { id?: string; policy?: string }) => item?.policy === 'public'
  );

  return publicPlayback?.id || null;
}

export function getVodPublicPlaybackUrl(video?: any) {
  const directUrl = [
    video?.publicPlaybackUrl,
    video?.public_playback_url,
    video?.playbackUrls?.public,
    video?.playback_urls?.public,
  ].find(value => typeof value === 'string' && value.trim().length > 0);

  if (directUrl) return directUrl;

  const playbackId = getVodPublicPlaybackId(video);

  return playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : '';
}

export async function createVodDirectUpload() {
  const response = await vodApi.post('/uploads');
  return unwrap<VodDirectUpload>(response);
}

export async function getVodUploadStatus(uploadId: string) {
  const response = await vodApi.get(`/uploads/status/${uploadId}`);
  return unwrap<VodUploadStatus>(response);
}

/**
 * Polls Mux upload status with exponential backoff (1s → max 8s) instead of a
 * fixed interval, so long processing runs don't spam the API.
 */
export async function waitForVodUploadReady(
  uploadId: string,
  options: {
    onStatus?: (status: VodUploadStatus) => void;
    initialDelayMs?: number;
    maxDelayMs?: number;
    timeoutMs?: number;
    signal?: AbortSignal;
  } = {},
) {
  const {
    onStatus,
    initialDelayMs = 1000,
    maxDelayMs = 8000,
    timeoutMs = 20 * 60 * 1000,
    signal,
  } = options;
  const startedAt = Date.now();
  let delay = initialDelayMs;

  while (true) {
    if (signal?.aborted) {
      throw new Error('Upload cancelled.');
    }

    const status = await getVodUploadStatus(uploadId);
    onStatus?.(status);

    if (status.status === 'errored' || status.status === 'timed_out' || status.status === 'cancelled') {
      throw new Error('Mux could not process this video. Please try uploading it again.');
    }

    if (status.ready && status.muxAssetId) {
      return status;
    }

    if (Date.now() - startedAt >= timeoutMs) {
      throw new Error(
        'Video is still processing on Mux. Refresh your videos in a few minutes.',
      );
    }

    await new Promise((resolve) => setTimeout(resolve, delay));
    delay = Math.min(Math.round(delay * 1.5), maxDelayMs);
  }
}

export async function uploadVideoFileToMux(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: number, loadedBytes?: number, totalBytes?: number) => void
) {
  await axios.put(uploadUrl, file, {
    headers: {
      'Content-Type': file.type || 'video/mp4',
    },
    onUploadProgress: event => {
      if (!event.total) return;
      onProgress?.(
        Math.round((event.loaded / event.total) * 100),
        event.loaded,
        event.total,
      );
    },
  });
}

export function describeVodUploadStatus(status?: string | null) {
  switch (String(status || '').toLowerCase()) {
    case 'waiting':
      return 'Waiting for Mux to receive the video';
    case 'uploading':
      return 'Uploading video';
    case 'asset_created':
      return 'Finalizing your video';
    case 'asset_ready':
      return 'Video is ready';
    case 'errored':
      return 'Mux could not process this video';
    case 'timed_out':
      return 'Upload timed out';
    case 'cancelled':
      return 'Upload cancelled';
    default:
      return status ? status.replaceAll('_', ' ') : 'Processing';
  }
}

export async function createVodMetadata(payload: CreateVodMetadataPayload) {
  const response = await vodApi.post('/create/metadata', payload);
  return unwrap<VodVideo>(response);
}

export async function listVodVideos(): Promise<VodVideo[]>;
export async function listVodVideos(params: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<any>;
export async function listVodVideos(params?: any): Promise<any> {
  const hasExplicitPagination =
    params &&
    (typeof params.page !== 'undefined' ||
      typeof params.limit !== 'undefined' ||
      typeof params.status !== 'undefined');

  const response = await vodApi.get('/all', {
    params: {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      status: params?.status,
    },
  });

  return hasExplicitPagination ? response.data : unwrap<VodVideo[]>(response);
}

export async function getOpenVodVideo(videoId: string) {
  const response = await vodApi.get(`/open/${videoId}`);
  return unwrap<VodVideo>(response);
}

export async function getVodVideo(videoId: string) {
  const response = await vodApi.get(`/${videoId}`);
  return unwrap<VodVideo>(response);
}

export async function getMyVodPaymentsSummary() {
  const response = await vodApi.get('/payments/summary');
  return unwrap<VodPaymentsSummary>(response);
}

export async function getVodVideoPayments(videoId: string) {
  const response = await vodApi.get(`/${videoId}/payments`);
  return unwrap<VodVideoPayments>(response);
}

/** Loads VOD metadata, payment access, and its playback URL in one request. */
export async function getVodPlayerData(videoId: string, includePlayback = true) {
  const response = await vodApi.get(`/player/${videoId}`, {
    params: includePlayback ? undefined : { includePlayback: false },
  });
  return unwrap<VodVideo & VodPlayback & { accessGranted: boolean }>(response);
}

export async function updateVodVideo(videoId: string, payload: UpdateVodPayload) {
  const response = await vodApi.put(`/${videoId}`, payload);
  return unwrap<VodVideo>(response);
}

export async function deleteVodVideo(videoId: string) {
  const response = await vodApi.delete(`/${videoId}`);
  return unwrap(response);
}

export async function getVodPlayback(videoId: string) {
  const response = await vodApi.get(`/${videoId}/playback`);
  return unwrap<VodPlayback>(response);
}

export async function payForVodVideo(videoId: string, payload: string | PayVodPayload) {
  const body = typeof payload === 'string' ? { phone: payload } : payload;
  const response = await vodApi.post(`/${videoId}/pay`, body);
  return response.data?.data ?? response.data;
}

export async function watchVodVideo(videoId: string) {
  const response = await vodApi.get(`/${videoId}/watch`);
  return unwrap<VodPlayback>(response);
}
