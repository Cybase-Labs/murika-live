import { CalendarClock, Heart, Radio, WalletCards, Wifi } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import type { AudienceDashboardSummary } from "@/lib/dashboard/mock-audience-home";
import { formatHomeCurrency } from "@/lib/dashboard/mock-audience-home";

export default function AudienceSummaryCards({ summary }: { summary: AudienceDashboardSummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      <MetricCard label="Active Stream Access" value={summary.activeStreamAccess.toLocaleString()} icon={Radio} />
      <MetricCard label="Upcoming Streams" value={summary.upcomingStreams.toLocaleString()} icon={CalendarClock} />
      <MetricCard label="Live Now" value={summary.liveAccessAvailable.toLocaleString()} icon={Wifi} />
      <MetricCard label="Total Spent" value={formatHomeCurrency(summary.totalSpent)} icon={WalletCards} />
      <MetricCard label="Followed Creators" value={summary.followedCreators.toLocaleString()} icon={Heart} />
    </div>
  );
}
