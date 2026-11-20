import type { AudienceStreamAccessStatus } from "@/lib/dashboard/audience-types";

export function streamStatusLabel(status: AudienceStreamAccessStatus) {
  const labels: Record<AudienceStreamAccessStatus, string> = {
    live_available: "Live access available",
    upcoming: "Upcoming",
    active: "Active",
    completed: "Completed",
    pending: "Pending payment",
    refunded: "Refunded",
    failed: "Failed",
  };

  return labels[status];
}

export function streamStatusTone(status: AudienceStreamAccessStatus) {
  if (status === "live_available" || status === "active") return "green";
  if (status === "upcoming") return "blue";
  if (status === "pending") return "yellow";
  if (status === "refunded" || status === "failed") return "red";
  return "gray";
}

export function formatStreamDate(date: string, time?: string) {
  if (!date) return "Date to be announced";
  const value = new Date(time ? `${date}T${time}` : date);
  if (Number.isNaN(value.getTime())) return "Date to be announced";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(time
      ? {
          hour: "numeric",
          minute: "2-digit",
        }
      : {}),
  }).format(value);
}
