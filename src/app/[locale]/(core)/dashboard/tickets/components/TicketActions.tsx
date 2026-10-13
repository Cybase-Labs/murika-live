"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Download, ExternalLink } from "lucide-react";
import type { AudienceTicket } from "@/lib/dashboard/mock-tickets";

export default function TicketActions({ ticket }: { ticket: AudienceTicket }) {
  const locale = useLocale();
  const publicEventHref = `/${locale}/events/${ticket.eventSlug}`;
  const hasReceipt = Boolean(ticket.receiptUrl);

  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={publicEventHref}
        className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
      >
        <ExternalLink className="h-4 w-4" />Open Public Event Page
      </Link>
      {hasReceipt && (
        <Link
          href={ticket.receiptUrl}
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]"
        >
          <Download className="h-4 w-4" />Download Receipt
        </Link>
      )}
    </div>
  );
}
