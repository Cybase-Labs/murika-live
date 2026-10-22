"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import {
  canAccessCreativeDashboard,
  getCurrentUser,
  isCreativeDashboardPath,
  requireAuth,
  type DashboardUser,
} from "@/lib/dashboard/auth";
import DashboardShell from "./DashboardShell";
import {
  CreatorAccessRequiredState,
  CreatorAccessUnknownState,
  CreatorPendingApprovalState,
  CreatorRejectedState,
} from "./DashboardAccessStates";

type DashboardRouteGuardProps = {
  children: ReactNode;
};

function getCreatorBlockedState(user: DashboardUser | null) {
  if (!user) return "unknown";
  if (user.creativeProfileStatus === "pending") return "pending";
  if (user.creativeProfileStatus === "rejected") return "rejected";
  if (user.creativeProfileStatus === "none") return "required";

  return "unknown";
}

function getUnauthenticatedRedirect(locale: string, pathname: string) {
  const redirect = encodeURIComponent(pathname);

  return `/${locale}/login?redirect=${redirect}`;
}

export default function DashboardRouteGuard({ children }: DashboardRouteGuardProps) {
  const locale = useLocale();
  const pathname = usePathname() || "";
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [isResolved, setIsResolved] = useState(false);
  const isCreativeRoute = useMemo(() => isCreativeDashboardPath(pathname), [pathname]);

  useEffect(() => {
    const syncUser = () => {
      setUser(getCurrentUser());
      setIsResolved(true);
    };

    syncUser();
    window.addEventListener("auth:changed", syncUser);
    window.addEventListener("murika:auth-changed", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("auth:changed", syncUser);
      window.removeEventListener("murika:auth-changed", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    if (!isResolved || requireAuth(user)) return;

    router.replace(getUnauthenticatedRedirect(locale, pathname));
  }, [isResolved, locale, pathname, router, user]);

  if (!isResolved) {
    return (
      <DashboardShell mode={isCreativeRoute ? "creative" : "audience"} currentUser={user}>
        <div className="min-h-[60vh] rounded-[32px] border border-white/10 bg-white/[0.04] p-8" />
      </DashboardShell>
    );
  }

  if (!requireAuth(user)) {
    return <div className="min-h-screen bg-[#09090f]" />;
  }

  if (isCreativeRoute && !canAccessCreativeDashboard(user)) {
    const blockedState = getCreatorBlockedState(user);

    return (
      <DashboardShell mode="audience" currentUser={user}>
        {blockedState === "required" ? <CreatorAccessRequiredState /> : null}
        {blockedState === "pending" ? <CreatorPendingApprovalState /> : null}
        {blockedState === "rejected" ? <CreatorRejectedState /> : null}
        {blockedState === "unknown" ? <CreatorAccessUnknownState /> : null}
      </DashboardShell>
    );
  }

  return (
    <DashboardShell mode={isCreativeRoute ? "creative" : "audience"} currentUser={user}>
      {children}
    </DashboardShell>
  );
}

export function CreatorRouteGuard({ children }: DashboardRouteGuardProps) {
  return <DashboardRouteGuard>{children}</DashboardRouteGuard>;
}
