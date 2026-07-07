import { Clock, Receipt, RefreshCcw, Radio, WalletCards, XCircle } from "lucide-react";
import { MetricCard } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/mock-payments";

export default function PaymentSummaryCards({ payments }: { payments: AudiencePayment[] }) {
  const successfulPayments = payments.filter((payment) => payment.paymentStatus === "paid");
  const totalSpent = successfulPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const streamPayments = payments.filter((payment) => payment.paymentType === "stream").length;
  const pendingPayments = payments.filter((payment) => payment.paymentStatus === "pending").length;
  const failedPayments = payments.filter((payment) => payment.paymentStatus === "failed").length;
  const receipts = payments.filter((payment) => payment.receiptUrl).length;
  const refunds = payments.filter((payment) => payment.paymentStatus === "refunded" || payment.refund.status !== "none").length;

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
      <MetricCard label="Total Spent" value={formatPaymentCurrency(totalSpent)} icon={WalletCards} />
      <MetricCard label="Stream Payments" value={streamPayments.toLocaleString()} icon={Radio} />
      <MetricCard label="Pending" value={pendingPayments.toLocaleString()} icon={Clock} />
      <MetricCard label="Failed" value={failedPayments.toLocaleString()} icon={XCircle} />
      <MetricCard label="Receipts" value={receipts.toLocaleString()} icon={Receipt} />
      <MetricCard label="Refunds" value={refunds.toLocaleString()} icon={RefreshCcw} />
    </div>
  );
}
