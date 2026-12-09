
"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import Link from "next/link";

import {
    getLivestreams,
    getStreamDetails,
    getStreamAmount,
    getStreamCurrency,
    isPaidStream,
    watchStream,
    type LiveStream,
} from "@/services/live-events";

import LivePaymentModal from "@/components/browse/live/LivePaymentModal";
import LivePlayerShell from "@/components/browse/live/LivePlayerShell";

type Props = {
    locale: string;
    streamId: string;
};

function isPaymentRequiredError(error: unknown) {
    const err = error as {
        response?: {
            status?: number;
            data?: {
                message?: string;
            };
        };
        status?: number;
        message?: string;
    };

    const status = err?.response?.status || err?.status;

    const message = String(
        err?.response?.data?.message || err?.message || ""
    ).toLowerCase();

    return status === 403 && message.includes("payment");
}

function isAuthError(error: unknown) {
    const status =
        (error as { response?: { status?: number } })?.response?.status ||
        (error as { status?: number })?.status;

    return status === 401;
}

function pickPreferredStream(streams: LiveStream[]) {
    return (
        streams.find((s) =>
            ["live", "active"].includes(
                String(s.appStatus || s.status || "").toLowerCase()
            )
        ) || streams[0]
    );
}

/**
 * The route accepts either a stream id (cards rendered from a stream) or an
 * event id (most in-app links). Resolve an event id to its stream when the
 * direct lookup misses.
 */
async function resolveStream(routeId: string): Promise<LiveStream> {
    try {
        return await getStreamDetails(routeId);
    } catch (error) {
        if (isAuthError(error)) throw error;
    }

    const { data: streams } = await getLivestreams({
        page: 1,
        limit: 12,
        eventId: routeId,
    });

    const match = pickPreferredStream(streams);

    if (!match?.id) {
        throw new Error("Event not found");
    }

    return getStreamDetails(match.id);
}

export default function LiveEventPlayerClient({
    locale,
    streamId,
}: Props) {
    const queryClient = useQueryClient();

    const [paymentOpen, setPaymentOpen] = useState(false);
    const [checkingPayment, setCheckingPayment] = useState(false);

    const streamQuery = useQuery({
        queryKey: ["live-stream-details", streamId],
        queryFn: () => resolveStream(streamId),
        retry: false,
        staleTime: 1000 * 30,
    });

    const stream = streamQuery.data as LiveStream | undefined;
    const resolvedStreamId = stream?.id || streamId;

    const playbackQuery = useQuery({
        queryKey: ["live-stream-watch", resolvedStreamId],
        queryFn: () => watchStream(resolvedStreamId),
        enabled: Boolean(stream),
        retry: false,
        staleTime: 1000 * 15,
    });

    const amount = useMemo(() => getStreamAmount(stream), [stream]);
    const currency = useMemo(() => getStreamCurrency(stream), [stream]);
    const paidStream = useMemo(() => isPaidStream(stream), [stream]);

    useEffect(() => {
        if (paidStream && isPaymentRequiredError(playbackQuery.error)) {
            setPaymentOpen(true);
        }
    }, [paidStream, playbackQuery.error]);

    const verifyPaymentMutation = useMutation({
        mutationFn: async () => {
            setCheckingPayment(true);

            let lastError: unknown = null;

            for (let attempt = 0; attempt < 8; attempt += 1) {
                try {
                    const result = await watchStream(resolvedStreamId);
                    return result;
                } catch (error: unknown) {
                    lastError = error;

                    await new Promise((resolve) =>
                        setTimeout(resolve, 3000)
                    );
                }
            }

            throw lastError;
        },

        onSuccess: async () => {
            setPaymentOpen(false);

            await queryClient.invalidateQueries({
                queryKey: ["live-stream-watch", resolvedStreamId],
            });
        },

        onError: () => {
            alert(
                "Payment is still pending. Please complete the mobile money prompt, then try again."
            );
        },

        onSettled: () => {
            setCheckingPayment(false);
        },
    });

    if (streamQuery.isLoading) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] px-4 text-white">
                <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.04] px-6 py-4">
                    <Loader2 className="h-5 w-5 animate-spin text-[#f71849]" />

                    <span className="text-sm font-bold uppercase tracking-[0.15em] text-white/60">
                        Loading event
                    </span>
                </div>
            </main>
        );
    }

    if (isAuthError(streamQuery.error)) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] px-4 text-white">
                <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
                    <h1 className="text-2xl font-black uppercase tracking-tight">
                        Sign in to watch
                    </h1>

                    <p className="mt-3 text-sm leading-7 text-white/60">
                        This livestream is available to signed-in viewers.
                        Sign in to watch live or see the replay.
                    </p>

                    <div className="mt-6 flex items-center justify-center gap-3">
                        <Link
                            href={`/${locale}/signin?redirect=${encodeURIComponent(
                                `/${locale}/browse/events/${streamId}`
                            )}`}
                            className="inline-flex items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
                        >
                            Sign in
                        </Link>

                        <Link
                            href={`/${locale}/browse`}
                            className="inline-flex items-center justify-center rounded-full border border-white/15 px-6 py-3 text-sm font-bold text-white/70 transition hover:border-white/30 hover:text-white"
                        >
                            Browse events
                        </Link>
                    </div>
                </div>
            </main>
        );
    }

    if (streamQuery.isError || !stream) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] px-4 text-white">
                <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center">
                    <h1 className="text-2xl font-black uppercase tracking-tight">
                        Event not found
                    </h1>

                    <p className="mt-3 text-sm leading-7 text-white/60">
                        We could not find this livestream. Please go back
                        and choose another event.
                    </p>

                    <Link
                        href={`/${locale}/browse`}
                        className="mt-6 inline-flex items-center justify-center rounded-full border border-white/15 px-6 py-3 text-sm font-bold text-white/70 transition hover:border-white/30 hover:text-white"
                    >
                        Back to browse
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <>
            <LivePaymentModal
                open={paymentOpen}
                stream={stream}
                amount={amount}
                currency={currency}
                isChecking={checkingPayment}
                onClose={() => setPaymentOpen(false)}
                onPaid={() => verifyPaymentMutation.mutate()}
            />

            <LivePlayerShell
                locale={locale}
                stream={stream}
                playback={playbackQuery.data}
                isLoadingPlayback={playbackQuery.isLoading}
                playbackError={playbackQuery.error}
                onOpenPayment={() => setPaymentOpen(true)}
                onRetry={() => playbackQuery.refetch()}
            />
        </>
    );
}
