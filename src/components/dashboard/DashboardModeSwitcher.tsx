"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import type { DashboardUser } from "@/lib/dashboard/auth";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardModeSwitcherProps = {
  mode: DashboardMode;
  currentUser?: DashboardUser | null;
};

const modes: Array<{ label: string; mode: DashboardMode; href: string }> = [
  { label: "Audience", mode: "audience", href: "/dashboard" },
  { label: "Creative", mode: "creative", href: "/dashboard/creative" },
];

export default function DashboardModeSwitcher({ mode, currentUser }: DashboardModeSwitcherProps) {
  const locale = useLocale();

  return (
    <div className="grid grid-cols-2 rounded-xl bg-white/10 p-1">
      {modes.map((item) => {
        const isActive = item.mode === mode;

        return (
          <Link
            key={item.mode}
            href={`/${locale}${item.href}`}
            className={`px-3 py-2.5 text-center text-sm font-semibold rounded-lg transition ${
              isActive
                ? "bg-white text-stone-950"
                : "text-stone-300 hover:text-white"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </div>
  );
}
