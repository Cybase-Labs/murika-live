"use client";

import { useCallback, useState } from "react";
import { ChevronRight } from "lucide-react";
import type { CreativeAnalytics } from "@/services/creative-dashboard";
import EventPayersDialog from "./EventPayersDialog";

type EventBreakdown = CreativeAnalytics["eventBreakdown"];

type Props = {
  events: EventBreakdown;
  totalRevenue: number;
  currencyCode?: string;
};

export default function EventPerformanceBreakdown({
  events,
  totalRevenue,
  currencyCode,
}: Props) {
  const [selectedEvent, setSelectedEvent] = useState<EventBreakdown[number] | null>(null);
  const closePayersDialog = useCallback(() => setSelectedEvent(null), []);
  const formatCurrency = (amount: number, code?: string) =>
    new Intl.NumberFormat("en-RW", {
      style: "currency",
      currency: code || "RWF",
      maximumFractionDigits: 0,
    }).format(amount);

  return (
    <section className="dashboard-card-flat">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:px-5">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Breakdown</p>
          <h2 className="mt-1 text-[15px] font-semibold text-text">Event performance</h2>
        </div>
        <span className="rounded-full border border-border bg-background-elevated px-3 py-1.5 text-xs font-medium text-text-secondary">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </div>

      {events.length ? (
        <div className="divide-y divide-border-subtle">
          {events.map((event) => {
            const share = totalRevenue > 0 ? (event.revenue / totalRevenue) * 100 : 0;

            return (
              <button
                type="button"
                key={event.eventId}
                onClick={() => setSelectedEvent(event)}
                aria-label={`View payers for ${event.title}`}
                className="group grid w-full gap-4 px-4 py-4 text-left transition-colors hover:bg-background-elevated/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] sm:items-center sm:px-5"
              >
                <div className="min-w-0">
                  <h3 className="truncate font-semibold text-text">{event.title}</h3>
                  <p className="mt-1 text-xs text-text-muted">
                    {event.startAt ? new Date(event.startAt).toLocaleDateString() : event.status}
                  </p>
                  <div className="mt-2 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-background-elevated">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(2, share))}%` }}
                    />
                  </div>
                  <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary sm:hidden">
                    View payers <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">{event.viewers.toLocaleString()}</p>
                  <p className="text-[11px] uppercase tracking-wide text-text-muted">Viewers</p>
                </div>
                <div>
                  <p className="text-sm font-semibold text-text">{event.accessSold.toLocaleString()}</p>
                  <p className="text-[11px] uppercase tracking-wide text-text-muted">Access sold</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-sm font-semibold text-text">
                    {formatCurrency(event.revenue, event.currency || currencyCode)}
                  </p>
                  <p className="text-[11px] uppercase tracking-wide text-text-muted">Revenue</p>
                </div>
                <span className="hidden items-center gap-1 justify-self-end whitespace-nowrap text-xs font-semibold text-primary group-hover:underline sm:inline-flex">
                  View payers <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="px-6 py-12 text-center">
          <p className="font-semibold text-text">Your event metrics will appear here</p>
          <p className="mt-2 text-sm text-text-muted">
            Once an event has views or access sales, its performance will be listed here.
          </p>
        </div>
      )}

      {selectedEvent ? (
        <EventPayersDialog event={selectedEvent} onClose={closePayersDialog} />
      ) : null}
    </section>
  );
}
