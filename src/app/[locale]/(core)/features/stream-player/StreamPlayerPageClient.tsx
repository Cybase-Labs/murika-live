"use client";

import { useEffect, useMemo, useState } from "react";
import PaymentGate from "./components/PaymentGate";
import PlaybackStatusScreen from "./components/PlaybackStatusScreen";
import PlayerScreen from "./components/PlayerScreen";
import StreamUnavailableHero from "./components/StreamUnavailableHero";
import { useStreamAccess } from "./hooks/useStreamAccess";
import type { StreamEventInfo } from "./types";

function getCurrency(event?: StreamEventInfo | null, fallback = "RWF") {
    return event?.ticketOptions?.[0]?.currency || fallback || "RWF";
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

function fallbackEvent(streamId: string, eventId?: string): StreamEventInfo {
    return {
        id: eventId || streamId,
        eventId: eventId || streamId,
        title: "Livestream",
        description: "",
        coverImageUrl: "/images/hero-image.png",
        creative_names: "Murika Creator",
        isLivestream: true,
    };
}

export default function StreamPlayerPageClient({
    locale,
    streamId,
    eventId,
    autoplay,
    source,
}: {
    locale: string;
    streamId: string;
    eventId?: string;
    autoplay: boolean;
    source?: string;
}) {
    const access = useStreamAccess({
        streamId,
        eventId,
        source,
    });

    const [playbackActive, setPlaybackActive] = useState(false);
    const [playbackBlockedMessage, setPlaybackBlockedMessage] = useState("");
    const [playerRenderKey, setPlayerRenderKey] = useState(0);

    const displayEvent = useMemo<StreamEventInfo>(() => {
        return (
            access.playback?.event ||
            access.eventInfo ||
            access.stream?.event ||
            fallbackEvent(streamId, eventId)
        );
    }, [
        access.playback?.event,
        access.eventInfo,
        access.stream?.event,
        streamId,
        eventId,
    ]);

    const resolvedViewerCount =
        extractViewerCount(access.playback) ||
        extractViewerCount(access.eventInfo) ||
        extractViewerCount(access.stream) ||
        undefined;

    useEffect(() => {
        if (access.state === "playback-ready" && access.playback?.playbackUrl) {
            setPlaybackActive(true);
            setPlaybackBlockedMessage("");
            setPlayerRenderKey((current) => current + 1);
        }
    }, [access.state, access.playback?.playbackUrl]);

    if (access.state === "loading") {
        return (
            <PlaybackStatusScreen
                event={displayEvent}
                viewerCount={resolvedViewerCount}
            />
        );
    }

    if (access.state === "payment-required") {
        return (
            <PaymentGate
                streamId={streamId}
                event={displayEvent}
                isVerifying={false}
                paymentStatusLabel="Payment required"
                paymentError=""
                paymentButtonLabel="Checking payment..."
                onPaymentSuccess={() => {
                    void access.refetchEventInfo();
                    void access.refetchPlayback();
                }}
            />
        );
    }

    if (access.state === "error") {
        return (
            <StreamUnavailableHero
                event={displayEvent}
                badge={
                    access.isReplayAssetRoute
                        ? "Replay unavailable"
                        : "Stream unavailable"
                }
                description={
                    (access.error as any)?.response?.data?.message ||
                    (access.error as any)?.message ||
                    (access.isReplayAssetRoute
                        ? "We could not load this recorded replay right now. Please try again later."
                        : "We could not load the livestream right now. Please try again later.")
                }
                actionLabel={
                    access.isReplayAssetRoute ? "Replay unavailable" : "Stream unavailable"
                }
            />
        );
    }

    if (access.state === "waiting-for-live") {
        return (
            <StreamUnavailableHero
                event={displayEvent}
                badge={access.isReplayAssetRoute ? "Replay not ready" : "Not live yet"}
                description={
                    access.isReplayAssetRoute
                        ? "This replay is still preparing or does not have a playable asset yet."
                        : "This livestream is not live yet. Please check back when the event starts."
                }
                actionLabel={access.isReplayAssetRoute ? "Replay not ready" : "Not live yet"}
            />
        );
    }

    return (
        <PlayerScreen
            event={displayEvent}
            playback={access.playback!}
            autoplay={autoplay}
            viewerCount={resolvedViewerCount}
            playbackActive={playbackActive}
            playbackBlockedMessage={playbackBlockedMessage}
            playerRenderKey={playerRenderKey}
            streamId={streamId}
            currency={getCurrency(displayEvent, access.currency)}
            isReplay={access.isReplayAssetRoute}
        />
    );
}