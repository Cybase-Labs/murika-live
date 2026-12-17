"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  canAccessCreativeDashboard,
  getCurrentUser,
  isAudienceHomePath,
  isCreativeDashboardPath,
  isCreativeProfileType,
  requireAuth,
  resolveDashboardMode,
  type DashboardUser,
} from "@/lib/dashboard/auth";
import { getCurrentUserProfile } from "@/services/profile";
import DashboardShell from "./DashboardShell";

type DashboardRouteGuardProps = {
  children: ReactNode;
};

function getUnauthenticatedRedirect(locale: string, pathname: string) {
  const redirect = encodeURIComponent(pathname);

  return `/${locale}/login?redirect=${redirect}`;
}

function hasStoredToken() {
  if (typeof window === "undefined") return false;

  return Boolean(
    localStorage.getItem("authToken") ||
      sessionStorage.getItem("authToken") ||
      localStorage.getItem("accessToken") ||
      sessionStorage.getItem("accessToken"),
  );
}

export default function DashboardRouteGuard({ children }: DashboardRouteGuardProps) {
  const locale = useLocale();
  const pathname = usePathname() || "";
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [isResolved, setIsResolved] = useState(false);
  const [hasToken, setHasToken] = useState(false);
  const isCreativeRoute = useMemo(() => isCreativeDashboardPath(pathname), [pathname]);
  const isRemindersRoute = pathname.replace(/\/$/, "") === `/${locale}/dashboard/reminders`;

  useEffect(() => {
    setHasToken(hasStoredToken());
  }, []);

  // The dashboard role must come from the real profile, not only client storage.
  const { data: profileResponse, isFetched: profileFetched, error: profileError } = useQuery({
    queryKey: ["dashboard-current-profile"],
    queryFn: getCurrentUserProfile,
    enabled: hasToken,
    retry: false,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (hasToken && !profileFetched) return;

    const profile = profileResponse?.data;

    if (profile?.user_type && typeof window !== "undefined") {
      localStorage.setItem("selectedProfileType", profile.user_type);
      localStorage.setItem(
        "userRole",
        isCreativeProfileType(profile.user_type) ? "creative" : "audience",
      );
      if (profile.is_verified) {
        localStorage.setItem("creativeProfileStatus", "approved");
      }
    } else if (
      profileFetched &&
      typeof window !== "undefined" &&
      (profileError as { response?: { status?: number } } | null)?.response?.status === 404
    ) {
      // The account has no profile yet; don't let a previous account's role hints
      // reroute this user into the creative studio.
      localStorage.removeItem("selectedProfileType");
      localStorage.removeItem("creativeProfileStatus");
      localStorage.removeItem("creatorProfileStatus");
    }

    setUser(getCurrentUser());
    setIsResolved(true);
  }, [hasToken, profileFetched, profileResponse, profileError]);

  useEffect(() => {
    const syncUser = () => {
      setUser(getCurrentUser());
      setIsResolved(true);
    };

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

  // Audience accounts never belong in the creative studio.
  useEffect(() => {
    if (!isResolved || !requireAuth(user)) return;

    if (isCreativeRoute && !canAccessCreativeDashboard(user)) {
      router.replace(`/${locale}/dashboard`);
      return;
    }

    if (!isCreativeRoute && canAccessCreativeDashboard(user) && isAudienceHomePath(pathname)) {
      router.replace(`/${locale}/dashboard/creative`);
    }
  }, [isCreativeRoute, isResolved, locale, pathname, router, user]);

  useEffect(() => {
    if (!isResolved || !requireAuth(user) || !isRemindersRoute) return;
    if (resolveDashboardMode(user, pathname) === "creative") {
      router.replace(`/${locale}/dashboard/creative`);
    }
  }, [isRemindersRoute, isResolved, locale, pathname, router, user]);

  if (!isResolved) {
    return (
      <DashboardShell mode={isCreativeRoute ? "creative" : "audience"} currentUser={user}>
        <div className="min-h-[60vh] rounded-[24px] border border-border bg-background-card p-8 shadow-[0_1px_2px_rgba(16,24,40,0.03)]" />
      </DashboardShell>
    );
  }

  if (!requireAuth(user)) {
    return <div className="min-h-screen bg-background" />;
  }

  if (isCreativeRoute && !canAccessCreativeDashboard(user)) {
    return <div className="min-h-screen bg-background" />;
  }

  const dashboardMode = resolveDashboardMode(user, pathname);

  if (isRemindersRoute && dashboardMode === "creative") {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <DashboardShell mode={dashboardMode} currentUser={user}>
      {children}
    </DashboardShell>
  );
}

export function CreatorRouteGuard({ children }: DashboardRouteGuardProps) {
  return <DashboardRouteGuard>{children}</DashboardRouteGuard>;
}
