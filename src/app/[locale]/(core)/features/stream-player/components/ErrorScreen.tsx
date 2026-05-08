"use client";

import { AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ErrorScreen({
    title = "Stream unavailable",
    message = "We could not load this stream right now.",
}: {
    title?: string;
    message?: string;
}) {
    const router = useRouter();

    return (
        <main className="relative flex h-screen items-center justify-center overflow-hidden bg-black px-6 text-white">
            <div className="relative z-10 max-w-md text-center">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-[#f71849]/30 bg-[#f71849]/15">
                    <AlertTriangle className="h-10 w-10 text-[#f71849]" />
                </div>

                <h1 className="mt-6 text-2xl font-black uppercase tracking-wide">
                    {title}
                </h1>

                <p className="mt-3 text-sm font-semibold leading-7 text-white/55">
                    {message}
                </p>

                <button
                    type="button"
                    onClick={() => router.back()}
                    className="mt-8 rounded-full bg-[#f71849] px-7 py-3 text-sm font-black text-white"
                >
                    Go back
                </button>
            </div>
        </main>
    );
}