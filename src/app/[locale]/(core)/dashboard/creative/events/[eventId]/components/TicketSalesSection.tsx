import { DataCard, ProgressBar, StatusBadge } from "@/components/dashboard";
import type { ManagedEvent } from "@/lib/dashboard/mock-managed-events";

export default function TicketSalesSection({ event }: { event: ManagedEvent }) {
  return (
    <DataCard title="Stream Access Sales" description="Livestream access sales and payment performance.">
      <div className="space-y-5">
        <ProgressBar
          label="Stream access sales"
          value={event.ticketing.streamAccessSold}
          max={event.ticketing.streamAccessLimit}
        />
        <div className="grid gap-3 md:grid-cols-3">
          <Stat label="Paid payments" value={event.ticketing.paidPayments.toLocaleString()} />
          <Stat label="Pending payments" value={event.ticketing.pendingPayments.toLocaleString()} />
          <Stat label="Refunds" value={event.ticketing.refundRequests.toLocaleString()} />
        </div>
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-background-elevated p-4">
          <span className="text-sm text-text-muted">Stream access sales end date</span>
          <StatusBadge label={event.ticketing.salesEndDate} tone="gray" />
        </div>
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
