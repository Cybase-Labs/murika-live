import axios from "axios";
import { API_BASE_URL } from "@/config/api";

const API_V1_BASE_URL = API_BASE_URL.replace(/\/$/, "").endsWith("/api")
    ? `${API_BASE_URL.replace(/\/$/, "")}/v1`
    : `${API_BASE_URL.replace(/\/$/, "")}/api/v1`;

const api = axios.create({
    baseURL: API_V1_BASE_URL,
    headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
    },
});

api.interceptors.request.use((config) => {
    if (typeof window !== "undefined") {
        const token =
            localStorage.getItem("authToken") ||
            localStorage.getItem("token") ||
            localStorage.getItem("accessToken");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
    }

    return config;
});

export type LiveEvent = {
    id: string;
    title?: string;
    description?: string;
    coverImageUrl?: string | null;
    coverImageFileId?: string | null;
    creative_profile_id?: string;
    creative_names?: string | string[];
    organiserUserId?: string;
    organizerUserId?: string;
    organiserProfile?: {
        displayName?: string;
        display_name?: string;
        name?: string;
        official_name?: string;
        stage_name?: string;
        profile_image_file_id?: string;
        profileImageFileId?: string;
        [key: string]: any;
    } | null;
    organizerProfile?: {
        displayName?: string;
        display_name?: string;
        name?: string;
        official_name?: string;
        stage_name?: string;
        profile_image_file_id?: string;
        profileImageFileId?: string;
        [key: string]: any;
    } | null;
    streamPrice?: string | number;
    startAt?: string;
    endAt?: string;
    status?: string;
    isLivestream?: boolean;
    ticketMode?: string;
    ticketOptions?: Array<{
        id?: string;
        name?: string;
        price?: string | number;
        currency?: string;
    }>;
};

export type LiveStream = {
    id: string;
    eventId?: string | null;
    muxLiveStreamId?: string;
    status?: string;
    appStatus?: string;
    playbackPolicy?: "public" | "signed" | string;
    playbackId?: string;
    playbackIds?: Array<{ id?: string; policy?: string }>;
    activeAssetId?: string | null;
    recentAssetIds?: string[];
    createdAt?: string;
    updatedAt?: string;
    event?: LiveEvent | null;
};

export type LiveStreamsResponse = {
    data: LiveStream[];
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
};

export type StreamWatchResponse = {
    isLive?: boolean;
    playbackPolicy?: "public" | "signed" | string;
    playbackUrl?: string;
    playbackId?: string;
    status?: string;
    paymentStatus?: string;
    paid?: boolean;
    hasPaid?: boolean;
    amount?: number;
    currency?: string;
};

export type PayStreamPayload = {
    phone: string;
};

export type PayStreamResponse = {
    id?: string;
    status?: string;
    paymentStatus?: string;
    message?: string;
    data?: any;
};

function unwrap<T>(response: any): T {
    return response?.data?.data ?? response?.data ?? response;
}

function normalizeList(response: any): LiveStreamsResponse {
    const raw = response?.data ?? response;
    const data = Array.isArray(raw?.data)
        ? raw.data
        : Array.isArray(raw)
            ? raw
            : [];

    return {
        data,
        page: Number(raw?.page || 1),
        limit: Number(raw?.limit || data.length || 20),
        total: Number(raw?.total ?? data.length),
        totalPages: Number(raw?.totalPages || 1),
        hasNextPage: Boolean(raw?.hasNextPage),
        hasPrevPage: Boolean(raw?.hasPrevPage),
    };
}

export async function getLivestreams(params?: {
    page?: number;
    limit?: number;
    status?: string;
    appStatus?: string;
    eventId?: string;
}) {
    const response = await api.get("/events/livestreams", {
        params: {
            page: params?.page || 1,
            limit: params?.limit || 20,
            status: params?.status || undefined,
            appStatus: params?.appStatus || undefined,
            eventId: params?.eventId || undefined,
        },
    });

    return normalizeList(response);
}

export async function getStreamDetails(streamId: string) {
    const response = await api.get(`/events/streams/${streamId}`);
    return unwrap<LiveStream>(response);
}

export async function watchStream(streamId: string) {
    const response = await api.get(`/events/streams/${streamId}/watch`);
    return unwrap<StreamWatchResponse>(response);
}

export async function payForStream(streamId: string, payload: PayStreamPayload) {
    const response = await api.post(`/events/streams/${streamId}/pay`, payload);
    return unwrap<PayStreamResponse>(response);
}

export async function getEventLivestreamInfo(eventId: string) {
    const response = await api.get(`/events/${eventId}/livestream/eventInfo`);
    return unwrap<LiveEvent & { livestream?: LiveStream }>(response);
}

export function getStreamAmount(stream?: LiveStream | null) {
    const event = stream?.event;
    const prices =
        event?.ticketOptions
            ?.map((ticket) => Number(ticket.price || 0))
            .filter((price) => price > 0) || [];

    return prices[0] || 0;
}

export function getStreamCurrency(stream?: LiveStream | null) {
    return stream?.event?.ticketOptions?.[0]?.currency || "RWF";
}

export function isPaidStream(stream?: LiveStream | null) {
    const amount = getStreamAmount(stream);
    const ticketMode = String(stream?.event?.ticketMode || "").toUpperCase();

    return amount > 0 || ticketMode === "PAID";
}

export function formatLiveMoney(amount?: number, currency = "RWF") {
    const value = Number(amount || 0);

    if (value <= 0) return "Free";

    return new Intl.NumberFormat("en-RW", {
        style: "currency",
        currency,
        maximumFractionDigits: 0,
    }).format(value);
}
