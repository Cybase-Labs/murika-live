'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { CalendarClock, ExternalLink, Radio } from 'lucide-react';
import { DataCard, EmptyState, StatusBadge } from '@/components/dashboard';
import type { AudienceTicket } from '@/lib/dashboard/mock-audience-home';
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
      />
    );
  }

  return (
    <DataCard
      title="Next Livestream"
      description="Your most important upcoming or active stream access."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <StatusBadge label="Livestream" tone="blue" />
            <StatusBadge
              label={streamStatusLabel(streamAccess.ticketStatus)}
              tone={streamStatusTone(streamAccess.ticketStatus)}
            />
          </div>
          <h2 className="mt-4 text-3xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {streamAccess.eventTitle}
          </h2>
          <p className="mt-2 text-sm text-zinc-400">{streamAccess.organizerName}</p>
          <p className="mt-5 flex items-center gap-2 text-sm font-semibold text-zinc-300">
            <CalendarClock className="h-4 w-4 text-primary" />
            {formatStreamDate(streamAccess.eventDate, streamAccess.eventTime)}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/${locale}/events/${streamAccess.eventSlug}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
            >
              <ExternalLink className="h-4 w-4" />
              Open Event Page
            </Link>
          </div>
        </div>
        <div className="overflow-hidden rounded-[24px] border border-white/10 bg-white/[0.035]">
          <img
            src={streamAccess.coverImage}
            alt=""
            className="h-full min-h-[260px] w-full object-cover"
          />
        </div>
      </div>
    </DataCard>
  );
}
