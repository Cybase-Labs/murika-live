"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "@/components/dashboard";
import {
  type EventAttendee,
  getAttendeeEvent,
  getAttendeesForEvent,
} from "@/lib/dashboard/mock-attendees";
import AttendeeDetailsDrawer from "./AttendeeDetailsDrawer";
import AttendeeTableSection from "./AttendeeTableSection";
import EventAttendeesFilters, {
  type AttendeeFilters,
  type AttendeeTab,
} from "./EventAttendeesFilters";
import EventAttendeesHeader from "./EventAttendeesHeader";
import EventAttendeesMetrics from "./EventAttendeesMetrics";

type EventAttendeesPageClientProps = {
  eventId: string;
};

const defaultFilters: AttendeeFilters = {
  search: "",
  paymentStatus: "all",
  watchStatus: "all",
  sort: "newest",
};

export default function EventAttendeesPageClient({ eventId }: EventAttendeesPageClientProps) {
  const event = getAttendeeEvent(eventId);
  const allAttendees = useMemo(() => getAttendeesForEvent(eventId), [eventId]);
  const [activeTab, setActiveTab] = useState<AttendeeTab>("all");
  const [filters, setFilters] = useState<AttendeeFilters>(defaultFilters);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailsAttendee, setDetailsAttendee] = useState<EventAttendee | null>(null);

  const filteredAttendees = useMemo(() => {
    const search = filters.search.trim().toLowerCase();

    const filtered = allAttendees.filter((attendee) => {
      const matchesSearch =
        !search ||
        [
          attendee.name,
          attendee.phone,
          attendee.email,
          attendee.ticketId,
          attendee.transactionId,
        ]
          .join(" ")
          .toLowerCase()
          .includes(search);

      const matchesFilters =
        (filters.paymentStatus === "all" || attendee.paymentStatus === filters.paymentStatus) &&
        (filters.watchStatus === "all" || attendee.watchStatus === filters.watchStatus);

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "stream" && attendee.accessType === "stream") ||
        (activeTab === "watching" && attendee.watchStatus === "watching") ||
        (activeTab === "completed" && attendee.watchStatus === "completed") ||
        (activeTab === "pending" && attendee.paymentStatus === "pending") ||
        (activeTab === "refunded" && attendee.paymentStatus === "refunded");

      return matchesSearch && matchesFilters && matchesTab;
    });

    return filtered.sort((a, b) => {
      if (filters.sort === "name_az") return a.name.localeCompare(b.name);
      if (filters.sort === "paid_first") return Number(b.paymentStatus === "paid") - Number(a.paymentStatus === "paid");
      if (filters.sort === "watching_first") return Number(b.watchStatus === "watching") - Number(a.watchStatus === "watching");
      return new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime();
    });
  }, [activeTab, allAttendees, filters]);

  if (!event) {
    return (
      <EmptyState
        title="Stream audience not found"
        description="This livestream does not exist in the current mock audience dataset."
      />
    );
  }

  const totalPages = Math.max(Math.ceil(filteredAttendees.length / pageSize), 1);
  const safePage = Math.min(page, totalPages);
  const paginatedAttendees = filteredAttendees.slice((safePage - 1) * pageSize, safePage * pageSize);

  const updateFilters = (nextFilters: AttendeeFilters) => {
    setFilters(nextFilters);
    setPage(1);
    setSelectedIds([]);
  };

  return (
    <section className="space-y-5">
      <EventAttendeesHeader event={event} />
      <EventAttendeesMetrics event={event} />
      <div className="space-y-5">
        <EventAttendeesFilters
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setPage(1);
            setSelectedIds([]);
          }}
          filters={filters}
          onFiltersChange={updateFilters}
        />
        <AttendeeTableSection
          attendees={paginatedAttendees}
          selectedIds={selectedIds}
          onSelectedIdsChange={setSelectedIds}
          onViewDetails={setDetailsAttendee}
          page={safePage}
          pageSize={pageSize}
          total={filteredAttendees.length}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPage(1);
          }}
        />
      </div>
      <AttendeeDetailsDrawer attendee={detailsAttendee} onClose={() => setDetailsAttendee(null)} />
    </section>
  );
}
