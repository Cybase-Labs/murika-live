"use client";

import { useMemo, useState } from "react";
import { mockAudiencePayments } from "@/lib/dashboard/mock-payments";
import PaymentFilters from "./PaymentFilters";
import PaymentHistoryList from "./PaymentHistoryList";
import PaymentSummaryCards from "./PaymentSummaryCards";
import PaymentsHeader from "./PaymentsHeader";
import { matchesPaymentTab, type PaymentTab } from "./payment-utils";

export default function PaymentsPageClient() {
  const [activeTab, setActiveTab] = useState<PaymentTab>("all");
  const [search, setSearch] = useState("");

  const visiblePayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return mockAudiencePayments
      .filter((payment) => {
        const matchesSearch =
          !normalizedSearch ||
          [
            payment.eventTitle,
            payment.organizerName,
            payment.transactionId,
            payment.receiptNumber,
            payment.paymentMethod,
          ]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch);

        return matchesSearch && matchesPaymentTab(payment, activeTab);
      })
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
  }, [activeTab, search]);

  return (
    <section className="space-y-5">
      <PaymentsHeader />
      <PaymentSummaryCards payments={mockAudiencePayments} />
      <PaymentFilters
        payments={mockAudiencePayments}
        activeTab={activeTab}
        search={search}
        onTabChange={setActiveTab}
        onSearchChange={setSearch}
      />
      <PaymentHistoryList
        payments={visiblePayments}
        hasFilters={activeTab !== "all" || Boolean(search.trim())}
        onClearFilters={() => {
          setActiveTab("all");
          setSearch("");
        }}
      />
    </section>
  );
}
