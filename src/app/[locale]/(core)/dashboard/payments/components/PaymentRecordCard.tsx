"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronDown, CreditCard, Download, ExternalLink, LifeBuoy, UserRound } from "lucide-react";
import { ActionButton, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/audience-types";
import { downloadPaymentReceipt } from "@/lib/dashboard/payment-receipt";
import {
  formatPaymentDate,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusLabel,
} from "./payment-utils";

export default function PaymentRecordCard({ payment }: { payment: AudiencePayment }) {
  return (
    <article className="rounded-[24px] bg-background-card p-4 shadow-[0_14px_34px_-30px_rgba(16,24,40,0.35)] md:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-semibold text-text md:text-xl">
            {payment.eventTitle}
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-muted">
            {payment.organizerName && (
              <>
                <UserRound className="h-4 w-4 text-primary" />
                <span>{payment.organizerName}</span>
                <span aria-hidden="true" className="text-text-muted">·</span>
              </>
            )}
            <span>{paymentTypeLabel(payment.paymentType)}</span>
          </p>

          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3 border-t border-border-subtle pt-4">
            <Info label="Payment method" value={payment.paymentMethod} />
            <Info label="Date" value={formatPaymentDate(payment.paidAt)} />
            {payment.receiptNumber && <Info label="Invoice" value={payment.receiptNumber} />}
          </div>

          {payment.refund.status !== "none" && (
            <p className="mt-3 text-xs leading-5 text-text-muted">
              Refund {refundStatusLabel(payment.refund.status).toLowerCase()}
              {payment.refund.requestedAt ? ` · requested ${formatPaymentDate(payment.refund.requestedAt)}` : ""}
              {payment.refund.completedAt ? ` · completed ${formatPaymentDate(payment.refund.completedAt)}` : ""}
              {payment.refund.reason ? ` · ${payment.refund.reason}` : ""}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end">
          <div className="sm:text-right">
            <p className="text-lg font-semibold text-text">{formatPaymentCurrency(payment.amount, payment.currency)}</p>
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
  const canViewEvent = Boolean(eventHref) && payment.paymentType !== "refund";
  const canDownloadReceipt = payment.paymentStatus === "paid" || payment.paymentStatus === "refunded";

  if (!canViewEvent && payment.paymentStatus !== "failed" && !canDownloadReceipt) return null;

  return (
    <div className="relative inline-block text-left xl:min-w-[180px]">
      <ActionButton type="button" variant="secondary" onClick={() => setIsOpen((current) => !current)}>
        Actions
        <ChevronDown className={`h-4 w-4 transition ${isOpen ? "rotate-180" : ""}`} />
      </ActionButton>

      {isOpen && (
        <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-border bg-background-elevated p-2 shadow-xl">
          {payment.paymentStatus === "failed" ? (
            <Link
              href={`/${locale}/contact-us`}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-border-subtle"
              onClick={() => setIsOpen(false)}
            >
              <LifeBuoy className="h-4 w-4" />Contact Support
            </Link>
          ) : (
            canViewEvent && (
              <Link
                href={eventHref}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-text transition hover:bg-border-subtle"
                onClick={() => setIsOpen(false)}
              >
                <ExternalLink className="h-4 w-4" />View Event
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
              <Download className="h-4 w-4" />Download receipt
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted">
        <CreditCard className="h-3.5 w-3.5 text-primary" />
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-medium text-text">{value}</p>
    </div>
  );
}
