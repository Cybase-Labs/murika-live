import ManageEventPageClient from "./components/ManageEventPageClient";

type ManageEventPageProps = {
  params: Promise<{ eventId: string }>;
};

export default async function ManageEventPage({ params }: ManageEventPageProps) {
  const { eventId } = await params;

  return <ManageEventPageClient eventId={eventId} />;
}
