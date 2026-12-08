"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState } from "@/components/dashboard";
import { ApiErrorState } from "@/components/dashboard/ApiErrorState";
import { getAllCreativeAttendees, getAllEventAttendance } from "@/services/creative-dashboard";
import type { EventAttendee, EventAttendeeSummary } from "@/lib/dashboard/mock-attendees";
import AttendeeDetailsDrawer from "./AttendeeDetailsDrawer";
import AttendeeTableSection from "./AttendeeTableSection";
import EventAttendeesFilters, { type AttendeeFilters, type AttendeeTab } from "./EventAttendeesFilters";
import EventAttendeesHeader from "./EventAttendeesHeader";
import EventAttendeesMetrics from "./EventAttendeesMetrics";

type Props = { eventId: string };
const defaultFilters: AttendeeFilters = { search: "", paymentStatus: "all", watchStatus: "all", sort: "newest" };
const paymentState = (value: string): EventAttendee["paymentStatus"] => {
  const status = value.toUpperCase();
  if (status === "SUCCESS" || status === "PAID") return "paid";
  if (status === "REFUNDED") return "refunded";
  if (status === "PENDING") return "pending";
  return "failed";
};
const watchState = (value: string): EventAttendee["watchStatus"] => {
  const status = value.toUpperCase();
  if (status === "WATCHING") return "watching";
  if (status === "VIEWED") return "viewed";
  return status === "NOT_STARTED" ? "not_started" : "not_applicable";
};
function exportCsv(attendees: EventAttendee[], filename: string) {
  const columns: Array<[string, (attendee: EventAttendee) => string]> = [
    ["Name", (item) => item.name], ["Email", (item) => item.email], ["Phone", (item) => item.phone],
    ["Payment status", (item) => item.paymentStatus], ["Amount", (item) => String(item.amount)], ["Currency", (item) => item.currency],
    ["Transaction ID", (item) => item.transactionId], ["Check-in status", (item) => item.checkInStatus], ["Checked in at", (item) => item.checkedInAt || ""], ["Watch status", (item) => item.watchStatus],
  ];
  const escape = (value: string) => `"${String(value).replace(/^[=+@-]/, "'").replaceAll('"', '""')}"`;
  const csv = [columns.map(([label]) => escape(label)).join(","), ...attendees.map((item) => columns.map(([, getValue]) => escape(getValue(item))).join(","))].join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function EventAttendeesPageClient({ eventId }: Props) {
  const [activeTab, setActiveTab] = useState<AttendeeTab>("all");
  const [filters, setFilters] = useState(defaultFilters);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailsAttendee, setDetailsAttendee] = useState<EventAttendee | null>(null);
  const query = useQuery({ queryKey: ["creative-attendees", eventId], queryFn: async () => {
    const [attendanceResult, audienceResult] = await Promise.allSettled([getAllEventAttendance(eventId), getAllCreativeAttendees(eventId)]);
    if (attendanceResult.status === "rejected" && audienceResult.status === "rejected") throw attendanceResult.reason;
    return {
      attendance: attendanceResult.status === "fulfilled" ? attendanceResult.value : null,
      paidAudience: audienceResult.status === "fulfilled" ? audienceResult.value : null,
      partialError: attendanceResult.status === "rejected" ? attendanceResult.reason : audienceResult.status === "rejected" ? audienceResult.reason : null,
    };
  } });

  const rows = useMemo<EventAttendee[]>(() => {
    const merged = new Map<string, EventAttendee>();
    for (const item of query.data?.attendance?.data || []) {
      const key = item.userId || item.phone || item.id;
      merged.set(key, {
        id: item.id, eventId, name: item.name || "Audience member", email: item.email || "", phone: item.phone || "",
        ticketType: "Stream", accessType: "stream", paymentStatus: paymentState(item.paymentStatus),
        checkInStatus: item.checkInStatus === "CHECKED_IN" ? "checked_in" : "not_checked_in", watchStatus: watchState(item.watchStatus),
        ticketId: item.id, transactionId: item.transactionId || "", amount: Number(item.amountPaid || 0), currency: item.currency || "RWF",
        purchasedAt: item.purchasedAt || "", checkedInAt: item.checkedInAt || null, lastWatchAt: null,
      });
    }
    for (const item of query.data?.paidAudience?.data || []) {
      const key = item.userId || item.phone || item.id;
      const existing = merged.get(key);
      const paid: EventAttendee = {
        id: item.id, eventId, name: item.user?.names || existing?.name || "Audience member", email: item.user?.email || existing?.email || "", phone: item.user?.phone || item.phone || existing?.phone || "",
        ticketType: "Stream", accessType: "stream", paymentStatus: "paid", checkInStatus: existing?.checkInStatus || "not_applicable", watchStatus: existing?.watchStatus || "not_applicable",
        ticketId: item.id, transactionId: item.latestPayment?.id || existing?.transactionId || "", amount: Number(item.totalPaid || 0), currency: item.currency || "RWF",
        purchasedAt: item.latestPayment?.paidAt || existing?.purchasedAt || "", checkedInAt: existing?.checkedInAt || null, lastWatchAt: existing?.lastWatchAt || null,
      };
      merged.set(key, paid);
    }
    return [...merged.values()];
  }, [eventId, query.data]);

  const attendance = query.data?.attendance;
  const paidTotal = Math.max(attendance?.summary.paid || 0, query.data?.paidAudience?.total || 0);
  const event: EventAttendeeSummary = {
    id: eventId, title: attendance?.event.title || "Livestream", type: "virtual",
    date: attendance?.event.startAt?.slice(0, 10) || "Date unavailable", status: "published",
    totalAttendees: Math.max(attendance?.summary.total || 0, rows.length), paidAttendees: paidTotal,
    physicalTickets: 0, streamAccess: paidTotal, checkedIn: attendance?.summary.checkedIn || 0,
    pendingPayment: attendance?.summary.pending || 0, refunded: attendance?.summary.refunded || 0,
    replayViewers: 0, replayEnabled: false,
  };
  const filtered = useMemo(() => {
    const search = filters.search.trim().toLowerCase();
    return rows.filter((item) => {
      const matchesSearch = !search || [item.name, item.phone, item.email, item.ticketId, item.transactionId].join(" ").toLowerCase().includes(search);
      const matchesPayment = filters.paymentStatus === "all" || item.paymentStatus === filters.paymentStatus;
      const matchesWatch = filters.watchStatus === "all" || item.watchStatus === filters.watchStatus;
      const matchesTab = activeTab === "all" || activeTab === "stream" || (activeTab === "watching" && item.watchStatus === "watching") || (activeTab === "viewed" && item.watchStatus === "viewed") || (activeTab === "pending" && item.paymentStatus === "pending") || (activeTab === "refunded" && item.paymentStatus === "refunded");
      return matchesSearch && matchesPayment && matchesWatch && matchesTab;
    }).sort((a, b) => filters.sort === "name_az" ? a.name.localeCompare(b.name) : filters.sort === "paid_first" ? Number(b.paymentStatus === "paid") - Number(a.paymentStatus === "paid") : filters.sort === "watching_first" ? Number(b.watchStatus === "watching") - Number(a.watchStatus === "watching") : new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime());
  }, [activeTab, rows, filters]);

  if (query.isPending) return <p className="text-sm text-text-muted">Loading event audience…</p>;
  if (query.error) return <ApiErrorState error={query.error} resource="this event’s audience" onRetry={() => void query.refetch()} retrying={query.isFetching} />;
  if (!query.data) return <EmptyState title="Audience unavailable" description="No attendee response was returned." />;
  const totalPages = Math.max(Math.ceil(filtered.length / pageSize), 1);
  const safePage = Math.min(page, totalPages);
  const updateFilters = (next: AttendeeFilters) => { setFilters(next); setPage(1); setSelectedIds([]); };
  const eventFilePart = event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || eventId;
  return <section className="space-y-5">{query.data.partialError && <ApiErrorState compact error={query.data.partialError} resource="some audience details" onRetry={() => void query.refetch()} retrying={query.isFetching} />}<EventAttendeesHeader event={event} onExport={() => exportCsv(rows, `${eventFilePart}-audience.csv`)} /><EventAttendeesMetrics event={event} /><EventAttendeesFilters activeTab={activeTab} onTabChange={(tab) => { setActiveTab(tab); setPage(1); setSelectedIds([]); }} filters={filters} onFiltersChange={updateFilters} /><AttendeeTableSection attendees={filtered.slice((safePage - 1) * pageSize, safePage * pageSize)} selectedIds={selectedIds} onSelectedIdsChange={setSelectedIds} onViewDetails={setDetailsAttendee} onExportSelected={() => exportCsv(rows.filter((item) => selectedIds.includes(item.id)), `${eventFilePart}-selected-audience.csv`)} page={safePage} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} /><AttendeeDetailsDrawer attendee={detailsAttendee} onClose={() => setDetailsAttendee(null)} /></section>;
}
