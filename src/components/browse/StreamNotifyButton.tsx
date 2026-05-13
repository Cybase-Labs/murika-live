"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { Bell, Check } from "lucide-react";
import toast from "react-hot-toast";

import { notifyMeForLivestream } from "@/services/events";

export type StreamNotifyButtonVariant = "card" | "hero";

export type StreamNotifyTarget = {
  id?: string;
  streamId?: string;
  title?: string;
  startAt?: string | null;
  image?: string;
  interestedCount?: number;
  isNotifyMeEnabled?: boolean;
};

type NotifyResponse = {
  notifyMeCount?: number;
  interestedCount?: number;
  isNotifyMeEnabled?: boolean;
};

type Props = {
  target?: StreamNotifyTarget | null;
  variant?: StreamNotifyButtonVariant;
  className?: string;
  iconClassName?: string;
  initialSaved?: boolean;
  onSavedChange?: (saved: boolean) => void;
  onCountChange?: (count: number) => void;
  onRequireAuthAction?: (action: () => void) => void;
  stopPropagation?: boolean;
};

const DEFAULT_IMAGE = "/images/hero-image.png";

function getReminderId(target?: StreamNotifyTarget | null) {
  return target?.id || target?.streamId || target?.title || "";
}

function readJsonList(storageKey: string) {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];

    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isStreamReminderSaved(itemId?: string) {
  if (!itemId || typeof window === "undefined") return false;

  const reminders = readJsonList("murikaStreamReminders");

  if (
    reminders.some((reminder: any) =>
      typeof reminder === "string" ? reminder === itemId : reminder?.id === itemId,
    )
  ) {
    return true;
  }

  return readJsonList("murikaNotifyMeShows").includes(itemId);
}

function saveStreamReminder(target: StreamNotifyTarget) {
  const reminderId = getReminderId(target);

  if (!reminderId || typeof window === "undefined") return;

  try {
    const reminders = readJsonList("murikaStreamReminders");
    const filteredReminders = reminders.filter((reminder: any) =>
      typeof reminder === "string" ? reminder !== reminderId : reminder?.id !== reminderId,
    );

    window.localStorage.setItem(
      "murikaStreamReminders",
      JSON.stringify([
        ...filteredReminders,
        {
          id: reminderId,
          title: target.title || "Livestream",
          startAt: target.startAt || null,
          savedAt: new Date().toISOString(),
        },
      ]),
    );

    const notifyShows = readJsonList("murikaNotifyMeShows");
    const nextNotifyShows = new Set(notifyShows);
    nextNotifyShows.add(reminderId);
    window.localStorage.setItem(
      "murikaNotifyMeShows",
      JSON.stringify(Array.from(nextNotifyShows)),
    );
  } catch {
    // Non-critical client preference.
  }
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

async function enableStreamNotification(target: StreamNotifyTarget) {
  let response: NotifyResponse | undefined;

  if (target.streamId) {
    response = await notifyMeForLivestream(target.streamId);
  }

  saveStreamReminder(target);

  try {
    let permission: NotificationPermission | "unsupported" = "unsupported";

    if (typeof window !== "undefined" && "Notification" in window) {
      permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
    }

    if (permission === "granted") {
      new Notification("Reminder enabled", {
        body: `${target.title || "This livestream"} is saved in your reminders.`,
        icon: target.image || DEFAULT_IMAGE,
      });
    }

    toast.success("We will remind you when this stream is ready.");
  } catch {
    toast.success("Reminder saved.");
  }

  return response;
}

export default function StreamNotifyButton({
  target,
  variant = "card",
  className,
  iconClassName,
  initialSaved,
  onSavedChange,
  onCountChange,
  onRequireAuthAction,
  stopPropagation = true,
}: Props) {
  const reminderId = getReminderId(target);
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const nextSaved =
      Boolean(initialSaved) ||
      Boolean(target?.isNotifyMeEnabled) ||
      isStreamReminderSaved(reminderId);

    setIsSaved(nextSaved);
  }, [initialSaved, reminderId, target?.isNotifyMeEnabled]);

  if (!reminderId || !target) return null;

  const defaultClassName =
    variant === "hero"
      ? `inline-flex items-center justify-center rounded-full px-7 py-4 text-sm font-black shadow-2xl transition ${
          isSaved
            ? "cursor-default bg-[#aee50b] text-black"
            : "cursor-pointer bg-white text-black hover:bg-white/90"
        } disabled:opacity-95`
      : `relative z-30 mt-3 inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-bold transition ${
          isSaved
            ? "cursor-default bg-[#aee50b] text-black"
            : "cursor-pointer bg-white/10 text-white hover:bg-white/18"
        } disabled:opacity-95`;

  const handleClick = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      event.preventDefault();
      event.stopPropagation();
    }

    if (isSaved || isSaving) return;

    const runNotify = () => {
      setIsSaving(true);

      void enableStreamNotification(target)
        .then((response) => {
          const nextCount = response?.interestedCount ?? response?.notifyMeCount;

          setIsSaved(true);
          onSavedChange?.(true);

          if (typeof nextCount === "number") {
            onCountChange?.(nextCount);
          } else if (!isSaved && typeof target.interestedCount === "number") {
            onCountChange?.(target.interestedCount + 1);
          }
        })
        .catch((error) => {
          if (isUnauthorizedError(error)) {
            toast.error("Please log in to turn on notifications.");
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
    <button
      type="button"
      data-ignore-card-click="true"
      aria-pressed={isSaved}
      disabled={isSaving || isSaved}
      onPointerDown={(event) => {
        if (stopPropagation) event.stopPropagation();
      }}
      onMouseDown={(event) => {
        if (stopPropagation) event.stopPropagation();
      }}
      onClick={handleClick}
      className={className || defaultClassName}
    >
      {isSaved ? (
        <Check className={iconClassName || "h-4 w-4"} />
      ) : (
        <Bell className={iconClassName || "h-4 w-4"} />
      )}
      {isSaving ? "Saving..." : isSaved ? "Notification on" : "Notify me"}
    </button>
  );
}
