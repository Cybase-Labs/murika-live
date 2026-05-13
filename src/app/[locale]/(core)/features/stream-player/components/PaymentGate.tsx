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

const IREMBO_PAY_PUBLIC_KEY = process.env.NEXT_PUBLIC_IREMBO_PAY_PUBLIC_KEY || "";
const IREMBO_PAY_SCRIPT_URL =
    process.env.NEXT_PUBLIC_IREMBO_PAY_SCRIPT_URL ||
    "https://dashboard.sandbox.irembopay.com/assets/payment/inline.js";
type StreamPaymentProvider = "irembo" | "mobile_money";
const STREAM_PAYMENT_PROVIDER: StreamPaymentProvider =
    process.env.NEXT_PUBLIC_STREAM_PAYMENT_PROVIDER === "mobile_money"
        ? "mobile_money"
        : "irembo";

function getIremboPayCallbackUrl() {
    const explicitUrl = process.env.NEXT_PUBLIC_IREMBO_PAY_CALLBACK_URL;

    if (explicitUrl) return explicitUrl;

    const base =
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        "";

    return `${base.replace(/\/+$/, "")}/v1/payments/webhook/irembopay`;
}

declare global {
    interface Window {
        IremboPay?: {
            locale?: {
                EN?: string;
                FR?: string;
                RW?: string;
            };
            initiate: (options: {
                publicKey: string;
                invoiceNumber: string;
                locale?: string;
                callback?: (error: any, response: any) => void;
            }) => void;
            closeModal?: () => void;
        };
        __iremboPayScriptPromise?: Promise<void>;
    }
}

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

function normalizeStoredPhone(phone: string) {
    const value = phone.trim().replace(/\s+/g, "");

    if (value.startsWith("+250")) return value.replace("+", "");
    if (value.startsWith("250")) return value;
    if (value.startsWith("0")) return value;

    return value;
}

function getSavedPaymentPhone() {
    if (typeof window === "undefined") return "";

    const readPhone = (value: any): string => {
        if (!value) return "";

        if (typeof value === "string" || typeof value === "number") {
            return normalizeStoredPhone(String(value));
        }

        if (typeof value !== "object") return "";

        return readPhone(
            value.phone ||
            value.phoneNumber ||
            value.phone_number ||
            value.mobileMoneyPhone ||
            value.mobile_money_phone ||
            value.user?.phone ||
            value.user?.phoneNumber ||
            value.profile?.phone ||
            value.profile?.phoneNumber,
        );
    };

    const storageKeys = [
        "signupPhone",
        "userPhone",
        "phone",
        "fullProfile",
        "profile",
        "user",
        "authUser",
    ];

    for (const key of storageKeys) {
        const rawValue =
            window.localStorage.getItem(key) || window.sessionStorage.getItem(key);

        if (!rawValue) continue;

        try {
            const parsedPhone = readPhone(JSON.parse(rawValue));

            if (parsedPhone) return parsedPhone;
        } catch {
            const plainPhone = readPhone(rawValue);

            if (plainPhone) return plainPhone;
        }
    }

    return "";
}

function loadIremboPayScript() {
    if (typeof window === "undefined") {
        return Promise.reject(new Error("IremboPay is only available in the browser."));
    }

    if (window.IremboPay?.initiate) {
        return Promise.resolve();
    }

    if (window.__iremboPayScriptPromise) {
        return window.__iremboPayScriptPromise;
    }

    window.__iremboPayScriptPromise = new Promise((resolve, reject) => {
        const existingScript = document.querySelector<HTMLScriptElement>(
            `script[src="${IREMBO_PAY_SCRIPT_URL}"]`,
        );

        if (existingScript) {
            existingScript.addEventListener("load", () => resolve(), { once: true });
            existingScript.addEventListener(
                "error",
                () => reject(new Error("Could not load IremboPay.")),
                { once: true },
            );
            return;
        }

        const script = document.createElement("script");
        script.src = IREMBO_PAY_SCRIPT_URL;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Could not load IremboPay."));
        document.body.appendChild(script);
    });

    return window.__iremboPayScriptPromise;
}

const IREMBO_PAY_STYLE_ELEMENT_ID = "murika-irembopay-style-overrides";
const IREMBO_PAY_STYLE_OVERRIDES = `
.irembopay-button-clicked {
    opacity: 1 !important;
}

.irembopay-primary-cta {
    color: #fff !important;
}
`;
let iremboPayStyleObserver: MutationObserver | null = null;

