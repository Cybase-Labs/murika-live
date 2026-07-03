import { Receipt } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function AudiencePaymentsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Audience"
      title="Payments & Receipts"
      description="A routed workspace for audience purchases, receipts, payment status, and billing history."
      emptyTitle="Payment history comes next"
      emptyDescription="The route is ready for mock payment data and receipt actions in a focused follow-up."
      icon={Receipt}
    />
  );
}
