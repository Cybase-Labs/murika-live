"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import Logo from "@/components/common/logo";
import type { DashboardUser } from "@/lib/dashboard/auth";
import DashboardModeSwitcher from "./DashboardModeSwitcher";
import {
  audienceNavItems,
  creativeNavItems,
  type DashboardMode,
  type DashboardNavItem,
} from "./dashboard-navigation";

type DashboardSidebarProps = {
  mode: DashboardMode;
  currentUser?: DashboardUser | null;
  onNavigate?: () => void;
  onLogout?: () => void;
};

function isActivePath(pathname: string, href: string, locale: string) {
  const localizedHref = `/${locale}${href}`;

  if (href === "/dashboard" || href === "/dashboard/creative") {
    return pathname === localizedHref || pathname === `${localizedHref}/`;
  }

  return pathname === localizedHref || pathname.startsWith(`${localizedHref}/`);
}

function NavSection({
  label,
  items,
  locale,
  pathname,
  onNavigate,
}: {
  label: string;
  items: DashboardNavItem[];
  locale: string;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div>
      <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-stone-400">
        {label}
      </p>
      <nav className="space-y-1.5">
        {items.map(({ label: itemLabel, href, icon: Icon }) => {
          const active = isActivePath(pathname, href, locale);

          return (
            <Link
              key={href}
              href={`/${locale}${href}`}
              onClick={onNavigate}
              className={`flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold transition ${
                active
                  ? "bg-[#f6f3f0] text-stone-950"
                  : "text-stone-500 hover:bg-[#f6f3f0] hover:text-stone-900"
              }`}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl ${
                  active ? "bg-primary text-white" : "bg-[#f3f1ee] text-stone-500"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span>{itemLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function DashboardSidebar({ mode, currentUser, onNavigate, onLogout }: DashboardSidebarProps) {
  const locale = useLocale();
  const pathname = usePathname() || "";
  const visibleMode = mode;
  const primaryItems = visibleMode === "creative" ? creativeNavItems : audienceNavItems;

  return (
    <aside className="flex h-full flex-col rounded-[28px] border border-black/[0.04] bg-white px-4 py-5 shadow-[0_20px_50px_-32px_rgba(28,25,23,0.45)]">
      <Link
        href={`/${locale}`}
        onClick={onNavigate}
        className="mb-7 flex items-center gap-3 rounded-2xl px-2 py-1"
        aria-label="Murika Live home"
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#f6f3f0]">
          <Logo width={30} height={30} />
        </span>
        <span>
          <span className="block text-base font-bold text-stone-950">Murika Live</span>
          <span className="text-xs font-medium text-stone-400">Dashboard</span>
        </span>
      </Link>

      <DashboardModeSwitcher mode={visibleMode} currentUser={currentUser} />

      <div className="mt-7 space-y-7">
        <NavSection
          label={visibleMode === "creative" ? "Creative" : "Audience"}
          items={primaryItems}
          locale={locale}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      </div>

      <div className="mt-auto space-y-3">
        <div className="rounded-3xl bg-[linear-gradient(160deg,#fff1f4,#f6f1ff)] p-4">
          <p className="text-sm font-bold text-stone-950">
            {visibleMode === "creative" ? "Ready for the next show?" : "Your events, one place"}
          </p>
          <p className="mt-2 text-sm leading-5 text-stone-500">
            {visibleMode === "creative"
              ? "Manage event setup, attendees, analytics, and payouts from one routed workspace."
              : "Track tickets, replays, payments, and receipts without leaving Murika."}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-50 text-red-600">
            <LogOut className="h-4 w-4" />
          </span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
