"use client";

import { X } from "lucide-react";
import { StatusBadge } from "@/components/dashboard";
import type { EventAttendee } from "@/lib/dashboard/mock-attendees";
import { accessTone, labelize, paymentTone, watchTone } from "./attendee-utils";

type AttendeeDetailsDrawerProps = {
  attendee: EventAttendee | null;
  onClose: () => void;
};

export default function AttendeeDetailsDrawer({ attendee, onClose }: AttendeeDetailsDrawerProps) {
  if (!attendee) return null;

  return (
    <div className="fixed inset-0 z-[90] flex justify-end bg-black/70 backdrop-blur-sm">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Close details" onClick={onClose} />
      <aside className="relative h-full w-full max-w-xl overflow-y-auto border-l border-border bg-background-card p-5 shadow-xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-xl border border-border bg-background-elevated text-text transition hover:bg-border-subtle"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
        <div className="pr-12">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Viewer profile</p>
          <h2 className="mt-2 text-2xl font-semibold text-text">{attendee.name}</h2>
          <p className="mt-2 text-sm text-text-muted">{attendee.email} · {attendee.phone}</p>
        </div>

        <div className="mt-6 space-y-5">
          <Info title="Stream access information">
            <Row label="Access type" value={<StatusBadge label={attendee.accessType} tone={accessTone(attendee.accessType)} />} />
            <Row label="Access ID" value={attendee.ticketId} />
          </Info>
          <Info title="Payment information">
            <Row label="Status" value={<StatusBadge label={attendee.paymentStatus} tone={paymentTone(attendee.paymentStatus)} />} />
            <Row label="Transaction" value={attendee.transactionId || "No transaction"} />
            <Row label="Amount" value={`${attendee.currency} ${attendee.amount.toLocaleString()}`} />
          </Info>
          <Info title="Watch activity">
            <Row label="Watch status" value={<StatusBadge label={labelize(attendee.watchStatus)} tone={watchTone(attendee.watchStatus)} />} />
            <Row label="Last watch" value={attendee.lastWatchAt ? new Date(attendee.lastWatchAt).toLocaleString() : "No watch activity"} />
          </Info>
        </div>
      </aside>
    </div>
  );
}

function Info({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-background-elevated p-4">
      <h3 className="text-sm font-semibold text-text">{title}</h3>
      <div className="mt-3 space-y-2">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-text-muted">{label}</span>
      <span className="text-right font-semibold text-text">{value}</span>
    </div>
  );
}
