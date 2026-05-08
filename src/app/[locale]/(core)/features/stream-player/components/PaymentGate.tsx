"use client";

import { FormEvent, useState } from "react";
import {
    CalendarDays,
    CreditCard,
    Loader2,
    Lock,
    Phone,
    ShieldCheck,
    Video,
} from "lucide-react";
import toast from "react-hot-toast";

import Header from "@/components/common/navbar";
import { payForStream, pollPayment } from "../api/payments";
import type { StreamEventInfo } from "../types";
import { formatDate, formatMoney } from "../utils/formatting";
import {
    getPaymentId,
    getPaymentStatus,
    isFailedStatus,
    isSuccessStatus,
} from "../utils/payment";
import { normalizePhone } from "../utils/phone";

function getEventCover(event?: StreamEventInfo | null) {
    if (event?.coverImageUrl) return event.coverImageUrl;
    return "/images/hero-image.png";
}

function getCurrency(event?: StreamEventInfo | null) {
    return event?.ticketOptions?.[0]?.currency || "RWF";
}

function getStreamPrice(event?: StreamEventInfo | null) {
    const directPrice = Number(event?.streamPrice || 0);

    if (Number.isFinite(directPrice) && directPrice > 0) {
        return directPrice;
    }

    return 0;
}

function getPaymentPriceLabel(event?: StreamEventInfo | null) {
    const amount = getStreamPrice(event);
    const currency = getCurrency(event);

    if (amount > 0) return formatMoney(amount, currency);

    return "Payment required";
}

