import { DataCard, StatusBadge } from "@/components/dashboard";
import type { ViewerActivity } from "@/lib/dashboard/mock-creative-overview";

const activityLabels: Record<ViewerActivity["type"], string> = {
  stream_purchased: "Stream access purchased",
  refund_requested: "Refund requested",
  access_resent: "Access resent",
  stream_started: "Stream started",
  signal_tested: "Signal tested",
};

export default function ViewerActivitySection({ activity }: { activity: ViewerActivity[] }) {
  return (
    <DataCard title="Viewer Activity" description="Recent livestream purchases and operational activity.">
      <div className="space-y-3">
        {activity.map((item) => (
          <div key={item.id} className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={activityLabels[item.type]} tone={item.type === "refund_requested" ? "yellow" : "blue"} />
              <StatusBadge label={item.status} tone={item.status === "paid" || item.status === "ready" ? "green" : "gray"} />
            </div>
            <p className="mt-3 text-sm font-bold text-white">{item.viewerName}</p>
            <p className="mt-1 text-sm text-zinc-400">{item.eventTitle}</p>
            <p className="mt-2 text-xs text-zinc-500">{new Date(item.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </DataCard>
  );
}
