"use client";

import { useEffect, useState } from "react";
import { Bell, Check } from "lucide-react";
import toast from "react-hot-toast";

import Header from "@/components/common/navbar";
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

function StreamNotifyButton({ event }: { event?: StreamEventInfo | null }) {
    const reminderId = event?.id || event?.title || "";
    const [isReminded, setIsReminded] = useState(false);
    const [isRequestingPermission, setIsRequestingPermission] = useState(false);

    useEffect(() => {
        if (!reminderId || typeof window === "undefined") return;

        try {
            const rawReminders = localStorage.getItem("murikaStreamReminders");
            const reminders = rawReminders ? JSON.parse(rawReminders) : [];
            const reminderList = Array.isArray(reminders) ? reminders : [];

            setIsReminded(
                reminderList.some((reminder: any) =>
                    typeof reminder === "string"
                        ? reminder === reminderId
                        : reminder?.id === reminderId,
                ),
            );
        } catch {
            setIsReminded(false);
        }
    }, [reminderId]);

    const saveReminder = () => {
        if (!reminderId || typeof window === "undefined") return;

        try {
            const rawReminders = localStorage.getItem("murikaStreamReminders");
            const reminders = rawReminders ? JSON.parse(rawReminders) : [];
            const reminderList = Array.isArray(reminders) ? reminders : [];

            const filteredReminders = reminderList.filter((reminder: any) =>
                typeof reminder === "string"
                    ? reminder !== reminderId
                    : reminder?.id !== reminderId,
            );

            localStorage.setItem(
                "murikaStreamReminders",
                JSON.stringify([
                    ...filteredReminders,
                    {
                        id: reminderId,
                        title: event?.title || "Livestream",
                        startAt: event?.startAt || null,
                        savedAt: new Date().toISOString(),
                    },
                ]),
            );

            setIsReminded(true);
        } catch {
            setIsReminded(true);
        }
    };

    const enableNotification = async () => {
        if (!reminderId) return;

        setIsRequestingPermission(true);

        try {
            let permission: NotificationPermission | "unsupported" = "unsupported";

            if (typeof window !== "undefined" && "Notification" in window) {
                permission =
                    Notification.permission === "default"
                        ? await Notification.requestPermission()
                        : Notification.permission;
            }

            saveReminder();

            if (permission === "granted") {
                new Notification("Reminder enabled", {
                    body: `${event?.title || "This livestream"} is saved in your reminders.`,
                    icon: getEventCover(event || null),
                });
            }

            toast.success("We will remind you when this stream is ready.");
        } catch {
            saveReminder();
            toast.success("Reminder saved.");
        } finally {
            setIsRequestingPermission(false);
        }
    };

    if (!reminderId) return null;

    return (
        <button
            type="button"
            onClick={enableNotification}
            disabled={isRequestingPermission || isReminded}
            className={`inline-flex items-center gap-3 rounded-full px-7 py-4 text-sm font-black shadow-2xl transition ${isReminded
                ? "bg-[#aee50b] text-black"
                : "bg-white text-black hover:bg-white/90"
                } disabled:cursor-default disabled:opacity-90`}
        >
            {isReminded ? (
                <Check className="h-5 w-5" />
            ) : (
                <Bell className="h-5 w-5" />
            )}

            {isRequestingPermission
                ? "Saving..."
                : isReminded
                    ? "Reminder set"
                    : "Notify me"}
        </button>
    );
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

            <section className="relative z-10 flex min-h-screen flex-col justify-end px-6 py-28 md:px-20 lg:px-28">
                <div className="max-w-5xl">
                    <h1
                        className="max-w-4xl text-3xl font-black uppercase leading-[0.86] tracking-tight text-white md:text-5xl lg:text-6xl"
                        style={{ fontFamily: "Glancyr" }}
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
                            <div className="inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-black text-black shadow-2xl">
                                {actionLabel}
                            </div>
                        )}

                        {shouldOfferReminder && <StreamNotifyButton event={event} />}
                    </div>
                </div>
            </section>
        </main>
    );
}