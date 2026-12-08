import { Clock, Receipt, RefreshCcw, WalletCards } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/audience-types";

export default function PaymentSummaryCards({ payments }: { payments: AudiencePayment[] }) {
  const successfulPayments = payments.filter((payment) => payment.paymentStatus === "paid");
  const totalSpent = successfulPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const pendingPayments = payments.filter((payment) => payment.paymentStatus === "pending").length;
  const paidPayments = successfulPayments.length;
  const refundsAndIssues = payments.filter(
    (payment) =>
      payment.paymentStatus === "failed" ||
      payment.paymentStatus === "refunded" ||
      payment.refund.status !== "none"
  ).length;

  const sparkline = successfulPayments
    .slice()
    .sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime())
    .slice(-10)
    .map((payment) => payment.amount);

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="Total Spent"
        value={formatPaymentCurrency(totalSpent, successfulPayments[0]?.currency)}
        detail="Successful payments only"
        icon={WalletCards}
        tone="primary"
        sparkline={sparkline}
      />
      <MetricCard
        label="Paid Payments"
        value={paidPayments.toLocaleString()}
        detail="Completed transactions"
        icon={Receipt}
        tone="purple"
      />
      <MetricCard
        label="Pending"
        value={pendingPayments.toLocaleString()}
        detail="Awaiting confirmation"
        icon={Clock}
        tone="orange"
      />
      <MetricCard
        label="Refunds & Issues"
        value={refundsAndIssues.toLocaleString()}
        detail="Failed or refunded payments"
        icon={RefreshCcw}
        tone="neutral"
      />
    </div>
  );
}
