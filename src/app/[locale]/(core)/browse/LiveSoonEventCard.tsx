"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, MoreVertical } from "lucide-react";

import StreamNotifyButton, { isStreamReminderSaved } from "@/components/browse/StreamNotifyButton";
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

export default function LiveSoonEventCard({
  item,
  locale,
  onPreviewItem,
  onRequireAuthAction,
}: Props) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [displayedInterestedCount, setDisplayedInterestedCount] = useState(
    item.interestedCount ?? 0,
  );

  const dateLabel = formatDatePill(item.date);
  const scheduleLabel = formatSchedule(item.date);
  const href = item.eventId ? `/${locale}/browse/events/${item.eventId}` : `/${locale}/browse`;
  const poster = item.image || DEFAULT_IMAGE;

  useEffect(() => {
    const reminderSaved = Boolean(item.isNotifyMeEnabled) || isStreamReminderSaved(item.id);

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

          <StreamNotifyButton
            target={{
              id: item.id,
              streamId: item.streamRouteId,
              title: item.title,
              startAt: item.date || null,
              image: poster,
              interestedCount: displayedInterestedCount,
              isNotifyMeEnabled: item.isNotifyMeEnabled,
            }}
            initialSaved={isSaved}
            onSavedChange={setIsSaved}
            onCountChange={setDisplayedInterestedCount}
            onRequireAuthAction={onRequireAuthAction}
          />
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
