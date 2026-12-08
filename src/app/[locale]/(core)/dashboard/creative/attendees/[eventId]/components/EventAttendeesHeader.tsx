"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Download, Mail, ArrowLeft } from "lucide-react";
import { ActionButton, PageHeader } from "@/components/dashboard";
import type { EventAttendeeSummary } from "@/lib/dashboard/mock-attendees";

export default function EventAttendeesHeader({
  event,
  onExport,
}: {
  event: EventAttendeeSummary;
  onExport: () => void;
}) {
  const locale = useLocale();

  return (
    <>
      <PageHeader
        eyebrow="Creative livestream"
        title="Stream Audience"
        description={`Manage stream viewers and access for ${event.title}`}
        action={
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <ActionButton type="button" onClick={onExport}>
              <Download className="h-4 w-4" />
              Export Audience CSV
            </ActionButton>
            <ActionButton
              type="button"
              variant="secondary"
              disabled
              title="Messaging viewers is not supported by the backend yet"
            >
              <Mail className="h-4 w-4" />
              Message Viewers
            </ActionButton>
            <Link
              href={`/${locale}/dashboard/creative/attendees`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          </div>
        }
      />
      <p className="-mt-3 mb-4 text-sm text-text-muted">
        <span className="font-medium text-text-secondary">{event.title}</span>
        <span className="mx-2 text-text-secondary">·</span>Livestream
        <span className="mx-2 text-text-secondary">·</span>
        {event.date}
      </p>
    </>
  );
}
