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
  const handleLogout = () => {
    void logoutFromDashboard(locale);
  };

  return (
    <div className="murika-dashboard min-h-screen bg-[#efece8] font-body text-stone-950">
      <div className="relative mx-auto grid min-h-screen max-w-[1480px] lg:grid-cols-[292px_minmax(0,1fr)] lg:gap-4 lg:p-4">
        <div className="sticky top-4 hidden h-[calc(100vh-2rem)] lg:block">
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
            onMenuClick={() => setSidebarOpen(true)}
            onLogout={handleLogout}
            settingsHref={`/${locale}${mode === "creative" ? "/dashboard/creative/settings" : "/dashboard/settings"}`}
          />
          <main className="px-4 py-6 md:px-8 lg:px-10 lg:pb-12 lg:pt-2">{children}</main>
        </div>
      </div>
    </div>
  );
}
