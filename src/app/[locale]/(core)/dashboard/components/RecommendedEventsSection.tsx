"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, Heart } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import { formatStreamDate } from "./audience-home-utils";

export type RecommendedEventCard = { id: string; title: string; organizerName: string; coverImage: string; category: string; eventDate: string; priceLabel: string; publicUrl: string; organiserUserId?: string };

export default function RecommendedEventsSection({ events, onFollow }: { events: RecommendedEventCard[]; onFollow?: (creatorId: string) => void }) {
  const locale = useLocale();

  return (
    <DataCard title="Recommended Events" description="Upcoming public events you may want to attend or stream.">
      <div className="grid gap-4 xl:grid-cols-3">
        {events.map((event) => (
          <article key={event.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035]">
            <img src={event.coverImage} alt="" className="h-40 w-full object-cover" />
            <div className="p-4">
              <div className="flex flex-wrap gap-2">
                <StatusBadge label={event.category} tone="purple" />
                <StatusBadge label={event.priceLabel} tone="gray" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                {event.title}
              </h3>
              <p className="mt-1 text-sm text-zinc-500">{event.organizerName}</p>
              <p className="mt-3 text-sm font-semibold text-zinc-300">{formatStreamDate(event.eventDate)}</p>
              <div className="mt-4 flex gap-2">
              <Link href={`/${locale}${event.publicUrl}`} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
                <ExternalLink className="h-4 w-4" />View Event
              </Link>
              {onFollow && event.organiserUserId && <ActionButton type="button" variant="secondary" aria-label={`Follow ${event.organizerName}`} onClick={() => onFollow(event.organiserUserId!)}><Heart className="h-4 w-4" /></ActionButton>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </DataCard>
  );
}
