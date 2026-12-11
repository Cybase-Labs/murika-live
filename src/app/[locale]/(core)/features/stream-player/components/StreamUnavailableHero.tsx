"use client";

import Header from "@/components/common/navbar";
import StreamNotifyButton from "@/components/browse/StreamNotifyButton";
import type { StreamEventInfo } from "../types";
import Image from "next/image";

function getEventCover(event?: StreamEventInfo | null) {
    if (event?.coverImageUrl) return event.coverImageUrl;
    return "/images/hero-image.png";
}

function getOrganizerName(event?: StreamEventInfo | null) {
    return event?.creative_names || "Murika";
}

function getOrganizerAvatar() {
    return "/images/hero-image.png";
}

export default function StreamUnavailableHero({
    event,
    badge = "Not available",
    description,
    actionLabel = "Event unavailable",
}: {
    event?: StreamEventInfo | null;
    badge?: string;
    description?: string;
    actionLabel?: string;
}) {
    const poster = getEventCover(event || null);
    const organizerName = getOrganizerName(event || null);
    const organizerAvatar = getOrganizerAvatar();
    const title = event?.title || "Event unavailable";

    const shouldOfferReminder =
        badge === "Not live yet" ||
        /not available for watching yet|not live yet|check back/i.test(
            description || "",
        );

    return (
        <main className="relative min-h-screen overflow-hidden bg-black text-white">
            <Header />

            <img
                src={poster}
                alt={title}
                className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-black/45" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/10" />
            <div className="absolute inset-x-0 bottom-0 h-[60%] bg-gradient-to-t from-black via-black/75 to-transparent" />

            <section className="relative z-10 flex min-h-screen flex-col justify-end px-4 py-28 md:px-8 lg:px-16">
                <div className="mx-auto w-full max-w-7xl">
                <div className="max-w-5xl">
                    <h1
                        className="max-w-4xl text-3xl font-black uppercase leading-[0.86] tracking-tight text-white md:text-5xl lg:text-6xl"
                        style={{ fontFamily: 'var(--font-body)' }}
                    >
                        {title}
                    </h1>

                    <div className="mt-7 flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-3">
                            <Image
                                src={organizerAvatar}
                                alt={organizerName as string}
                                className="h-12 w-12 rounded-full border border-white/30 object-cover"
                            />

                            <p className="text-base font-black text-white md:text-lg">
                                {organizerName}
                            </p>
                        </div>

                        <span className="rounded-lg bg-[#f71849] px-4 py-2 text-xs font-black uppercase tracking-wide text-white">
                            {badge}
                        </span>
                    </div>

                    <p className="mt-7 max-w-2xl text-base leading-7 text-white/70 md:text-lg">
                        {description ||
                            "This livestream is not yet available. Please check back later when the event goes live."}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                        {actionLabel !== "Stream unavailable" && (
                            <div className="inline-flex items-center gap-3 rounded-full bg-murika-orange px-7 py-4 text-sm font-black text-black shadow-2xl">
                                {actionLabel}
                            </div>
                        )}

                        {shouldOfferReminder && (
                            <StreamNotifyButton
                                variant="hero"
                                target={{
                                    id: event?.id || event?.eventId || event?.title,
                                    streamId: event?.id,
                                    title,
                                    startAt: event?.startAt || null,
                                    image: poster,
                                }}
                                iconClassName="h-5 w-5"
                            />
                        )}
                    </div>
                </div>
                </div>
            </section>
        </main>
    );
}
