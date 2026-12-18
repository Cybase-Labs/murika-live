export type DashboardUserRole = "audience" | "creative" | "admin";

export type CreativeProfileStatus = "none" | "pending" | "approved" | "rejected";

export type DashboardUser = {
  id: string;
  name: string;
  email?: string;
  isAuthenticated: boolean;
  role: DashboardUserRole;
  creativeProfileStatus: CreativeProfileStatus;
};

const storageKeys = [
  "murikaDashboardMockUser",
  "dashboardMockUser",
  "currentUser",
  "authUser",
  "user",
] as const;

const profileKeys = ["fullProfile", "profile", "accountsProfile"] as const;

function readStorageValue(key: string) {
  if (typeof window === "undefined") return null;

  return localStorage.getItem(key) || sessionStorage.getItem(key);
}

function readJsonStorage(key: string) {
  const value = readStorageValue(key);
  if (!value) return null;

  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function normalizeRole(value?: string | null): DashboardUserRole {
  const role = String(value || "").toLowerCase();

  if (["admin", "super_admin", "superadmin"].includes(role)) return "admin";
  if (
    [
      "creator",
      "organizer",
      "creative",
      "creative_artist",
      "creative-artist",
      "creative_hub",
      "creative-hub",
      "creative_supporter",
      "creative-supporter",
      "creative_supporter_company",
      "creative-supporter-company",
    ].includes(role)
  ) {
    return "creative";
  }

  return "audience";
}

function normalizeCreativeStatus(value?: string | null, role?: DashboardUserRole): CreativeProfileStatus {
  const status = String(value || "").toLowerCase();

  if (["approved", "active", "verified"].includes(status)) return "approved";
  if (["pending", "in_review", "under_review", "review"].includes(status)) return "pending";
  if (["rejected", "declined", "denied"].includes(status)) return "rejected";
  if (role === "creative" || role === "admin") return "approved";

  return "none";
}

function hasAuthToken() {
  return Boolean(
    readStorageValue("authToken") ||
      readStorageValue("accessToken") ||
      readStorageValue("access_token")
  );
}

function findStoredUser() {
  for (const key of storageKeys) {
    const user = readJsonStorage(key);
    if (user) return user;
  }

  return null;
}

function findStoredProfile() {
  for (const key of profileKeys) {
    const profile = readJsonStorage(key);
    if (profile) return profile;
  }

  return null;
}

export function getCurrentUser(): DashboardUser | null {
  if (typeof window === "undefined") return null;

  const mockUser = readJsonStorage("murikaDashboardMockUser");
  const storedUser = mockUser || findStoredUser();
  const storedProfile = findStoredProfile();
  const authenticated =
    Boolean(mockUser?.isAuthenticated) ||
    Boolean(storedUser?.isAuthenticated) ||
    Boolean(storedUser?.authenticated) ||
    hasAuthToken();

  if (!authenticated) return null;

  const roleHint =
    readStorageValue("dashboardUserRole") ||
    readStorageValue("userRole") ||
    storedUser?.role ||
    storedUser?.userRole ||
    storedProfile?.role ||
    storedProfile?.userRole;
  const profileTypeHint =
    storedUser?.user_type ||
    storedUser?.userType ||
    storedProfile?.user_type ||
    storedProfile?.userType ||
    readStorageValue("selectedProfileType") ||
    readStorageValue("profileType");
  const normalizedRoleHint = normalizeRole(roleHint);
  const normalizedProfileType = normalizeRole(profileTypeHint);
  const role =
    normalizedRoleHint === "admin"
      ? "admin"
      : normalizedProfileType === "creative"
        ? "creative"
        : normalizedRoleHint;
  const creativeProfileStatus = normalizeCreativeStatus(
    readStorageValue("creativeProfileStatus") ||
      readStorageValue("creatorProfileStatus") ||
      readStorageValue("dashboardCreativeProfileStatus") ||
      readStorageValue("dashboardCreatorProfileStatus") ||
      storedUser?.creativeProfileStatus ||
      storedUser?.creative_profile_status ||
      storedUser?.creatorProfileStatus ||
      storedUser?.creator_profile_status ||
      storedProfile?.creativeProfileStatus ||
      storedProfile?.creative_profile_status ||
      storedProfile?.creatorProfileStatus ||
      storedProfile?.creator_profile_status ||
      storedProfile?.verificationStatus,
    role
  );
  const storedName = String(
    storedUser?.name ||
      storedUser?.fullName ||
      storedUser?.full_name ||
      storedProfile?.name ||
      storedProfile?.fullName ||
      storedProfile?.full_name ||
      "",
  ).trim();
  const name = !storedName || storedName.toLowerCase() === "murika user" ? "Murika User" : storedName;

  return {
    id:
      storedUser?.id ||
      storedUser?.userId ||
      storedProfile?.id ||
      storedProfile?.profileId ||
      "mock-dashboard-user",
    name,
    email: storedUser?.email || storedProfile?.email || readStorageValue("userEmail") || undefined,
    isAuthenticated: true,
    role,
    creativeProfileStatus,
  };
}

export function requireAuth(user: DashboardUser | null) {
  return Boolean(user?.isAuthenticated);
}

export function canAccessCreativeDashboard(user: DashboardUser | null) {
  return Boolean(user?.isAuthenticated) && (user?.role === "creative" || user?.role === "admin");
}

export function requireCreatorAccess(user: DashboardUser | null) {
  return canAccessCreativeDashboard(user);
}

export function getDashboardRedirectForUser(user: DashboardUser | null) {
  if (!requireAuth(user)) return "/signup";
  if (canAccessCreativeDashboard(user)) return "/dashboard/creative";

  return "/dashboard";
}

export function stripLocaleFromPathname(pathname: string) {
  return pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/";
}

export function isCreativeDashboardPath(pathname: string) {
  const path = stripLocaleFromPathname(pathname);

  return path === "/dashboard/creative" || path.startsWith("/dashboard/creative/");
}

export function isAudienceHomePath(pathname: string) {
  return stripLocaleFromPathname(pathname) === "/dashboard";
}

export function isCreativeProfileType(value?: string | null) {
  return normalizeRole(value) === "creative";
}

export type DashboardViewMode = "audience" | "creative";

export const DASHBOARD_MODE_STORAGE_KEY = "murikaDashboardMode";

export function getStoredDashboardMode(): DashboardViewMode | null {
  if (typeof window === "undefined") return null;

  const value = window.localStorage.getItem(DASHBOARD_MODE_STORAGE_KEY);

  return value === "audience" || value === "creative" ? value : null;
}

export function storeDashboardMode(mode: DashboardViewMode) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(DASHBOARD_MODE_STORAGE_KEY, mode);
}

export function resolveDashboardMode(
  user: DashboardUser | null,
  pathname: string,
): DashboardViewMode {
  if (isCreativeDashboardPath(pathname)) return "creative";
  if (!canAccessCreativeDashboard(user)) return "audience";

  return "creative";
}