function applyIremboPayStyleOverrides() {
    if (typeof document === "undefined") return;

    if (!document.getElementById(IREMBO_PAY_STYLE_ELEMENT_ID)) {
        const style = document.createElement("style");
        style.id = IREMBO_PAY_STYLE_ELEMENT_ID;
        style.textContent = IREMBO_PAY_STYLE_OVERRIDES;
        document.head.appendChild(style);
    }

    const applyInlineOverrides = () => {
        document.querySelectorAll<HTMLElement>(".irembopay-button-clicked").forEach((element) => {
            if (
                element.style.getPropertyValue("opacity") !== "1" ||
                element.style.getPropertyPriority("opacity") !== "important"
            ) {
                element.style.setProperty("opacity", "1", "important");
            }
        });

        document.querySelectorAll<HTMLElement>(".irembopay-primary-cta").forEach((element) => {
            if (
                element.style.getPropertyValue("color") !== "#fff" ||
                element.style.getPropertyPriority("color") !== "important"
            ) {
                element.style.setProperty("color", "#fff", "important");
            }
        });
    };

    applyInlineOverrides();

    if (!iremboPayStyleObserver) {
        iremboPayStyleObserver = new MutationObserver(applyInlineOverrides);
        iremboPayStyleObserver.observe(document.documentElement, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "style"],
        });
    }
}

function watchIremboPaySuccess(onSuccess: () => void) {
    if (typeof document === "undefined") return () => { };

    let completed = false;

    const detectSuccess = () => {
        if (completed) return;

        const text = document.body?.innerText || "";
        const hasSuccessMessage =
            /payment successful/i.test(text) ||
            /payment has been successfully processed/i.test(text);

        if (!hasSuccessMessage) return;

        completed = true;
        observer.disconnect();
        onSuccess();
    };

    const observer = new MutationObserver(detectSuccess);
    observer.observe(document.body || document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
    });

    window.setTimeout(detectSuccess, 0);
    window.setTimeout(detectSuccess, 500);

    return () => {
        completed = true;
        observer.disconnect();
    };
}

function findStringValueByKey(source: any, keys: string[], depth = 0): string {
    if (!source || depth > 5) return "";

    if (Array.isArray(source)) {
        for (const item of source) {
            const value = findStringValueByKey(item, keys, depth + 1);

            if (value) return value;
        }

        return "";
    }

    if (typeof source !== "object") return "";

    for (const key of keys) {
        const value = source[key];

        if (typeof value === "string" || typeof value === "number") {
            return String(value);
        }
    }

    for (const value of Object.values(source)) {
        const nestedValue = findStringValueByKey(value, keys, depth + 1);

        if (nestedValue) return nestedValue;
    }

    return "";
}

function getIremboInvoiceNumber(payment?: any) {
    return findStringValueByKey(payment, [
        "invoiceNumber",
        "invoice_number",
        "invoiceNo",
        "invoice_no",
        "invoice",
        "irembopayInvoiceNumber",
        "irembopay_invoice_number",
    ]);
}

function getIremboPublicKey(payment?: any) {
    return (
        IREMBO_PAY_PUBLIC_KEY ||
        findStringValueByKey(payment, [
            "iremboPayPublicKey",
            "irembo_pay_public_key",
            "publicKey",
            "public_key",
        ])
    );
}

