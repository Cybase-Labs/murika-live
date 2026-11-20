import type {
  AttendeeAccessType,
  AttendeeCheckInStatus,
  AttendeePaymentStatus,
  AttendeeWatchStatus,
} from "@/lib/dashboard/mock-attendees";

export function labelize(value: string) {
  return value.replaceAll("_", " ");
}

export function accessTone(accessType: AttendeeAccessType) {
  if (accessType === "physical") return "blue";
  if (accessType === "stream") return "purple";
  if (accessType === "hybrid") return "green";
  return "gray";
}

export function paymentTone(status: AttendeePaymentStatus) {
  if (status === "paid") return "green";
  if (status === "pending") return "yellow";
  if (status === "refunded") return "purple";
  return "red";
}

export function checkInTone(status: AttendeeCheckInStatus) {
  if (status === "checked_in") return "green";
  if (status === "not_checked_in") return "yellow";
  return "gray";
}

export function watchTone(status: AttendeeWatchStatus) {
  if (status === "completed" || status === "viewed") return "green";
  if (status === "watching") return "blue";
  if (status === "not_started") return "yellow";
  return "gray";
}
