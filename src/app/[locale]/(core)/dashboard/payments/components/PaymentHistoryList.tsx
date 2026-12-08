import { EmptyState } from "@/components/dashboard";
import Link from "next/link";
import { useLocale } from "next-intl";
import type { AudiencePayment } from "@/lib/dashboard/audience-types";
import PaymentRecordCard from "./PaymentRecordCard";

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
            <button type="button" onClick={onClearFilters} className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle">
              Clear filters
            </button>
          ) : (
            <Link href={`/${locale}/browse`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90">
              Explore events
            </Link>
          )
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {payments.map((payment) => (
        <PaymentRecordCard key={payment.id} payment={payment} />
      ))}
    </div>
  );
}
