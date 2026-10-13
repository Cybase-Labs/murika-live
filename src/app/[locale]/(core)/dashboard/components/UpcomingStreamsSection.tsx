"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, Radio } from "lucide-react";
import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import type { AudienceTicket } from "@/lib/dashboard/mock-audience-home";
import { formatStreamDate, streamStatusLabel, streamStatusTone } from "./audience-home-utils";

export default function UpcomingStreamsSection({ streams }: { streams: AudienceTicket[] }) {
  const locale = useLocale();

  return (
    <DataCard title="Upcoming Stream Access" description="Livestreams you have access to.">
      {streams.length === 0 ? (
        <EmptyState title="No upcoming streams" description="Explore livestreams to add access to your dashboard." />
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          {streams.map((stream) => (
            <article key={stream.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
              <img src={stream.coverImage} alt="" className="h-40 w-full object-cover" />
              <div className="p-4">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label="Livestream" tone="blue" />
                  <StatusBadge label={streamStatusLabel(stream.ticketStatus)} tone={streamStatusTone(stream.ticketStatus)} />
                </div>
                <h3 className="mt-3 text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                  {stream.eventTitle}
                </h3>
                <p className="mt-1 text-sm text-zinc-500">{stream.organizerName}</p>
                <p className="mt-3 text-sm font-semibold text-zinc-300">{formatStreamDate(stream.eventDate, stream.eventTime)}</p>
                <div className="mt-4 flex flex-col gap-2">
                  <Link href={`/${locale}/events/${stream.eventSlug}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
                    <ExternalLink className="h-4 w-4" />Open Event Page
                  </Link>
                  <Link href={`/${locale}/dashboard/tickets`} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
                    <Radio className="h-4 w-4" />View Stream Access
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
