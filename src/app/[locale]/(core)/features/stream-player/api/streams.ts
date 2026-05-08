import { apiFetch } from "./client";
import type { PlaybackResponse, StreamDetails, StreamEventInfo } from "../types";

function unwrapData<T>(response: any): T {
    return (response?.data ?? response) as T;
}

export async function getStreamDetails(streamId: string) {
    const response = await apiFetch(`/api/v1/events/streams/${streamId}`);
    return unwrapData<StreamDetails>(response);
}

export async function getLivestreamEventInfo(eventId: string) {
    const response = await apiFetch(
        `/api/v1/events/${eventId}/livestream/eventInfo`,
    );
    return unwrapData<StreamEventInfo>(response);
}

export async function watchStream(streamId: string) {
    const response = await apiFetch(`/api/v1/events/streams/${streamId}/watch`);
    return unwrapData<PlaybackResponse>(response);
}

export async function getRecordedLivestreamAsset(id: string) {
    const response = await apiFetch(`/api/v1/events/assets/${id}`);
    return unwrapData<any>(response);
}

export async function getRecordedLivestreamAssets({
    page = 1,
    limit = 20,
    status = "ready",
}: {
    page?: number;
    limit?: number;
    status?: string;
} = {}) {
    const params = new URLSearchParams();

    params.set("page", String(page));
    params.set("limit", String(limit));

    if (status) {
        params.set("status", status);
    }

    const response = await apiFetch(`/api/v1/events/assets?${params.toString()}`);
    return response;
}

export async function getStreamGoLiveConfig(streamId: string) {
    const response = await apiFetch(
        `/api/v1/events/streams/${streamId}/go-live-config`,
    );
    return unwrapData<any>(response);
}