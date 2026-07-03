"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardModeSwitcherProps = {
  mode: DashboardMode;
};

const modes: Array<{ label: string; mode: DashboardMode; href: string }> = [
  { label: "Audience", mode: "audience", href: "/dashboard" },
  { label: "Creative", mode: "creative", href: "/dashboard/creative" },
];

export default function DashboardModeSwitcher({ mode }: DashboardModeSwitcherProps) {
  const locale = useLocale();

  return (
    <div className="grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
      {modes.map((item) => {
        const isActive = item.mode === mode;

        return (
          <Link
            key={item.mode}
            href={`/${locale}${item.href}`}
            className={`rounded-full px-3 py-2 text-center text-sm font-semibold transition ${
              isActive
                ? "bg-white text-zinc-950 shadow-lg shadow-black/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
