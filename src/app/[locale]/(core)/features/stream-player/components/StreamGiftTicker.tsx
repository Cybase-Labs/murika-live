"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift } from "lucide-react";
import { getStreamGiftStats } from "../api/gifts";
import { formatMoney, maskPhone } from "../utils/formatting";
import { isSuccessStatus } from "../utils/payment";

function normalizeGiftStats(stats: any) {
    const data = stats?.data || stats || {};

    return {
        totalGifts: Number(data?.totalGifts || 0),
        totalAmount: Number(data?.totalAmount || 0),
        topSenders: Array.isArray(data?.topSenders) ? data.topSenders : [],
        recentGifts: Array.isArray(data?.recentGifts) ? data.recentGifts : [],
    };
}

export default function StreamGiftTicker({
    streamId,
    currency,
}: {
    streamId: string;
    currency: string;
}) {
    const [activeIndex, setActiveIndex] = useState(0);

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

    const gifts = useMemo(() => {
        const recent = stats.recentGifts
            .filter((gift: any) => {
                const status = String(gift?.status || "").toUpperCase();
                return !status || isSuccessStatus(status);
            })
            .map((gift: any) => ({
                id: gift.id || `${gift.phoneNumber || gift.phone}-${gift.createdAt}`,
                name: maskPhone(gift.phoneNumber || gift.phone),
                amount: Number(gift.amount || 0),
                message: gift.message || "sent a gift",
            }));

        if (recent.length) return recent;

        return stats.topSenders.map((sender: any, index: number) => ({
            id: sender.userId || sender.phoneNumber || sender.phone || String(index),
            name: maskPhone(sender.phoneNumber || sender.phone),
            amount: Number(sender.totalAmount || sender.amount || 0),
            message:
                Number(sender.giftCount || 0) > 1
                    ? `sent ${sender.giftCount} gifts`
                    : "sent a gift",
        }));
    }, [stats.recentGifts, stats.topSenders]);

    useEffect(() => {
        if (gifts.length <= 1) return;

        const interval = window.setInterval(() => {
            setActiveIndex((current) => (current + 1) % gifts.length);
        }, 4500);

        return () => window.clearInterval(interval);
    }, [gifts.length]);

    if (!gifts.length) return null;

    const activeGift = gifts[activeIndex % gifts.length];

    return (
        <div className="pointer-events-none absolute right-4 top-24 z-20 hidden w-[320px] max-w-[calc(100vw-2rem)] animate-[giftFloat_4500ms_ease-in-out_infinite] rounded-[1.5rem] border border-white/10 bg-black/55 p-4 text-white shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl md:block">
            <style>{`
        @keyframes giftFloat {
          0%, 100% { transform: translateY(0); opacity: .94; }
          50% { transform: translateY(-8px); opacity: 1; }
        }
      `}</style>

            <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f71849] shadow-[0_14px_36px_rgba(247,24,73,0.35)]">
                    <Gift className="h-5 w-5 text-white" />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-white">
                        {activeGift.name}
                    </p>
                    <p className="line-clamp-1 text-xs font-semibold text-white/55">
                        {activeGift.message}
                    </p>
                </div>

                <div className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-black text-white">
                    {formatMoney(activeGift.amount, currency)}
                </div>
            </div>
        </div>
    );
}