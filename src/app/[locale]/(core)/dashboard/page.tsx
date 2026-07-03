import { CalendarDays } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function AudienceDashboardPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Audience"
      title="Audience Home"
      description="A premium command center for tickets, replay access, upcoming live events, and account activity."
      emptyTitle="Audience overview is ready for data"
      emptyDescription="The shell and route are in place. Metrics, recent tickets, and replay recommendations can plug in here next."
      icon={CalendarDays}
    />
  );
}
