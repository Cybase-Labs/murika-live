'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { CalendarClock, ExternalLink } from 'lucide-react';
import { DataCard, EmptyState, StatusBadge } from '@/components/dashboard';
import type { AudienceTicket } from '@/lib/dashboard/audience-types';
import { formatStreamDate, streamStatusLabel, streamStatusTone } from './audience-home-utils';

export default function AudienceHeroCard({
  streamAccess,
}: {
  streamAccess: AudienceTicket | null;
}) {
  const locale = useLocale();

  if (!streamAccess) {
    return (
      <EmptyState
        title="No livestream access yet"
        description="Explore live events and buy stream access to see your next broadcast here."
        className="min-h-[470px]"
        action={
          <Link
            href={`/${locale}/browse`}
            className="inline-flex items-center justify-center rounded-lg px-2 py-2 text-sm font-semibold text-text transition hover:text-primary"
          >
            Browse events
          </Link>
        }
      />
    );
  }

  return (
    <DataCard
      title="Next livestream"
      description="Your most important upcoming or active stream access."
      className="h-full"
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap gap-2">
            <StatusBadge
              label={streamStatusLabel(streamAccess.ticketStatus)}
              tone={streamStatusTone(streamAccess.ticketStatus)}
            />
          </div>

          <h2 className="mt-4 text-2xl font-semibold leading-tight text-text sm:text-3xl">
            {streamAccess.eventTitle}
          </h2>

          {streamAccess.organizerName && (
            <p className="mt-2 text-sm text-text-muted">{streamAccess.organizerName}</p>
          )}

          <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-text-secondary">
            <CalendarClock className="h-4 w-4 text-primary" />
            {formatStreamDate(streamAccess.eventDate, streamAccess.eventTime)}
          </p>

          <div className="mt-auto flex flex-col gap-3 pt-6 sm:flex-row">
            {streamAccess.eventId && (
              <Link
                href={`/${locale}/browse/events/${streamAccess.eventId}`}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] transition hover:bg-primary/90"
              >
                <ExternalLink className="h-4 w-4" />
                Open event page
              </Link>
            )}
          </div>
        </div>

        <div className="relative min-h-[220px] overflow-hidden rounded-[20px] border border-border bg-background-elevated">
          {streamAccess.coverImage ? (
            <img
              src={streamAccess.coverImage}
              alt={streamAccess.eventTitle}
              className="absolute inset-0 h-full w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                const fallback = event.currentTarget.parentElement?.querySelector('.image-fallback') as HTMLElement;
                if (fallback) fallback.style.display = "block";
              }}
            />
          ) : null}

          <div
            className="image-fallback absolute inset-0 bg-[radial-gradient(circle_at_25%_30%,rgba(247,24,73,0.35),transparent_40%),linear-gradient(135deg,#24212c,#101017)]"
            style={{ display: streamAccess.coverImage ? "none" : "block" }}
          />
        </div>
      </div>
    </DataCard>
  );
}
