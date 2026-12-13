"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";

import { BarChart3, Bell, Check, Home, LogOut, Menu, Search, Settings, UserCircle } from "lucide-react";

import Logo from "@/components/common/logo";
import ThemeToggle from "@/components/theme/ThemeToggle";
import {
  canAccessCreativeDashboard,
  storeDashboardMode,
  type DashboardUser,
  type DashboardViewMode,
} from "@/lib/dashboard/auth";

type DashboardTopbarProps = {
  onMenuClick: () => void;
  onLogout?: () => void;
  settingsHref: string;
  mode: DashboardViewMode;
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
  onMenuClick,
  onLogout,
  settingsHref,
  mode,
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

  const switchMode = (nextMode: DashboardViewMode) => {
    storeDashboardMode(nextMode);
    setMenuOpen(false);
    router.push(
      `/${locale}${nextMode === "creative" ? "/dashboard/creative" : "/dashboard"}`,
    );
  };

  const canSwitchView = canAccessCreativeDashboard(currentUser ?? null);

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
    <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-2 bg-dashboard-canvas/85 px-4 backdrop-blur-xl sm:gap-3 sm:px-6 lg:px-8">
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
        <Logo width={112} height={36} />
      </Link>

      {/* Search */}
      <form
        className="ml-auto hidden w-full max-w-[380px] items-center gap-2.5 rounded-full bg-background-card px-4 py-2 text-text-muted transition focus-within:ring-4 focus-within:ring-primary/10 sm:flex"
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

        <kbd className="hidden shrink-0 rounded-md bg-background-elevated px-1.5 py-0.5 text-[10px] font-semibold text-text-muted md:block">
          ⌘K
        </kbd>
      </form>

      <div className="ml-auto flex items-center gap-1.5 sm:ml-0 sm:gap-2">
        {canSwitchView ? (
          <div
            className="mr-1 hidden items-center rounded-full bg-background-card p-0.5 lg:flex"
            role="tablist"
            aria-label="Dashboard view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "audience"}
              onClick={() => switchMode("audience")}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                mode === "audience"
                  ? "bg-background-elevated text-text shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Audience
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "creative"}
              onClick={() => switchMode("creative")}
              className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                mode === "creative"
                  ? "bg-background-elevated text-text shadow-[0_1px_2px_rgba(16,24,40,0.08)]"
                  : "text-text-muted hover:text-text"
              }`}
            >
              Creative studio
            </button>
          </div>
        ) : null}

        <Link
          href={`/${locale}/dashboard/reminders`}
          className="hidden h-9 w-9 place-items-center rounded-full text-text-secondary transition hover:bg-background-card hover:text-text sm:grid"
          aria-label="Notifications and reminders"
        >
          <Bell className="h-[18px] w-[18px]" />
        </Link>

        <Link
          href={settingsHref}
          className="hidden h-9 w-9 place-items-center rounded-full text-text-secondary transition hover:bg-background-card hover:text-text sm:grid"
          aria-label="Settings"
        >
          <Settings className="h-[18px] w-[18px]" />
        </Link>

        <ThemeToggle className="h-9 w-9 rounded-full border-transparent bg-transparent hover:border-border hover:bg-background-card" />

        {/* Account Menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-murika-orange text-[11px] font-bold text-white ring-2 ring-background-card transition hover:opacity-90"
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
                  {currentUser?.name || "Murika member"}
                </p>
                <p className="mt-0.5 truncate text-xs text-text-muted">
                  {mode === "creative" ? "Creator studio" : "Audience"}
                </p>
              </div>

              {canSwitchView ? (
                <div className="border-b border-border-subtle px-2 py-1.5">
                  <p className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted">
                    Switch view
                  </p>

                  <button
                    type="button"
                    onClick={() => switchMode("audience")}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-medium text-text-secondary transition hover:bg-background-elevated hover:text-text"
                  >
                    <Home className="h-4 w-4 text-text-muted" />
                    Audience
                    {mode === "audience" ? <Check className="ml-auto h-4 w-4 text-primary" /> : null}
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode("creative")}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left text-sm font-medium text-text-secondary transition hover:bg-background-elevated hover:text-text"
                  >
                    <BarChart3 className="h-4 w-4 text-text-muted" />
                    Creative studio
                    {mode === "creative" ? <Check className="ml-auto h-4 w-4 text-primary" /> : null}
                  </button>
                </div>
              ) : null}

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
