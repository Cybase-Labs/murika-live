import { Users } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function CreativeAttendeesPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Attendees"
      description="An event-first attendee flow built for large events, starting with event cards before loading attendee lists."
      emptyTitle="Choose-event flow comes next"
      emptyDescription="This page will show event cards with attendee totals, ticket split, pending payments, checked-in count, and View Attendees actions."
      icon={Users}
    />
  );
}
