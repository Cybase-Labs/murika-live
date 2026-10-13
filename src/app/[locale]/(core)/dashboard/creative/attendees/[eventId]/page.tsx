import EventAttendeesPageClient from "./components/EventAttendeesPageClient";

type EventAttendeesPageProps = {
  params: Promise<{ eventId: string }>;
};

export default async function EventAttendeesPage({ params }: EventAttendeesPageProps) {
  const { eventId } = await params;

  return <EventAttendeesPageClient eventId={eventId} />;
}
