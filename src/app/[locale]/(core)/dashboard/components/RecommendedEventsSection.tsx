"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink, Heart } from "lucide-react";
import { ActionButton, DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import { formatStreamDate } from "./audience-home-utils";

export type RecommendedEventCard = { id: string; title: string; organizerName: string; coverImage: string; category: string; eventDate: string; priceLabel: string; publicUrl: string; organiserUserId?: string };

export default function RecommendedEventsSection({ events, onFollow }: { events: RecommendedEventCard[]; onFollow?: (creatorId: string) => void }) {
  const locale = useLocale();

  return (
    <DataCard title="Recommended events" description="Upcoming public events you may want to attend or stream.">
      {events.length === 0 ? (
        <EmptyState title="No recommendations yet" description="Events matching your interests will appear here." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <article key={event.id} className="dashboard-card dashboard-card-hover group flex flex-col overflow-hidden">
              <div className="overflow-hidden">
                <img src={event.coverImage} alt="" className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={event.category} tone="purple" />
                  <StatusBadge label={event.priceLabel} tone="gray" />
                </div>

                <h3 className="mt-3 line-clamp-2 text-lg font-semibold text-text">
                  {event.title}
                </h3>

                <p className="mt-1 truncate text-sm text-text-muted">{event.organizerName}</p>
                <p className="mt-3 text-sm font-semibold text-text-secondary">{formatStreamDate(event.eventDate)}</p>

                <div className="mt-auto flex gap-2 pt-4">
                  <Link
                    href={`/${locale}${event.publicUrl}`}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition hover:bg-primary/90"
                  >
                    <ExternalLink className="h-4 w-4" />
                    View event
                  </Link>

                  {onFollow && event.organiserUserId && (
                    <ActionButton
                      type="button"
                      variant="secondary"
                      aria-label={`Follow ${event.organizerName}`}
                      onClick={() => onFollow(event.organiserUserId!)}
                      className="!px-3"
                    >
                      <Heart className="h-4 w-4" />
                    </ActionButton>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DataCard>
  );
}
