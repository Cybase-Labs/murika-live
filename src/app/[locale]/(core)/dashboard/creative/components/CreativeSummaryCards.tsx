import {
  CalendarClock,
  CalendarDays,
  FileEdit,
  Radio,
  Users,
  WalletCards,
} from "lucide-react";

import { MetricCard } from "@/components/dashboard";
import { formatAudienceCurrency } from "@/lib/dashboard/audience-types";

export type CreativeSummary = {
  totalEvents: number;
  upcomingEvents: number;
  drafts: number;
  totalViewers?: number;
  totalRevenue?: number;
  liveReady?: number;
  currency?: string;
  upcomingStreams?: number;
  totalSpent?: number;
  audienceCurrency?: string;
};

export default function CreativeSummaryCards({
  summary,
}: {
  summary: CreativeSummary;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Your events"
        value={summary.totalEvents.toLocaleString()}
        detail="All livestreams in your workspace"
        icon={CalendarDays}
        tone="primary"
        compact
      />

      <MetricCard
        label="Upcoming"
        value={summary.upcomingEvents.toLocaleString()}
        detail="Scheduled to go live"
        icon={CalendarClock}
        tone="purple"
        compact
      />

      <MetricCard
        label="Drafts"
        value={summary.drafts.toLocaleString()}
        detail="Waiting to be published"
        icon={FileEdit}
        tone="neutral"
        compact
      />

      {summary.totalViewers !== undefined && (
        <MetricCard
          label="Total viewers"
          value={summary.totalViewers.toLocaleString()}
          detail="People who accessed streams"
          icon={Users}
          tone="orange"
          compact
        />
      )}

      {summary.liveReady !== undefined && (
        <MetricCard
          label="Live ready"
          value={summary.liveReady.toLocaleString()}
          detail="Streams ready to watch"
          icon={Radio}
          tone="lime"
          compact
        />
      )}

      {summary.totalRevenue !== undefined && (
        <MetricCard
          label="Livestream revenue"
          value={new Intl.NumberFormat("en-RW", {
            style: "currency",
            currency: summary.currency || "RWF",
            maximumFractionDigits: 0,
          }).format(summary.totalRevenue)}
          detail="Gross access sales"
          icon={WalletCards}
          tone="primary"
          compact
        />
      )}

      <MetricCard
        label="Upcoming Streams"
        value={summary.upcomingStreams?.toLocaleString() ?? "—"}
        detail="Streams you can access"
        icon={CalendarClock}
        tone="purple"
        compact
      />

      <MetricCard
        label="Total Spent"
        value={
          summary.totalSpent === undefined
            ? "—"
            : formatAudienceCurrency(summary.totalSpent, summary.audienceCurrency)
        }
        detail="Livestream access and tickets"
        icon={WalletCards}
        tone="primary"
        compact
      />
    </div>
  );
}
