"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { WalletCards } from "lucide-react";
import { DataCard } from "@/components/dashboard";
import { formatCreativeCurrency, type RevenueSnapshot } from "@/lib/dashboard/mock-creative-overview";

export default function RevenueSnapshotSection({ revenue }: { revenue: RevenueSnapshot }) {
  const locale = useLocale();

  return (
    <DataCard
      title="Revenue Snapshot"
      description="Livestream revenue, fees, and payout availability."
      action={
        <Link href={`/${locale}/dashboard/creative/payouts`} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
          <WalletCards className="h-4 w-4" />View Payouts
        </Link>
      }
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <Stat label="This month" value={formatCreativeCurrency(revenue.monthlyRevenue)} />
        <Stat label="Available payout" value={formatCreativeCurrency(revenue.availablePayout)} />
        <Stat label="Pending clearance" value={formatCreativeCurrency(revenue.pendingClearance)} />
        <Stat label="Platform fees" value={formatCreativeCurrency(revenue.platformFees)} />
        <Stat label="Refund deductions" value={formatCreativeCurrency(revenue.refundDeductions)} />
      </div>
    </DataCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-background-elevated p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 text-lg font-semibold text-text">{value}</p>
    </div>
  );
}
