"use client";

import { useMemo, useState } from "react";
import { mockAudienceTickets } from "@/lib/dashboard/mock-tickets";
import MyTicketsHeader from "./MyTicketsHeader";
import TicketFilters from "./TicketFilters";
import TicketList from "./TicketList";
import TicketSummaryCards from "./TicketSummaryCards";
import { matchesTicketTab, ticketSortPriority, type TicketTab } from "./ticket-utils";

export default function MyTicketsPageClient() {
  const [activeTab, setActiveTab] = useState<TicketTab>("all");
  const [search, setSearch] = useState("");

  const visibleTickets = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return mockAudienceTickets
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
  }, [activeTab, search]);

  return (
    <section className="space-y-5">
      <MyTicketsHeader />
      <TicketSummaryCards tickets={mockAudienceTickets} />
      <TicketFilters
        tickets={mockAudienceTickets}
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
    </section>
  );
}
