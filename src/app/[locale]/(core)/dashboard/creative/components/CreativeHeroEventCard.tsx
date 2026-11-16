"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { CalendarDays } from "lucide-react";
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

  return (
    <DataCard title="Next event" description="Your next scheduled event.">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="mb-2">
            <StatusBadge label={event.status.replace("_", " ")} tone={event.status === "draft" ? "yellow" : "blue"} />
          </div>
          <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {event.title}
          </h2>
          <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
            <CalendarDays className="h-4 w-4 text-primary" />
            {event.date
              ? new Date(`${event.date}T${event.time}`).toLocaleString()
              : "Date not set"}
            <span>·</span>
            {event.venue}
          </p>
        </div>
        <Link
          href={`/${locale}/dashboard/creative/events`}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-white/[0.09]"
        >
          View events
        </Link>
      </div>
    </DataCard>
  );
}
