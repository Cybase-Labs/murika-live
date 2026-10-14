import type { ManagedEventStatus } from "@/lib/dashboard/mock-managed-events";

export function statusTone(status: ManagedEventStatus) {
  if (status === "live_ready" || status === "replay_active" || status === "published") return "green";
  if (status === "draft") return "yellow";
  return "gray";
}

export function formatDateTime(date: string, time: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(`${date}T${time}:00`));
}

export function percent(value: number, max: number) {
  return max > 0 ? Math.round((value / max) * 100) : 0;
}
