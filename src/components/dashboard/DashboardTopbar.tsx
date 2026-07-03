"use client";

import { Menu, Search, UserCircle } from "lucide-react";

type DashboardTopbarProps = {
  modeLabel: string;
  onMenuClick: () => void;
};

export default function DashboardTopbar({ modeLabel, onMenuClick }: DashboardTopbarProps) {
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

      <button
        type="button"
        className="grid h-11 w-11 place-items-center rounded-2xl border border-white/10 bg-white/[0.05] text-zinc-200"
        aria-label="Account"
      >
        <UserCircle className="h-5 w-5" />
      </button>
    </header>
  );
}
