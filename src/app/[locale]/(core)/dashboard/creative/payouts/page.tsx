import { WalletCards } from "lucide-react";
import { DashboardPlaceholder } from "@/components/dashboard";

export default function CreativePayoutsPage() {
  return (
    <DashboardPlaceholder
      eyebrow="Creative"
      title="Payments & Payouts"
      description="A creative finance page for gross revenue, fees, refunds, net payout, status, and statements."
      emptyTitle="Payout data comes next"
      emptyDescription="The route is ready for payout summaries, statement downloads, and event-level payment breakdowns."
      icon={WalletCards}
    />
  );
}
