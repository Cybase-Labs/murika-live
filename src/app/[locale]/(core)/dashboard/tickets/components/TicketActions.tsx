"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { ExternalLink } from "lucide-react";
import type { AudienceTicket } from "@/lib/dashboard/audience-types";

export default function TicketActions({ ticket }: { ticket: AudienceTicket }) {
  const locale = useLocale();
  if (!ticket.eventId) return null;
  const publicEventHref = `/${locale}/browse/events/${ticket.eventId}`;

  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={publicEventHref}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-3.5 py-2.5 text-xs font-bold text-text transition hover:bg-border-subtle"
      >
        <ExternalLink className="h-4 w-4" />View event
      </Link>
    </div>
  );
}
