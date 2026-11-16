"use client";

import { CalendarDays } from "lucide-react";
import { StatusBadge } from "@/components/dashboard";
import { type DashboardEvent, formatEventStatus } from "@/lib/dashboard/mock-events";

type EventCardProps = {
  event: DashboardEvent;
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

export default function EventCard({ event }: EventCardProps) {
  return (
    <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
        <StatusBadge label={formatEventStatus(event.status)} tone={statusTone[event.status]} />
      </div>
    </article>
  );
}
