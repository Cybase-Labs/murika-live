"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard";

export default function MyTicketsHeader() {
  const locale = useLocale();

  return (
    <PageHeader
      eyebrow="Audience"
      title="My Stream Access"
      description="Your livestream access and purchase details, all in one place."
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
