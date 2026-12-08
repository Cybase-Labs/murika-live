"use client";

import { AreaChart, DataCard } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/audience-types";

const MONTHS_BACK = 6;

export default function PaymentSpendingChart({ payments }: { payments: AudiencePayment[] }) {
  const paid = payments.filter((payment) => payment.paymentStatus === "paid");

  if (!paid.length) return null;

  const now = new Date();
  const months = Array.from({ length: MONTHS_BACK }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS_BACK - 1 - index), 1);
    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: date.toLocaleDateString("en", { month: "short" }),
      total: 0,
    };
  });

  for (const payment of paid) {
    const date = new Date(payment.paidAt);
    const bucket = months.find((month) => month.key === `${date.getFullYear()}-${date.getMonth()}`);
    if (bucket) bucket.total += payment.amount;
  }

  const total = months.reduce((sum, month) => sum + month.total, 0);
  const currency = paid[0]?.currency;

  return (
    <DataCard
      eyebrow="Spending"
      title="Your spending trend"
      description="Successful payments over the last 6 months."
      action={
        <span className="rounded-full border border-border bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
          {formatPaymentCurrency(total, currency)} total
        </span>
      }
    >
      <AreaChart
        data={months.map((month) => ({ label: month.label, value: month.total }))}
        formatValue={(value) => formatPaymentCurrency(value, currency)}
      />
    </DataCard>
  );
}
