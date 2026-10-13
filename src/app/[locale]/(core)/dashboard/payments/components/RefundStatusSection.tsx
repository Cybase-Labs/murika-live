import { LifeBuoy, RotateCcw } from "lucide-react";
import { ActionButton, DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/mock-payments";
import { formatPaymentDate, refundStatusLabel, refundStatusTone } from "./payment-utils";

export default function RefundStatusSection({ payments }: { payments: AudiencePayment[] }) {
  const refunds = payments.filter((payment) => payment.paymentType === "refund" || payment.refund.status !== "none" || payment.paymentStatus === "refunded");

  return (
    <DataCard title="Refund Status" description="Track refund requests and completed refunds.">
      {refunds.length === 0 ? (
        <EmptyState title="No refunds" description="Refund requests and refund updates will appear here." />
      ) : (
        <div className="space-y-3">
          {refunds.map((payment) => (
            <RefundStatusCard key={payment.id} payment={payment} />
          ))}
        </div>
      )}
    </DataCard>
  );
}

function RefundStatusCard({ payment }: { payment: AudiencePayment }) {
  const expectedDate = payment.refund.completedAt ?? payment.refund.requestedAt;

  return (
    <div className="grid gap-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge label={refundStatusLabel(payment.refund.status)} tone={refundStatusTone(payment.refund.status)} />
          <StatusBadge label={formatPaymentCurrency(payment.amount, payment.currency)} tone="gray" />
        </div>
        <h3 className="mt-3 text-base font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
          {payment.eventTitle}
        </h3>
        <p className="mt-2 text-sm text-zinc-400">
          Requested {payment.refund.requestedAt ? formatPaymentDate(payment.refund.requestedAt) : "not requested"}
          {expectedDate ? ` · expected/completed ${formatPaymentDate(expectedDate)}` : ""}
        </p>
        {payment.refund.reason && <p className="mt-1 text-sm text-zinc-500">{payment.refund.reason}</p>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
        <ActionButton type="button" variant="secondary">
          <RotateCcw className="h-4 w-4" />View Refund Details
        </ActionButton>
        <ActionButton type="button" variant="secondary">
          <LifeBuoy className="h-4 w-4" />Support
        </ActionButton>
      </div>
    </div>
  );
}
