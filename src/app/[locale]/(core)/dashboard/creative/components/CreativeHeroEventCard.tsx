"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, KeyRound, Settings2 } from "lucide-react";
import { DataCard, EmptyState, ProgressBar, StatusBadge } from "@/components/dashboard";
import type { DashboardEvent } from "@/lib/dashboard/mock-events";
import { formatCreativeCurrency } from "@/lib/dashboard/mock-creative-overview";

type CreativeHeroEventCardProps = {
  event: DashboardEvent | null;
  onCredentials: (event: DashboardEvent) => void;
};

export default function CreativeHeroEventCard({ event, onCredentials }: CreativeHeroEventCardProps) {
  const locale = useLocale();

  if (!event) {
    return <EmptyState title="No livestreams yet" description="Create your first livestream to start selling stream access." />;
  }

  return (
    <DataCard title="Priority Livestream" description="The stream that needs your attention first.">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <StatusBadge label={event.status.replace("_", " ")} tone={event.status === "live_ready" ? "green" : "blue"} />
            <StatusBadge label={`RTMP ${event.stream.status.replace("_", " ")}`} tone={event.stream.status === "ready" ? "green" : "yellow"} />
          </div>
          <h2 className="mt-4 text-3xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {event.title}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            {new Date(`${event.date}T${event.time}`).toLocaleString()} · Livestream
          </p>
          <div className="mt-5">
            <ProgressBar label="Stream access sales" value={event.streamAccessSold} max={event.ticketGoal} />
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <Stat label="Stream access sold" value={event.streamAccessSold.toLocaleString()} />
            <Stat label="Revenue" value={formatCreativeCurrency(event.revenue)} />
            <Stat label="Goal" value={event.ticketGoal.toLocaleString()} />
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link href={`/${locale}/dashboard/creative/events/${event.id}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
              <Settings2 className="h-4 w-4" />Manage Stream
            </Link>
            <button type="button" onClick={() => onCredentials(event)} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
              <KeyRound className="h-4 w-4" />Stream Credentials
            </button>
            <Link href={`/${locale}/events/${event.slug}`} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
              <ExternalLink className="h-4 w-4" />Preview Public Page
            </Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.035]">
          <img src={event.coverImage} alt="" className="h-full min-h-[280px] w-full object-cover" />
        </div>
      </div>
    </DataCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.035] p-4">
      <p className="text-xs font-semibold text-zinc-500">{label}</p>
      <p className="mt-2 text-lg font-bold text-white">{value}</p>
    </div>
  );
}
