"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/dashboard";
import { getAudienceTickets } from "@/services/audience-dashboard";
import MyTicketsHeader from "./MyTicketsHeader";
import TicketFilters from "./TicketFilters";
import TicketList from "./TicketList";
import TicketSummaryCards from "./TicketSummaryCards";
import { matchesTicketTab, ticketSortPriority, type TicketTab } from "./ticket-utils";

export default function MyTicketsPageClient() {
  const [activeTab, setActiveTab] = useState<TicketTab>("all");
  const [search, setSearch] = useState("");
  const { data: tickets = [], isPending, error, refetch } = useQuery({
    queryKey: ["audience-tickets"],
    queryFn: getAudienceTickets,
  });

  const visibleTickets = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return tickets
      .filter((ticket) => {
        const matchesSearch =
          !normalizedSearch ||
          [ticket.eventTitle, ticket.organizerName]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch);

        return matchesSearch && matchesTicketTab(ticket, activeTab);
      })
      .sort((a, b) => {
        const priority = ticketSortPriority(a) - ticketSortPriority(b);
        if (priority !== 0) return priority;

        return new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime();
      });
  }, [activeTab, search, tickets]);

  return (
    <section className="space-y-5">
      <MyTicketsHeader />
      {isPending ? (
        <p role="status" className="text-sm text-zinc-400">Loading your stream access…</p>
      ) : error ? (
        <EmptyState
          title="Could not load stream access"
          description="Your access could not be retrieved from Murika. Please try again."
          action={
            <button type="button" onClick={() => refetch()} className="rounded-xl bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]">
              Try again
            </button>
          }
        />
      ) : (
        <>
          <TicketSummaryCards tickets={tickets} />
          <TicketFilters
            tickets={tickets}
            activeTab={activeTab}
            search={search}
            onTabChange={setActiveTab}
            onSearchChange={setSearch}
          />
          <TicketList
            tickets={visibleTickets}
            hasFilters={activeTab !== "all" || Boolean(search.trim())}
            onClearFilters={() => {
              setActiveTab("all");
              setSearch("");
            }}
          />
        </>
      )}
    </section>
  );
}
