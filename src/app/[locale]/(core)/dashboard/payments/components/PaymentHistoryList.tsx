import { EmptyState, StatusBadge } from "@/components/dashboard";
import Link from "next/link";
import { useLocale } from "next-intl";
import { CreditCard } from "lucide-react";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/audience-types";
import PaymentActions from "./PaymentActions";
import {
  formatPaymentDate,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusLabel,
} from "./payment-utils";

const headerCellClass =
  "whitespace-nowrap px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-text-muted first:pl-5 last:pr-5";

const bodyCellClass = "px-4 py-4 align-middle text-sm text-text first:pl-5 last:pr-5";

export default function PaymentHistoryList({
  payments,
  hasFilters,
  onClearFilters,
}: {
  payments: AudiencePayment[];
  hasFilters: boolean;
  onClearFilters: () => void;
}) {
  const locale = useLocale();

  if (payments.length === 0) {
    return (
      <EmptyState
        title={hasFilters ? "No matching payments" : "No payments yet"}
        description={
          hasFilters
            ? "Try another search or status to find your payment history."
            : "Your livestream purchases and receipts will appear here after checkout."
        }
        action={
          hasFilters ? (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"
            >
              Clear filters
            </button>
          ) : (
            <Link
              href={`/${locale}/browse`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
            >
              Explore events
            </Link>
          )
        }
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-[24px] border border-border-subtle bg-background-card shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse text-left">
          <thead className="bg-background-elevated/60">
            <tr>
              <th scope="col" className={headerCellClass}>
                Payment
              </th>
              <th scope="col" className={headerCellClass}>
                Type
              </th>
              <th scope="col" className={headerCellClass}>
                Date
              </th>
              <th scope="col" className={headerCellClass}>
                Method
              </th>
              <th scope="col" className={`${headerCellClass} text-right`}>
                Amount
              </th>
              <th scope="col" className={headerCellClass}>
                Status
              </th>
              <th scope="col" className={`${headerCellClass} text-right`}>
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border-subtle">
            {payments.map((payment) => (
              <tr key={payment.id} className="transition hover:bg-background-elevated/40">
                <td className={bodyCellClass}>
                  <p className="max-w-[300px] truncate font-semibold text-text">
                    {payment.eventTitle}
                  </p>
                  <p className="mt-0.5 max-w-[300px] truncate text-xs text-text-muted">
                    {[payment.organizerName, payment.receiptNumber]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </p>
                  {payment.refund.status !== "none" ? (
                    <p className="mt-1 text-xs text-text-muted">
                      Refund {refundStatusLabel(payment.refund.status).toLowerCase()}
                    </p>
                  ) : null}
                </td>

                <td className={bodyCellClass}>
                  <span className="inline-flex items-center gap-1.5 text-text-secondary">
                    <CreditCard className="h-3.5 w-3.5 text-primary" />
                    {paymentTypeLabel(payment.paymentType)}
                  </span>
                </td>

                <td className={`${bodyCellClass} whitespace-nowrap text-text-secondary`}>
                  {formatPaymentDate(payment.paidAt)}
                </td>

                <td className={`${bodyCellClass} whitespace-nowrap text-text-secondary`}>
                  {payment.paymentMethod}
                </td>

                <td className={`${bodyCellClass} whitespace-nowrap text-right font-semibold`}>
                  {formatPaymentCurrency(payment.amount, payment.currency)}
                </td>

                <td className={bodyCellClass}>
                  <StatusBadge
                    label={paymentStatusLabel(payment.paymentStatus)}
                    tone={paymentStatusTone(payment.paymentStatus)}
                  />
                </td>

                <td className={`${bodyCellClass} text-right`}>
                  <PaymentActions payment={payment} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
