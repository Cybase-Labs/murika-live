"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Gift, Heart, Loader2, MessageCircle, Phone, X } from "lucide-react";
import toast from "react-hot-toast";
import {
    getStreamGiftStats,
    pollGiftPayment,
    sendStreamGift,
} from "../api/gifts";
import { formatMoney, maskPhone } from "../utils/formatting";
import {
    getGiftPaymentId,
    getGiftStatus,
    getPaymentStatus,
    isFailedStatus,
    isSuccessStatus,
} from "../utils/payment";
import { normalizePhone } from "../utils/phone";
import StreamGiftTicker from "./StreamGiftTicker";

const GIFT_AMOUNTS = [100, 500, 1000, 2500, 5000, 10000];

function normalizeGiftStats(stats: any) {
    const data = stats?.data || stats || {};

    return {
        totalGifts: Number(data?.totalGifts || 0),
        totalAmount: Number(data?.totalAmount || 0),
        topSenders: Array.isArray(data?.topSenders) ? data.topSenders : [],
        recentGifts: Array.isArray(data?.recentGifts) ? data.recentGifts : [],
    };
}

export default function StreamGiftButton({
    streamId,
    currency,
}: {
    streamId: string;
    currency: string;
}) {
    const queryClient = useQueryClient();

    const [isOpen, setIsOpen] = useState(false);
    const [amount, setAmount] = useState(GIFT_AMOUNTS[0]);
    const [customAmount, setCustomAmount] = useState("");
    const [phone, setPhone] = useState("");
    const [giftMessage, setGiftMessage] = useState("");
    const [statusLabel, setStatusLabel] = useState("");
    const [giftError, setGiftError] = useState("");
    const [isSendingGift, setIsSendingGift] = useState(false);
    const [isPollingPayment, setIsPollingPayment] = useState(false);
    const [activePaymentId, setActivePaymentId] = useState("");

    const giftAmount = Number(customAmount || amount || 0);

    const statsQuery = useQuery({
        queryKey: ["stream-gift-stats", streamId],
        queryFn: () => getStreamGiftStats(streamId),
        enabled: Boolean(streamId),
        retry: false,
        staleTime: 10_000,
        refetchInterval: 20_000,
        refetchOnWindowFocus: false,
    });

    const stats = normalizeGiftStats(statsQuery.data);

    const resetStatus = () => {
        setStatusLabel("");
        setGiftError("");
        setActivePaymentId("");
        setIsPollingPayment(false);
    };

    const resetFormAfterSuccess = () => {
        setIsOpen(false);
        setGiftMessage("");
        setCustomAmount("");
        setActivePaymentId("");
        setStatusLabel("");
        setGiftError("");
        setIsPollingPayment(false);
    };

    const pollPaymentStatus = async (paymentId: string) => {
        if (!paymentId) return;

        setIsPollingPayment(true);
        setStatusLabel("Checking Mobile Money confirmation");
        setGiftError("");

        try {
            const payment = await pollGiftPayment(paymentId);
            const status = getPaymentStatus(payment);

            if (isSuccessStatus(status)) {
                toast.success("Gift sent successfully. Thank you for supporting the stream.");

                queryClient.invalidateQueries({
                    queryKey: ["stream-gift-stats", streamId],
                });

                resetFormAfterSuccess();
                return;
            }

            if (isFailedStatus(status)) {
                const message =
                    payment?.message ||
                    "The gift payment failed. Please confirm the phone number and try again.";

                setStatusLabel("");
                setGiftError(message);
                setActivePaymentId("");
                toast.error(message);
                return;
            }

            setStatusLabel("Gift payment is still pending");

            window.setTimeout(() => {
                void pollPaymentStatus(paymentId);
            }, 30_000);
        } catch (error: any) {
            const message =
                error?.response?.data?.message ||
                error?.data?.message ||
                error?.message ||
                "Could not check payment status.";

            setGiftError(message);
            toast.error(message);
        } finally {
            setIsPollingPayment(false);
        }
    };

    const submitGift = async (eventForm: React.FormEvent<HTMLFormElement>) => {
        eventForm.preventDefault();

        setStatusLabel("");
        setGiftError("");

        if (!streamId) {
            toast.error("This stream is not ready to receive gifts.");
            return;
        }

        if (!Number.isFinite(giftAmount) || giftAmount <= 0) {
            toast.error("Choose a gift amount.");
            return;
        }

        const normalizedPhone = normalizePhone(phone);

        if (!normalizedPhone) {
            toast.error("Enter your Mobile Money number.");
            return;
        }

        setIsSendingGift(true);
        setStatusLabel("Sending Mobile Money prompt");
        setGiftError("");

        try {
            const response = await sendStreamGift(streamId, {
                amount: giftAmount,
                phoneNumber: normalizedPhone,
                message: giftMessage.trim() || undefined,
            });

            queryClient.invalidateQueries({
                queryKey: ["stream-gift-stats", streamId],
            });

            const directStatus = getGiftStatus(response);

            if (isSuccessStatus(directStatus)) {
                toast.success("Gift sent successfully. Thank you for supporting the stream.");
                resetFormAfterSuccess();
                return;
            }

            if (isFailedStatus(directStatus)) {
                const message =
                    response?.message ||
                    response?.data?.message ||
                    "The gift payment failed. Please try again.";

                setStatusLabel("");
                setGiftError(message);
                toast.error(message);
                return;
            }

            const paymentId = getGiftPaymentId(response);

            if (!paymentId) {
                setStatusLabel("Gift request sent. Complete the Mobile Money prompt.");
                toast.success("Gift request sent. Complete the Mobile Money prompt.");
                return;
            }

            setActivePaymentId(paymentId);
            setStatusLabel("Waiting for Mobile Money confirmation");
            toast.success("Gift request sent. Complete the Mobile Money prompt.");

            window.setTimeout(() => {
                void pollPaymentStatus(paymentId);
            }, 30_000);
        } catch (error: any) {
            const message =
                error?.response?.data?.message ||
                error?.response?.data?.error ||
                error?.data?.message ||
                error?.message ||
                "Could not send gift.";

            setStatusLabel("");
            setGiftError(message);
            toast.error(message);
        } finally {
            setIsSendingGift(false);
        }
    };

    const isBusy = isSendingGift || isPollingPayment;

    return (
        <>
            <StreamGiftTicker streamId={streamId} currency={currency} />

            <button
                type="button"
                onClick={() => {
                    resetStatus();
                    setIsOpen(true);
                }}
                className="absolute bottom-5 right-4 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#f71849] px-4 py-3 text-xs font-black text-white shadow-[0_18px_55px_rgba(0,0,0,0.55)] transition hover:scale-[1.02] hover:bg-[#de1642] active:scale-[0.98] sm:bottom-7 sm:right-7 sm:px-5 sm:text-sm"
            >
                <Gift className="h-5 w-5" />
                Send gift
            </button>

            {isOpen && (
                <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/82 px-3 py-3 sm:items-center sm:p-5">
                    <form
                        onSubmit={submitGift}
                        className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-[560px] flex-col overflow-hidden rounded-t-[2rem] border border-white/10 bg-[#121216]/98 text-white shadow-[0_30px_100px_rgba(0,0,0,0.85)] sm:max-h-[min(820px,calc(100dvh-2.5rem))] sm:rounded-[2rem]"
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
                                    onClick={() => setIsOpen(false)}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/15"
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

                                        <p className="mt-2 text-2xl font-black text-white">
                                            {stats.totalGifts}
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">
                                            Total amount
                                        </p>

                                        <p className="mt-2 text-lg font-black text-white">
                                            {formatMoney(stats.totalAmount, currency)}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-white/40">
                                        Amount
                                    </p>

                                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                        {GIFT_AMOUNTS.map((giftValue) => (
                                            <button
                                                key={giftValue}
                                                type="button"
                                                disabled={isBusy}
                                                onClick={() => {
                                                    setAmount(giftValue);
                                                    setCustomAmount("");
                                                }}
                                                className={`rounded-2xl border px-4 py-3 text-left text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${!customAmount && amount === giftValue
                                                    ? "border-[#f71849] bg-[#f71849]/18 text-white"
                                                    : "border-white/10 bg-white/[0.04] text-white/68 hover:bg-white/[0.08]"
                                                    }`}
                                            >
                                                {formatMoney(giftValue, currency)}
                                            </button>
                                        ))}
                                    </div>

                                    <input
                                        value={customAmount}
                                        onChange={(event) => setCustomAmount(event.target.value)}
                                        disabled={isBusy}
                                        inputMode="numeric"
                                        placeholder="Custom amount"
                                        className="mt-2 w-full rounded-2xl border border-white/10 bg-black/35 px-4 py-3 text-sm font-bold text-white outline-none transition placeholder:text-white/30 focus:border-[#f71849] disabled:cursor-not-allowed disabled:opacity-50"
                                    />
                                </div>

                                <label className="block">
                                    <span className="text-sm font-black text-white">
                                        Mobile Money phone
                                    </span>

                                    <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 transition focus-within:border-[#f71849]">
                                        <Phone className="h-5 w-5 shrink-0 text-white/40" />

                                        <input
                                            value={phone}
                                            onChange={(event) => setPhone(event.target.value)}
                                            disabled={isBusy}
                                            placeholder="0788123456"
                                            className="w-full min-w-0 bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed disabled:opacity-50"
                                        />
                                    </div>
                                </label>

                                <label className="block">
                                    <span className="text-sm font-black text-white">Message</span>

                                    <div className="mt-2 flex items-start gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 transition focus-within:border-[#f71849]">
                                        <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-white/40" />

                                        <textarea
                                            value={giftMessage}
                                            onChange={(event) => setGiftMessage(event.target.value)}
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

                                {statusLabel && !giftError && (
                                    <div className="flex items-center gap-3 rounded-2xl border border-[#f98d21]/25 bg-[#f98d21]/10 p-3 text-sm font-black text-[#f98d21]">
                                        {isPollingPayment ? (
                                            <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                                        ) : (
                                            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#f98d21]" />
                                        )}
                                        <span>{statusLabel}</span>
                                    </div>
                                )}

                                {giftError && (
                                    <div className="rounded-2xl border border-[#f71849]/30 bg-[#f71849]/10 p-3 text-sm font-semibold text-white/75">
                                        {giftError}
                                    </div>
                                )}

                                {activePaymentId && statusLabel && !giftError && (
                                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-sm font-semibold text-white/55">
                                        Keep this form open. We will automatically check the payment
                                        status every 30 seconds.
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
                                                        #{index + 1}{" "}
                                                        {maskPhone(sender.phoneNumber || sender.phone)}
                                                    </span>

                                                    <span className="shrink-0 text-xs font-black text-white">
                                                        {formatMoney(
                                                            Number(sender.totalAmount || sender.amount || 0),
                                                            currency,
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

                                {isSendingGift
                                    ? "Sending gift..."
                                    : isPollingPayment
                                        ? "Checking payment..."
                                        : `Send ${formatMoney(giftAmount, currency)} Gift`}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </>
    );
}