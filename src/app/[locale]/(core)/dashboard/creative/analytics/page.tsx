import { LineChart } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function CreativeAnalyticsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Analytics"
      description="A creative analytics workspace for revenue, attendance, stream behavior, replay demand, and conversion insights."
      emptyTitle="Analytics cards come next"
      emptyDescription="The route is ready for mock metrics and visual summaries without adding new charting dependencies yet."
      icon={LineChart}
    />
  );
}
