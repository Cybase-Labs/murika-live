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
          <div key={item.id} className="dashboard-card dashboard-card-hover p-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge label={activityLabels[item.type]} tone={item.type === "refund_requested" ? "yellow" : "blue"} />
              <StatusBadge label={item.status} tone={item.status === "paid" || item.status === "ready" ? "green" : "gray"} />
            </div>
            <p className="mt-3 text-sm font-semibold text-text">{item.viewerName}</p>
            <p className="mt-1 text-sm text-text-muted">{item.eventTitle}</p>
            <p className="mt-2 text-xs text-text-muted">{new Date(item.createdAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </DataCard>
  );
}
