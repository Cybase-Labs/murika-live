"use client";

import Link from "next/link";
import { useLocale } from "next-intl";

import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Sparkles,
} from "lucide-react";

import {
  DataCard,
  EmptyState,
  StatusBadge,
} from "@/components/dashboard";

import type { DashboardEvent } from "@/lib/dashboard/mock-events";

type CreativeHeroEventCardProps = {
  event: DashboardEvent | null;
  onGoLive: (event: DashboardEvent) => void;
};

export default function CreativeHeroEventCard({
  event,
  onGoLive,
}: CreativeHeroEventCardProps) {
  const locale = useLocale();

  if (!event) {
    return (
      <EmptyState
        title="No events yet"
        description="Create your first event to see it here."
      />
    );
  }

  const date = event.date
    ? new Date(`${event.date}T${event.time || "00:00"}`)
    : null;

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
    <DataCard
      title="Next event"
      description="Your next scheduled event."
      className="overflow-hidden"
    >
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Event information */}
        <div className="flex min-w-0 flex-col justify-center py-1">
          <div className="mb-4">
            <StatusBadge
              label={event.status.replace("_", " ")}
              tone={event.status === "draft" ? "yellow" : "blue"}
            />
          </div>

          <h2 className="text-2xl font-semibold leading-tight text-text sm:text-3xl">
            {event.title}
          </h2>

          <div className="mt-5 space-y-4">
            <p className="flex items-center gap-3 text-sm text-text-secondary">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <CalendarDays className="h-4 w-4" />
              </span>

              <span>{dateLabel}</span>
            </p>

            <p className="flex items-center gap-3 text-sm text-text-secondary">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <MapPin className="h-4 w-4" />
              </span>

              <span className="truncate">
                {event.venue || "Location not set"}
              </span>
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            {event.isLivestream ? (
              <button
                type="button"
                onClick={() => onGoLive(event)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] transition hover:bg-primary/90"
              >
                Go Live
                <ArrowUpRight className="h-4 w-4" />
              </button>
            ) : (
              <Link
                href={`/${locale}/dashboard/creative/events/${event.id}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] transition hover:bg-primary/90"
              >
                Manage event
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}

            <Link
              href={`/${locale}/dashboard/creative/events`}
              className="text-sm font-semibold text-text-secondary transition hover:text-primary"
            >
              All events
            </Link>
          </div>
        </div>

        {/* Event artwork */}
        <div className="relative min-h-[230px] overflow-hidden rounded-[20px] bg-gradient-to-br from-primary/20 via-[#1a1622] to-[#09090f]">
          {event.coverImage ? (
            <img
              src={event.coverImage}
              alt={event.title}
              className="absolute inset-0 h-full w-full object-cover"
              onError={(error) => {
                error.currentTarget.style.display = "none";

                const fallback =
                  error.currentTarget.parentElement?.querySelector(
                    ".image-fallback"
                  ) as HTMLElement | null;

                if (fallback) {
                  fallback.style.display = "block";
                }
              }}
            />
          ) : null}

          <div
            className="image-fallback absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"
            style={{
              display: event.coverImage ? "none" : "block",
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10" />

          <div className="absolute bottom-5 left-5 flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-white backdrop-blur-md">
              <Sparkles className="h-4 w-4" />
            </span>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-white/70">
                Event artwork
              </p>

              <p className="mt-0.5 text-sm font-semibold text-white">
                {event.title}
              </p>
            </div>
          </div>
        </div>
      </div>
    </DataCard>
  );
}
