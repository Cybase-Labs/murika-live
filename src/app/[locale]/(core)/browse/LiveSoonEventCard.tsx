"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "next/navigation";
import { Bell, CalendarClock, Check, MoreVertical } from "lucide-react";
import toast from "react-hot-toast";

import { notifyMeForLivestream } from "@/services/events";
import type { BrowseSeeAllCardItem } from "./BrowseSeeAllCard";

type Props = {
  item: BrowseSeeAllCardItem;
  locale: string;
  onPreviewItem?: (item: BrowseSeeAllCardItem) => void;
  onRequireAuthAction?: (action: () => void) => void;
};

const DEFAULT_IMAGE = "/images/hero-image.png";

function formatDatePill(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatSchedule(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatInterestedCount(count: number) {
  const label = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Math.max(0, count));

  return `${label} interested`;
}

function isReminderSaved(itemId: string) {
  if (typeof window === "undefined") return false;

  try {
    const rawReminders = window.localStorage.getItem("murikaStreamReminders");
    const reminders = rawReminders ? JSON.parse(rawReminders) : [];
    const reminderList = Array.isArray(reminders) ? reminders : [];

    if (
      reminderList.some((reminder: any) =>
        typeof reminder === "string" ? reminder === itemId : reminder?.id === itemId,
      )
    ) {
      return true;
    }

    const rawNotifyShows = window.localStorage.getItem("murikaNotifyMeShows");
    const notifyShows = rawNotifyShows ? JSON.parse(rawNotifyShows) : [];

    return Array.isArray(notifyShows) && notifyShows.includes(itemId);
  } catch {
    return false;
  }
}

function saveReminder(item: BrowseSeeAllCardItem) {
  if (typeof window === "undefined") return;

  try {
    const rawReminders = window.localStorage.getItem("murikaStreamReminders");
    const reminders = rawReminders ? JSON.parse(rawReminders) : [];
    const reminderList = Array.isArray(reminders) ? reminders : [];
    const filteredReminders = reminderList.filter((reminder: any) =>
      typeof reminder === "string" ? reminder !== item.id : reminder?.id !== item.id,
    );

    window.localStorage.setItem(
      "murikaStreamReminders",
      JSON.stringify([
        ...filteredReminders,
        {
          id: item.id,
          title: item.title || "Livestream",
          startAt: item.date || null,
          savedAt: new Date().toISOString(),
        },
      ]),
    );

    const rawNotifyShows = window.localStorage.getItem("murikaNotifyMeShows");
    const notifyShows = rawNotifyShows ? JSON.parse(rawNotifyShows) : [];
    const nextNotifyShows = new Set(Array.isArray(notifyShows) ? notifyShows : []);
    nextNotifyShows.add(item.id);
    window.localStorage.setItem(
      "murikaNotifyMeShows",
      JSON.stringify(Array.from(nextNotifyShows)),
    );
  } catch {
    // Non-critical client reminder preference.
  }
}

async function enableNotification(item: BrowseSeeAllCardItem) {
  if (typeof window === "undefined") return;

  let response:
    | {
      notifyMeCount?: number;
      interestedCount?: number;
      isNotifyMeEnabled?: boolean;
    }
    | undefined;

  if (item.streamRouteId) {
    response = await notifyMeForLivestream(item.streamRouteId);
  }

  try {
    let permission: NotificationPermission | "unsupported" = "unsupported";

    if ("Notification" in window) {
      permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
    }

    if (permission === "granted") {
      new Notification("Reminder enabled", {
        body: `${item.title || "This livestream"} is saved in your reminders.`,
        icon: item.image || DEFAULT_IMAGE,
      });
    }

    toast.success("We will remind you when this stream is ready.");
  } catch {
    toast.success("Reminder saved.");
  }

  saveReminder(item);
  return response;
}

function isUnauthorizedError(error: any) {
  const status =
    error?.response?.status ||
    error?.response?.data?.statusCode ||
    error?.status ||
    error?.statusCode;
  const message = String(error?.message || error?.response?.data?.message || "").toLowerCase();

  return Number(status) === 401 || message.includes("unauthorized");
}

export default function LiveSoonEventCard({
  item,
  locale,
  onPreviewItem,
  onRequireAuthAction,
}: Props) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [displayedInterestedCount, setDisplayedInterestedCount] = useState(
    item.interestedCount ?? 0,
  );

  const dateLabel = formatDatePill(item.date);
  const scheduleLabel = formatSchedule(item.date);
  const href = item.eventId ? `/${locale}/browse/events/${item.eventId}` : `/${locale}/browse`;
  const poster = item.image || DEFAULT_IMAGE;

  useEffect(() => {
    const reminderSaved = Boolean(item.isNotifyMeEnabled) || isReminderSaved(item.id);

    setIsSaved(reminderSaved);
    setDisplayedInterestedCount(item.interestedCount ?? 0);
  }, [item.id, item.interestedCount, item.isNotifyMeEnabled]);

  const openEvent = () => {
    router.push(href);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;

    event.preventDefault();
    event.stopPropagation();
    openEvent();
  };

  const handleNotifyClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (isSaved || isSaving) return;

    const runNotify = () => {
      setIsSaving(true);

      void enableNotification(item)
        .then((response) => {
          const nextCount = response?.interestedCount ?? response?.notifyMeCount;

          setIsSaved(true);
          setDisplayedInterestedCount((count) =>
            typeof nextCount === "number" ? nextCount : count + 1,
          );
        })
        .catch((error) => {
          if (isUnauthorizedError(error)) {
            toast.error("Please log in to turn on notifications.");
            onRequireAuthAction?.(runNotify);
            return;
          }

          toast.error(error?.message || "Could not turn on notifications.");
        })
        .finally(() => {
          setIsSaving(false);
        });
    };

    if (onRequireAuthAction) {
      onRequireAuthAction(runNotify);
      return;
    }

    runNotify();
  };

  return (
    <div
      className="group relative block w-64 shrink-0 overflow-visible md:w-[302px]"
      onMouseEnter={() => onPreviewItem?.(item)}
    >
      <div
        role="button"
        tabIndex={0}
        className="murika-rail-card-media group/media relative h-[190px] cursor-pointer origin-top overflow-hidden rounded-xl border border-white/10 bg-[#111] transition-shadow duration-300 hover:z-30 hover:shadow-[0_20px_45px_rgba(0,0,0,0.75)] focus:outline-none focus:ring-2 focus:ring-primary/70 md:h-[226px]"
        onClick={openEvent}
        onKeyDown={handleKeyDown}
      >
        <img src={poster} alt={item.title} className="h-full w-full object-cover" />

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

        {dateLabel && (
          <div className="absolute left-2.5 top-2.5">
            <span className="inline-flex items-center rounded-full bg-primary px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
              {dateLabel}
            </span>
          </div>
        )}
      </div>

      <div className="mt-4 flex min-h-[52px] items-start gap-2 px-0.5">
        <div
          role="button"
          tabIndex={0}
          className="min-w-0 flex-1 cursor-pointer rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/60"
          onClick={openEvent}
          onKeyDown={handleKeyDown}
        >
          <p className="line-clamp-1 text-base font-bold leading-6 text-white transition-colors group-hover:text-brand-red md:text-lg">
            {item.title}
          </p>

          <p className="mt-1 line-clamp-1 text-sm font-black uppercase leading-5 tracking-wider text-primary">
            Coming Soon
          </p>

          <div className="mt-1 flex min-w-0 items-center gap-3 text-sm font-medium leading-5 text-white/55">
            {scheduleLabel && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 shrink-0 text-white/45" />
                <span className="truncate">{scheduleLabel}</span>
              </span>
            )}
            <span className="truncate">{formatInterestedCount(displayedInterestedCount)}</span>
          </div>

          <button
            type="button"
            data-ignore-card-click="true"
            aria-pressed={isSaved}
            disabled={isSaving || isSaved}
            onClick={handleNotifyClick}
            className={`relative z-30 mt-3 inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
              isSaved
                ? "cursor-default bg-[#aee50b] text-black"
                : "cursor-pointer bg-white/10 text-white hover:bg-white/18"
            } disabled:opacity-95`}
          >
            {isSaved ? <Check className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
            {isSaving ? "Saving..." : isSaved ? "Notification on" : "Notify me"}
          </button>
        </div>

        <div className="relative z-[80] shrink-0">
          <button
            type="button"
            aria-label="More actions"
            aria-expanded="false"
            className="relative z-[90] flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <MoreVertical className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
