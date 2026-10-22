import { formatAudienceCurrency, mockAudienceTickets, type AudienceTicket } from "./mock-tickets";
import { mockAudiencePayments, type AudiencePayment } from "./mock-payments";

export type AudienceDashboardSummary = {
  activeStreamAccess: number;
  upcomingStreams: number;
  liveAccessAvailable: number;
  totalSpent: number;
  followedCreators: number;
};

export type FollowedCreator = {
  id: string;
  name: string;
  avatar: string;
  category: string;
  upcomingEventsCount: number;
  profileUrl: string;
};

export type RecommendedEvent = {
  id: string;
  slug: string;
  title: string;
  organizerName: string;
  coverImage: string;
  category: string;
  eventDate: string;
  priceLabel: string;
  publicUrl: string;
};

export const audienceHomeSummary: AudienceDashboardSummary = {
  activeStreamAccess: mockAudienceTickets.filter((ticket) => ticket.ticketStatus === "active" || ticket.ticketStatus === "live_available").length,
  upcomingStreams: mockAudienceTickets.filter((ticket) => ticket.ticketStatus === "upcoming").length,
  liveAccessAvailable: mockAudienceTickets.filter((ticket) => ticket.ticketStatus === "live_available").length,
  totalSpent: mockAudiencePayments
    .filter((payment) => payment.paymentStatus === "paid")
    .reduce((sum, payment) => sum + payment.amount, 0),
  followedCreators: 4,
};

export const followedCreators: FollowedCreator[] = [
  {
    id: "creator_001",
    name: "Murika Live",
    avatar: "/images/auth/122879.jpg.jpeg",
    category: "Live music",
    upcomingEventsCount: 2,
    profileUrl: "/creators/murika-live",
  },
  {
    id: "creator_002",
    name: "Inkera Studios",
    avatar: "/images/auth/478755.jpg.jpeg",
    category: "Comedy streams",
    upcomingEventsCount: 1,
    profileUrl: "/creators/inkera-studios",
  },
  {
    id: "creator_003",
    name: "Kigali Arts Collective",
    avatar: "/images/auth/605795.jpg.jpeg",
    category: "Dance and culture",
    upcomingEventsCount: 3,
    profileUrl: "/creators/kigali-arts-collective",
  },
  {
    id: "creator_004",
    name: "Collectif Mode",
    avatar: "/images/auth/100694.jpg.jpeg",
    category: "Fashion livestreams",
    upcomingEventsCount: 1,
    profileUrl: "/creators/collectif-mode",
  },
];

export const recommendedLivestreams: RecommendedEvent[] = [
  {
    id: "rec_001",
    slug: "afro-fusion-live",
    title: "Afro Fusion Live",
    organizerName: "Kigali Sound Lab",
    coverImage: "/images/auth/640495.jpg.jpeg",
    category: "Music",
    eventDate: "2026-08-02",
    priceLabel: "RWF 9,000 stream access",
    publicUrl: "/events/afro-fusion-live",
  },
  {
    id: "rec_002",
    slug: "future-of-fashion-live",
    title: "Future of Fashion Live",
    organizerName: "Collectif Mode",
    coverImage: "/images/auth/100694.jpg.jpeg",
    category: "Fashion",
    eventDate: "2026-07-30",
    priceLabel: "RWF 10,000 stream access",
    publicUrl: "/events/future-of-fashion-live",
  },
  {
    id: "rec_003",
    slug: "kigali-drum-circle-live",
    title: "Kigali Drum Circle Live",
    organizerName: "Urumuri Events",
    coverImage: "/images/auth/881245.jpg.jpeg",
    category: "Culture",
    eventDate: "2026-08-12",
    priceLabel: "Free livestream",
    publicUrl: "/events/kigali-drum-circle-live",
  },
];

export function getFeaturedStreamAccess() {
  return (
    mockAudienceTickets.find((ticket) => ticket.ticketStatus === "live_available") ??
    mockAudienceTickets.find((ticket) => ticket.ticketStatus === "upcoming") ??
    null
  );
}

export function getUpcomingStreamAccess() {
  return mockAudienceTickets.filter((ticket) => ticket.ticketStatus === "live_available" || ticket.ticketStatus === "upcoming");
}

export function getRecentStreamPayments() {
  return [...mockAudiencePayments]
    .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime())
    .slice(0, 4);
}

export function formatHomeCurrency(value: number) {
  return formatAudienceCurrency(value);
}

export type { AudienceTicket, AudiencePayment };
