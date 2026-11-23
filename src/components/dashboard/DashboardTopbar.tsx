"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogOut, Menu, Search, Settings, UserCircle } from "lucide-react";

type DashboardTopbarProps = {
  onMenuClick: () => void;
  onLogout?: () => void;
  settingsHref: string;
};

export default function DashboardTopbar({ onMenuClick, onLogout, settingsHref }: DashboardTopbarProps) {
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
    <header className="flex items-center gap-3 px-4 py-4 md:px-8 lg:px-10 lg:py-7">
      <button
        type="button"
        onClick={onMenuClick}
        className="grid h-11 w-11 place-items-center rounded-2xl border border-black/5 bg-white text-stone-800 shadow-sm lg:hidden"
        aria-label="Open dashboard navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="min-w-0 lg:hidden">
        <p className="truncate text-lg font-bold text-stone-950">Dashboard</p>
      </div>

      <label className="ml-auto hidden min-w-0 max-w-md flex-1 items-center gap-3 rounded-full border border-black/5 bg-white px-4 py-3 text-stone-400 shadow-sm lg:flex">
        <Search className="h-4 w-4 shrink-0" />
        <input
          type="search"
          placeholder="Search events, tickets, attendees"
          className="w-full bg-transparent text-sm text-stone-900 outline-none placeholder:text-stone-400"
        />
      </label>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((current) => !current)}
          className="grid h-11 w-11 place-items-center rounded-full border border-black/5 bg-white text-stone-700 shadow-sm transition hover:text-stone-950"
          aria-label="Open account menu"
          aria-expanded={menuOpen}
        >
          <UserCircle className="h-5 w-5" />
        </button>

        {menuOpen ? (
          <div className="absolute right-0 top-full z-50 mt-3 w-56 overflow-hidden rounded-2xl border border-black/5 bg-white py-2 shadow-xl shadow-stone-900/10">
            <Link
              href={settingsHref}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-stone-700 transition hover:bg-[#f6f3f0]"
            >
              <Settings className="h-4 w-4 text-stone-400" />
              Settings
            </Link>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLogout?.();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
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
