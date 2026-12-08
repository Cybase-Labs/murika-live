"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAudienceTickets } from "@/services/audience-dashboard";
import MyTicketsHeader from "./MyTicketsHeader";
import TicketFilters from "./TicketFilters";
import TicketList from "./TicketList";
import TicketSummaryCards from "./TicketSummaryCards";
import { matchesTicketTab, ticketSortPriority, type TicketTab } from "./ticket-utils";

export default function MyTicketsPageClient() {
  const [activeTab, setActiveTab] = useState<TicketTab>("all");
  const [search, setSearch] = useState("");
  const { data: tickets = [], isPending, isFetching, error, refetch } = useQuery({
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
        <div className="space-y-5">
          <DashboardSkeleton variant="metrics" />
          <DashboardSkeleton variant="list" count={5} />
        </div>
      ) : error ? (
        <ApiErrorState
          error={error}
          resource="your stream access"
          onRetry={() => void refetch()}
          retrying={isFetching}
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
