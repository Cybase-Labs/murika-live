import type { DashboardEventType } from "./mock-events";

export type AttendeeAccessType = "physical" | "stream" | "hybrid" | "replay";
export type AttendeeTicketType = "VIP" | "Regular" | "General" | "Stream" | "Replay";
export type AttendeePaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type AttendeeCheckInStatus = "checked_in" | "not_checked_in" | "not_applicable";
export type AttendeeWatchStatus = "not_started" | "watching" | "viewed" | "completed" | "not_applicable";

export type EventAttendeeSummary = {
  id: string;
  title: string;
  type: DashboardEventType;
  date: string;
  status: "draft" | "published" | "live_ready" | "completed" | "replay_active";
  totalAttendees: number;
  paidAttendees: number;
  physicalTickets: number;
  streamAccess: number;
  checkedIn: number;
  pendingPayment: number;
  refunded: number;
  replayViewers: number;
  replayEnabled: boolean;
};

export type EventAttendee = {
  id: string;
  eventId: string;
  name: string;
  email: string;
  phone: string;
  ticketType: AttendeeTicketType;
  accessType: AttendeeAccessType;
  paymentStatus: AttendeePaymentStatus;
  checkInStatus: AttendeeCheckInStatus;
  watchStatus: AttendeeWatchStatus;
  ticketId: string;
  transactionId: string;
  amount: number;
  currency: string;
  purchasedAt: string;
  checkedInAt: string | null;
  lastWatchAt: string | null;
};

export const mockAttendeeEvents: EventAttendeeSummary[] = [
  {
    id: "evt_001",
    title: "Kigali Jazz Night Live",
    type: "virtual",
    date: "2026-07-18",
    status: "live_ready",
    totalAttendees: 842,
    paidAttendees: 812,
    physicalTickets: 0,
    streamAccess: 842,
    checkedIn: 0,
    pendingPayment: 30,
    refunded: 6,
    replayViewers: 0,
    replayEnabled: false,
  },
];

const names = [
  "Aline Mukamana",
  "Jean Claude Ntwali",
  "Grace Uwase",
  "Patrick Niyonsaba",
  "Diane Ishimwe",
  "Eric Mugisha",
  "Claudine Uwera",
  "Kevin Manzi",
  "Nadia Umutoni",
  "Samuel Rukundo",
  "Bella Iradukunda",
  "Olivier Habimana",
];

const paymentStatuses: AttendeePaymentStatus[] = ["paid", "paid", "paid", "pending", "failed", "refunded"];
const watchStatuses: AttendeeWatchStatus[] = ["not_started", "watching", "completed"];

export const mockEventAttendees: EventAttendee[] = Array.from({ length: 72 }, (_, index) => {
  const accessType: AttendeeAccessType = "stream";
  const ticketType: AttendeeTicketType = "Stream";
  const paymentStatus = paymentStatuses[index % paymentStatuses.length];
  const name = names[index % names.length];
  const idNumber = String(index + 1).padStart(4, "0");

  return {
    id: `att_${idNumber}`,
    eventId: "evt_001",
    name,
    email: `${name.toLowerCase().replaceAll(" ", ".")}${index}@example.com`,
    phone: `+250 78${String(1000000 + index * 377).slice(0, 7)}`,
    ticketType,
    accessType,
    paymentStatus,
    checkInStatus: "not_applicable",
    watchStatus: watchStatuses[index % watchStatuses.length],
    ticketId: `MUR-LIVE-${idNumber}`,
    transactionId: paymentStatus === "failed" ? "" : `TX-${Date.now().toString().slice(-5)}-${idNumber}`,
    amount: 12000,
    currency: "RWF",
    purchasedAt: `2026-06-${String((index % 24) + 1).padStart(2, "0")}T${String((index % 12) + 8).padStart(2, "0")}:15:00Z`,
    checkedInAt: null,
    lastWatchAt: `2026-07-18T${String((index % 4) + 20).padStart(2, "0")}:40:00Z`,
  };
});

export function getAttendeeEvent(eventId: string) {
  return mockAttendeeEvents.find((event) => event.id === eventId) ?? null;
}

export function getAttendeesForEvent(eventId: string) {
  return mockEventAttendees.filter((attendee) => attendee.eventId === eventId);
}
