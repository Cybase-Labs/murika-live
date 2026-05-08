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

function isPaymentRequiredError(error: any) {
    const status = error?.response?.status || error?.status;
    const message = String(
        error?.response?.data?.message || error?.message || ""
    ).toLowerCase();

    return status === 403 && message.includes("payment");
}

export default function LiveEventPlayerClient({ locale, streamId }: Props) {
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

            let lastError: any = null;

            for (let attempt = 0; attempt < 8; attempt += 1) {
                try {
                    const result = await watchStream(streamId);
                    return result;
                } catch (error: any) {
                    lastError = error;

                    await new Promise((resolve) => setTimeout(resolve, 3000));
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
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] text-white">
                <div className="flex items-center gap-3 rounded-full bg-white/10 px-5 py-3 text-sm font-black uppercase tracking-[0.2em] text-white/60">
                    <Loader2 className="h-5 w-5 animate-spin text-[#f71849]" />
                    Loading event
                </div>
            </main>
        );
    }

    if (streamQuery.isError || !stream) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-[#05050b] px-4 text-white">
                <div className="max-w-xl rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 text-center">
                    <h1 className="text-3xl font-black uppercase">Event not found</h1>
                    <p className="mt-3 text-sm font-semibold leading-7 text-white/60">
                        We could not find this livestream. Please go back and choose another
                        event.
                    </p>
                </div>
            </main>
        );
    }

    return (
        <>
            <LivePlayerShell
                locale={locale}
                stream={stream}
                playback={playbackQuery.data}
                isLoadingPlayback={playbackQuery.isLoading}
                playbackError={playbackQuery.error}
                onOpenPayment={() => setPaymentOpen(true)}
                onRetry={() => playbackQuery.refetch()}
            />

            <LivePaymentModal
                open={paymentOpen}
                stream={stream}
                amount={amount}
                currency={currency}
                isChecking={checkingPayment}
                onClose={() => setPaymentOpen(false)}
                onPaid={() => verifyPaymentMutation.mutate()}
            />
        </>
    );
}