import { Clock, Radio, Receipt, Users, XCircle } from "lucide-react";
import type { EventAttendeeSummary } from "@/lib/dashboard/mock-attendees";

export default function EventAttendeesMetrics({ event }: { event: EventAttendeeSummary }) {
  const metrics = [
    ["Stream viewers", event.totalAttendees, Users],
    ["Paid viewers", event.paidAttendees, Receipt],
    ["Stream access", event.streamAccess, Radio],
    ["Pending payment", event.pendingPayment, Clock],
    ["Refunded", event.refunded, XCircle],
  ] as const;

  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025] sm:grid-cols-3 xl:grid-cols-5">
      {metrics.map(([label, value, Icon]) => (
        <div
          key={label}
          className="flex min-h-[76px] items-center justify-between gap-3 border-b border-r border-white/[0.06] px-4 py-3 last:border-r-0 sm:px-5 xl:border-b-0"
        >
          <div>
            <p className="text-xs font-medium text-zinc-400">{label}</p>
            <p className="mt-1 text-xl font-semibold leading-none text-white">
              {value.toLocaleString()}
            </p>
          </div>
          <Icon className="h-[18px] w-[18px] shrink-0 text-zinc-500" />
        </div>
      ))}
    </div>
  );
}
