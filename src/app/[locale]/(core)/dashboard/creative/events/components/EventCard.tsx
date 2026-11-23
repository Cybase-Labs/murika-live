"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarDays, Settings2 } from "lucide-react";
import { type DashboardEvent } from "@/lib/dashboard/mock-events";

type EventCardProps = {
  event: DashboardEvent;
  onCredentials: (event: DashboardEvent) => void;
};

function formatEventDate(date: string, time: string) {
  if (!date) return "Date not set";
  const eventDate = new Date(`${date}T${time || "00:00"}:00`);
  if (Number.isNaN(eventDate.getTime())) return "Date not set";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(eventDate);
}

const statusLabel: Record<DashboardEvent["status"], string> = {
  upcoming: "Upcoming",
  live_ready: "Live ready",
  draft: "Draft",
  completed: "Completed",
};

const statusDot: Record<DashboardEvent["status"], string> = {
  upcoming: "bg-sky-400",
  live_ready: "bg-emerald-400",
  draft: "bg-amber-400",
  completed: "bg-zinc-500",
};

export default function EventCard({ event, onCredentials }: EventCardProps) {
  const locale = useLocale();

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] transition hover:border-white/20 hover:bg-white/[0.05]">
      <Link
        href={`/${locale}/dashboard/creative/events/${event.id}`}
        className="relative block aspect-[16/9] overflow-hidden bg-white/[0.04]"
      >
        {event.coverImage ? (
          <img
            src={event.coverImage}
            alt={event.title}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_30%_20%,rgba(152,103,246,0.25),transparent_55%),linear-gradient(135deg,#1a1622,#0d0d14)]" />
        )}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          <span className={`h-1.5 w-1.5 rounded-full ${statusDot[event.status]}`} />
          {statusLabel[event.status]}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h2 className="line-clamp-1 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
          {event.title}
        </h2>
        {event.description ? (
          <p className="mt-1.5 line-clamp-2 text-sm leading-5 text-zinc-400">
            {event.description}
          </p>
        ) : null}
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400">
          <CalendarDays className="h-3.5 w-3.5 text-primary" />
          {formatEventDate(event.date, event.time)}
          {event.venue ? <span className="text-zinc-500">· {event.venue}</span> : null}
        </p>

        <div className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3">
          <Link
            href={`/${locale}/dashboard/creative/events/${event.id}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-white transition hover:bg-primary/90"
          >
            Manage
          </Link>
          <Link
            href={`/${locale}/events/${event.id}/edit`}
            className="inline-flex items-center justify-center rounded-xl border border-white/10 px-3 py-2 text-xs font-bold text-zinc-300 transition hover:bg-white/[0.07] hover:text-white"
          >
            Edit
          </Link>
          {event.isLivestream && (
            <button
              type="button"
              onClick={() => onCredentials(event)}
              title="Stream credentials"
              className="inline-flex items-center justify-center rounded-xl border border-white/10 px-2.5 py-2 text-zinc-400 transition hover:bg-white/[0.07] hover:text-white"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
