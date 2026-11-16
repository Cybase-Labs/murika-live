import { CalendarClock, CalendarDays, FileEdit } from "lucide-react";
import { MetricCard } from "@/components/dashboard";

export type CreativeSummary = {
  totalEvents: number;
  upcomingEvents: number;
  drafts: number;
};

export default function CreativeSummaryCards({ summary }: { summary: CreativeSummary }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      <MetricCard label="Your events" value={summary.totalEvents.toLocaleString()} icon={CalendarDays} />
      <MetricCard label="Upcoming" value={summary.upcomingEvents.toLocaleString()} icon={CalendarClock} />
      <MetricCard label="Drafts" value={summary.drafts.toLocaleString()} icon={FileEdit} />
    </div>
  );
}
