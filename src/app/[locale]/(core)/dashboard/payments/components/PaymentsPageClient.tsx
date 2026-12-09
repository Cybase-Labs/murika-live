"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { DashboardSkeleton } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAudiencePayments } from "@/services/audience-dashboard";
import PaymentFilters from "./PaymentFilters";
import PaymentHistoryList from "./PaymentHistoryList";
import PaymentSpendingChart from "./PaymentSpendingChart";
import PaymentSummaryCards from "./PaymentSummaryCards";
import PaymentsHeader from "./PaymentsHeader";
import { matchesPaymentTab, type PaymentTab } from "./payment-utils";

export default function PaymentsPageClient() {
  const [activeTab, setActiveTab] = useState<PaymentTab>("all");
  const [search, setSearch] = useState("");
  const { data: payments = [], isPending, isFetching, error, refetch } = useQuery({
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
        <div className="space-y-5">
          <DashboardSkeleton variant="metrics" />
          <DashboardSkeleton variant="list" count={5} />
        </div>
      ) : error ? (
        <ApiErrorState
          error={error}
          resource="your payments"
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : (
        <>
          <PaymentSummaryCards payments={payments} />
          <PaymentSpendingChart payments={payments} />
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
