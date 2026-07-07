export type AudiencePaymentType = "stream" | "refund";
export type AudiencePaymentMethod = "MTN MoMo" | "Airtel Money" | "Card" | "Bank Transfer";
export type AudiencePaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type AudienceRefundStatus = "none" | "requested" | "approved" | "processing" | "completed" | "rejected";

export type AudiencePayment = {
  id: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  organizerName: string;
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

export const mockAudiencePayments: AudiencePayment[] = [
  {
    id: "pay_001",
    eventId: "evt_001",
    eventSlug: "kigali-jazz-night-live",
    eventTitle: "Kigali Jazz Night Live",
    organizerName: "Murika Live",
    paymentType: "stream",
    amount: 12000,
    currency: "RWF",
    paymentMethod: "MTN MoMo",
    paymentStatus: "paid",
    transactionId: "TX-67468-0001",
    receiptNumber: "RCT-2026-0001",
    receiptUrl: "/receipts/pay-001.pdf",
    paidAt: "2026-07-03T14:20:00Z",
    refund: { status: "none", requestedAt: null, completedAt: null, reason: "" },
    publicEventUrl: "/events/kigali-jazz-night-live",
  },
  {
    id: "pay_002",
    eventId: "evt_002",
    eventSlug: "inkera-comedy-special",
    eventTitle: "Inkera Comedy Special",
    organizerName: "Inkera Studios",
    paymentType: "stream",
    amount: 8500,
    currency: "RWF",
    paymentMethod: "Card",
    paymentStatus: "paid",
    transactionId: "TX-67468-0002",
    receiptNumber: "RCT-2026-0002",
    receiptUrl: "/receipts/pay-002.pdf",
    paidAt: "2026-06-28T09:05:00Z",
    refund: { status: "none", requestedAt: null, completedAt: null, reason: "" },
    publicEventUrl: "/events/inkera-comedy-special",
  },
  {
    id: "pay_003",
    eventId: "evt_003",
    eventSlug: "rwandan-dance-night-live",
    eventTitle: "Rwandan Dance Night Live",
    organizerName: "Kigali Arts Collective",
    paymentType: "stream",
    amount: 10000,
    currency: "RWF",
    paymentMethod: "Airtel Money",
    paymentStatus: "paid",
    transactionId: "TX-67468-0003",
    receiptNumber: "RCT-2026-0003",
    receiptUrl: "/receipts/pay-003.pdf",
    paidAt: "2026-07-01T11:42:00Z",
    refund: { status: "none", requestedAt: null, completedAt: null, reason: "" },
    publicEventUrl: "/events/rwandan-dance-night-live",
  },
  {
    id: "pay_004",
    eventId: "evt_004",
    eventSlug: "kigali-design-talk-live",
    eventTitle: "Kigali Design Talk Live",
    organizerName: "Design Rwanda",
    paymentType: "stream",
    amount: 6000,
    currency: "RWF",
    paymentMethod: "Card",
    paymentStatus: "paid",
    transactionId: "TX-67468-0004",
    receiptNumber: "RCT-2026-0004",
    receiptUrl: "/receipts/pay-004.pdf",
    paidAt: "2026-06-30T16:15:00Z",
    refund: { status: "requested", requestedAt: "2026-07-03T17:00:00Z", completedAt: null, reason: "Duplicate stream access purchase" },
    publicEventUrl: "/events/kigali-design-talk-live",
  },
  {
    id: "pay_007",
    eventId: "evt_008",
    eventSlug: "gospel-evening-live",
    eventTitle: "Gospel Evening Live",
    organizerName: "Urumuri Events",
    paymentType: "refund",
    amount: 7000,
    currency: "RWF",
    paymentMethod: "MTN MoMo",
    paymentStatus: "refunded",
    transactionId: "TX-67468-0007",
    receiptNumber: "RCT-2026-0007",
    receiptUrl: "/receipts/pay-007.pdf",
    paidAt: "2026-05-30T13:45:00Z",
    refund: {
      status: "completed",
      requestedAt: "2026-06-02T10:00:00Z",
      completedAt: "2026-06-04T12:30:00Z",
      reason: "Event rescheduled",
    },
    publicEventUrl: "/events/gospel-evening-live",
  },
  {
    id: "pay_008",
    eventId: "evt_006",
    eventSlug: "poetry-after-dark-live",
    eventTitle: "Poetry After Dark Live",
    organizerName: "Spoken Kigali",
    paymentType: "stream",
    amount: 3000,
    currency: "RWF",
    paymentMethod: "Card",
    paymentStatus: "failed",
    transactionId: "TX-67468-0008",
    receiptNumber: "",
    receiptUrl: "",
    paidAt: "2026-06-20T08:25:00Z",
    refund: { status: "none", requestedAt: null, completedAt: null, reason: "" },
    publicEventUrl: "/events/poetry-after-dark-live",
  },
  {
    id: "pay_009",
    eventId: "evt_009",
    eventSlug: "afro-fusion-live",
    eventTitle: "Afro Fusion Live",
    organizerName: "Kigali Sound Lab",
    paymentType: "stream",
    amount: 9000,
    currency: "RWF",
    paymentMethod: "Bank Transfer",
    paymentStatus: "pending",
    transactionId: "TX-67468-0009",
    receiptNumber: "",
    receiptUrl: "",
    paidAt: "2026-07-02T15:40:00Z",
    refund: { status: "none", requestedAt: null, completedAt: null, reason: "" },
    publicEventUrl: "/events/afro-fusion-live",
  },
];

export const mockAudiencePaymentMethods: AudiencePaymentMethodRecord[] = [
  {
    id: "method_001",
    type: "momo",
    label: "MTN MoMo",
    maskedIdentifier: "+250 78***4321",
    isDefault: true,
    lastUsedAt: "2026-07-03T14:20:00Z",
  },
  {
    id: "method_002",
    type: "airtel_money",
    label: "Airtel Money",
    maskedIdentifier: "+250 73***9172",
    isDefault: false,
    lastUsedAt: "2026-06-13T11:42:00Z",
  },
  {
    id: "method_003",
    type: "card",
    label: "Visa / Mastercard",
    maskedIdentifier: "Visa ending 4242",
    isDefault: false,
    lastUsedAt: "2026-06-28T09:05:00Z",
  },
  {
    id: "method_004",
    type: "bank",
    label: "Bank Transfer",
    maskedIdentifier: "BK **** 0918",
    isDefault: false,
    lastUsedAt: "2026-07-02T15:40:00Z",
  },
];

export function formatPaymentCurrency(value: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
