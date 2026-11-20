import { CalendarClock, CalendarDays, FileEdit, Radio, Users, WalletCards } from "lucide-react";
import { MetricCard } from "@/components/dashboard";

export type CreativeSummary = {
  totalEvents: number;
  upcomingEvents: number;
  drafts: number;
  totalViewers?: number;
  totalRevenue?: number;
  liveReady?: number;
  currency?: string;
};

export default function CreativeSummaryCards({ summary }: { summary: CreativeSummary }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
      <MetricCard label="Your events" value={summary.totalEvents.toLocaleString()} icon={CalendarDays} />
      <MetricCard label="Upcoming" value={summary.upcomingEvents.toLocaleString()} icon={CalendarClock} />
      <MetricCard label="Drafts" value={summary.drafts.toLocaleString()} icon={FileEdit} />
      {summary.totalViewers !== undefined && <MetricCard label="Total viewers" value={summary.totalViewers.toLocaleString()} icon={Users} />}
      {summary.liveReady !== undefined && <MetricCard label="Live ready" value={summary.liveReady.toLocaleString()} icon={Radio} />}
      {summary.totalRevenue !== undefined && <MetricCard label="Livestream revenue" value={new Intl.NumberFormat("en-RW", { style: "currency", currency: summary.currency || "RWF", maximumFractionDigits: 0 }).format(summary.totalRevenue)} icon={WalletCards} />}
    </div>
  );
}
