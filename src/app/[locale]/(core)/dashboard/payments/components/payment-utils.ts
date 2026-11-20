import type {
  AudiencePayment,
  AudiencePaymentStatus,
  AudiencePaymentType,
  AudienceRefundStatus,
} from "@/lib/dashboard/audience-types";

export type PaymentTab =
  | "all"
  | "stream"
  | "gift"
  | "vod"
  | "paid"
  | "pending"
  | "refund"
  | "failed";

export function paymentTypeLabel(type: AudiencePaymentType) {
  const labels: Record<AudiencePaymentType, string> = {
    stream: "Livestream access",
    gift: "Gift",
    vod: "Video on demand",
    refund: "Refund",
  };

  return labels[type];
}

export function paymentStatusLabel(status: AudiencePaymentStatus) {
  const labels: Record<AudiencePaymentStatus, string> = {
    paid: "Paid",
    pending: "Pending",
    failed: "Failed",
    refunded: "Refunded",
  };

  return labels[status];
}

export function refundStatusLabel(status: AudienceRefundStatus) {
  const labels: Record<AudienceRefundStatus, string> = {
    none: "None",
    requested: "Requested",
    approved: "Approved",
    processing: "Processing",
    completed: "Completed",
    rejected: "Rejected",
  };

  return labels[status];
}

export function paymentStatusTone(status: AudiencePaymentStatus) {
  if (status === "paid") return "green";
  if (status === "pending") return "yellow";
  if (status === "refunded") return "purple";
  return "red";
}

export function refundStatusTone(status: AudienceRefundStatus) {
  if (status === "completed" || status === "approved") return "green";
  if (status === "requested" || status === "processing") return "yellow";
  if (status === "rejected") return "red";
  return "gray";
}

export function matchesPaymentTab(payment: AudiencePayment, tab: PaymentTab) {
  if (tab === "all") return true;
  if (tab === "paid") return payment.paymentStatus === "paid";
  if (tab === "pending") return payment.paymentStatus === "pending";
  if (tab === "failed") return payment.paymentStatus === "failed";
  if (tab === "refund") return payment.paymentType === "refund" || payment.paymentStatus === "refunded" || payment.refund.status !== "none";
  if (tab === "gift" || tab === "vod") return payment.paymentType === tab;
  return payment.paymentType === tab;
}

export function formatPaymentDate(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}
