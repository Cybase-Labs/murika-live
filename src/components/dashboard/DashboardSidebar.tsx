"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import Logo from "@/components/common/logo";
import { canAccessCreativeDashboard, type DashboardUser } from "@/lib/dashboard/auth";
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
      <p className="mb-3 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-500">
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
                  ? "bg-white/[0.09] text-white shadow-inner shadow-white/[0.03]"
                  : "text-zinc-400 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              <span
                className={`grid h-9 w-9 place-items-center rounded-xl ${
                  active ? "bg-primary text-white" : "bg-white/[0.06] text-zinc-300"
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
  const canUseCreativeMode = canAccessCreativeDashboard(currentUser ?? null);
  const visibleMode = mode === "creative" && canUseCreativeMode ? "creative" : "audience";
  const primaryItems = visibleMode === "creative" ? creativeNavItems : audienceNavItems;

  return (
    <aside className="flex h-full flex-col border-r border-white/10 bg-zinc-950/80 px-4 py-5 backdrop-blur-xl">
      <Link
        href={`/${locale}`}
        onClick={onNavigate}
        className="mb-7 flex items-center gap-3 rounded-2xl px-2 py-1"
        aria-label="Murika Live home"
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white">
          <Logo width={30} height={30} />
        </span>
        <span>
          <span className="block text-base font-bold text-white">Murika Live</span>
          <span className="text-xs font-medium text-zinc-500">Dashboard</span>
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
        <div className="rounded-3xl border border-white/10 bg-[linear-gradient(135deg,rgba(247,24,73,0.18),rgba(152,103,246,0.16))] p-4">
          <p className="text-sm font-bold text-white">
            {visibleMode === "creative" ? "Ready for the next show?" : "Your events, one place"}
          </p>
          <p className="mt-2 text-sm leading-5 text-zinc-400">
            {visibleMode === "creative"
              ? "Manage event setup, attendees, analytics, and payouts from one routed workspace."
              : "Track tickets, replays, payments, and receipts without leaving Murika."}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-sm font-semibold text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-red-500/10 text-red-300">
            <LogOut className="h-4 w-4" />
          </span>
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
