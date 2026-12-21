"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
    getLivestreamEventInfo,
    getRecordedLivestreamAsset,
    getStreamDetails,
    watchStream,
} from "../api/streams";
import type {
    AccessState,
    PlaybackResponse,
    RecordedAsset,
    StreamEventInfo,
} from "../types";

function getAssetPlaybackId(asset: any) {
    if (!asset) return "";

    if (asset.playbackId) return asset.playbackId;
    if (asset.publicPlaybackId) return asset.publicPlaybackId;
    if (asset.muxPlaybackId) return asset.muxPlaybackId;

    const playbackIds = Array.isArray(asset.playbackIds)
        ? asset.playbackIds
        : Array.isArray(asset.playback_ids)
            ? asset.playback_ids
            : [];

    const publicPlayback = playbackIds.find(
        (item: any) => item?.policy === "public",
    );

    const signedPlayback = playbackIds.find(
        (item: any) => item?.policy === "signed",
    );

    return (
        publicPlayback?.id ||
        signedPlayback?.id ||
        playbackIds?.[0]?.id ||
        ""
    );
}

function getAssetCoverImage(asset: any, playbackId: string) {
    return (
        asset?.event?.coverImageUrl ||
        asset?.event?.cover_image_url ||
        asset?.coverImageUrl ||
        asset?.thumbnailUrl ||
        asset?.imageUrl ||
        (playbackId
            ? `https://image.mux.com/${playbackId}/thumbnail.jpg?time=2&width=1200&fit_mode=preserve`
            : "/images/hero-image.png")
    );
}

function normalizeCreativeNames(value: any) {
    if (Array.isArray(value)) return value.filter(Boolean).join(", ");
    if (typeof value === "string" && value.trim()) return value;
    return "Murika Creator";
}

function buildReplayEventFromAsset(asset: RecordedAsset): StreamEventInfo {
    const playbackId = getAssetPlaybackId(asset);

    return {
        ...(asset?.event || {}),
        id:
            asset?.event?.id ||
            asset?.event?.eventId ||
            asset?.id,
        eventId:
            asset?.event?.eventId ||
            asset?.event?.id ||
            asset?.id,
        title: asset?.event?.title || "Recorded Replay",
        description: asset?.event?.description || "",
        coverImageUrl: getAssetCoverImage(asset, playbackId),
        coverImageFileId: asset?.event?.coverImageFileId,
        creative_names: normalizeCreativeNames(asset?.event?.creative_names),
        startAt: asset?.event?.startAt || asset?.createdAt,
        endAt: asset?.event?.endAt || asset?.updatedAt,
        status: asset?.event?.status || asset?.streamStatus || "ended",
        isLivestream: false,
        streamPrice: 0,
        ticketOptions: [],
        payment: {
            hasPaid: true,
            status: "SUCCESS",
            paymentId: null,
        },
    };
}

function buildReplayPlaybackFromAsset(asset: RecordedAsset): PlaybackResponse {
    const playbackId = getAssetPlaybackId(asset);
    const replayEvent = buildReplayEventFromAsset(asset);

    return {
        isLive: false,
        playbackPolicy: asset?.playbackPolicy || "public",
        playbackUrl: playbackId
            ? `https://stream.mux.com/${playbackId}.m3u8`
            : "",
        playbackId,
        payment: {
            hasPaid: true,
            status: "SUCCESS",
            paymentId: null,
        },
        event: replayEvent,
        asset,
    };
}

function getCurrencyFromEvent(event?: StreamEventInfo | null) {
    return event?.ticketOptions?.[0]?.currency || "RWF";
}

