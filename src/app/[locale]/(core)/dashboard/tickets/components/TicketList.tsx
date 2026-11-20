import { EmptyState } from "@/components/dashboard";
import type { AudienceTicket } from "@/lib/dashboard/mock-tickets";
import Link from "next/link";
import { useLocale } from "next-intl";
import TicketCard from "./TicketCard";

export default function TicketList({
  tickets,
  hasFilters,
  onClearFilters,
}: {
  tickets: AudienceTicket[];
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const locale = useLocale();

  if (tickets.length === 0) {
    return (
      <EmptyState
        title={hasFilters ? "No matching access" : "No stream access yet"}
        description={
          hasFilters
            ? "Try another search or status to find your access."
            : "Your livestream access and receipts will appear here after you book an event."
        }
        action={
          hasFilters ? (
            <button type="button" onClick={onClearFilters} className="rounded-xl bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]">
              Clear filters
            </button>
          ) : (
            <Link href={`/${locale}/browse`} className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90">
              Explore events
            </Link>
          )
        }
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
