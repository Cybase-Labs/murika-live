import { mockCreativeEvents, type DashboardEvent } from "./mock-events";

export type CreativeSummary = {
  totalStreams: number;
  upcomingStreams: number;
  totalViewers: number;
  totalRevenue: number;
  availablePayout: number;
  liveReady: number;
};

export type StreamReadiness = {
  eventId: string;
  eventTitle: string;
  streamStatus: "not_configured" | "ready" | "receiving_signal" | "live" | "ended";
  credentialsGenerated: boolean;
  lastSignalReceivedAt: string | null;
  obsNote: string;
};

export type ViewerActivity = {
  id: string;
  viewerName: string;
  eventTitle: string;
  type: "stream_purchased" | "refund_requested" | "access_resent" | "stream_started" | "signal_tested";
  status: string;
  createdAt: string;
};

export type RevenueSnapshot = {
  monthlyRevenue: number;
  availablePayout: number;
  pendingClearance: number;
  platformFees: number;
  refundDeductions: number;
};

export type AnalyticsSnapshot = {
  bestPerformingEvent: string;
  highestConversionEvent: string;
  liveViewers: number;
  averageWatchTime: string;
  streamConversionRate: string;
};

export const creativeOverviewEvents: DashboardEvent[] = mockCreativeEvents;

export const creativeSummary: CreativeSummary = {
  totalStreams: creativeOverviewEvents.length,
  upcomingStreams: creativeOverviewEvents.filter((event) => event.status === "upcoming" || event.status === "live_ready").length,
  totalViewers: creativeOverviewEvents.reduce((sum, event) => sum + event.streamAccessSold, 0),
  totalRevenue: creativeOverviewEvents.reduce((sum, event) => sum + event.revenue, 0),
  availablePayout: 12470000,
  liveReady: creativeOverviewEvents.filter((event) => event.status === "live_ready").length,
};

export const streamReadiness: StreamReadiness[] = [
  {
    eventId: "evt_001",
    eventTitle: "Kigali Jazz Night Live",
    streamStatus: "ready",
    credentialsGenerated: true,
    lastSignalReceivedAt: "2026-07-03T09:24:00Z",
    obsNote: "RTMP credentials are ready. Run one final OBS test before going live.",
  },
  {
    eventId: "evt_002",
    eventTitle: "Rwanda Comedy Room: July Edition",
    streamStatus: "not_configured",
    credentialsGenerated: true,
    lastSignalReceivedAt: null,
    obsNote: "No signal received yet. Share credentials with the production operator.",
  },
  {
    eventId: "evt_005",
    eventTitle: "New Wave Producers Lab",
    streamStatus: "ready",
    credentialsGenerated: true,
    lastSignalReceivedAt: "2026-07-02T15:15:00Z",
    obsNote: "Signal test passed. Encoder settings look healthy.",
  },
];

export const viewerActivity: ViewerActivity[] = [
  { id: "act_1", viewerName: "Aline Mukamana", eventTitle: "Kigali Jazz Night Live", type: "stream_purchased", status: "paid", createdAt: "2026-07-03T14:20:00Z" },
  { id: "act_2", viewerName: "Olivier Habimana", eventTitle: "Kigali Design Talk Live", type: "refund_requested", status: "requested", createdAt: "2026-07-03T17:00:00Z" },
  { id: "act_3", viewerName: "Grace Uwase", eventTitle: "New Wave Producers Lab", type: "access_resent", status: "sent", createdAt: "2026-07-02T16:45:00Z" },
  { id: "act_4", viewerName: "Production", eventTitle: "Kigali Jazz Night Live", type: "signal_tested", status: "ready", createdAt: "2026-07-03T09:24:00Z" },
];

export const revenueSnapshot: RevenueSnapshot = {
  monthlyRevenue: 28120000,
  availablePayout: 12470000,
  pendingClearance: 4126000,
  platformFees: 1864000,
  refundDeductions: 180000,
};

export const analyticsSnapshot: AnalyticsSnapshot = {
  bestPerformingEvent: "Umuganura Live Showcase",
  highestConversionEvent: "Kigali Jazz Night Live",
  liveViewers: 842,
  averageWatchTime: "42m 18s",
  streamConversionRate: "18.4%",
};

export function getFeaturedCreativeEvent() {
  return (
    creativeOverviewEvents.find((event) => event.status === "live_ready") ??
    creativeOverviewEvents.find((event) => event.status === "upcoming") ??
    [...creativeOverviewEvents].sort((a, b) => b.revenue - a.revenue)[0] ??
    null
  );
}

export function formatCreativeCurrency(value: number) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(value);
}
