export type AudienceStreamPaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type AudienceStreamAccessStatus =
  | "live_available"
  | "upcoming"
  | "active"
  | "completed"
  | "pending"
  | "refunded"
  | "failed";

export type AudienceTicket = {
  id: string;
  eventId?: string;
  eventSlug: string;
  eventTitle: string;
  organizerName?: string;
  coverImage: string;
  eventDate: string;
  eventTime: string;
  accessType: "stream";
  paymentStatus: AudienceStreamPaymentStatus;
  ticketStatus: AudienceStreamAccessStatus;
  amountPaid: number;
  currency: string;
  paymentMethod: string;
  receiptUrl: string;
  receiptNumber?: string;
  purchasedAt: string;
};

export type AudiencePaymentType = "stream" | "gift" | "vod" | "refund";
export type AudiencePaymentMethod = string;
export type AudiencePaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type AudienceRefundStatus =
  | "none"
  | "requested"
  | "approved"
  | "processing"
  | "completed"
  | "rejected";

export type AudiencePayment = {
  id: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  organizerName?: string;
  paymentType: AudiencePaymentType;
  amount: number;
  currency: string;
  paymentMethod: AudiencePaymentMethod;
  paymentStatus: AudiencePaymentStatus;
  transactionId: string;
  receiptNumber: string;
  receiptUrl: string;
  paidAt: string;
  refund: {
    status: AudienceRefundStatus;
    requestedAt: string | null;
    completedAt: string | null;
    reason: string;
  };
  publicEventUrl: string;
};

export type AudiencePaymentMethodRecord = {
  id: string;
  type: "momo" | "airtel_money" | "card" | "bank";
  label: string;
  maskedIdentifier: string;
  isDefault: boolean;
  lastUsedAt: string;
};

export type AudienceDashboardSummary = {
  activeStreamAccess: number;
  upcomingStreams: number;
  liveAccessAvailable: number;
  totalSpent: number;
  currency: string;
};

export function formatAudienceCurrency(value: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export const formatPaymentCurrency = formatAudienceCurrency;
