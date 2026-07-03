import { Settings2 } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

type ManageEventPageProps = {
  params: Promise<{ eventId: string }>;
};

export default async function ManageEventPage({ params }: ManageEventPageProps) {
  const { eventId } = await params;

  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Manage Event"
      description={`A routed management workspace for event ${eventId}, including setup, stream credentials, attendees, and sales state.`}
      emptyTitle="Event management tools come next"
      emptyDescription="The route is ready for detail cards, stream credential modal actions, and event-specific operations."
      icon={Settings2}
    />
  );
}
