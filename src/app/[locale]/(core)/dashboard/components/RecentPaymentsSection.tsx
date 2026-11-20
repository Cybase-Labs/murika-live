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
      title="Recent Payments"
      description="Your latest livestream, gift, and video payments."
      action={
        <Link href={`/${locale}/dashboard/payments`} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
          <WalletCards className="h-4 w-4" />View Payments
        </Link>
      }
    >
      {payments.length === 0 ? (
        <EmptyState title="No payments yet" description="Livestream payments will appear here after purchase." />
      ) : (
        <div className="space-y-3">
          {payments.map((payment) => (
            <div key={payment.id} className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={paymentStatusLabel(payment.paymentStatus)} tone={paymentStatusTone(payment.paymentStatus)} />
                </div>
                <h3 className="mt-3 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
                  {payment.eventTitle}
                </h3>
                <p className="mt-1 text-sm text-zinc-500">
                  {formatPaymentCurrency(payment.amount, payment.currency)} · {payment.paymentMethod} · {formatPaymentDate(payment.paidAt)}
                </p>
              </div>
              {payment.receiptNumber && (
                <p className="text-xs text-zinc-500">Invoice {payment.receiptNumber}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </DataCard>
  );
}
