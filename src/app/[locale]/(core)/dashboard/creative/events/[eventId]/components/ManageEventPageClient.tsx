'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';
import { Copy, Eye, Pencil, Ban, X } from 'lucide-react';
import { ActionButton, PageHeader, StatusBadge } from '@/components/dashboard';
import { formatManagedEventStatus, getManagedEvent } from '@/lib/dashboard/mock-managed-events';
import { formatDateTime, statusTone } from './manage-event-utils';
import ActivityLogSection from './ActivityLogSection';
import EventControlCenter from './EventControlCenter';
import EventMetrics from './EventMetrics';
import PayoutSummarySection from './PayoutSummarySection';
import StreamCredentialsCard from './StreamCredentialsCard';
import { useState } from 'react';

type ManageEventPageClientProps = {
  eventId: string;
};

export default function ManageEventPageClient({ eventId }: ManageEventPageClientProps) {
  const locale = useLocale();
  const event = getManagedEvent(eventId);
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const subtitle = `${formatDateTime(event.date, event.startTime)} - ${event.endTime} · Livestream · ${event.venue}`;

  return (
    <section>
      <PageHeader
        eyebrow="Creative livestream"
        title={event.title}
        description={subtitle}
        action={
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href={`/${locale}${event.publicUrl}`}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
            >
              <Eye className="h-4 w-4" />
              Preview Public Page
            </Link>
            <ActionButton type="button" variant="secondary">
              <Pencil className="h-4 w-4" />
              Edit Livestream
            </ActionButton>
            <ActionButton type="button" variant="secondary">
              <Copy className="h-4 w-4" />
              Duplicate
            </ActionButton>
            <ActionButton type="button" variant="secondary">
              <Ban className="h-4 w-4" />
              Cancel Livestream
            </ActionButton>
          </div>
        }
      />

      <div className="mb-5">
        <StatusBadge
          label={formatManagedEventStatus(event.status)}
          tone={statusTone(event.status)}
        />
      </div>

      <div className="space-y-5">
        <EventMetrics event={event} />
        <PayoutSummarySection event={event} />

        <div className="grid items-start gap-5 xl:grid-cols-2">
          <EventControlCenter event={event} onCredentials={() => setCredentialsOpen(true)} />
          <ActivityLogSection event={event} />
        </div>
      </div>

      {credentialsOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 px-4 py-6 backdrop-blur-sm">
          <button
            type="button"
            aria-label="Close stream credentials"
            className="absolute inset-0 cursor-default"
            onClick={() => setCredentialsOpen(false)}
          />
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto">
            <button
              type="button"
              onClick={() => setCredentialsOpen(false)}
              className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-2xl border border-white/10 bg-white/[0.08] text-white"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <StreamCredentialsCard event={event} />
          </div>
        </div>
      )}
    </section>
  );
}
