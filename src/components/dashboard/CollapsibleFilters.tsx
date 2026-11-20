"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

type CollapsibleFiltersProps = {
  children: ReactNode;
  activeCount?: number;
  label?: string;
};

export default function CollapsibleFilters({
  children,
  activeCount = 0,
  label = "Filters",
}: CollapsibleFiltersProps) {
  const [open, setOpen] = useState(false);

  return (
    <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.025]">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-white/[0.035] sm:px-5"
      >
        <span className="flex items-center gap-2.5 text-sm font-semibold text-zinc-200">
          <SlidersHorizontal className="h-4 w-4 text-zinc-400" />
          {open ? `Hide ${label.toLowerCase()}` : label}
          {activeCount > 0 && (
            <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-xs font-medium text-zinc-300">
              {activeCount} active
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="space-y-4 border-t border-white/[0.07] p-4 sm:p-5">{children}</div>}
    </section>
  );
}
