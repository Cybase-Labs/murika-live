import {
  BarChart3,
  Bell,
  CalendarDays,
  Heart,
  Home,
  ListChecks,
  PlayCircle,
  Receipt,
  Settings,
  WalletCards,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

export type DashboardMode = "audience" | "creative";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

// Audience-only navigation (for non-creative users)
export const audienceNavItems: DashboardNavItem[] = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "Payments History", href: "/dashboard/payments", icon: Receipt },
  { label: "Reminders", href: "/dashboard/reminders", icon: Bell },
  { label: "Following", href: "/dashboard/subscriptions", icon: Heart },
  { label: "History", href: "/dashboard/live-replays", icon: PlayCircle },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

// Unified navigation for creative users (YouTube-like: create + consume content)
export const creativeNavItems: DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard/creative", icon: BarChart3 },
  { label: "My Events", href: "/dashboard/creative/events", icon: CalendarDays },
  { label: "Payments History", href: "/dashboard/tickets", icon: Receipt },
  { label: "Reminders", href: "/dashboard/reminders", icon: Bell },
  { label: "Followers", href: "/dashboard/creative/followers", icon: Heart },
  { label: "Analytics", href: "/dashboard/creative/analytics", icon: ListChecks },
  { label: "My Earnings", href: "/dashboard/creative/payouts", icon: WalletCards },
  { label: "History", href: "/dashboard/live-replays", icon: PlayCircle },
  { label: "Settings", href: "/dashboard/creative/settings", icon: Settings },
];
