"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { ChevronDown, CreditCard, Download, ExternalLink, LifeBuoy, RefreshCw, RotateCcw, UserRound } from "lucide-react";
import { ActionButton, StatusBadge } from "@/components/dashboard";
import { formatPaymentCurrency, type AudiencePayment } from "@/lib/dashboard/mock-payments";
import {
  formatPaymentDate,
  paymentStatusLabel,
  paymentStatusTone,
  paymentTypeLabel,
  refundStatusLabel,
  refundStatusTone,
} from "./payment-utils";

export default function PaymentRecordCard({ payment }: { payment: AudiencePayment }) {
  return (
    <article className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 shadow-2xl shadow-black/15 md:p-6">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <StatusBadge label={paymentTypeLabel(payment.paymentType)} tone="blue" />
            <StatusBadge label={paymentStatusLabel(payment.paymentStatus)} tone={paymentStatusTone(payment.paymentStatus)} />
            {payment.refund.status !== "none" && (
              <StatusBadge label={`Refund ${refundStatusLabel(payment.refund.status)}`} tone={refundStatusTone(payment.refund.status)} />
            )}
          </div>

          <h2 className="mt-4 text-xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
            {payment.eventTitle}
          </h2>
          <p className="mt-2 flex items-center gap-2 text-sm text-zinc-400">
            <UserRound className="h-4 w-4 text-primary" />
            {payment.organizerName}
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <Info label="Amount" value={formatPaymentCurrency(payment.amount, payment.currency)} />
            <Info label="Method" value={payment.paymentMethod} />
            <Info label="Transaction" value={payment.transactionId || "No transaction"} />
            <Info label="Receipt" value={payment.receiptNumber || "Not issued"} />
            <Info label="Date paid" value={formatPaymentDate(payment.paidAt)} />
          </div>

          {payment.refund.status !== "none" && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <p className="text-sm font-bold text-white">Refund status</p>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                {refundStatusLabel(payment.refund.status)}
                {payment.refund.requestedAt ? ` · requested ${formatPaymentDate(payment.refund.requestedAt)}` : ""}
                {payment.refund.completedAt ? ` · completed ${formatPaymentDate(payment.refund.completedAt)}` : ""}
              </p>
              {payment.refund.reason && <p className="mt-1 text-sm text-zinc-500">{payment.refund.reason}</p>}
            </div>
          )}
        </div>

        <PaymentActions payment={payment} />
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
            <>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
              >
                <RefreshCw className="h-4 w-4" />Retry Payment
              </button>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
              >
                <LifeBuoy className="h-4 w-4" />Contact Support
              </button>
            </>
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
              {(payment.paymentType === "refund" || payment.paymentStatus === "refunded" || payment.refund.status !== "none") && (
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-bold text-white transition hover:bg-white/[0.08]"
                >
                  <RotateCcw className="h-4 w-4" />View Refund Details
                </button>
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
    <div className="rounded-2xl bg-white/[0.035] p-4">
      <p className="flex items-center gap-2 text-xs font-semibold text-zinc-500">
        <CreditCard className="h-4 w-4 text-primary" />
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-bold text-white">{value}</p>
    </div>
  );
}
