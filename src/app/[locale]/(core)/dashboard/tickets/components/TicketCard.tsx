import { CalendarClock, CreditCard, Receipt, UserRound } from "lucide-react";
import { StatusBadge } from "@/components/dashboard";
import {
  formatAudienceCurrency,
  type AudienceTicket,
} from "@/lib/dashboard/mock-tickets";
import TicketActions from "./TicketActions";
import {
  formatTicketDate,
  paymentStatusLabel,
  paymentTone,
  statusTone,
  ticketStatusLabel,
} from "./ticket-utils";

export default function TicketCard({ ticket }: { ticket: AudienceTicket }) {
  const hasReceipt = Boolean(ticket.receiptUrl);

  return (
    <article className="overflow-hidden rounded-[28px] border border-white/10 bg-white/[0.045] shadow-2xl shadow-black/15">
      <div className="grid gap-0 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="relative min-h-[220px] bg-zinc-900">
          <img
            src={ticket.coverImage}
            alt=""
            className="h-full min-h-[220px] w-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <StatusBadge label="Livestream" tone="blue" />
            <StatusBadge label={ticketStatusLabel(ticket.ticketStatus)} tone={statusTone(ticket.ticketStatus)} />
          </div>
        </div>

        <div className="p-5 md:p-6">
          <div className="grid gap-5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={paymentStatusLabel(ticket.paymentStatus)} tone={paymentTone(ticket.paymentStatus)} />
                <StatusBadge label="Stream access" tone="purple" />
                {hasReceipt && <StatusBadge label="Receipt available" tone="gray" />}
              </div>

              <h2 className="mt-4 text-2xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                {ticket.eventTitle}
              </h2>
              <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
                <UserRound className="h-4 w-4 text-primary" />
                {ticket.organizerName}
              </p>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                <Info icon={CalendarClock} label="Date and time" value={formatTicketDate(ticket.eventDate, ticket.eventTime)} />
                <Info icon={Receipt} label="Access type" value="Livestream access" />
                <Info icon={CreditCard} label="Amount paid" value={formatAudienceCurrency(ticket.amountPaid, ticket.currency)} />
                <Info icon={CreditCard} label="Payment method" value={ticket.paymentMethod} />
              </div>

              <div className="mt-5">
                <TicketActions ticket={ticket} />
              </div>
            </div>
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
    <div className="rounded-2xl bg-white/[0.035] p-4">
      <p className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
        <Icon className="h-4 w-4 text-primary" />
        {label}
      </p>
      <p className="mt-2 text-sm font-bold text-white">{value}</p>
    </div>
  );
}
