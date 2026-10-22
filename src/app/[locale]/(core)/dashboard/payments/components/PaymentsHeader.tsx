import { Download, LifeBuoy } from "lucide-react";
import { ActionButton, PageHeader } from "@/components/dashboard";

export default function PaymentsHeader() {
  return (
    <PageHeader
      eyebrow="Audience"
      title="Livestream Payments & Receipts"
      description="Track your livestream access payments, receipts, failed payments, and refunds."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <ActionButton type="button">
            <Download className="h-4 w-4" />Download Statement
          </ActionButton>
          <ActionButton type="button" variant="secondary">
            <LifeBuoy className="h-4 w-4" />Contact Support
          </ActionButton>
        </div>
      }
    />
  );
}