export function useStreamAccess({
    streamId,
    eventId,
    source,
}: {
    streamId: string;
    eventId?: string;
    source?: string;
}) {
    const isReplayAssetRoute = source === "asset";

    const assetQuery = useQuery({
        queryKey: ["recorded-livestream-asset", streamId],
        queryFn: () => getRecordedLivestreamAsset(streamId),
        enabled: Boolean(streamId) && isReplayAssetRoute,
        retry: 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });

    const asset = (assetQuery.data?.data ?? assetQuery.data) as
        | RecordedAsset
        | undefined;

    const streamQuery = useQuery({
        queryKey: ["stream-details", streamId],
        queryFn: () => getStreamDetails(streamId),
        enabled: Boolean(streamId) && !isReplayAssetRoute,
        retry: 1,
        staleTime: 30_000,
        refetchOnWindowFocus: false,
    });

    const resolvedEventId =
        eventId ||
        asset?.event?.id ||
        asset?.event?.eventId ||
        (asset as any)?.eventId ||
        streamQuery.data?.event?.id ||
        streamQuery.data?.eventId ||
        "";

    const eventInfoQuery = useQuery({
        queryKey: ["livestream-event-info", resolvedEventId],
        queryFn: () => getLivestreamEventInfo(resolvedEventId),
        enabled: Boolean(resolvedEventId) && !isReplayAssetRoute,
        retry: 1,
        staleTime: 20_000,
        refetchOnWindowFocus: false,
    });

    const replayEvent = isReplayAssetRoute && asset ? buildReplayEventFromAsset(asset) : undefined;

    const eventForPrice = eventInfoQuery.data;
    const streamPrice = isReplayAssetRoute
        ? 0
        : Number(eventForPrice?.streamPrice || 0);

    const currency = isReplayAssetRoute
        ? getCurrencyFromEvent(replayEvent)
        : getCurrencyFromEvent(eventForPrice);

    const hasPaid = isReplayAssetRoute
        ? true
        : Boolean(eventForPrice?.payment?.hasPaid);

    const requiresPayment =
        !isReplayAssetRoute && streamPrice > 0 && !hasPaid;

    const playbackQuery = useQuery({
        queryKey: [
            isReplayAssetRoute ? "recorded-asset-playback" : "stream-watch",
            streamId,
            isReplayAssetRoute,
        ],
        queryFn: async () => {
            if (isReplayAssetRoute) {
                const recordedAsset = asset || (await getRecordedLivestreamAsset(streamId));
                const cleanAsset = (recordedAsset as any)?.data ?? recordedAsset;

                return buildReplayPlaybackFromAsset(cleanAsset);
            }

            return watchStream(streamId);
        },
        enabled:
            Boolean(streamId) &&
            (isReplayAssetRoute
                ? Boolean(asset)
                : Boolean(eventInfoQuery.data) && !requiresPayment),
        retry: 0,
        staleTime: 0,
        refetchOnWindowFocus: false,
    });

    const state: AccessState = useMemo(() => {
        if (isReplayAssetRoute && assetQuery.isLoading) {
            return "loading";
        }

        if (
            !isReplayAssetRoute &&
            (streamQuery.isLoading || eventInfoQuery.isLoading)
        ) {
            return "loading";
        }

        if (
            assetQuery.isError ||
            streamQuery.isError ||
            eventInfoQuery.isError ||
            playbackQuery.isError
        ) {
            return "error";
        }

        if (requiresPayment) {
            return "payment-required";
        }

        if (playbackQuery.isLoading) {
            return "loading";
        }

        if (!playbackQuery.data?.playbackUrl) {
            return "waiting-for-live";
        }

        return "playback-ready";
    }, [
        isReplayAssetRoute,
        assetQuery.isLoading,
        assetQuery.isError,
        streamQuery.isLoading,
        streamQuery.isError,
        eventInfoQuery.isLoading,
        eventInfoQuery.isError,
        playbackQuery.isLoading,
        playbackQuery.isError,
        playbackQuery.data?.playbackUrl,
        requiresPayment,
    ]);

    return {
        state,
        stream: streamQuery.data,
        asset,
        eventInfo: isReplayAssetRoute
            ? playbackQuery.data?.event || replayEvent
            : eventInfoQuery.data,
        playback: playbackQuery.data,
        streamPrice,
        currency,
        hasPaid,
        requiresPayment,
        resolvedEventId,
        isReplayAssetRoute,
        refetchEventInfo: eventInfoQuery.refetch,
        refetchPlayback: playbackQuery.refetch,
        isLoading: state === "loading",
        error:
            assetQuery.error ||
            streamQuery.error ||
            eventInfoQuery.error ||
            playbackQuery.error ||
            null,
    };
}