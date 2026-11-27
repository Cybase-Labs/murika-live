
"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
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

export default function LiveEventPlayerClient({
    locale,
    streamId,
}: Props) {
    const queryClient = useQueryClient();

    const [paymentOpen, setPaymentOpen] = useState(false);
    const [checkingPayment, setCheckingPayment] = useState(false);

    const streamQuery = useQuery({
        queryKey: ["live-stream-details", streamId],
        queryFn: () => getStreamDetails(streamId),
        retry: 1,
        staleTime: 1000 * 30,
    });

    const stream = streamQuery.data as LiveStream | undefined;

    const playbackQuery = useQuery({
        queryKey: ["live-stream-watch", streamId],
        queryFn: () => watchStream(streamId),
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
                    const result = await watchStream(streamId);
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
                queryKey: ["live-stream-watch", streamId],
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
                </div>
            </main>
        );
    }

    return (
        <>
            <main className="min-h-screen bg-[#05050b] text-white">
                <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
                    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(360px,0.85fr)_minmax(0,1.15fr)] xl:gap-10">

                        {/* LEFT COLUMN */}
                        <section
                            className="min-w-0 w-full"
                            aria-label="Livestream payment"
                        >
                            <div className="w-full">
                                <LivePaymentModal
                                    open={paymentOpen}
                                    stream={stream}
                                    amount={amount}
                                    currency={currency}
                                    isChecking={checkingPayment}
                                    onClose={() => setPaymentOpen(false)}
                                    onPaid={() =>
                                        verifyPaymentMutation.mutate()
                                    }
                                />
                            </div>
                        </section>

                        {/* RIGHT COLUMN */}
                        <section
                            className="min-w-0 w-full"
                            aria-label="Livestream details"
                        >
                            <div className="w-full">
                                <LivePlayerShell
                                    locale={locale}
                                    stream={stream}
                                    playback={playbackQuery.data}
                                    isLoadingPlayback={playbackQuery.isLoading}
                                    playbackError={playbackQuery.error}
                                    onOpenPayment={() =>
                                        setPaymentOpen(true)
                                    }
                                    onRetry={() =>
                                        playbackQuery.refetch()
                                    }
                                />
                            </div>
                        </section>

                    </div>
                </div>
            </main>
        </>
    );
}
