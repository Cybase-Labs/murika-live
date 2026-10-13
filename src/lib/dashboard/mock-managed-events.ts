import type { DashboardEventType } from "./mock-events";

export type ManagedEventStatus = "draft" | "published" | "live_ready" | "completed" | "replay_active";
export type ManagedStreamStatus = "not_configured" | "ready" | "receiving_signal" | "live" | "ended";
export type ManagedReplayAccess = "public" | "ticket_holders_only" | "paid_replay_access" | "private";

export type ManagedEvent = {
  id: string;
  slug: string;
  title: string;
  type: DashboardEventType;
  status: ManagedEventStatus;
  date: string;
  startTime: string;
  endTime: string;
  venue: string;
  visibility: "public" | "unlisted" | "private";
  coverImage: string;
  publicUrl: string;
  ticketing: {
    physicalTicketsSold: number;
    physicalTicketLimit: number;
    streamAccessSold: number;
    streamAccessLimit: number;
    vipSold: number;
    regularSold: number;
    paidPayments: number;
    pendingPayments: number;
    refundRequests: number;
    salesEndDate: string;
  };
  livestream: {
    enabled: boolean;
    status: ManagedStreamStatus;
    rtmpUrl: string;
    streamKey: string;
    lastSignalReceivedAt: string;
  };
  replay: {
    enabled: boolean;
    accessType: ManagedReplayAccess;
    amount: number;
    currency: string;
    expiry: string;
    views: number;
    completionRate: number;
  };
  attendees: {
    total: number;
    physical: number;
    stream: number;
    checkedIn: number;
    pendingPayment: number;
    refunded: number;
  };
  payout: {
    grossRevenue: number;
    platformFees: number;
    refundDeductions: number;
    netRevenue: number;
    availableBalance: number;
    pendingClearance: number;
    status: "pending" | "scheduled" | "paid" | "on_hold";
  };
  activityLog: Array<{
    id: string;
    type: string;
    message: string;
    createdAt: string;
  }>;
};

export const mockManagedEvents: ManagedEvent[] = [
  {
    id: "evt_001",
    slug: "kigali-jazz-night-live",
    title: "Kigali Jazz Night Live",
    type: "virtual",
    status: "live_ready",
    date: "2026-07-18",
    startTime: "20:00",
    endTime: "23:00",
    venue: "Murika Live",
    visibility: "public",
    coverImage: "/images/auth/122879.jpg.jpeg",
    publicUrl: "/events/kigali-jazz-night-live",
    ticketing: {
      physicalTicketsSold: 0,
      physicalTicketLimit: 0,
      streamAccessSold: 842,
      streamAccessLimit: 1000,
      vipSold: 0,
      regularSold: 812,
      paidPayments: 812,
      pendingPayments: 30,
      refundRequests: 6,
      salesEndDate: "2026-07-18",
    },
    livestream: {
      enabled: true,
      status: "ready",
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_001_7QK9-R4MT-22HD",
      lastSignalReceivedAt: "2026-07-03T09:24:00Z",
    },
    replay: {
      enabled: true,
      accessType: "ticket_holders_only",
      amount: 0,
      currency: "RWF",
      expiry: "30 days after event",
      views: 1380,
      completionRate: 64,
    },
    attendees: {
      total: 842,
      physical: 0,
      stream: 842,
      checkedIn: 0,
      pendingPayment: 30,
      refunded: 6,
    },
    payout: {
      grossRevenue: 18640000,
      platformFees: 1864000,
      refundDeductions: 180000,
      netRevenue: 16596000,
      availableBalance: 12470000,
      pendingClearance: 4126000,
      status: "scheduled",
    },
    activityLog: [
      { id: "act_1", type: "created", message: "Livestream created", createdAt: "2026-06-12T10:00:00Z" },
      { id: "act_2", type: "credentials", message: "Stream credentials generated", createdAt: "2026-06-12T10:08:00Z" },
      { id: "act_3", type: "stream_access", message: "Stream access purchased by Aline M.", createdAt: "2026-06-14T15:21:00Z" },
      { id: "act_4", type: "stream", message: "Stream access purchased", createdAt: "2026-07-03T08:18:00Z" },
      { id: "act_5", type: "refund", message: "Refund requested for stream access", createdAt: "2026-07-03T09:40:00Z" },
      { id: "act_6", type: "signal", message: "RTMP signal test completed", createdAt: "2026-07-03T10:02:00Z" },
      { id: "act_7", type: "payout", message: "Livestream payout scheduled", createdAt: "2026-07-03T10:15:00Z" },
    ],
  },
];

export function getManagedEvent(eventId: string) {
  return mockManagedEvents.find((event) => event.id === eventId) ?? mockManagedEvents[0];
}

export function formatCurrency(value: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatManagedEventStatus(status: ManagedEventStatus) {
  const labels: Record<ManagedEventStatus, string> = {
    draft: "Draft",
    published: "Published",
    live_ready: "Live Ready",
    completed: "Completed",
    replay_active: "Replay Active",
  };

  return labels[status];
}

export function formatManagedStreamStatus(status: ManagedStreamStatus) {
  const labels: Record<ManagedStreamStatus, string> = {
    not_configured: "Not configured",
    ready: "Ready",
    receiving_signal: "Receiving signal",
    live: "Live",
    ended: "Ended",
  };

  return labels[status];
}
