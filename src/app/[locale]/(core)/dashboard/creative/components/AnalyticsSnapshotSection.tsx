"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { BarChart3 } from "lucide-react";
import { DataCard } from "@/components/dashboard";
import type { AnalyticsSnapshot } from "@/lib/dashboard/mock-creative-overview";

export default function AnalyticsSnapshotSection({ analytics }: { analytics: AnalyticsSnapshot }) {
  const locale = useLocale();

  return (
    <DataCard
      title="Analytics Snapshot"
      description="Quick livestream performance signals."
      action={
        <Link href={`/${locale}/dashboard/creative/analytics`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-3 text-sm font-semibold text-text transition hover:bg-border-subtle">
          <BarChart3 className="h-4 w-4" />View Analytics
        </Link>
      }
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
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
