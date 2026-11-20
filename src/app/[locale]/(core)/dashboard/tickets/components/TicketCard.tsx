"use client";

import { useState } from "react";
import { CalendarClock, UserRound } from "lucide-react";
import { StatusBadge } from "@/components/dashboard";
import { formatAudienceCurrency, type AudienceTicket } from "@/lib/dashboard/audience-types";
import TicketActions from "./TicketActions";
import {
  formatTicketDate,
  paymentStatusLabel,
  paymentTone,
  statusTone,
  ticketStatusLabel,
} from "./ticket-utils";

export default function TicketCard({ ticket }: { ticket: AudienceTicket }) {
  const [coverUnavailable, setCoverUnavailable] = useState(false);
  const paymentNeedsAttention = ticket.paymentStatus !== "paid";
  const statusLabel = paymentNeedsAttention
    ? paymentStatusLabel(ticket.paymentStatus)
    : ticketStatusLabel(ticket.ticketStatus);
  const statusColor = paymentNeedsAttention
    ? paymentTone(ticket.paymentStatus)
    : statusTone(ticket.ticketStatus);

  return (
    <article className="overflow-hidden rounded-3xl border border-white/10 bg-white/[0.045] shadow-xl shadow-black/15">
      <div className="grid gap-0 lg:grid-cols-[230px_minmax(0,1fr)]">
        <div className="relative min-h-[156px] bg-zinc-900 sm:min-h-[190px] lg:min-h-full">
          {!coverUnavailable && ticket.coverImage ? (
            <img
              src={ticket.coverImage}
              alt=""
              onError={() => setCoverUnavailable(true)}
              className="absolute inset-0 h-full w-full object-cover opacity-90"
            />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_30%,rgba(247,24,73,0.35),transparent_40%),linear-gradient(135deg,#24212c,#101017)]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute left-3 top-3">
            <StatusBadge label={statusLabel} tone={statusColor} />
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between p-4 md:p-5">
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important] md:text-2xl">
                  {ticket.eventTitle}
                </h2>
                {ticket.organizerName && (
                  <p className="mt-1.5 flex items-center gap-2 text-sm text-zinc-400">
                    <UserRound className="h-4 w-4 shrink-0 text-primary" />
                    {ticket.organizerName}
                  </p>
                )}
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="text-lg font-bold text-white">
                  {formatAudienceCurrency(ticket.amountPaid, ticket.currency)}
                </p>
                <p className={`mt-1 text-xs font-semibold ${paymentNeedsAttention ? "text-zinc-400" : "text-emerald-300"}`}>
                  {paymentNeedsAttention ? ticket.paymentMethod : `Paid · ${ticket.paymentMethod}`}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-4">
              <Info
                icon={CalendarClock}
                label="Event date"
                value={formatTicketDate(ticket.eventDate, ticket.eventTime)}
              />
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4">
            <TicketActions ticket={ticket} />
          </div>
        </div>
      </div>
    </article>
  );
}

function Info({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof CalendarClock;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
        <p className="mt-1 text-sm font-medium text-zinc-200">{value}</p>
      </div>
    </div>
  );
}
