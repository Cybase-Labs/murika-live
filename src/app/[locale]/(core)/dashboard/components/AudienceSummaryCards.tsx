import { CalendarClock, Radio, WalletCards, Wifi } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import type { AudienceDashboardSummary } from "@/lib/dashboard/audience-types";
import { formatAudienceCurrency } from "@/lib/dashboard/audience-types";

export default function AudienceSummaryCards({ summary }: { summary: AudienceDashboardSummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Active Stream Access" value={summary.activeStreamAccess.toLocaleString()} icon={Radio} compact />
      <MetricCard label="Upcoming Streams" value={summary.upcomingStreams.toLocaleString()} icon={CalendarClock} compact />
      <MetricCard label="Live Now" value={summary.liveAccessAvailable.toLocaleString()} icon={Wifi} compact />
      <MetricCard label="Total Spent" value={formatAudienceCurrency(summary.totalSpent, summary.currency)} icon={WalletCards} compact />
    </div>
  );
}
