"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getLivestreams, type LiveStream } from "@/services/live-events";
import LiveStreamCard from "./LiveStreamCard";

type Props = {
    locale: string;
    title?: string;
    appStatus?: string;
    status?: string;
    seeAllHref?: string;
};

function normalizeStreams(data: any): LiveStream[] {
    const streams: LiveStream[] = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
            ? data
            : [];

    return streams.filter((item) => item?.event);
}

export default function LiveRail({
    locale,
    title = "Live on Murika",
    appStatus,
    status,
    seeAllHref,
}: Props) {
    const railRef = useRef<HTMLDivElement | null>(null);
    const [saved, setSaved] = useState<Set<string>>(new Set());

    const streamsQuery = useQuery({
        queryKey: ["livestreams-rail", appStatus || "all", status || "all"],
        queryFn: () =>
            getLivestreams({
                page: 1,
                limit: 20,
                appStatus,
                status,
            }),
        staleTime: 1000 * 60,
        refetchInterval: appStatus === "live" || status === "active" ? 30000 : false,
    });

    const streams = useMemo(
        () => normalizeStreams(streamsQuery.data),
        [streamsQuery.data]
    );

    const scroll = (direction: "left" | "right") => {
        const rail = railRef.current;
        if (!rail) return;

        rail.scrollBy({
            left: direction === "right" ? 720 : -720,
            behavior: "smooth",
        });
    };

    const toggleSave = (streamId: string) => {
        setSaved((current) => {
            const next = new Set(current);
            if (next.has(streamId)) next.delete(streamId);
            else next.add(streamId);
            return next;
        });
    };

    if (streamsQuery.isLoading) {
        return (
            <section className="relative py-8">
                <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 text-white/60 md:px-8">
                    <Loader2 className="h-5 w-5 animate-spin text-[#f71849]" />
                    <span className="text-sm font-black uppercase tracking-[0.2em]">
                        Loading livestreams
                    </span>
                </div>
            </section>
        );
    }

    if (!streams.length) {
        return null;
    }

    return (
        <section className="relative z-10 py-10">
            <div className="mx-auto mb-5 flex max-w-7xl items-center justify-between px-4 md:px-8">
                <h2 className="text-4xl font-black uppercase tracking-tight text-[#f71849] md:text-5xl">
                    {title}
                </h2>

                {seeAllHref ? (
                    <Link
                        href={seeAllHref}
                        className="rounded-full bg-[#f71849] px-6 py-3 text-sm font-black text-white transition hover:bg-[#de1642]"
                    >
                        See all
                    </Link>
                ) : null}
            </div>

            <div className="relative">
                <button
                    type="button"
                    onClick={() => scroll("left")}
                    className="absolute left-4 top-[95px] z-30 hidden h-16 w-14 items-center justify-center rounded-xl bg-black/80 text-white shadow-xl transition hover:bg-black md:flex"
                >
                    <ChevronLeft className="h-8 w-8" />
                </button>

                <button
                    type="button"
                    onClick={() => scroll("right")}
                    className="absolute right-4 top-[95px] z-30 hidden h-16 w-14 items-center justify-center rounded-xl bg-black/80 text-white shadow-xl transition hover:bg-black md:flex"
                >
                    <ChevronRight className="h-8 w-8" />
                </button>

                <div
                    ref={railRef}
                    className="scrollbar-hide flex snap-x snap-mandatory gap-6 overflow-x-auto overflow-y-visible px-4 pb-8 pt-2 md:gap-8 md:px-8"
                >
                    {streams.map((stream) => (
                        <LiveStreamCard
                            key={stream.id}
                            stream={stream}
                            locale={locale}
                            isSaved={saved.has(stream.id)}
                            onToggleSave={toggleSave}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}