import { UsersRound } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

type EventAttendeesPageProps = {
  params: Promise<{ eventId: string }>;
};

export default async function EventAttendeesPage({ params }: EventAttendeesPageProps) {
  const { eventId } = await params;

  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Event Attendees"
      description={`A scalable attendee management route for event ${eventId}, with search, tabs, filters, bulk actions, and exports planned.`}
      emptyTitle="Attendee table comes next"
      emptyDescription="This route will hold attendee summary, segmented filters, pagination, resend, check-in, refund, CSV export, and messaging actions."
      icon={UsersRound}
    />
  );
}
