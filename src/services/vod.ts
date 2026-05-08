// src/services/vod.ts

import axios from "axios";
import { getAuthToken } from "@/services/auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

const vodApi = axios.create({
  baseURL: `${API_BASE_URL}/v1/events/videos`,
});

vodApi.interceptors.request.use((config) => {
  const token = getAuthToken?.();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export type VodVisibility = "public" | "unlisted" | "private";
export type VodCurrency = "RWF" | "USD";

export type VodVideo = {
  id: string;
  muxAssetId: string;
  muxUploadId?: string;
  userId: string;
  title: string;
  description: string;
  visibility: VodVisibility;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
  publicPlaybackId?: string | null;
  signedPlaybackId?: string | null;
  playbackIds?: Array<{ id: string; policy: "public" | "signed" }>;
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
};

export type UpdateVodPayload = Partial<{
  title: string;
  description: string;
  visibility: VodVisibility;
  tags: string[];
  amount: number;
  currency: VodCurrency;
  isPaidContent: boolean;
}>;

export type VodPlayback = {
  videoId: string;
  muxAssetId: string;
  status: string;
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
  referenceType: "VOD";
  referenceId: string;
  amount: number;
  currency: string;
  status: string;
  phone: string;
  createdAt: string;
};

function unwrap<T>(response: any): T {
  return response.data?.data ?? response.data;
}

export function formatVodMoney(amount?: number, currency: VodCurrency = "RWF") {
  return new Intl.NumberFormat(currency === "RWF" ? "en-RW" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" ? 0 : 2,
  }).format(Number(amount || 0));
}

export function getVodPlaybackId(video?: Partial<VodVideo>) {
  return (
    video?.publicPlaybackId ||
    video?.signedPlaybackId ||
    video?.playbackIds?.[0]?.id ||
    ""
  );
}

export function getVodThumbnail(video?: Partial<VodVideo>) {
  const playbackId = getVodPlaybackId(video);

  if (!playbackId) {
    return "/images/events-knowledgehub.jpeg";
  }

  return `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=900&fit_mode=smartcrop`;
}

export function getVodAnimatedPreview(video?: Partial<VodVideo>) {
  const playbackId = getVodPlaybackId(video);

  if (!playbackId) return getVodThumbnail(video);

  return `https://image.mux.com/${playbackId}/animated.gif?start=1&end=4&width=640`;
}

export async function createVodDirectUpload() {
  const response = await vodApi.post("/uploads");
  return unwrap<VodDirectUpload>(response);
}

export async function getVodUploadStatus(uploadId: string) {
  const response = await vodApi.get(`/uploads/status/${uploadId}`);
  return unwrap<VodUploadStatus>(response);
}

export async function uploadVideoFileToMux(
  uploadUrl: string,
  file: File,
  onProgress?: (progress: number) => void
) {
  await axios.put(uploadUrl, file, {
    headers: {
      "Content-Type": file.type || "video/mp4",
    },
    onUploadProgress: (event) => {
      if (!event.total) return;
      onProgress?.(Math.round((event.loaded / event.total) * 100));
    },
  });
}

export async function createVodMetadata(payload: CreateVodMetadataPayload) {
  const response = await vodApi.post("/create/metadata", payload);
  return unwrap<VodVideo>(response);
}

export async function listVodVideos() {
  const response = await vodApi.get("/all");
  return unwrap<VodVideo[]>(response);
}

export async function getOpenVodVideo(videoId: string) {
  const response = await vodApi.get(`/open/${videoId}`);
  return unwrap<VodVideo>(response);
}

export async function getVodVideo(videoId: string) {
  const response = await vodApi.get(`/${videoId}`);
  return unwrap<VodVideo>(response);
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

export async function payForVodVideo(videoId: string, phone: string) {
  const response = await vodApi.post(`/${videoId}/pay`, { phone });
  return response.data?.data ?? response.data;
}

export async function watchVodVideo(videoId: string) {
  const response = await vodApi.get(`/${videoId}/watch`);
  return unwrap<VodPlayback>(response);
}
