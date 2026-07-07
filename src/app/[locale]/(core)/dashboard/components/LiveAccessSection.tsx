"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink } from "lucide-react";
import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import type { AudienceTicket } from "@/lib/dashboard/mock-audience-home";
import { streamStatusLabel, streamStatusTone } from "./audience-home-utils";

export default function LiveAccessSection({ streams }: { streams: AudienceTicket[] }) {
  const locale = useLocale();
  const activeStreams = streams.filter((stream) => stream.ticketStatus === "live_available" || stream.ticketStatus === "active");

  return (
    <DataCard title="Live Access" description="Active livestream access. Watch actions open the public event page.">
      {activeStreams.length === 0 ? (
        <EmptyState title="No active livestreams" description="When a livestream is live or active, it will appear here." />
      ) : (
        <div className="space-y-3">
          {activeStreams.map((stream) => (
            <div key={stream.id} className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 md:flex-row md:items-center md:justify-between">
              <div>
                <StatusBadge label={streamStatusLabel(stream.ticketStatus)} tone={streamStatusTone(stream.ticketStatus)} />
                <h3 className="mt-3 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                  {stream.eventTitle}
                </h3>
                <p className="mt-1 text-sm text-zinc-500">{stream.organizerName}</p>
              </div>
              <Link href={`/${locale}/events/${stream.eventSlug}`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
                <ExternalLink className="h-4 w-4" />Open Event Page
              </Link>
            </div>
          ))}
        </div>
      )}
    </DataCard>
  );
}
