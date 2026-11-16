"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarDays } from "lucide-react";
import { DataCard, StatusBadge } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";

export default function UpcomingStreamsSection({ events }: { events: DashboardEvent[] }) {
  const locale = useLocale();

  if (events.length === 0) return null;

  return (
    <DataCard title="More events" description="Your other scheduled events and drafts.">
      <ul className="divide-y divide-white/[0.07]">
        {events.map((event) => (
          <li key={event.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="truncate font-semibold text-white">{event.title}</p>
              <p className="mt-1 flex items-center gap-2 text-xs text-zinc-400">
                <CalendarDays className="h-3.5 w-3.5" />
                {event.date
                  ? new Date(`${event.date}T${event.time}`).toLocaleString()
                  : "Date not set"}
                <span>·</span>
                {event.venue}
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <StatusBadge label={event.status.replace("_", " ")} tone={event.status === "draft" ? "yellow" : "blue"} />
              <Link href={`/${locale}/dashboard/creative/events`} className="text-sm font-bold text-primary hover:text-primary/80">
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </DataCard>
  );
}
