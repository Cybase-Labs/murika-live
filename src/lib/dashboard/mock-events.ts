export type DashboardEventType = "in_person" | "virtual" | "hybrid";
export type DashboardEventStatus = "upcoming" | "live_ready" | "draft" | "completed";
export type DashboardPayoutStatus = "pending" | "scheduled" | "paid" | "on_hold";
export type DashboardStreamStatus = "not_ready" | "ready" | "live" | "ended";

export type DashboardEvent = {
  id: string;
  slug: string;
  title: string;
  type: DashboardEventType;
  status: DashboardEventStatus;
  coverImage: string;
  date: string;
  time: string;
  venue: string;
  totalAttendees: number;
  physicalTicketsSold: number;
  streamAccessSold: number;
  revenue: number;
  ticketGoal: number;
  replayEnabled: boolean;
  payoutStatus: DashboardPayoutStatus;
  stream: {
    rtmpUrl: string;
    streamKey: string;
    status: DashboardStreamStatus;
  };
};

export const mockCreativeEvents: DashboardEvent[] = [
  {
    id: "evt_001",
    slug: "kigali-jazz-night-live",
    title: "Kigali Jazz Night Live",
    type: "hybrid",
    status: "live_ready",
    coverImage: "/images/auth/122879.jpg.jpeg",
    date: "2026-07-18",
    time: "20:00",
    venue: "Kigali Conference Hall",
    totalAttendees: 842,
    physicalTicketsSold: 320,
    streamAccessSold: 522,
    revenue: 18640000,
    ticketGoal: 1000,
    replayEnabled: true,
    payoutStatus: "scheduled",
    stream: {
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_001_7QK9-R4MT-22HD",
      status: "ready",
    },
  },
  {
    id: "evt_002",
    slug: "rwanda-comedy-room-july",
    title: "Rwanda Comedy Room: July Edition",
    type: "in_person",
    status: "upcoming",
    coverImage: "/images/general/murika_about_us.png",
    date: "2026-07-26",
    time: "19:30",
    venue: "Camp Kigali",
    totalAttendees: 418,
    physicalTicketsSold: 418,
    streamAccessSold: 0,
    revenue: 6270000,
    ticketGoal: 650,
    replayEnabled: false,
    payoutStatus: "pending",
    stream: {
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_002_3PN8-KD61-X0LA",
      status: "not_ready",
    },
  },
  {
    id: "evt_003",
    slug: "spoken-word-after-dark",
    title: "Spoken Word After Dark",
    type: "virtual",
    status: "draft",
    coverImage: "/images/auth/2148171587.jpg.jpeg",
    date: "2026-08-04",
    time: "21:00",
    venue: "Murika Live Studio",
    totalAttendees: 0,
    physicalTicketsSold: 0,
    streamAccessSold: 0,
    revenue: 0,
    ticketGoal: 500,
    replayEnabled: false,
    payoutStatus: "on_hold",
    stream: {
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_003_C4T2-PL90-M8VA",
      status: "not_ready",
    },
  },
  {
    id: "evt_004",
    slug: "umuganura-live-showcase",
    title: "Umuganura Live Showcase",
    type: "hybrid",
    status: "completed",
    coverImage: "/images/auth/portrait-scary-african-shaman-female-with-petrified-cracked-skin-dreadlocks-holds-traditional-mask-dark-background-make-up-concept.jpg.jpeg",
    date: "2026-06-28",
    time: "18:00",
    venue: "BK Arena",
    totalAttendees: 12480,
    physicalTicketsSold: 7600,
    streamAccessSold: 4880,
    revenue: 142750000,
    ticketGoal: 13000,
    replayEnabled: true,
    payoutStatus: "paid",
    stream: {
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_004_W8HR-5UPE-T1NZ",
      status: "ended",
    },
  },
  {
    id: "evt_005",
    slug: "new-wave-producers-lab",
    title: "New Wave Producers Lab",
    type: "virtual",
    status: "live_ready",
    coverImage: "/images/auth/122879.jpg.jpeg",
    date: "2026-07-12",
    time: "17:00",
    venue: "Online",
    totalAttendees: 214,
    physicalTicketsSold: 0,
    streamAccessSold: 214,
    revenue: 3210000,
    ticketGoal: 400,
    replayEnabled: true,
    payoutStatus: "pending",
    stream: {
      rtmpUrl: "rtmp://live.murika.rw/app",
      streamKey: "murika_evt_005_9XJ2-N6RA-Q5KC",
      status: "ready",
    },
  },
];

export function formatEventType(type: DashboardEventType) {
  return type.replace("_", "-");
}

export function formatEventStatus(status: DashboardEventStatus) {
  const labels: Record<DashboardEventStatus, string> = {
    upcoming: "Upcoming",
    live_ready: "Live Ready",
    draft: "Draft",
    completed: "Completed",
  };

  return labels[status];
}

export function formatPayoutStatus(status: DashboardPayoutStatus) {
  const labels: Record<DashboardPayoutStatus, string> = {
    pending: "Pending",
    scheduled: "Scheduled",
    paid: "Paid",
    on_hold: "On Hold",
  };

  return labels[status];
}
