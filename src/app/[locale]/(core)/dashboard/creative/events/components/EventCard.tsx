"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarDays, Pencil } from "lucide-react";
import { StatusBadge } from "@/components/dashboard";
import { type DashboardEvent, formatEventStatus } from "@/lib/dashboard/mock-events";

type EventCardProps = {
  event: DashboardEvent;
  onCredentials: (event: DashboardEvent) => void;
};

const statusTone: Record<DashboardEvent["status"], "green" | "yellow" | "blue" | "gray"> = {
  upcoming: "blue",
  live_ready: "green",
  draft: "yellow",
  completed: "gray",
};

function formatEventDate(date: string, time: string) {
  if (!date) return "Date not set";
  const eventDate = new Date(`${date}T${time}:00`);

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(eventDate);
}

export default function EventCard({ event, onCredentials }: EventCardProps) {
  const locale = useLocale();

  return (
    <article className="rounded-3xl border border-white/10 bg-white/[0.035] overflow-hidden">
      {event.coverImage && (
        <img 
          src={event.coverImage} 
          alt="" 
          className="h-48 w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
      <div className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {event.title}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-400">
            <span className="inline-flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              {formatEventDate(event.date, event.time)}
            </span>
            <span>{event.venue}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={formatEventStatus(event.status)} tone={statusTone[event.status]} />
          <Link
            href={`/${locale}/events/${event.id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/[0.08]"
          >
            <Pencil className="h-4 w-4" />
            Edit
          </Link>
          {event.isLivestream && (
            <>
              <button
                type="button"
                onClick={() => onCredentials(event)}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/[0.08]"
              >
                Stream credentials
              </button>
              <Link
                href={`/${locale}/browse/events/${event.id}/player?autoplay=1`}
                className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-white transition hover:bg-primary/90"
              >
                Open player
              </Link>
              <Link
                href={`/${locale}/dashboard/creative/events/${event.id}`}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/[0.08]"
              >
                Manage
              </Link>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
