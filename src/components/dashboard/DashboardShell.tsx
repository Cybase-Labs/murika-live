"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import DashboardSidebar from "./DashboardSidebar";
import DashboardTopbar from "./DashboardTopbar";
import type { DashboardMode } from "./dashboard-navigation";

type DashboardShellProps = {
  children: ReactNode;
  mode?: DashboardMode;
};

export default function DashboardShell({ children, mode: explicitMode }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname() || "";
  const mode = explicitMode ?? (pathname.includes("/dashboard/creative") ? "creative" : "audience");
  const modeLabel = mode === "creative" ? "Creative" : "Audience";

  return (
    <div className="min-h-screen bg-[#09090f] font-body text-white">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_left,rgba(152,103,246,0.20),transparent_32%),radial-gradient(circle_at_top_right,rgba(247,24,73,0.18),transparent_28%)]" />

      <div className="relative grid min-h-screen lg:grid-cols-[280px_minmax(0,1fr)]">
        <div className="sticky top-0 hidden h-screen lg:block">
          <DashboardSidebar mode={mode} />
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
              <DashboardSidebar mode={mode} onNavigate={() => setSidebarOpen(false)} />
            </div>
          </div>
        )}

        <div className="min-w-0">
          <DashboardTopbar
            modeLabel={modeLabel}
            onMenuClick={() => setSidebarOpen(true)}
          />
          <main className="px-4 py-5 md:px-6 lg:px-8 lg:pb-10 lg:pt-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
