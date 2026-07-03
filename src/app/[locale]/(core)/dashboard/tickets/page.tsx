import { Ticket } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function MyTicketsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Audience"
      title="My Tickets"
      description="A routed home for paid tickets, QR access, event status, and ticket support actions."
      emptyTitle="Ticket list comes next"
      emptyDescription="This placeholder keeps the route available while the ticket cards and mock data are added in the next implementation slice."
      icon={Ticket}
    />
  );
}
