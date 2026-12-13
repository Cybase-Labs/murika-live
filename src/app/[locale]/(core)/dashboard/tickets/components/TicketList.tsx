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
            <button type="button" onClick={onClearFilters} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle">
              Clear filters
            </button>
          ) : (
            <Link href={`/${locale}/browse`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90">
              Explore events
            </Link>
          )
        }
      />
    );
  }

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {tickets.map((ticket) => (
        <TicketCard key={ticket.id} ticket={ticket} />
      ))}
    </div>
  );
}
