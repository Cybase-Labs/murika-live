import { Clock, Radio, Receipt, Users, XCircle } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import type { EventAttendeeSummary } from "@/lib/dashboard/mock-attendees";

export default function EventAttendeesMetrics({ event }: { event: EventAttendeeSummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <MetricCard label="Stream viewers" value={event.totalAttendees.toLocaleString()} icon={Users} />
      <MetricCard label="Paid viewers" value={event.paidAttendees.toLocaleString()} icon={Receipt} />
      <MetricCard label="Stream access" value={event.streamAccess.toLocaleString()} icon={Radio} />
      <MetricCard label="Pending payment" value={event.pendingPayment.toLocaleString()} icon={Clock} />
      <MetricCard label="Refunded" value={event.refunded.toLocaleString()} icon={XCircle} />
    </div>
  );
}
