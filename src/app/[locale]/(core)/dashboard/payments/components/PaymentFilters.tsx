"use client";

import { CollapsibleFilters, SearchInput } from "@/components/dashboard";
import type { AudiencePayment } from "@/lib/dashboard/audience-types";
import { matchesPaymentTab, type PaymentTab } from "./payment-utils";

type PaymentFiltersProps = {
  payments: AudiencePayment[];
  activeTab: PaymentTab;
  search: string;
  onTabChange: (tab: PaymentTab) => void;
  onSearchChange: (search: string) => void;
};

const tabLabels: Array<{ label: string; value: PaymentTab }> = [
  { label: "All payments", value: "all" },
  { label: "Livestream access", value: "stream" },
  { label: "Gifts", value: "gift" },
  { label: "Video on demand", value: "vod" },
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Refunds", value: "refund" },
  { label: "Failed", value: "failed" },
];

export default function PaymentFilters({
  payments,
  activeTab,
  search,
  onTabChange,
  onSearchChange,
}: PaymentFiltersProps) {
  const selectedCount = payments.filter(payment => matchesPaymentTab(payment, activeTab)).length;

  return (
    <CollapsibleFilters activeCount={Number(Boolean(search.trim())) + Number(activeTab !== "all")}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <SearchInput
          className="min-w-0 flex-1"
          label="Search payments"
          placeholder="Event, organizer, transaction ID, receipt number"
          value={search}
          onChange={event => onSearchChange(event.target.value)}
        />
        <label className="block w-full sm:w-52">
          <span className="mb-2 block text-sm font-semibold text-zinc-300">Filter</span>
          <select
            value={activeTab}
            onChange={event => onTabChange(event.target.value as PaymentTab)}
            className="h-[46px] w-full rounded-2xl border border-white/10 bg-[#15151d] px-4 text-sm text-white outline-none transition focus:border-primary/60"
          >
            {tabLabels.map(tab => (
              <option key={tab.value} value={tab.value}>
                {tab.label}
              </option>
            ))}
          </select>
        </label>
        <p className="pb-3 text-xs text-zinc-500 sm:whitespace-nowrap">
          {selectedCount} {selectedCount === 1 ? "payment" : "payments"}
        </p>
      </div>
    </CollapsibleFilters>
  );
}
