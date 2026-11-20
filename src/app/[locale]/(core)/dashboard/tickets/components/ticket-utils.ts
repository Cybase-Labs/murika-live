import type {
  AudienceStreamAccessStatus,
  AudienceStreamPaymentStatus,
  AudienceTicket,
} from "@/lib/dashboard/audience-types";

export type TicketTab = "all" | "upcoming" | "live" | "active" | "completed" | "refunded" | "failed";

export function ticketStatusLabel(status: AudienceStreamAccessStatus) {
  const labels: Record<AudienceStreamAccessStatus, string> = {
    active: "Active",
    upcoming: "Upcoming",
    live_available: "Live access available",
    completed: "Completed",
    pending: "Pending payment",
    refunded: "Refunded",
    failed: "Failed",
  };

  return labels[status];
}

export function paymentStatusLabel(status: AudienceStreamPaymentStatus) {
  const labels: Record<AudienceStreamPaymentStatus, string> = {
    paid: "Paid",
    pending: "Pending payment",
    failed: "Failed",
    refunded: "Refunded",
  };

  return labels[status];
}

export function statusTone(status: AudienceStreamAccessStatus) {
  if (status === "live_available" || status === "active") return "green";
  if (status === "upcoming") return "blue";
  if (status === "refunded" || status === "failed") return "red";
  return "gray";
}

export function paymentTone(status: AudienceStreamPaymentStatus) {
  if (status === "paid") return "green";
  if (status === "pending") return "yellow";
  if (status === "refunded") return "purple";
  return "red";
}

export function matchesTicketTab(ticket: AudienceTicket, tab: TicketTab) {
  if (tab === "all") return true;
  if (tab === "upcoming") return ticket.ticketStatus === "upcoming";
  if (tab === "live") return ticket.ticketStatus === "live_available";
  if (tab === "active") return ticket.ticketStatus === "active";
  if (tab === "completed") return ticket.ticketStatus === "completed";
  if (tab === "refunded") return ticket.ticketStatus === "refunded" || ticket.paymentStatus === "refunded";
  if (tab === "failed") return ticket.ticketStatus === "failed" || ticket.paymentStatus === "failed";
  return true;
}

export function ticketSortPriority(ticket: AudienceTicket) {
  if (ticket.ticketStatus === "live_available") return 0;
  if (ticket.ticketStatus === "upcoming") return 1;
  if (ticket.ticketStatus === "active") return 2;
  if (ticket.ticketStatus === "completed") return 3;
  if (ticket.ticketStatus === "failed") return 4;
  if (ticket.ticketStatus === "refunded") return 6;
  return 7;
}

export function formatTicketDate(date: string, time: string) {
  if (!date) return "Date to be announced";
  const value = new Date(`${date}T${time}`);
  if (Number.isNaN(value.getTime())) return "Date to be announced";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(value);
}
