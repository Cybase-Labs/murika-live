"use client";

import { FilterTabs, SearchInput } from "@/components/dashboard";
import type { AudiencePayment } from "@/lib/dashboard/mock-payments";
import { matchesPaymentTab, type PaymentTab } from "./payment-utils";

type PaymentFiltersProps = {
  payments: AudiencePayment[];
  activeTab: PaymentTab;
  search: string;
  onTabChange: (tab: PaymentTab) => void;
  onSearchChange: (search: string) => void;
};

const tabLabels: Array<{ label: string; value: PaymentTab }> = [
  { label: "All", value: "all" },
  { label: "Stream Access", value: "stream" },
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Refunds", value: "refund" },
  { label: "Failed Payments", value: "failed" },
];

export default function PaymentFilters({
  payments,
  activeTab,
  search,
  onTabChange,
  onSearchChange,
}: PaymentFiltersProps) {
  const tabs = tabLabels.map((tab) => ({
    ...tab,
    count: payments.filter((payment) => matchesPaymentTab(payment, tab.value)).length,
  }));

  return (
    <div className="space-y-4">
      <FilterTabs tabs={tabs} activeValue={activeTab} onChange={(value) => onTabChange(value as PaymentTab)} />
      <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-4 shadow-2xl shadow-black/15">
        <SearchInput
          label="Search payments"
          placeholder="Event, organizer, transaction ID, receipt number, payment method"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </div>
    </div>
  );
}
