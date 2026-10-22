import { DataCard, EmptyState, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/mock-payments";
import PaymentRecordCard, { PaymentActions } from "./PaymentRecordCard";
import {
  formatPaymentDate,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusLabel,
  refundStatusTone,
} from "./payment-utils";

export default function PaymentHistoryList({ payments }: { payments: AudiencePayment[] }) {
  if (payments.length === 0) {
    return (
      <EmptyState
        title="No payments found"
        description="Try another filter or search term to find your audience payment history."
      />
    );
  }

  return (
    <>
      <DataCard
        title="Payment History"
        description="Livestream payment records, receipts, refunds, and failed attempts."
        className="hidden lg:block"
      >
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full min-w-[1180px] border-collapse text-left text-sm">
            <thead className="bg-white/[0.04] text-xs uppercase tracking-[0.12em] text-zinc-500">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Transaction</th>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Refund</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {payments.map((payment) => (
                <tr key={payment.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-bold text-white">{payment.eventTitle}</p>
                    <p className="mt-1 text-zinc-500">{payment.organizerName}</p>
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge label={paymentTypeLabel(payment.paymentType)} tone="blue" />
                  </td>
                  <td className="px-4 py-4 font-bold text-white">
                    {formatPaymentCurrency(payment.amount, payment.currency)}
                  </td>
                  <td className="px-4 py-4 text-zinc-300">{payment.paymentMethod}</td>
                  <td className="px-4 py-4">
                    <StatusBadge label={paymentStatusLabel(payment.paymentStatus)} tone={paymentStatusTone(payment.paymentStatus)} />
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-zinc-300">{payment.transactionId || "No transaction"}</td>
                  <td className="px-4 py-4 font-mono text-xs text-zinc-300">{payment.receiptNumber || "Not issued"}</td>
                  <td className="px-4 py-4 text-zinc-300">{formatPaymentDate(payment.paidAt)}</td>
                  <td className="px-4 py-4">
                    {payment.refund.status === "none" ? (
                      <span className="text-xs font-semibold text-zinc-500">None</span>
                    ) : (
                      <StatusBadge label={refundStatusLabel(payment.refund.status)} tone={refundStatusTone(payment.refund.status)} />
                    )}
                  </td>
                  <td className="px-4 py-4">
                    <PaymentActions payment={payment} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DataCard>

      <div className="space-y-4 lg:hidden">
        {payments.map((payment) => (
          <PaymentRecordCard key={payment.id} payment={payment} />
        ))}
      </div>
    </>
  );
}
