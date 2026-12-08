"use client";

import { CollapsibleFilters, SearchInput } from "@/components/dashboard";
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
  { label: "All access", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Live", value: "live" },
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
  const selectedCount = tickets.filter(ticket => matchesTicketTab(ticket, activeTab)).length;

  return (
    <CollapsibleFilters activeCount={Number(Boolean(search.trim())) + Number(activeTab !== "all")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <SearchInput
          className="w-full min-w-0 sm:max-w-xs"
          label="Search stream access"
          placeholder="Event title or organizer"
          value={search}
          onChange={event => onSearchChange(event.target.value)}
        />
        <label className="block w-full sm:w-44">
          <span className="mb-2 block text-sm font-semibold text-text-secondary">Status</span>
          <select
            value={activeTab}
            onChange={event => onTabChange(event.target.value as TicketTab)}
            className="h-[46px] w-full rounded-2xl border border-border bg-background-elevated px-4 text-sm text-text outline-none transition focus:border-primary/60"
          >
            {tabLabels.map(tab => (
              <option key={tab.value} value={tab.value}>
                {tab.label}
              </option>
            ))}
          </select>
        </label>
        <p className="pb-3 text-xs text-text-muted sm:ml-auto sm:whitespace-nowrap">
          {selectedCount} {selectedCount === 1 ? "event" : "events"}
        </p>
      </div>
    </CollapsibleFilters>
  );
}
