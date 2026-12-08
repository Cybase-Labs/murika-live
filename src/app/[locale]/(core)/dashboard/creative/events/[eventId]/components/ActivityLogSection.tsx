import { Clock3 } from "lucide-react";
import { DataCard } from "@/components/dashboard";
import type { ManagedEvent } from "@/lib/dashboard/mock-managed-events";

export default function ActivityLogSection({ event }: { event: ManagedEvent }) {
  return (
    <DataCard title="Activity Log" description="Recent operational activity for this livestream.">
      <div className="space-y-3">
        {event.activityLog.map((item) => (
          <div key={item.id} className="flex gap-3 rounded-2xl border border-border bg-background-elevated p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-background-card text-primary">
              <Clock3 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-text">{item.message}</p>
              <p className="mt-1 text-xs text-text-muted">{new Date(item.createdAt).toLocaleString()} · {item.type}</p>
            </div>
          </div>
        ))}
      </div>
    </DataCard>
  );
}
