"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getCreativeAttendees } from "@/services/creative-dashboard";
import type { CreativeAnalytics } from "@/services/creative-dashboard";

type EventBreakdownItem = CreativeAnalytics["eventBreakdown"][number];

type Props = {
  event: EventBreakdownItem;
  onClose: () => void;
};

const PAGE_SIZE = 20;

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: currency || "RWF",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function EventPayersDialog({ event, onClose }: Props) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (keyboardEvent: KeyboardEvent) => {
      if (keyboardEvent.key === "Escape") onClose();
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const query = useQuery({
    queryKey: ["creative-event-attendees", event.eventId, page, debouncedSearch],
    queryFn: () =>
      getCreativeAttendees(event.eventId, {
        page,
        limit: PAGE_SIZE,
        search: debouncedSearch || undefined,
      }),
  });

  const attendees = query.data?.data || [];
  const start = attendees.length ? (query.data!.page - 1) * query.data!.limit + 1 : 0;
  const end = attendees.length ? start + attendees.length - 1 : 0;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-payers-title"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[24px] border border-border bg-background-card text-text shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">Paid viewers</p>
            <h2 id="event-payers-title" className="mt-1 truncate text-lg font-semibold text-text">
              {event.title}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Distinct people with successful payments for this livestream.
              {query.data ? ` ${query.data.total.toLocaleString()} total.` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payer list"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-text-muted transition hover:bg-background-elevated hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="border-b border-border-subtle px-5 py-4 sm:px-6">
          <label className="block">
            <span className="sr-only">Search payers by phone number</span>
            <input
              type="search"
              value={search}
              onChange={(inputEvent) => setSearch(inputEvent.target.value)}
              placeholder="Search by phone number"
              className="w-full max-w-sm rounded-xl border border-border bg-background-elevated px-3.5 py-2.5 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60"
            />
          </label>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          {query.isPending ? (
            <p className="px-6 py-12 text-center text-sm text-text-muted">Loading paid viewers…</p>
          ) : query.error ? (
            <div className="p-4 sm:p-6">
              <ApiErrorState
                compact
                error={query.error}
                resource="event payers"
                onRetry={() => void query.refetch()}
                retrying={query.isFetching}
              />
            </div>
          ) : attendees.length ? (
            <table className="w-full min-w-[740px] border-collapse text-left text-sm">
              <thead className="sticky top-0 z-10 bg-background-card text-[11px] uppercase tracking-wide text-text-muted">
                <tr className="border-b border-border-subtle">
                  <th scope="col" className="px-4 py-3 font-semibold sm:px-5">Name</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Phone</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Email</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Total paid</th>
                  <th scope="col" className="px-3 py-3 text-right font-semibold">Payments</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Last payment</th>
                  <th scope="col" className="px-3 py-3 font-semibold">Method</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {attendees.map((attendee) => (
                  <tr key={attendee.id} className="transition-colors hover:bg-background-elevated/50">
                    <td className="max-w-[170px] truncate px-4 py-3.5 font-medium text-text sm:px-5">
                      {attendee.user?.names || "Audience member"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-text-secondary">
                      {attendee.user?.phone || attendee.phone || "—"}
                    </td>
                    <td className="max-w-[170px] truncate px-3 py-3.5 text-text-secondary">
                      {attendee.user?.email || "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold text-text">
                      {formatCurrency(attendee.totalPaid, attendee.currency)}
                    </td>
                    <td className="px-3 py-3.5 text-right text-text-secondary">
                      {attendee.successfulPayments.toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-text-secondary">
                      {formatDate(attendee.latestPayment?.paidAt)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-text-secondary">
                      {attendee.latestPayment?.paymentMethod || attendee.latestPayment?.provider || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="px-6 py-12 text-center">
              <p className="font-semibold text-text">
                {debouncedSearch ? "No payers match this phone number" : "No paid viewers yet"}
              </p>
              <p className="mt-2 text-sm text-text-muted">
                {debouncedSearch
                  ? "Try another phone number."
                  : "People with successful payments for this event will appear here."}
              </p>
            </div>
          )}
        </div>

        {query.data ? (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-5 py-3.5 sm:px-6">
            <p className="text-xs text-text-muted">
              Showing {start}–{end} of {query.data.total.toLocaleString()} payers
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage(query.data!.page - 1)}
                disabled={!query.data.hasPrevPage || query.isFetching}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text transition hover:bg-background-elevated disabled:cursor-not-allowed disabled:opacity-45"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="px-1 text-xs text-text-muted">
                Page {query.data.page} of {Math.max(query.data.totalPages, 1)}
              </span>
              <button
                type="button"
                onClick={() => setPage(query.data!.page + 1)}
                disabled={!query.data.hasNextPage || query.isFetching}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-text transition hover:bg-background-elevated disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </footer>
        ) : null}
      </section>
    </div>
  );
}
