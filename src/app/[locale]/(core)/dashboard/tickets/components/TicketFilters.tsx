"use client";

import { FilterTabs, SearchInput } from "@/components/dashboard";
import type { AudienceTicket } from "@/lib/dashboard/mock-tickets";
import { matchesTicketTab, type TicketTab } from "./ticket-utils";

type TicketFiltersProps = {
  tickets: AudienceTicket[];
  activeTab: TicketTab;
  search: string;
  onTabChange: (tab: TicketTab) => void;
  onSearchChange: (search: string) => void;
};

const tabLabels: Array<{ label: string; value: TicketTab }> = [
  { label: "All", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Live Access", value: "live" },
  { label: "Active", value: "active" },
  { label: "Completed", value: "completed" },
  { label: "Refunded", value: "refunded" },
  { label: "Failed", value: "failed" },
];

export default function TicketFilters({
  tickets,
  activeTab,
  search,
  onTabChange,
  onSearchChange,
}: TicketFiltersProps) {
  const tabs = tabLabels.map((tab) => ({
    ...tab,
    count: tickets.filter((ticket) => matchesTicketTab(ticket, tab.value)).length,
  }));

  return (
    <div className="space-y-4">
      <FilterTabs tabs={tabs} activeValue={activeTab} onChange={(value) => onTabChange(value as TicketTab)} />
      <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-4 shadow-2xl shadow-black/15">
        <SearchInput
          label="Search stream access"
          placeholder="Event title or organizer"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
    </div>
  );
}
