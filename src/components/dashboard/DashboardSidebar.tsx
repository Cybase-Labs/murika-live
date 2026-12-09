"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";

import { ChevronsUpDown, LogOut, PlusCircle } from "lucide-react";

import ThemeToggle from "@/components/theme/ThemeToggle";
import type { DashboardUser } from "@/lib/dashboard/auth";

import {
  audienceNavItems,
  creativeNavItems,
  type DashboardMode,
  type DashboardNavItem,
} from "./dashboard-navigation";

type DashboardSidebarProps = {
  mode: DashboardMode;
  currentUser?: DashboardUser | null;
  settingsHref: string;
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

function getInitials(name?: string) {
  if (!name) return "ML";

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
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
      <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
        {label}
      </p>

      <nav className="space-y-0.5">
        {items.map(({ label: itemLabel, href, icon: Icon }) => {
          const active = isActivePath(pathname, href, locale);

          return (
            <Link
              key={href}
              href={`/${locale}${href}`}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`
                group relative flex items-center gap-3
                rounded-[12px] px-3 py-[9px]
                text-[13.5px] font-medium
                transition-all duration-200
                ${
                  active
                    ? "bg-background-elevated text-text"
                    : "text-text-secondary hover:bg-background-elevated/70 hover:text-text"
                }
              `}
            >
              <span
                className={`
                  grid h-7 w-7 shrink-0 place-items-center
                  transition-colors duration-200
                  ${active ? "text-primary" : "text-text-muted group-hover:text-primary"}
                `}
              >
                <Icon className="h-[17px] w-[17px]" />
              </span>

              <span className="truncate">{itemLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export default function DashboardSidebar({
  mode,
  currentUser,
  settingsHref,
  onNavigate,
  onLogout,
}: DashboardSidebarProps) {
  const locale = useLocale();
  const pathname = usePathname() || "";

  const isCreative = mode === "creative";
  const items = isCreative ? creativeNavItems : audienceNavItems;
  const mainItems = items.filter((item) => !item.href.endsWith("/settings"));
  const settingsItem = items.find((item) => item.href.endsWith("/settings"));
  const roleLabel = isCreative ? "Creator studio" : "Audience";

  return (
    <aside className="flex h-full flex-col px-3 py-4 sm:px-3.5">
      {/* Account switcher — top of the rail, where the brand used to sit */}
      <Link
        href={settingsHref}
        onClick={onNavigate}
        className="dashboard-hover mb-5 flex items-center gap-3 rounded-2xl bg-background-elevated/70 p-2.5"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-primary to-murika-orange text-xs font-bold text-white shadow-[0_6px_16px_-8px_rgba(247,24,73,0.8)]">
          {getInitials(currentUser?.name)}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-semibold text-text">
            {currentUser?.name || "Murika member"}
          </span>
          <span className="block truncate text-[11px] text-text-muted">{roleLabel}</span>
        </span>

        <ChevronsUpDown className="h-4 w-4 shrink-0 text-text-muted" />
      </Link>

      {/* Navigation */}
      <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto pb-2">
        <div className="space-y-5">
          <NavSection
            label="Main menu"
            items={mainItems}
            locale={locale}
            pathname={pathname}
            onNavigate={onNavigate}
          />

          {settingsItem ? (
            <NavSection
              label="Preference"
              items={[settingsItem]}
              locale={locale}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ) : null}
        </div>
      </div>

      {/* Promo */}
      <div className="mt-3 shrink-0 rounded-2xl bg-background-elevated/70 p-4">
        <p className="text-[13px] font-semibold text-text">
          {isCreative ? "Ready for the next show?" : "Find your next stream"}
        </p>
        <p className="mt-1 text-[11.5px] leading-4 text-text-muted">
          {isCreative
            ? "Set up events, track attendees, and manage payouts from one workspace."
            : "Follow creators and keep every ticket and reminder in one place."}
        </p>

        <Link
          href={
            isCreative
              ? `/${locale}/dashboard/creative/events/create`
              : `/${locale}/browse`
          }
          onClick={onNavigate}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-primary/90"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          {isCreative ? "Create livestream" : "Browse events"}
        </Link>
      </div>

      {/* Footer */}
      <div className="mt-3 flex shrink-0 items-center gap-2 border-t border-border-subtle pt-3">
        <ThemeToggle />

        <button
          type="button"
          onClick={onLogout}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-text-secondary transition hover:bg-background-card hover:text-red-500"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