export default function PaymentGate({
    streamId,
    event,
    isVerifying,
    paymentStatusLabel,
    paymentError,
    paymentButtonLabel,
    onPaymentSuccess,
}: {
    streamId: string;
    event: StreamEventInfo;
    isVerifying?: boolean;
    paymentStatusLabel?: string;
    paymentError?: string;
    paymentButtonLabel?: string;
    onPaymentSuccess: () => void;
}) {
    const [phone, setPhone] = useState("");
    const [localVerifying, setLocalVerifying] = useState(false);
    const [localStatusLabel, setLocalStatusLabel] = useState("");
    const [localError, setLocalError] = useState("");
    const [localButtonLabel, setLocalButtonLabel] = useState("Checking payment...");

    const poster = getEventCover(event);
    const priceLabel = getPaymentPriceLabel(event);

    const isBusy = Boolean(isVerifying || localVerifying);
    const statusLabel =
        paymentStatusLabel || localStatusLabel || "Payment required";
    const errorMessage = paymentError || localError;
    const buttonLabel = paymentButtonLabel || localButtonLabel;

    const pollPaymentAfterDelay = async (paymentId: string) => {
        setLocalButtonLabel("Waiting 30 seconds...");

        window.setTimeout(async () => {
            setLocalVerifying(true);
            setLocalButtonLabel("Checking payment...");
            setLocalStatusLabel("Checking payment...");

            try {
                const paymentStatus = await pollPayment(paymentId);
                const status = getPaymentStatus(paymentStatus);

                if (isSuccessStatus(status)) {
                    setLocalStatusLabel("Payment confirmed");
                    setLocalError("");
                    toast.success("Payment confirmed. Loading player...");
                    onPaymentSuccess();
                    return;
                }

                if (isFailedStatus(status)) {
                    setLocalStatusLabel("Payment failed");
                    setLocalError(
                        "The payment failed. Please confirm your phone number and try again.",
                    );
                    return;
                }

                setLocalStatusLabel(status ? `Payment ${status}` : "Payment pending");
                setLocalError("");
                pollPaymentAfterDelay(paymentId);
            } catch (error: any) {
                setLocalStatusLabel("Payment required");
                setLocalError(
                    error?.response?.data?.message ||
                    error?.data?.message ||
                    error?.message ||
                    "Could not check payment status.",
                );
            } finally {
                setLocalVerifying(false);
                setLocalButtonLabel("Checking payment...");
            }
        }, 30_000);
    };

    const submit = async (eventForm: FormEvent<HTMLFormElement>) => {
        eventForm.preventDefault();

        if (!phone.trim()) {
            toast.error("Please enter your payment phone number.");
            return;
        }

        const normalizedPhone = normalizePhone(phone);

        if (!normalizedPhone) {
            toast.error("Please enter your payment phone number.");
            return;
        }

        setLocalVerifying(true);
        setLocalStatusLabel("Payment required");
        setLocalError("");
        setLocalButtonLabel("Starting payment...");

        try {
            const payment = await payForStream(streamId, normalizedPhone);
            const createdPaymentId = getPaymentId(payment);

            if (!createdPaymentId) {
                throw new Error("Payment was created, but no payment ID was returned.");
            }

            toast.success("Payment request sent. Complete the Mobile Money prompt.");
            setLocalStatusLabel("Payment pending");

            pollPaymentAfterDelay(createdPaymentId);
        } catch (error: any) {
            const message =
                error?.response?.data?.message ||
                error?.data?.message ||
                error?.message ||
                "Could not start payment.";

            setLocalStatusLabel("Payment required");
            setLocalError(message);
            toast.error(message);
        } finally {
            setLocalVerifying(false);
            setLocalButtonLabel("Checking payment...");
        }
    };

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#05050b] text-white">
            <Header />

            <img
                src={poster}
                alt={event.title || "Livestream"}
                className="absolute inset-0 h-full w-full object-cover opacity-25"
            />

            <div className="absolute inset-0 bg-black/80" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/90 to-black/40" />

            <section className="relative z-10 mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-6 py-28 md:px-10 lg:grid-cols-[1.05fr_460px] xl:grid-cols-[1.15fr_500px]">
                <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/15 px-5 py-3 text-xs font-black uppercase tracking-[0.28em] text-[#f71849]">
                        <Lock className="h-4 w-4" />
                        Payment required
                    </div>

                    <h1
                        className="mt-6 max-w-5xl text-4xl font-bold uppercase leading-[0.86] tracking-tight text-white md:text-6xl lg:text-7xl"
                        style={{ fontFamily: "Glancyr" }}
                    >
                        {event.title || "Livestream"}
                    </h1>

                    <p className="mt-6 max-w-3xl text-base leading-8 text-white/55 md:text-lg">
                        {event.description ||
                            "Complete your stream payment to unlock the livestream player and start watching."}
                    </p>

                    <div className="mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
                            <CalendarDays className="h-5 w-5 text-[#f71849]" />
                            <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                                Schedule
                            </p>
                            <p className="mt-2 text-sm font-black text-white/75">
                                {formatDate(event.startAt)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
                            <Video className="h-5 w-5 text-[#f98d21]" />
                            <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                                Access
                            </p>
                            <p className="mt-2 text-sm font-black text-white/75">
                                Livestream access
                            </p>
                        </div>

                        <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur">
                            <Lock className="h-5 w-5 text-[#aee50b]" />
                            <p className="mt-4 text-xs font-black uppercase tracking-[0.22em] text-white/35">
                                Status
                            </p>
                            <p className="mt-2 text-sm font-black text-white/75">
                                {statusLabel}
                            </p>
                        </div>
                    </div>
                </div>

                <form
                    onSubmit={submit}
                    className="overflow-hidden rounded-[2rem] border border-white/10 bg-[#17171c]/95 shadow-2xl backdrop-blur"
                >
                    <div className="relative h-72 overflow-hidden bg-black">
                        <img
                            src={poster}
                            alt={event.title || "Livestream"}
                            className="h-full w-full object-cover"
                        />

                        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />

                        <div className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-xs font-black uppercase tracking-[0.22em] text-white backdrop-blur">
                            <Lock className="h-4 w-4 text-[#f71849]" />
                            Pay to watch
                        </div>

                        <div className="absolute bottom-6 left-6">
                            <p className="text-xs font-black uppercase tracking-[0.28em] text-white/55">
                                Stream access
                            </p>

                            <p className="mt-1 text-4xl font-black tracking-tight text-white">
                                {priceLabel}
                            </p>
                        </div>
                    </div>

                    <div className="p-6">
                        <div className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                            <div className="flex items-start gap-3">
                                <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#aee50b]" />

                                <div>
                                    <p className="text-sm font-black text-white">
                                        Secure livestream payment
                                    </p>

                                    <p className="mt-2 text-sm font-semibold leading-6 text-white/55">
                                        Enter your Mobile Money number and complete the payment
                                        prompt on your phone. After 30 seconds, we will check the
                                        payment status and unlock the player if payment succeeded.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {statusLabel &&
                            !errorMessage &&
                            statusLabel !== "Payment required" && (
                                <div className="mt-4 rounded-2xl border border-[#f98d21]/25 bg-[#f98d21]/10 p-4">
                                    <p className="text-sm font-black text-[#f98d21]">
                                        {statusLabel}
                                    </p>

                                    <p className="mt-1 text-sm font-semibold text-white/60">
                                        Keep this page open. We are checking the payment provider
                                        and will unlock the player as soon as payment is confirmed.
                                    </p>
                                </div>
                            )}

                        {errorMessage && (
                            <div className="mt-4 rounded-2xl border border-[#f71849]/30 bg-[#f71849]/10 p-4">
                                <p className="text-sm font-black text-[#f71849]">
                                    Still checking payment
                                </p>

                                <p className="mt-1 text-sm font-semibold text-white/60">
                                    {errorMessage}
                                </p>
                            </div>
                        )}

                        <label className="mt-5 block">
                            <span className="text-sm font-black text-white">
                                Mobile Money phone number
                            </span>

                            <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-black/35 px-4 py-4 transition focus-within:border-[#f71849] focus-within:bg-black/50">
                                <Phone className="h-5 w-5 text-white/40" />

                                <input
                                    value={phone}
                                    onChange={(event) => setPhone(event.target.value)}
                                    placeholder="0788123456"
                                    disabled={isBusy}
                                    className="w-full bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/30 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>
                        </label>

                        <button
                            type="submit"
                            disabled={isBusy}
                            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black uppercase tracking-wide text-white shadow-lg shadow-[#f71849]/25 transition hover:scale-[1.01] hover:bg-[#de1642] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <CreditCard className="h-4 w-4" />
                            )}
                            {isBusy ? buttonLabel || "Checking payment..." : "Pay to watch"}
                        </button>
                    </div>
                </form>
            </section>
        </main>
    );
}