import {
  BadgeDollarSign,
  CalendarClock,
  CalendarDays,
  Film,
  Radio,
  Users,
  WalletCards,
} from "lucide-react";

import { MetricCard } from "@/components/dashboard";
import { formatAudienceCurrency } from "@/lib/dashboard/audience-types";
import { formatCurrencyAmount } from "@/lib/currency";

export type CreativeSummary = {
  totalEvents: number;
  upcomingEvents: number;
  totalViewers?: number;
  totalRevenue?: number;
  liveReady?: number;
  currency?: string;
  totalSpent?: number;
  audienceCurrency?: string;
  vodCount?: number;
  vodEarnings?: number;
  vodCurrency?: string;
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
        label="Videos on Demand"
        value={
          summary.vodCount === undefined
            ? "—"
            : summary.vodCount.toLocaleString()
        }
        detail="Published on-demand videos"
        icon={Film}
        tone="purple"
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
          value={formatCurrencyAmount(summary.totalRevenue, summary.currency)}
          detail="Gross access sales"
          icon={WalletCards}
          tone="primary"
          compact
        />
      )}

      <MetricCard
        label="VOD earnings"
        value={
          summary.vodEarnings === undefined
            ? "—"
            : formatCurrencyAmount(summary.vodEarnings, summary.vodCurrency)
        }
        detail="From completed video payments"
        icon={BadgeDollarSign}
        tone="primary"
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
