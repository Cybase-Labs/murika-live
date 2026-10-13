"use client";

import { useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";
import type { DashboardUser } from "@/lib/dashboard/auth";
import { logoutFromDashboard } from "@/lib/dashboard/logout";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardShellProps = {
  children: ReactNode;
  mode?: DashboardMode;
  currentUser?: DashboardUser | null;
};

export default function DashboardShell({ children, mode: explicitMode, currentUser }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const locale = useLocale();
  const pathname = usePathname() || "";
  const mode = explicitMode ?? (pathname.includes("/dashboard/creative") ? "creative" : "audience");
  const modeLabel = mode === "creative" ? "Creative" : "Audience";
  const handleLogout = () => {
    void logoutFromDashboard(locale);
  };

  return (
    <div className="min-h-screen bg-[#09090f] font-body text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(152,103,246,0.20),transparent_32%),radial-gradient(circle_at_top_right,rgba(247,24,73,0.18),transparent_28%)]" />

      <div className="relative grid min-h-screen lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="sticky top-0 hidden h-screen lg:block">
          <DashboardSidebar mode={mode} currentUser={currentUser} onLogout={handleLogout} />
        </div>

        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close dashboard navigation"
              className="absolute inset-0 bg-black/70"
              onClick={() => setSidebarOpen(false)}
            />
            <div className="relative h-full w-[min(86vw,320px)]">
              <DashboardSidebar mode={mode} currentUser={currentUser} onNavigate={() => setSidebarOpen(false)} onLogout={handleLogout} />
            </div>
          </div>
        )}

        <div className="min-w-0">
          <DashboardTopbar
            modeLabel={modeLabel}
            onMenuClick={() => setSidebarOpen(true)}
            onLogout={handleLogout}
            settingsHref={`/${locale}${mode === "creative" ? "/dashboard/creative/settings" : "/dashboard/settings"}`}
          />
          <main className="px-4 py-5 md:px-6 lg:px-8 lg:pb-10 lg:pt-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
