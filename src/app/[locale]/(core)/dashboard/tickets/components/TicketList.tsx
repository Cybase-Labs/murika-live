import { EmptyState } from "@/components/dashboard";
import type { AudienceTicket } from "@/lib/dashboard/mock-tickets";
import TicketCard from "./TicketCard";

export default function TicketList({ tickets }: { tickets: AudienceTicket[] }) {
  if (tickets.length === 0) {
    return (
      <EmptyState
        title="No stream access found"
        description="Try a different filter or explore events to buy livestream access."
      />
    );
  }

  return (
    <div className="space-y-4">
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} />
      ))}
    </div>
  );
}
