import Link from "next/link";
import { Search } from "lucide-react";
import { useLocale } from "next-intl";
import { PageHeader } from "@/components/dashboard";

export default function PaymentsHeader() {
  const locale = useLocale();

  return (
    <PageHeader
      eyebrow="Audience"
      title="Payments History"
      description="Review your purchases, payment status, and invoice numbers."
      action={
        <Link
          href={`/${locale}/browse`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
        >
          <Search className="h-4 w-4" />Explore events
        </Link>
      }
    />
  );
}
