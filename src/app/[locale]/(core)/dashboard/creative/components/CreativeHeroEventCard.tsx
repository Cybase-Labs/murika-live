"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type CreativeHeroEventCardProps = {
  event: DashboardEvent | null;
};

export default function CreativeHeroEventCard({ event }: CreativeHeroEventCardProps) {
  const locale = useLocale();

  if (!event) {
    return <EmptyState title="No events yet" description="Create your first event to see it here." />;
  }

  const date = event.date ? new Date(`${event.date}T${event.time || "00:00"}`) : null;
  const dateLabel =
    date && !Number.isNaN(date.getTime())
      ? date.toLocaleString(locale, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "Date not set";

  return (
    <DataCard title="Next event" description="Your next scheduled event." className="overflow-hidden">
      <div className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.025] p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(220px,0.8fr)]">
        <div className="flex min-w-0 flex-col justify-center">
          <div className="mb-3">
            <StatusBadge
              label={event.status.replace("_", " ")}
              tone={event.status === "draft" ? "yellow" : "blue"}
            />
          </div>
          <h2 className="text-xl font-bold leading-tight text-white [letter-spacing:0!important] [text-transform:none!important] sm:text-2xl">
            {event.title}
          </h2>
          <div className="mt-4 space-y-2.5 text-sm text-zinc-300">
            <p className="flex items-center gap-2.5">
              <CalendarDays className="h-4 w-4 shrink-0 text-primary" />
              <span>{dateLabel}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span className="truncate">{event.venue || "Location not set"}</span>
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              href={`/${locale}/dashboard/creative/events/${event.id}`}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white transition hover:bg-primary/90"
            >
              Manage event
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/${locale}/dashboard/creative/events`}
              className="text-sm font-semibold text-zinc-300 transition hover:text-white"
            >
              All events
            </Link>
          </div>
        </div>
        <div className="relative min-h-48 overflow-hidden rounded-2xl bg-gradient-to-br from-primary/30 via-[#1a1622] to-[#09090f]">
          <div className="absolute inset-0">
            {event.coverImage ? (
              <img
                src={event.coverImage}
                alt={event.title}
                className="absolute inset-0 h-full w-full object-cover"
                onError={(error) => {
                  error.currentTarget.style.display = "none";
                  const fallback = error.currentTarget.parentElement?.querySelector('.image-fallback') as HTMLElement;
                  if (fallback) fallback.style.display = "block";
                }}
              />
            ) : null}
            <div 
              className="image-fallback absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent"
              style={{ display: event.coverImage ? "none" : "block" }}
            />
            <p className="absolute bottom-4 left-4 text-xs font-bold uppercase tracking-[0.16em] text-white/75">
              Event artwork
            </p>
          </div>
        </div>
      </div>
    </DataCard>
  );
}
