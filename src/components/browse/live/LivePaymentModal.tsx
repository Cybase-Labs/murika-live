"use client";

import { FormEvent, useState } from "react";
import { Loader2, Lock, Phone, X } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import {
    formatLiveMoney,
    payForStream,
    type LiveStream,
} from "@/services/live-events";

type Props = {
    open: boolean;
    stream: LiveStream;
    amount?: number;
    currency?: string;
    isChecking?: boolean;
    onClose: () => void;
    onPaid: () => void;
};

function normalizePhone(phone: string) {
    const value = phone.trim().replace(/\s+/g, "");

    if (value.startsWith("+250")) return value.replace("+", "");
    if (value.startsWith("250")) return value;
    if (value.startsWith("0")) return value;

    return value;
}

export default function LivePaymentModal({
    open,
    stream,
    amount = 0,
    currency = "RWF",
    isChecking = false,
    onClose,
    onPaid,
}: Props) {
    const [phone, setPhone] = useState("");

    const payMutation = useMutation({
        mutationFn: () => payForStream(stream.id, { phone: normalizePhone(phone) }),
        onSuccess: () => {
            onPaid();
        },
        onError: (error: any) => {
            alert(
                error?.response?.data?.message ||
                error?.message ||
                "Payment failed. Please try again."
            );
        },
    });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!phone.trim()) {
            alert("Please enter your phone number.");
            return;
        }

        payMutation.mutate();
    };

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md">
            <div className="w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/10 bg-[#141414] text-white shadow-[0_30px_100px_rgba(0,0,0,0.85)]">
                <div className="relative h-40 bg-gradient-to-br from-[#f71849]/30 via-[#9867f6]/20 to-black">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white"
                    >
                        <X className="h-5 w-5" />
                    </button>

                    <div className="absolute bottom-5 left-6">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#f71849]">
                            <Lock className="h-7 w-7" />
                        </div>

                        <p className="text-xs font-black uppercase tracking-[0.25em] text-[#f71849]">
                            Paid livestream
                        </p>
                    </div>
                </div>

                <form onSubmit={submit} className="p-6">
                    <h2 className="text-3xl font-black uppercase leading-tight">
                        Pay to continue watching
                    </h2>

                    <p className="mt-3 text-sm font-semibold leading-7 text-white/60">
                        Complete your livestream payment using Mobile Money. After payment,
                        we will check access again automatically.
                    </p>

                    <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                        <p className="text-xs font-black uppercase tracking-[0.2em] text-white/40">
                            Amount
                        </p>
                        <p className="mt-1 text-3xl font-black text-[#f71849]">
                            {formatLiveMoney(amount, currency)}
                        </p>
                    </div>

                    <label className="mt-5 block">
                        <span className="text-sm font-black text-white">Payment phone</span>

                        <div className="mt-2 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 focus-within:border-[#f71849]">
                            <Phone className="h-5 w-5 text-white/45" />
                            <input
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                placeholder="0788123456"
                                className="w-full bg-transparent text-sm font-bold text-white outline-none placeholder:text-white/35"
                            />
                        </div>
                    </label>

                    <button
                        type="submit"
                        disabled={payMutation.isPending || isChecking}
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#f71849] px-5 py-4 text-sm font-black text-white shadow-lg shadow-[#f71849]/20 transition hover:bg-[#de1642] disabled:opacity-60"
                    >
                        {payMutation.isPending || isChecking ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : null}
                        {isChecking ? "Checking payment..." : "Pay and unlock"}
                    </button>
                </form>
            </div>
        </div>
    );
}