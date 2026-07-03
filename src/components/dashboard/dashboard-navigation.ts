import {
  BarChart3,
  CalendarDays,
  CreditCard,
  Home,
  ListChecks,
  PlayCircle,
  PlusCircle,
  Receipt,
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
  { label: "Overview", href: "/dashboard", icon: Home },
  { label: "My Tickets", href: "/dashboard/tickets", icon: Ticket },
  { label: "Live & Replays", href: "/dashboard/live-replays", icon: PlayCircle },
  { label: "Payments", href: "/dashboard/payments", icon: Receipt },
];

export const creativeNavItems: DashboardNavItem[] = [
  { label: "Overview", href: "/dashboard/creative", icon: BarChart3 },
  { label: "Events", href: "/dashboard/creative/events", icon: CalendarDays },
  { label: "Create Event", href: "/dashboard/creative/events/create", icon: PlusCircle },
  { label: "Attendees", href: "/dashboard/creative/attendees", icon: Users },
  { label: "Analytics", href: "/dashboard/creative/analytics", icon: ListChecks },
  { label: "Payouts", href: "/dashboard/creative/payouts", icon: WalletCards },
];

export const utilityNavItems: DashboardNavItem[] = [
  { label: "Payment Methods", href: "/dashboard/payments", icon: CreditCard },
];
