"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { WalletCards } from "lucide-react";
import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/audience-types";
import { formatPaymentDate, paymentStatusLabel, paymentStatusTone } from "../payments/components/payment-utils";

export default function RecentPaymentsSection({ payments }: { payments: AudiencePayment[] }) {
  const locale = useLocale();

  return (
    <DataCard
      title="Recent payments"
      description="Your latest livestream, gift, and video payments."
      action={
        <Link
          href={`/${locale}/dashboard/payments`}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 text-sm font-semibold text-text transition hover:bg-border-subtle"
        >
          <WalletCards className="h-4 w-4" />
          View payments
        </Link>
      }
    >
      {payments.length === 0 ? (
        <EmptyState
          title="No payments yet"
          description="Livestream payments will appear here after purchase."
        />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="dashboard-hover grid gap-4 rounded-2xl bg-background-card p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                  <StatusBadge
                    label={paymentStatusLabel(payment.paymentStatus)}
                    tone={paymentStatusTone(payment.paymentStatus)}
                  />
                </div>

                <h3 className="mt-3 truncate text-base font-semibold text-text">
                  {payment.eventTitle}
                </h3>

                <p className="mt-1 text-sm text-text-muted">
                  {payment.paymentMethod} · {formatPaymentDate(payment.paidAt)}
                </p>
              </div>

              <div className="text-left md:text-right">
                <p className="text-base font-semibold text-text">
                  {formatPaymentCurrency(payment.amount, payment.currency)}
                </p>

                {payment.receiptNumber && (
                  <p className="mt-1 text-xs text-text-muted">
                    Invoice {payment.receiptNumber}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </DataCard>
  );
}
