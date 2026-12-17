import type { Event } from "@/services/events";
import type { DashboardEvent, DashboardEventStatus } from "./mock-events";

export function toDashboardEvent(event: Event): DashboardEvent {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const now = Date.now();
  const date = Number.isNaN(start.getTime())
    ? ""
    : `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}-${String(start.getDate()).padStart(2, "0")}`;
  const time = Number.isNaN(start.getTime())
    ? ""
    : `${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}`;
  let status: DashboardEventStatus;

  if (event.status === "DRAFT") {
    status = "draft";
  } else if (
    event.status === "CANCELLED" ||
    event.status === "CLOSED" ||
    end.getTime() < now
  ) {
    status = "completed";
  } else {
    status = "upcoming";
  }

  return {
    id: event.id,
    slug: event.slug || event.id,
    title: event.title,
    description: event.description || "",
    type:
      event.format === "IN_PERSON"
        ? "in_person"
        : event.format === "HYBRID"
          ? "hybrid"
          : "virtual",
    status,
    rawStatus: event.status,
    startAt: event.startAt,
    endAt: event.endAt,
    coverImage: event.coverImageUrl || "",
    isLivestream: event.isLivestream ?? false,
    date,
    time,
    venue:
      event.location ||
      event.city ||
      event.address ||
      (event.format === "VIRTUAL" ? "Online" : "Location not set"),
    totalAttendees: 0,
    physicalTicketsSold: 0,
    streamAccessSold: 0,
    revenue: 0,
    ticketGoal: event.capacity || 0,
    replayEnabled: false,
    payoutStatus: "pending",
    stream: {
      rtmpUrl: "",
      streamKey: "",
      status: "not_ready",
    },
  };
}
