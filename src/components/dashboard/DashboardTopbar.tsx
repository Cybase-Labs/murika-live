"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";

import { Bell, LogOut, Menu, Search, Settings, UserCircle } from "lucide-react";

import Logo from "@/components/common/logo";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  canAccessCreativeDashboard,
  type DashboardUser,
} from "@/lib/dashboard/auth";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardTopbarProps = {
  mode: DashboardMode;
  onMenuClick: () => void;
  onLogout?: () => void;
  settingsHref: string;
  currentUser?: DashboardUser | null;
};

function getInitials(name?: string) {
  if (!name) return "ML";

  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function DashboardTopbar({
  mode,
  onMenuClick,
  onLogout,
  settingsHref,
  currentUser,
}: DashboardTopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState("");
  const locale = useLocale();
  const router = useRouter();

  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleShortcut);

    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  const submitSearch = () => {
    const value = query.trim();
    if (!value) return;

    router.push(`/${locale}/browse/search?q=${encodeURIComponent(value)}`);
  };


  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-[80px] shrink-0 items-center gap-2 bg-dashboard-canvas/85 px-4 backdrop-blur-xl sm:gap-3 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-background-card text-text-secondary transition hover:text-text lg:hidden"
        aria-label="Open dashboard navigation"
      >
        <Menu className="h-[18px] w-[18px]" />
      </button>

      {/* Brand before the search */}
      <Link
        href={`/${locale}`}
        className="flex min-w-0 shrink-0 items-center rounded-xl py-1"
        aria-label="Murika Live home"
      >
        <Logo width={130} height={42} />
      </Link>

      {/* Search */}
      <form
        className="ml-auto hidden w-full max-w-[420px] items-center gap-2.5 rounded-full bg-transparent px-2 py-2 text-text-secondary transition focus-within:ring-2 focus-within:ring-primary/25 sm:flex"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submitSearch();
        }}
      >
        <Search className="h-4 w-4 shrink-0" />

        <input
          ref={searchRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search events, videos, creators..."
          className="w-full bg-transparent text-[13px] text-text outline-none placeholder:text-text-muted"
        />

        <kbd className="hidden shrink-0 px-1 py-0.5 text-[10px] font-semibold text-text-muted md:block">
          ⌘K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-1.5 sm:ml-0 sm:gap-2">

        {mode === "audience" ? (
          <Link
            href={`/${locale}/dashboard/reminders`}
            className="hidden h-9 w-9 place-items-center rounded-full text-text-secondary transition hover:bg-background-card hover:text-text sm:grid"
            aria-label="Notifications and reminders"
          >
            <Bell className="h-[18px] w-[18px]" />
          </Link>
        ) : null}

        <Link
          href={settingsHref}
          className="hidden h-9 w-9 place-items-center rounded-full text-text-secondary transition hover:bg-background-card hover:text-text sm:grid"
          aria-label="Settings"
        >
          <Settings className="h-[18px] w-[18px]" />
        </Link>

        <ThemeToggle className="dashboard-topbar-theme h-10 w-10 rounded-full border-transparent bg-transparent hover:border-transparent hover:bg-background-card" />

        {/* Account Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="grid h-11 w-11 place-items-center overflow-hidden rounded-full bg-background-card text-[11px] font-bold text-text transition hover:opacity-90"
            aria-label="Open account menu"
            aria-expanded={menuOpen}
          >
            {currentUser?.name ? (
              getInitials(currentUser.name)
            ) : (
              <UserCircle className="h-[18px] w-[18px]" />
            )}
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-border bg-background-card py-1.5 shadow-[0_18px_50px_-18px_rgba(16,24,40,0.35)]">
              <div className="border-b border-border-subtle px-4 py-3">
                <p className="truncate text-sm font-semibold text-text">
                  {currentUser?.name || "Murika User"}
                </p>
                <p className="mt-0.5 truncate text-xs text-text-muted">
                  {canAccessCreativeDashboard(currentUser ?? null) ? "Creator & audience" : "Audience"}
                </p>
              </div>


              <Link
                href={settingsHref}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-text-secondary transition hover:bg-background-elevated hover:text-text"
              >
                <Settings className="h-4 w-4 text-text-muted" />
                Settings
              </Link>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-500 transition hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
