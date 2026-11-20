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
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Events
            </Link>
          </div>
        }
      />
      <p className="-mt-3 mb-4 text-sm text-zinc-500">
        <span className="font-medium text-zinc-300">{event.title}</span>
        <span className="mx-2 text-zinc-700">·</span>Livestream
        <span className="mx-2 text-zinc-700">·</span>
        {event.date}
      </p>
    </>
  );
}
