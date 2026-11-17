"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/dashboard";
import { getAudiencePayments } from "@/services/audience-dashboard";
import PaymentFilters from "./PaymentFilters";
import PaymentHistoryList from "./PaymentHistoryList";
import PaymentSummaryCards from "./PaymentSummaryCards";
import PaymentsHeader from "./PaymentsHeader";
import { matchesPaymentTab, type PaymentTab } from "./payment-utils";

export default function PaymentsPageClient() {
  const [activeTab, setActiveTab] = useState<PaymentTab>("all");
  const [search, setSearch] = useState("");
  const { data: payments = [], isPending, error, refetch } = useQuery({
    queryKey: ["audience-payments"],
    queryFn: getAudiencePayments,
  });

  const visiblePayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return payments
      .filter((payment) => {
        const matchesSearch =
          !normalizedSearch ||
          [
            payment.eventTitle,
            payment.organizerName,
            payment.transactionId,
            payment.receiptNumber,
            payment.paymentMethod,
            payment.paymentType,
          ]
            .join(" ")
            .toLowerCase()
            .includes(normalizedSearch);

        return matchesSearch && matchesPaymentTab(payment, activeTab);
      })
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime());
  }, [activeTab, search, payments]);

  return (
    <section className="space-y-5">
      <PaymentsHeader />
      {isPending ? (
        <p role="status" className="text-sm text-zinc-400">Loading your payments…</p>
      ) : error ? (
        <EmptyState
          title="Could not load payments"
          description="Your payment history could not be retrieved from Murika. Please try again."
          action={
            <button type="button" onClick={() => refetch()} className="rounded-xl bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/[0.12]">
              Try again
            </button>
          }
        />
      ) : (
        <>
          <PaymentSummaryCards payments={payments} />
          <PaymentFilters
            payments={payments}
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
        </>
      )}
    </section>
  );
}
