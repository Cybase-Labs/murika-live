import { BarChart3 } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function CreativeDashboardPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Creative Overview"
      description="A command center for live events, ticket sales, attendees, analytics, and payouts."
      emptyTitle="Creative metrics come next"
      emptyDescription="The creative shell is routed and ready for event metrics, revenue summaries, and operational alerts."
      icon={BarChart3}
    />
  );
}
