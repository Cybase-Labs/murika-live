"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { WalletCards } from "lucide-react";
import {
  ActionButton,
  DashboardSkeleton,
  EmptyState,
  PageHeader,
} from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getCreativePayoutDetails, getCreativePayouts } from "@/services/creative-dashboard";
import CreativeEarningsAnalytics from "../components/CreativeEarningsAnalytics";
import CreativeEarningsPayments from "../components/CreativeEarningsPayments";

const money = (amount: number, currency = "RWF") =>
  new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

export default function CreativePayoutsPage() {
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ["creative-payouts"],
    queryFn: () => getCreativePayouts({ page: 1, limit: 50 }),
  });
  const details = useQuery({
    queryKey: ["creative-payout-details", selectedPayoutId],
    queryFn: () => getCreativePayoutDetails(selectedPayoutId!),
    enabled: Boolean(selectedPayoutId),
  });

  return (
    <section className="space-y-6">
      <PageHeader
        eyebrow="Creative"
        title="My Earnings"
        description="Review your earnings, event performance, payout requests, and processing status."
      />

      <CreativeEarningsAnalytics />

      <CreativeEarningsPayments />

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-text">Payout requests</h2>
          <p className="mt-1 text-sm text-text-muted">Track payout amounts and processing status.</p>
        </div>

        {query.isPending ? (
          <DashboardSkeleton variant="list" count={5} />
        ) : query.error ? (
          <ApiErrorState
            error={query.error}
            resource="your payouts"
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        ) : !query.data?.data.length ? (
          <EmptyState
            title="No payout requests yet"
            description="Payout requests for eligible livestreams will appear here."
            icon={WalletCards}
          />
        ) : (
          <div className="space-y-3">
            {query.data.data.map((payout) => {
              const isSelected = selectedPayoutId === payout.id;
              const fullPayout = isSelected ? details.data : payout;

              return (
                <article
                  key={payout.id}
                  className="rounded-[24px] bg-background-card p-5 shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-text-secondary">
                        {payout.status.replaceAll("_", " ")}
                      </p>
                      <h3 className="mt-1 text-lg font-semibold text-text">
                        {payout.event?.title || "Livestream payout"}
                      </h3>
                      <p className="mt-1 text-sm text-text-secondary">
                        Requested {payout.requestedAt
                          ? new Date(payout.requestedAt).toLocaleDateString()
                          : "date unavailable"}
                      </p>
                    </div>
                    <p className="text-lg font-semibold text-text">
                      {money(payout.requestedAmount, payout.currency)}
                    </p>
                  </div>

                  <div className="mt-4 grid gap-3 rounded-2xl border border-border bg-background-elevated px-4 py-3 text-sm sm:grid-cols-3">
                    <p className="text-text-secondary">
                      Paid <span className="ml-1 font-semibold text-text">
                        {money(payout.paidAmount, payout.currency)}
                      </span>
                    </p>
                    <p className="text-text-secondary">
                      Remaining <span className="ml-1 font-semibold text-text">
                        {money(payout.remainingAmount, payout.currency)}
                      </span>
                    </p>
                    <p className="text-text-secondary">
                      Reference <span className="ml-1 font-semibold text-text">
                        {payout.transactionReference || "—"}
                      </span>
                    </p>
                  </div>

                  {payout.rejectionReason ? (
                    <p className="mt-3 text-sm text-red-600 dark:text-red-300">
                      {payout.rejectionReason}
                    </p>
                  ) : null}

                  <div className="mt-4">
                    <ActionButton
                      type="button"
                      variant="secondary"
                      onClick={() => setSelectedPayoutId(isSelected ? null : payout.id)}
                    >
                      {isSelected ? "Hide details" : "View details"}
                    </ActionButton>
                  </div>

                  {isSelected ? (
                    details.isPending ? (
                      <p className="mt-3 text-sm text-text-secondary">Loading payout details…</p>
                    ) : details.error ? (
                      <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-300">
                        Could not load payout details. {" "}
                        <button className="underline" onClick={() => void details.refetch()}>
                          Retry
                        </button>
                      </p>
                    ) : fullPayout ? (
                      <div className="mt-3 space-y-1 rounded-2xl border border-border bg-background-elevated px-4 py-3 text-sm text-text-secondary">
                        <p>
                          Event ID: <span className="font-medium text-text">
                            {fullPayout.event?.id || "—"}
                          </span>
                        </p>
                        <p>
                          Processed: <span className="font-medium text-text">
                            {fullPayout.processedAt
                              ? new Date(fullPayout.processedAt).toLocaleString()
                              : "Not processed"}
                          </span>
                        </p>
                        <p>
                          Transaction: <span className="font-medium text-text">
                            {fullPayout.transactionReference || "—"}
                          </span>
                        </p>
                      </div>
                    ) : null
                  ) : null}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </section>
  );
}
