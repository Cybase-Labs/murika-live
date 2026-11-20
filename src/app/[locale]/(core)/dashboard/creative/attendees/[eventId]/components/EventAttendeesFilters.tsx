"use client";

import { CollapsibleFilters, FilterTabs, SearchInput, SelectInput } from "@/components/dashboard";

export type AttendeeTab = "all" | "stream" | "watching" | "viewed" | "pending" | "refunded";

export type AttendeeFilters = {
  search: string;
  paymentStatus: string;
  watchStatus: string;
  sort: string;
};

type EventAttendeesFiltersProps = {
  activeTab: AttendeeTab;
  onTabChange: (tab: AttendeeTab) => void;
  filters: AttendeeFilters;
  onFiltersChange: (filters: AttendeeFilters) => void;
};

const tabs = [
  { label: "All", value: "all" },
  { label: "Stream Access", value: "stream" },
  { label: "Watching", value: "watching" },
  { label: "Viewed", value: "viewed" },
  { label: "Pending", value: "pending" },
  { label: "Refunded", value: "refunded" },
];

export default function EventAttendeesFilters({
  activeTab,
  onTabChange,
  filters,
  onFiltersChange,
}: EventAttendeesFiltersProps) {
  const patch = (patchFilters: Partial<AttendeeFilters>) =>
    onFiltersChange({ ...filters, ...patchFilters });

  const activeCount =
    Number(Boolean(filters.search.trim())) +
    Number(filters.paymentStatus !== "all") +
    Number(filters.watchStatus !== "all") +
    Number(filters.sort !== "newest") +
    Number(activeTab !== "all");

  return (
    <CollapsibleFilters activeCount={activeCount}>
      <FilterTabs
        tabs={tabs}
        activeValue={activeTab}
        onChange={value => onTabChange(value as AttendeeTab)}
      />
      <div>
        <div className="grid gap-4 lg:grid-cols-3">
          <SearchInput
            label="Search viewers"
            placeholder="Name, phone, email, access ID, transaction ID"
            value={filters.search}
            onChange={event => patch({ search: event.target.value })}
            className="lg:col-span-3"
          />
          <SelectInput
            label="Payment status"
            value={filters.paymentStatus}
            onChange={event => patch({ paymentStatus: event.target.value })}
            options={[
              { label: "All", value: "all" },
              { label: "Paid", value: "paid" },
              { label: "Pending", value: "pending" },
              { label: "Failed", value: "failed" },
              { label: "Refunded", value: "refunded" },
            ]}
          />
          <SelectInput
            label="Watch status"
            value={filters.watchStatus}
            onChange={event => patch({ watchStatus: event.target.value })}
            options={[
              { label: "All", value: "all" },
              { label: "Not Started", value: "not_started" },
              { label: "Watching", value: "watching" },
              { label: "Viewed", value: "viewed" },
            ]}
          />
          <SelectInput
            label="Sort"
            value={filters.sort}
            onChange={event => patch({ sort: event.target.value })}
            options={[
              { label: "Newest", value: "newest" },
              { label: "Name A-Z", value: "name_az" },
              { label: "Paid First", value: "paid_first" },
              { label: "Watching First", value: "watching_first" },
            ]}
          />
        </div>
      </div>
    </CollapsibleFilters>
  );
}
