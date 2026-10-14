import { CalendarClock, Radio, Users, WalletCards, Wifi, Banknote } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import { formatCreativeCurrency, type CreativeSummary } from "@/lib/dashboard/mock-creative-overview";

export default function CreativeSummaryCards({ summary }: { summary: CreativeSummary }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Total Livestreams" value={summary.totalStreams.toLocaleString()} icon={Radio} />
      <MetricCard label="Upcoming Streams" value={summary.upcomingStreams.toLocaleString()} icon={CalendarClock} />
      <MetricCard label="Total Viewers" value={summary.totalViewers.toLocaleString()} icon={Users} />
      <MetricCard label="Total Revenue" value={formatCreativeCurrency(summary.totalRevenue)} icon={WalletCards} />
      <MetricCard label="Available Payout" value={formatCreativeCurrency(summary.availablePayout)} icon={Banknote} />
      <MetricCard label="Live Ready" value={summary.liveReady.toLocaleString()} icon={Wifi} />
    </div>
  );
}
