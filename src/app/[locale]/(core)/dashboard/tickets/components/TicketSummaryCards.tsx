import { CalendarClock, CheckCircle2, Clock, Receipt, Radio } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import { formatAudienceCurrency, type AudienceTicket } from "@/lib/dashboard/mock-tickets";

export default function TicketSummaryCards({ tickets }: { tickets: AudienceTicket[] }) {
  const paidTickets = tickets.filter((ticket) => ticket.paymentStatus === "paid");
  const upcoming = tickets.filter((ticket) => ticket.ticketStatus === "upcoming").length;
  const liveAccess = tickets.filter((ticket) => ticket.ticketStatus === "live_available").length;
  const completed = tickets.filter((ticket) => ticket.ticketStatus === "completed").length;
  const totalSpent = paidTickets.reduce((sum, ticket) => sum + ticket.amountPaid, 0);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <MetricCard label="Total Stream Access" value={tickets.length.toLocaleString()} icon={Radio} />
      <MetricCard label="Upcoming Streams" value={upcoming.toLocaleString()} icon={CalendarClock} />
      <MetricCard label="Live Access" value={liveAccess.toLocaleString()} icon={Clock} />
      <MetricCard label="Completed Streams" value={completed.toLocaleString()} icon={CheckCircle2} />
      <MetricCard label="Total Spent" value={formatAudienceCurrency(totalSpent)} icon={Receipt} />
    </div>
  );
}
