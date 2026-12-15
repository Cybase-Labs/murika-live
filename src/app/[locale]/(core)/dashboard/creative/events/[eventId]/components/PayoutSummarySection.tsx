import Link from "next/link";
import { useLocale } from "next-intl";
import { Download, Mail, WalletCards } from "lucide-react";
import { ActionButton, DataCard, StatusBadge } from "@/components/dashboard";
import { formatCurrency, type ManagedEvent } from "@/lib/dashboard/mock-managed-events";
import { formatPayoutStatus } from "@/lib/dashboard/mock-events";

export default function PayoutSummarySection({ event }: { event: ManagedEvent }) {
  const locale = useLocale();

  return (
    <DataCard title="Payout Summary" description="Revenue, fees, deductions, and payout availability.">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Stat label="Gross revenue" value={formatCurrency(event.payout.grossRevenue)} />
        <Stat label="Platform fees" value={formatCurrency(event.payout.platformFees)} />
        <Stat label="Refund deductions" value={formatCurrency(event.payout.refundDeductions)} />
        <Stat label="Net revenue" value={formatCurrency(event.payout.netRevenue)} />
        <Stat label="Available balance" value={formatCurrency(event.payout.availableBalance)} />
        <Stat label="Pending clearance" value={formatCurrency(event.payout.pendingClearance)} />
        <div className="rounded-2xl border border-border bg-background-elevated p-4">
          <p className="text-xs font-semibold text-text-muted">Payout status</p>
          <div className="mt-2"><StatusBadge label={formatPayoutStatus(event.payout.status)} tone="purple" /></div>
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <Link href={`/${locale}/dashboard/creative/payouts`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary/90">
          <WalletCards className="h-4 w-4" />View payouts page
        </Link>
        <ActionButton type="button" variant="secondary"><Download className="h-4 w-4" />Download event statement</ActionButton>
        {/* Attendees hidden for now.
        <Link href={`/${locale}/dashboard/creative/attendees/${event.id}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle">
          <Users className="h-4 w-4" />View Audience
        </Link> */}
        
        <ActionButton type="button" variant="secondary"><Download className="h-4 w-4" />Export Audience CSV</ActionButton>
        <ActionButton type="button" variant="secondary"><Mail className="h-4 w-4" />Message Viewers</ActionButton>
      </div>
    </DataCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background-elevated p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 text-lg font-semibold text-text">{value}</p>
    </div>
  );
}
