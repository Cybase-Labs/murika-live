import { Clock3, Radio, RotateCcw, Users, WalletCards } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import { formatCurrency, type ManagedEvent } from "@/lib/dashboard/mock-managed-events";

export default function EventMetrics({ event }: { event: ManagedEvent }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <MetricCard label="Stream viewers" value={event.attendees.stream.toLocaleString()} icon={Users} />
      <MetricCard label="Stream access sold" value={event.ticketing.streamAccessSold.toLocaleString()} icon={Radio} />
      <MetricCard label="Pending payments" value={event.ticketing.pendingPayments.toLocaleString()} icon={Clock3} />
      <MetricCard label="Refunds" value={event.attendees.refunded.toLocaleString()} icon={RotateCcw} />
      <MetricCard label="Stream revenue" value={formatCurrency(event.payout.grossRevenue)} icon={WalletCards} />
    </div>
  );
}
