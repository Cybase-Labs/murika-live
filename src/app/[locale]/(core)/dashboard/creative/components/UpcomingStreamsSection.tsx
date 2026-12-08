"use client";

import Link from "next/link";
import { useLocale } from "next-intl";

import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";

import {
  DataCard,
  StatusBadge,
} from "@/components/dashboard";

import type { DashboardEvent } from "@/lib/dashboard/mock-events";

export default function UpcomingStreamsSection({
  events,
}: {
  events: DashboardEvent[];
}) {
  const locale = useLocale();

  if (events.length === 0) return null;

  return (
    <DataCard
      title="More events"
      description="Your other scheduled events and drafts."
      action={
        <Link
          href={`/${locale}/dashboard/creative/events`}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:gap-3"
        >
          View all

          <ArrowUpRight className="h-4 w-4" />
        </Link>
      }
    >
      <ul className="space-y-3">
        {events.map((event) => (
          <li
            key={event.id}
            className="group flex flex-col gap-4 rounded-2xl border border-border bg-background-elevated/60 p-4 transition-colors duration-200 hover:bg-background-elevated sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white!">
                <CalendarDays className="h-5 w-5" />
              </span>

              <div className="min-w-0">
                <p className="truncate font-semibold text-text">
                  {event.title}
                </p>

                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-text-muted">
                  <span>
                    {event.date
                      ? new Date(
                          `${event.date}T${event.time || "00:00"}`
                        ).toLocaleString(locale, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })
                      : "Date not set"}
                  </span>

                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />

                    {event.venue || "Location not set"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <StatusBadge
                label={event.status.replace("_", " ")}
                tone={event.status === "draft" ? "yellow" : "blue"}
              />

              <Link
                href={`/${locale}/dashboard/creative/events`}
                className="text-sm font-semibold text-primary transition hover:text-primary/80"
              >
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </DataCard>
  );
}