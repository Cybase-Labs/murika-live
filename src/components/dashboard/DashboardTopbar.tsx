"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogOut, Menu, Search, Settings, UserCircle } from "lucide-react";

type DashboardTopbarProps = {
  modeLabel: string;
  onMenuClick: () => void;
  onLogout?: () => void;
  settingsHref: string;
};

export default function DashboardTopbar({ modeLabel, onMenuClick, onLogout, settingsHref }: DashboardTopbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [menuOpen]);

  return (
    <header className="flex items-center gap-3 border-b border-white/10 bg-[#09090f]/80 px-4 py-4 backdrop-blur-xl md:px-6 lg:border-b-0 lg:bg-transparent lg:px-8 lg:py-7">
      <button
        type="button"
        onClick={onMenuClick}
        className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-white lg:hidden"
        aria-label="Open dashboard navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">
          {modeLabel} mode
        </p>
        <p className="truncate text-lg font-bold text-white md:text-xl">Dashboard</p>
      </div>

      <label className="hidden min-w-0 flex-1 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 text-zinc-500 lg:flex">
        <Search className="h-4 w-4 shrink-0" />
        <input
          type="search"
          placeholder="Search events, tickets, attendees"
          className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
        />
      </label>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-zinc-200 transition hover:bg-white/[0.08] hover:text-white"
          aria-label="Open account menu"
          aria-expanded={menuOpen}
        >
          <UserCircle className="h-5 w-5" />
        </button>

        {menuOpen ? (
          <div className="absolute right-0 top-full z-50 mt-3 w-56 overflow-hidden rounded-2xl border border-white/10 bg-zinc-950/95 py-2 shadow-2xl shadow-black/40 backdrop-blur-xl">
            <Link
              href={settingsHref}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
            >
              <Settings className="h-4 w-4 text-zinc-500" />
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLogout?.();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
