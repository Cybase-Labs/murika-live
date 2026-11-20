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

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <MetricCard label="Total Spent" value={formatPaymentCurrency(totalSpent, successfulPayments[0]?.currency)} icon={WalletCards} />
      <MetricCard label="Paid Payments" value={paidPayments.toLocaleString()} icon={Receipt} />
      <MetricCard label="Pending" value={pendingPayments.toLocaleString()} icon={Clock} />
      <MetricCard label="Refunds & Issues" value={refundsAndIssues.toLocaleString()} icon={RefreshCcw} />
    </div>
  );
}
