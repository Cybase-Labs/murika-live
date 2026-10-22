"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { canAccessCreativeDashboard, type DashboardUser } from "@/lib/dashboard/auth";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardModeSwitcherProps = {
  mode: DashboardMode;
  currentUser?: DashboardUser | null;
};

const modes: Array<{ label: string; mode: DashboardMode; href: string }> = [
  { label: "Audience", mode: "audience", href: "/dashboard" },
  { label: "Creative", mode: "creative", href: "/dashboard/creative" },
];

function getCreativeHint(user?: DashboardUser | null) {
  if (canAccessCreativeDashboard(user ?? null)) return null;
  if (user?.creativeProfileStatus === "pending") return "Pending";
  if (user?.creativeProfileStatus === "rejected") return "Rejected";

  return "Apply";
}

export default function DashboardModeSwitcher({ mode, currentUser }: DashboardModeSwitcherProps) {
  const locale = useLocale();
  const creativeHint = getCreativeHint(currentUser);

  return (
    <div className="grid grid-cols-2 rounded-full border border-white/10 bg-white/[0.04] p-1">
      {modes.map((item) => {
        const isActive = item.mode === mode;
        const href =
          item.mode === "creative" && creativeHint === "Apply"
            ? `/${locale}/signup?role=creative`
            : `/${locale}${item.href}`;

        return (
          <Link
            key={item.mode}
            href={href}
            title={item.mode === "creative" && creativeHint ? "Creative access required" : undefined}
            className={`rounded-full px-3 py-2 text-center text-sm font-semibold transition ${
              isActive
                ? "bg-white text-zinc-950 shadow-lg shadow-black/20"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            {item.label}
            {item.mode === "creative" && creativeHint ? (
              <span className="ml-1 text-[10px] font-bold uppercase opacity-70">{creativeHint}</span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