async function openIremboPayWidget({
    invoiceNumber,
    publicKey,
    onSuccess,
    onError,
}: {
    invoiceNumber: string;
    publicKey: string;
    onSuccess: (response: any) => void;
    onError: (error: any) => void;
}) {
    if (!publicKey) {
        throw new Error("IremboPay public key is not configured.");
    }

    applyIremboPayStyleOverrides();
    await loadIremboPayScript();
    applyIremboPayStyleOverrides();

    if (!window.IremboPay?.initiate) {
        throw new Error("IremboPay did not load correctly.");
    }

    let successHandled = false;
    let stopWatchingSuccess = () => { };
    const handleSuccess = (response: any) => {
        if (successHandled) return;

        successHandled = true;
        stopWatchingSuccess();
        applyIremboPayStyleOverrides();
        onSuccess(response);
    };
    stopWatchingSuccess = watchIremboPaySuccess(() => handleSuccess({}));

    window.IremboPay.initiate({
        publicKey,
        invoiceNumber,
        locale: window.IremboPay.locale?.EN,
        callback: (error, response) => {
            if (error) {
                onError(error);
                return;
            }

            handleSuccess(response);
        },
    });

    window.setTimeout(applyIremboPayStyleOverrides, 0);
    window.setTimeout(applyIremboPayStyleOverrides, 250);
    window.setTimeout(applyIremboPayStyleOverrides, 1000);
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
    const [localVerifying, setLocalVerifying] = useState(false);
    const [localStatusLabel, setLocalStatusLabel] = useState("");
    const [localError, setLocalError] = useState("");
    const [localButtonLabel, setLocalButtonLabel] = useState("Checking payment...");
    const [phone, setPhone] = useState("");

    const poster = getEventCover(event);
    const priceLabel = getPaymentPriceLabel(event);
    const isIrembo = STREAM_PAYMENT_PROVIDER === "irembo";
    const paymentActionLabel =
        priceLabel !== "Payment required"
            ? `Pay ${priceLabel} ${isIrembo ? "with IremboPay" : "to watch"}`
            : isIrembo
                ? "Pay with IremboPay"
                : "Pay to watch";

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

        setLocalVerifying(true);
        setLocalStatusLabel("Payment required");
        setLocalError("");
        setLocalButtonLabel("Starting payment...");

        try {
            const paymentPhone = isIrembo ? "" : normalizeStoredPhone(phone);

            if (!isIrembo && !paymentPhone) {
                throw new Error(
                    "Please enter your payment phone number.",
                );
            }

            const payment = await payForStream(streamId, {
                provider: STREAM_PAYMENT_PROVIDER,
                paymentProvider: STREAM_PAYMENT_PROVIDER,
                payment_provider: STREAM_PAYMENT_PROVIDER,
                ...(isIrembo
                    ? {
                        callbackUrl: getIremboPayCallbackUrl(),
                        callback_url: getIremboPayCallbackUrl(),
                        webhookUrl: getIremboPayCallbackUrl(),
                        webhook_url: getIremboPayCallbackUrl(),
                    }
                    : {}),
                ...(paymentPhone ? { phone: paymentPhone } : {}),
            });
            const createdPaymentId = getPaymentId(payment);

            if (!createdPaymentId) {
                throw new Error("Payment was created, but no payment ID was returned.");
            }

            const invoiceNumber = getIremboInvoiceNumber(payment);
            const iremboPublicKey = getIremboPublicKey(payment);

            if (!isIrembo) {
                toast.success("Payment request sent. Complete the Mobile Money prompt.");
                setLocalStatusLabel("Payment pending");
                pollPaymentAfterDelay(createdPaymentId);
                return;
            }

            toast.success(
                "Payment invoice ready. Complete checkout in IremboPay.",
            );
            setLocalStatusLabel("Payment pending");

            if (!invoiceNumber) {
                throw new Error(
                    "Payment was created, but no IremboPay invoice number was returned.",
                );
            }

            if (!iremboPublicKey) {
                throw new Error("IremboPay public key is not configured.");
            }

            if (invoiceNumber && iremboPublicKey) {
                setLocalButtonLabel("Opening IremboPay...");

                await openIremboPayWidget({
                    invoiceNumber,
                    publicKey: iremboPublicKey,
                    onSuccess: () => {
                        setLocalVerifying(true);
                        setLocalButtonLabel("Checking payment...");
                        setLocalStatusLabel("Checking payment...");

                        void pollPayment(createdPaymentId)
                            .then((paymentStatus) => {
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
                                pollPaymentAfterDelay(createdPaymentId);
                            })
                            .catch((error: any) => {
                                setLocalStatusLabel("Payment required");
                                setLocalError(
                                    error?.response?.data?.message ||
                                    error?.data?.message ||
                                    error?.message ||
                                    "Could not check payment status.",
                                );
                            })
                            .finally(() => {
                                setLocalVerifying(false);
                                setLocalButtonLabel("Checking payment...");
                            });
                    },
                    onError: (error) => {
                        const message =
                            error?.errors?.[0]?.detail ||
                            error?.message ||
                            "IremboPay could not complete this payment.";

                        setLocalStatusLabel("Payment required");
                        setLocalError(message);
                        toast.error(message);
                    },
                });

                setLocalButtonLabel("Waiting for IremboPay...");
                return;
            }
        } catch (error: any) {
            const rawMessage =
                error?.response?.data?.message ||
                error?.data?.message ||
                error?.message ||
                "";
            const message =
                isIrembo && rawMessage.toLowerCase().includes("required field")
                    ? "IremboPay invoice creation is missing a required backend field. The /pay endpoint should create an Irembo invoice without requiring a phone number, then return invoiceNumber."
                    : rawMessage || "Could not start payment.";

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

            <section className="relative z-10 mx-auto grid min-h-screen max-w-7xl items-center gap-10 px-6 md:px-10 lg:grid-cols-[1.05fr_460px] xl:grid-cols-[1.15fr_500px]">
                <div>
                    <div className="inline-flex items-center gap-2 rounded-full bg-[#f71849]/15 px-5 py-3 text-xs font-black uppercase tracking-[0.28em] text-[#f71849]">
                        <Lock className="h-4 w-4" />
                        Payment required
                    </div>

                    <h1
                        className="mt-6 max-w-5xl text-2xl font-bold uppercase leading-[0.86] tracking-wide text-white md:text-4xl lg:text-5xl"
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
                            {isIrembo ? "IremboPay checkout" : "Mobile Money payment"}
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
                                        {isIrembo ? "Secure IremboPay checkout" : "Secure Mobile Money payment"}
                                    </p>

                                    <p className="mt-2 text-sm font-semibold leading-6 text-white/55">
                                        {isIrembo
                                            ? "We will open the IremboPay widget here to complete checkout. After payment, we will verify access and unlock the player."
                                            : "Enter your Mobile Money number and complete the payment prompt on your phone. After 30 seconds, we will check the payment status and unlock the player if payment succeeded."}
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

                        {!isIrembo && (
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
                        )}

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
                            {isBusy
                                ? buttonLabel || "Checking payment..."
                                : paymentActionLabel}
                        </button>
                    </div>
                </form>
            </section>
        </main>
    );
}
