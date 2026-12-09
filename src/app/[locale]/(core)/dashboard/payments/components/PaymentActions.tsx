"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronDown, Download, ExternalLink, LifeBuoy } from "lucide-react";
import { ActionButton } from "@/components/dashboard";
import type { AudiencePayment } from "@/lib/dashboard/audience-types";
import { downloadPaymentReceipt } from "@/lib/dashboard/payment-receipt";

export default function PaymentActions({ payment }: { payment: AudiencePayment }) {
  const [isOpen, setIsOpen] = useState(false);
  const locale = useLocale();
  const eventHref = payment.publicEventUrl ? `/${locale}${payment.publicEventUrl}` : "";
  const canViewEvent = Boolean(eventHref) && payment.paymentType !== "refund";
  const canDownloadReceipt =
    payment.paymentStatus === "paid" || payment.paymentStatus === "refunded";

  if (!canViewEvent && payment.paymentStatus !== "failed" && !canDownloadReceipt) return null;

  return (
    <div className="relative inline-block text-left">
      <ActionButton
        type="button"
        variant="secondary"
        onClick={() => setIsOpen((current) => !current)}
      >
        Actions
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </ActionButton>

      {isOpen && (
        <div className="absolute right-0 z-30 mt-2 w-60 rounded-2xl border border-border bg-background-elevated p-2 shadow-xl">
          {payment.paymentStatus === "failed" ? (
            <Link
              href={`/${locale}/contact-us`}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-border-subtle"
              onClick={() => setIsOpen(false)}
            >
              <LifeBuoy className="h-4 w-4" />
              Contact support
            </Link>
          ) : (
            canViewEvent && (
              <Link
                href={eventHref}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-border-subtle"
                onClick={() => setIsOpen(false)}
              >
                <ExternalLink className="h-4 w-4" />
                View event
              </Link>
            )
          )}

          {canDownloadReceipt && (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-border-subtle"
              onClick={() => {
                downloadPaymentReceipt(payment);
                setIsOpen(false);
              }}
            >
              <Download className="h-4 w-4" />
              Download receipt
            </button>
          )}
        </div>
      )}
    </div>
  );
}
