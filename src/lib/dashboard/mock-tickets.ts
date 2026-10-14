export type AudienceStreamPaymentStatus = "paid" | "pending" | "failed" | "refunded";
export type AudienceStreamAccessStatus =
  | "live_available"
  | "upcoming"
  | "active"
  | "completed"
  | "refunded"
  | "failed";

export type AudienceTicket = {
  id: string;
  eventId: string;
  eventSlug: string;
  eventTitle: string;
  organizerName: string;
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
  purchasedAt: string;
};

export const mockAudienceTickets: AudienceTicket[] = [
  {
    id: "aud_stream_001",
    eventId: "evt_001",
    eventSlug: "kigali-jazz-night-live",
    eventTitle: "Kigali Jazz Night Live",
    organizerName: "Murika Live",
    coverImage: "/images/auth/122879.jpg.jpeg",
    eventDate: "2026-07-18",
    eventTime: "20:00",
    accessType: "stream",
    paymentStatus: "paid",
    ticketStatus: "live_available",
    amountPaid: 12000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "/receipts/aud-stream-001.pdf",
    purchasedAt: "2026-06-19T14:20:00Z",
  },
  {
    id: "aud_stream_002",
    eventId: "evt_002",
    eventSlug: "inkera-comedy-special",
    eventTitle: "Inkera Comedy Special",
    organizerName: "Inkera Studios",
    coverImage: "/images/auth/478755.jpg.jpeg",
    eventDate: "2026-07-26",
    eventTime: "19:30",
    accessType: "stream",
    paymentStatus: "paid",
    ticketStatus: "upcoming",
    amountPaid: 8500,
    currency: "RWF",
    paymentMethod: "Card",
    receiptUrl: "/receipts/aud-stream-002.pdf",
    purchasedAt: "2026-06-28T09:05:00Z",
  },
  {
    id: "aud_stream_003",
    eventId: "evt_003",
    eventSlug: "rwandan-dance-night-live",
    eventTitle: "Rwandan Dance Night Live",
    organizerName: "Kigali Arts Collective",
    coverImage: "/images/auth/605795.jpg.jpeg",
    eventDate: "2026-07-12",
    eventTime: "21:00",
    accessType: "stream",
    paymentStatus: "paid",
    ticketStatus: "active",
    amountPaid: 10000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "/receipts/aud-stream-003.pdf",
    purchasedAt: "2026-07-01T11:42:00Z",
  },
  {
    id: "aud_stream_004",
    eventId: "evt_004",
    eventSlug: "kigali-design-talk-live",
    eventTitle: "Kigali Design Talk Live",
    organizerName: "Design Rwanda",
    coverImage: "/images/auth/782424.jpg.jpeg",
    eventDate: "2026-08-08",
    eventTime: "17:00",
    accessType: "stream",
    paymentStatus: "pending",
    ticketStatus: "upcoming",
    amountPaid: 6000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "",
    purchasedAt: "2026-07-03T16:15:00Z",
  },
  {
    id: "aud_stream_005",
    eventId: "evt_005",
    eventSlug: "sound-of-nyamirambo-live",
    eventTitle: "Sound of Nyamirambo Live",
    organizerName: "Nyamirambo Sessions",
    coverImage: "/images/auth/881245.jpg.jpeg",
    eventDate: "2026-06-24",
    eventTime: "18:00",
    accessType: "stream",
    paymentStatus: "paid",
    ticketStatus: "completed",
    amountPaid: 7000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "/receipts/aud-stream-005.pdf",
    purchasedAt: "2026-06-12T10:10:00Z",
  },
  {
    id: "aud_stream_006",
    eventId: "evt_006",
    eventSlug: "poetry-after-dark-live",
    eventTitle: "Poetry After Dark Live",
    organizerName: "Spoken Kigali",
    coverImage: "/images/auth/955240.jpg.jpeg",
    eventDate: "2026-06-21",
    eventTime: "20:30",
    accessType: "stream",
    paymentStatus: "failed",
    ticketStatus: "failed",
    amountPaid: 3000,
    currency: "RWF",
    paymentMethod: "Card",
    receiptUrl: "",
    purchasedAt: "2026-06-20T08:25:00Z",
  },
  {
    id: "aud_stream_007",
    eventId: "evt_007",
    eventSlug: "future-of-fashion-live",
    eventTitle: "Future of Fashion Live",
    organizerName: "Collectif Mode",
    coverImage: "/images/auth/100694.jpg.jpeg",
    eventDate: "2026-07-30",
    eventTime: "18:30",
    accessType: "stream",
    paymentStatus: "paid",
    ticketStatus: "upcoming",
    amountPaid: 10000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "/receipts/aud-stream-007.pdf",
    purchasedAt: "2026-07-03T12:10:00Z",
  },
  {
    id: "aud_stream_008",
    eventId: "evt_008",
    eventSlug: "gospel-evening-live",
    eventTitle: "Gospel Evening Live",
    organizerName: "Urumuri Events",
    coverImage: "/images/auth/640495.jpg.jpeg",
    eventDate: "2026-06-04",
    eventTime: "19:00",
    accessType: "stream",
    paymentStatus: "refunded",
    ticketStatus: "refunded",
    amountPaid: 7000,
    currency: "RWF",
    paymentMethod: "Mobile Money",
    receiptUrl: "/receipts/aud-stream-008.pdf",
    purchasedAt: "2026-05-30T13:45:00Z",
  },
];

export function formatAudienceCurrency(value: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
