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
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-white/[0.09]"
      >
        <ExternalLink className="h-4 w-4" />View event
      </Link>
    </div>
  );
}
