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

export default function DashboardShell({
  children,
  mode: explicitMode,
  currentUser,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const locale = useLocale();
  const pathname = usePathname() || "";

  const mode =
    explicitMode ??
    (pathname.includes("/dashboard/creative") ? "creative" : "audience");

  const settingsHref = `/${locale}${
    mode === "creative" ? "/dashboard/creative/settings" : "/dashboard/settings"
  }`;

  const handleLogout = () => {
    void logoutFromDashboard(locale);
  };

  return (
    <div className="murika-dashboard min-h-screen font-body text-text lg:h-screen lg:overflow-hidden">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-background-card focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-text focus:shadow-lg"
      >
        Skip to dashboard content
      </a>

      <div className="grid w-full lg:h-screen lg:grid-cols-[268px_minmax(0,1fr)]">
        {/* Desktop sidebar: fixed height, scrolls internally */}
        <div className="dashboard-rail hidden min-h-0 lg:block lg:h-screen lg:overflow-hidden">
          <DashboardSidebar
            mode={mode}
            currentUser={currentUser}
            onLogout={handleLogout}
            settingsHref={settingsHref}
          />
        </div>

        {/* Mobile sidebar */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <button
              type="button"
              aria-label="Close dashboard navigation"
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setSidebarOpen(false)}
            />

            <div className="dashboard-rail relative h-full w-[min(86vw,320px)] shadow-2xl">
              <DashboardSidebar
                mode={mode}
                currentUser={currentUser}
                settingsHref={settingsHref}
                onNavigate={() => setSidebarOpen(false)}
                onLogout={handleLogout}
              />
            </div>
          </div>
        )}

        {/* Main workspace: topbar fixed, only content scrolls */}
        <div className="flex min-w-0 flex-col lg:h-screen lg:overflow-hidden">
          <DashboardTopbar
            currentUser={currentUser}
            mode={mode}
            settingsHref={settingsHref}
            onMenuClick={() => setSidebarOpen(true)}
            onLogout={handleLogout}
          />

          <main
            id="dashboard-main"
            className="min-w-0 flex-1 px-4 pb-10 pt-5 sm:px-6 lg:overflow-y-auto lg:overscroll-contain lg:px-8 lg:pb-10 lg:pt-6"
          >
            <div className="dashboard-panel-fade mx-auto w-full max-w-[1320px]">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
