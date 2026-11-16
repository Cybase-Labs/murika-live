"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronDown, CreditCard, Download, ExternalLink, LifeBuoy, UserRound } from "lucide-react";
import { ActionButton, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/mock-payments";
import {
  formatPaymentDate,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusLabel,
} from "./payment-utils";

export default function PaymentRecordCard({ payment }: { payment: AudiencePayment }) {
  return (
    <article className="rounded-3xl border border-white/10 bg-white/[0.045] p-4 shadow-xl shadow-black/15 md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-white [letter-spacing:0!important] [text-transform:none!important] md:text-xl">
            {payment.eventTitle}
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-zinc-400">
            <UserRound className="h-4 w-4 text-primary" />
            <span>{payment.organizerName}</span>
            <span aria-hidden="true" className="text-zinc-600">·</span>
            <span>{paymentTypeLabel(payment.paymentType)}</span>
          </p>

          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-4">
            <Info label="Payment method" value={payment.paymentMethod} />
            <Info label="Date" value={formatPaymentDate(payment.paidAt)} />
            <Info label="Receipt" value={payment.receiptNumber || "Not issued"} />
          </div>

          {payment.refund.status !== "none" && (
            <p className="mt-3 text-xs leading-5 text-zinc-400">
              Refund {refundStatusLabel(payment.refund.status).toLowerCase()}
              {payment.refund.requestedAt ? ` · requested ${formatPaymentDate(payment.refund.requestedAt)}` : ""}
              {payment.refund.completedAt ? ` · completed ${formatPaymentDate(payment.refund.completedAt)}` : ""}
              {payment.refund.reason ? ` · ${payment.refund.reason}` : ""}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
          <div className="sm:text-right">
            <p className="text-lg font-bold text-white">{formatPaymentCurrency(payment.amount, payment.currency)}</p>
            <div className="mt-2">
              <StatusBadge label={paymentStatusLabel(payment.paymentStatus)} tone={paymentStatusTone(payment.paymentStatus)} />
            </div>
          </div>
          <PaymentActions payment={payment} />
        </div>
      </div>
    </article>
  );
}

export function PaymentActions({ payment }: { payment: AudiencePayment }) {
  const [isOpen, setIsOpen] = useState(false);
  const locale = useLocale();
  const eventHref = payment.publicEventUrl ? `/${locale}${payment.publicEventUrl}` : "";

  return (
    <div className="relative inline-block text-left xl:min-w-[180px]">
      <ActionButton type="button" variant="secondary" onClick={() => setIsOpen((current) => !current)}>
        Actions
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </ActionButton>

      {isOpen && (
        <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-white/10 bg-[#1b1b24] p-2 shadow-2xl shadow-black/40">
          {payment.paymentStatus === "failed" ? (
            <Link
              href={`/${locale}/contact-us`}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
              onClick={() => setIsOpen(false)}
            >
              <LifeBuoy className="h-4 w-4" />Contact Support
            </Link>
          ) : (
            <>
              {payment.receiptUrl && (
                <Link
                  href={payment.receiptUrl}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
                  onClick={() => setIsOpen(false)}
                >
                  <Download className="h-4 w-4" />Download Receipt
                </Link>
              )}
              {eventHref && payment.paymentType !== "refund" && (
                <Link
                  href={eventHref}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
                  onClick={() => setIsOpen(false)}
                >
                  <ExternalLink className="h-4 w-4" />View Event
                </Link>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">
        <CreditCard className="h-3.5 w-3.5 text-primary" />
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-zinc-200">{value}</p>
    </div>
  );
}
