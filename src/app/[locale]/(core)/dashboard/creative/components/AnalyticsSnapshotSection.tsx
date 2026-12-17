"use client";

import { DataCard } from "@/components/dashboard";
import type { AnalyticsSnapshot } from "@/lib/dashboard/mock-creative-overview";

export default function AnalyticsSnapshotSection({ analytics }: { analytics: AnalyticsSnapshot }) {
  return (
    <DataCard
      title="Analytics Snapshot"
      description="Quick livestream performance signals."
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Best stream" value={analytics.bestPerformingEvent} />
        <Stat label="Top conversion" value={analytics.highestConversionEvent} />
        <Stat label="Live viewers" value={analytics.liveViewers.toLocaleString()} />
        <Stat label="Avg watch time" value={analytics.averageWatchTime} />
        <Stat label="Stream conversion" value={analytics.streamConversionRate} />
      </div>
    </DataCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-background-elevated p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 text-sm font-bold leading-5 text-text">{value}</p>
    </div>
  );
}
