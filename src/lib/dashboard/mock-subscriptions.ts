export type AudienceCreatorSubscription = {
  id: string;
  creatorId: string;
  creatorName: string;
  avatar: string;
  category: string;
  planName: string;
  price: number;
  currency: string;
  status: "active" | "paused" | "cancelled";
  renewsAt: string;
  upcomingStreamsCount: number;
  profileUrl: string;
};

export const mockCreatorSubscriptions: AudienceCreatorSubscription[] = [
  {
    id: "sub_creator_001",
    creatorId: "creator_001",
    creatorName: "Murika Live",
    avatar: "/images/auth/122879.jpg.jpeg",
    category: "Live music",
    planName: "Monthly livestream pass",
    price: 12000,
    currency: "RWF",
    status: "active",
    renewsAt: "2026-08-03",
    upcomingStreamsCount: 2,
    profileUrl: "/creators/murika-live",
  },
  {
    id: "sub_creator_002",
    creatorId: "creator_002",
    creatorName: "Inkera Studios",
    avatar: "/images/auth/478755.jpg.jpeg",
    category: "Comedy streams",
    planName: "Supporter access",
    price: 8500,
    currency: "RWF",
    status: "active",
    renewsAt: "2026-08-10",
    upcomingStreamsCount: 1,
    profileUrl: "/creators/inkera-studios",
  },
  {
    id: "sub_creator_003",
    creatorId: "creator_003",
    creatorName: "Kigali Arts Collective",
    avatar: "/images/auth/605795.jpg.jpeg",
    category: "Dance and culture",
    planName: "Culture livestream bundle",
    price: 15000,
    currency: "RWF",
    status: "paused",
    renewsAt: "2026-08-18",
    upcomingStreamsCount: 3,
    profileUrl: "/creators/kigali-arts-collective",
  },
];

export function formatSubscriptionCurrency(value: number, currency = "RWF") {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}
