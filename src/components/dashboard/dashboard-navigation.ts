import {
  BarChart3,
  CalendarDays,
  Home,
  ListChecks,
  PlayCircle,
  Receipt,
  Settings,
  Ticket,
  Users,
  WalletCards,
} from "lucide-react";
import type { ComponentType, SVGProps } from "react";

export type DashboardMode = "audience" | "creative";

export type DashboardNavItem = {
  label: string;
  href: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export const audienceNavItems: DashboardNavItem[] = [
  { label: "Home", href: "/dashboard", icon: Home },
  { label: "My Tickets", href: "/dashboard/tickets", icon: Ticket },
  { label: "Live & Replays", href: "/dashboard/live-replays", icon: PlayCircle },
  { label: "Payments", href: "/dashboard/payments", icon: Receipt },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

export const creativeNavItems: DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard/creative", icon: BarChart3 },
  { label: "Events", href: "/dashboard/creative/events", icon: CalendarDays },
  { label: "Attendees", href: "/dashboard/creative/attendees", icon: Users },
  { label: "Analytics", href: "/dashboard/creative/analytics", icon: ListChecks },
  { label: "Payments & Payouts", href: "/dashboard/creative/payouts", icon: WalletCards },
  { label: "Settings", href: "/dashboard/creative/settings", icon: Settings },
];
