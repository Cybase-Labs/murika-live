"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { Download, Search } from "lucide-react";
import { ActionButton, PageHeader } from "@/components/dashboard";

export default function MyTicketsHeader() {
  const locale = useLocale();

  return (
    <PageHeader
      eyebrow="Audience"
      title="My Stream Access"
      description="View your livestream access, event access status, and receipts."
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/${locale}/events`}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary/90"
          >
            <Search className="h-4 w-4" />Explore Events
          </Link>
          <ActionButton type="button" variant="secondary">
            <Download className="h-4 w-4" />Download Statement
          </ActionButton>
        </div>
      }
    />
  );
}
