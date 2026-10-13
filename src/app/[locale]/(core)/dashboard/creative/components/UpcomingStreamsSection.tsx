"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, KeyRound, Settings2 } from "lucide-react";
import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";
import { formatCreativeCurrency } from "@/lib/dashboard/mock-creative-overview";

type UpcomingStreamsSectionProps = {
  events: DashboardEvent[];
  onCredentials: (event: DashboardEvent) => void;
};

export default function UpcomingStreamsSection({ events, onCredentials }: UpcomingStreamsSectionProps) {
  const locale = useLocale();
  const upcoming = events.filter((event) => event.status === "live_ready" || event.status === "upcoming" || event.status === "draft");

  return (
    <DataCard title="Upcoming Livestreams" description="Manage stream access sales, credentials, and previews.">
      {upcoming.length === 0 ? (
        <EmptyState title="No upcoming livestreams" description="Create a livestream to see it here." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {upcoming.map((event) => (
            <article key={event.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
              <img src={event.coverImage} alt="" className="h-40 w-full object-cover" />
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={event.status.replace("_", " ")} tone={event.status === "live_ready" ? "green" : "blue"} />
                  <StatusBadge label={`RTMP ${event.stream.status.replace("_", " ")}`} tone={event.stream.status === "ready" ? "green" : "yellow"} />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">{event.title}</h3>
                <p className="mt-1 text-sm text-zinc-500">{new Date(`${event.date}T${event.time}`).toLocaleString()}</p>
                <div className="mt-4 grid gap-2 text-sm">
                  <Info label="Stream access sold" value={event.streamAccessSold.toLocaleString()} />
                  <Info label="Revenue" value={formatCreativeCurrency(event.revenue)} />
                </div>
                <div className="mt-4 flex flex-col gap-2">
                  <Link href={`/${locale}/dashboard/creative/events/${event.id}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
                    <Settings2 className="h-4 w-4" />Manage
                  </Link>
                  <button type="button" onClick={() => onCredentials(event)} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
                    <KeyRound className="h-4 w-4" />Credentials
                  </button>
                  <Link href={`/${locale}/events/${event.slug}`} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
                    <ExternalLink className="h-4 w-4" />Preview
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DataCard>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.035] px-3 py-2">
      <span className="text-zinc-500">{label}</span>
      <span className="font-bold text-white">{value}</span>
    </div>
  );
}
