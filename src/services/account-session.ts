type AccountsSession = {
  authenticated?: boolean;
  isAuthenticated?: boolean;
  loggedIn?: boolean;
  isLoggedIn?: boolean;
  status?: string;
  data?: any;
  session?: any;
  token?: string;
  accessToken?: string;
  access_token?: string;
  authToken?: string;
  refreshToken?: string;
  refresh_token?: string;
  refreshTokenExpiry?: string;
  user?: any;
  profile?: any;
  role?: string;
  email?: string;
};

const stripTrailingSlash = (value: string) => value.replace(/\/$/, "");

const firstValue = (...values: any[]) => {
  return values.find(
    (value) => value !== undefined && value !== null && value !== ""
  );
};

const unwrapSession = (session?: AccountsSession | null) => {
  return session?.data || session || null;
};

const getAccessToken = (session?: AccountsSession | null) => {
  const data = unwrapSession(session);

  return firstValue(
    data?.accessToken,
    data?.access_token,
    data?.authToken,
    data?.token,
    data?.jwt,
    data?.tokens?.accessToken,
    data?.tokens?.access_token,
    data?.session?.accessToken,
    data?.session?.access_token,
    data?.session?.authToken,
    data?.session?.token,
    data?.user?.accessToken,
    data?.user?.access_token
  );
};

const getRefreshToken = (session?: AccountsSession | null) => {
  const data = unwrapSession(session);

  return firstValue(
    data?.refreshToken,
    data?.refresh_token,
    data?.tokens?.refreshToken,
    data?.tokens?.refresh_token,
    data?.session?.refreshToken,
    data?.session?.refresh_token,
    data?.user?.refreshToken,
    data?.user?.refresh_token
  );
};

const getRefreshTokenExpiry = (session?: AccountsSession | null) => {
  const data = unwrapSession(session);

  return firstValue(
    data?.refreshTokenExpiry,
    data?.refresh_token_expiry,
    data?.tokens?.refreshTokenExpiry,
    data?.tokens?.refresh_token_expiry,
    data?.session?.refreshTokenExpiry,
    data?.session?.refresh_token_expiry
  );
};

const getSessionUser = (session?: AccountsSession | null) => {
  const data = unwrapSession(session);

  return data?.user || data?.session?.user || data?.currentUser || data?.authUser || null;
};

const getSessionProfile = (session?: AccountsSession | null) => {
  const data = unwrapSession(session);
  const user = getSessionUser(session);

  return (
    data?.profile ||
    user?.profile ||
    data?.session?.profile ||
    data?.account ||
    user ||
    null
  );
};

const getSessionRole = (session?: AccountsSession | null, profile?: any) => {
  const data = unwrapSession(session);
  const user = getSessionUser(session);
  const rawRole =
    data?.role ||
    data?.userRole ||
    data?.accountRole ||
    data?.session?.role ||
    user?.role ||
    user?.userRole ||
    profile?.role ||
    profile?.userRole ||
    profile?.accountRole ||
    profile?.user_type ||
    profile?.userType ||
    user?.user_type ||
    user?.userType ||
    "USER";

  return typeof rawRole === "string" ? rawRole.toUpperCase() : rawRole?.name || "USER";
};

const isSessionAuthenticated = (
  session?: AccountsSession | null,
  accessToken?: string,
  profile?: any
) => {
  const data = unwrapSession(session);
  const explicit = firstValue(
    data?.authenticated,
    data?.isAuthenticated,
    data?.loggedIn,
    data?.isLoggedIn,
    data?.session?.authenticated,
    data?.session?.isAuthenticated
  );

  if (typeof explicit === "boolean") return explicit;

  const status = String(data?.status || data?.session?.status || "").toLowerCase();

  if (["authenticated", "active", "logged_in", "logged-in"].includes(status)) {
    return true;
  }

  return Boolean(accessToken || profile?.id || profile?.user_id || profile?.userId);
};

export const getAccountsBaseUrl = () => {
  return (process.env.NEXT_PUBLIC_ACCOUNTS_URL || "http://localhost:3001").replace(
    /\/$/,
    ""
  );
};

export const getAccountsSessionUrl = () => {
  // Only probe an account-session endpoint when the host has configured one.
  // Guessing /api/auth/session on the API host causes a guaranteed 404 in
  // deployments where authentication is handled by Murika's own API.
  return process.env.NEXT_PUBLIC_ACCOUNTS_SESSION_URL || '';
};

export const buildAccountsSigninUrl = (redirectUrl?: string) => {
  const locale =
    typeof window !== "undefined"
      ? window.location.pathname.match(/^\/([a-z]{2})(?=\/|$)/)?.[1] || "en"
      : "en";

  const redirect =
    redirectUrl || (typeof window !== "undefined" ? window.location.href : "/");

  return `${getAccountsBaseUrl()}/${locale}/signin?redirect=${encodeURIComponent(
    redirect
  )}`;
};

export const buildAccountsSignupUrl = (redirectUrl?: string) => {
  const locale =
    typeof window !== "undefined"
      ? window.location.pathname.match(/^\/([a-z]{2})(?=\/|$)/)?.[1] || "en"
      : "en";

  const redirect =
    redirectUrl || (typeof window !== "undefined" ? window.location.href : "/");

  return `${getAccountsBaseUrl()}/${locale}/signup?redirect=${encodeURIComponent(
    redirect
  )}`;
};

export const readAccountsSession = async (): Promise<AccountsSession | null> => {
  const sessionUrl = getAccountsSessionUrl();
  if (!sessionUrl) return null;
  if (typeof window !== "undefined") {
    const url = new URL(sessionUrl, window.location.origin);
    if (url.origin === window.location.origin && url.pathname === "/api/auth/session") {
      return null;
    }
  }

  try {
    const response = await fetch(sessionUrl, {
      method: "GET",
      credentials: "include",
      headers: {
        Accept: "application/json",
      },
      cache: "no-store",
    });

    if (!response.ok) return null;

    return await response.json();
  } catch {
    return null;
  }
};

export const hydrateAppAuthFromAccountsSession = async () => {
  const session = await readAccountsSession();
  const accessToken = getAccessToken(session);
  const refreshToken = getRefreshToken(session);
  const refreshTokenExpiry = getRefreshTokenExpiry(session);
  const user = getSessionUser(session);
  const profile = getSessionProfile(session);
  const authenticated = isSessionAuthenticated(session, accessToken, profile);

  if (!authenticated || !accessToken || typeof window === "undefined") {
    return { authenticated: false, session: null };
  }

  const role = getSessionRole(session, profile);
  const mergedProfile = profile
    ? {
        ...(user || {}),
        ...profile,
        user: user || profile?.user,
      }
    : null;

  localStorage.setItem("authToken", accessToken);
  localStorage.setItem("accessToken", accessToken);
  localStorage.setItem("access_token", accessToken);
  sessionStorage.setItem("authToken", accessToken);

  if (refreshToken) {
    localStorage.setItem("refreshToken", refreshToken);
    localStorage.setItem("refresh_token", refreshToken);
    sessionStorage.setItem("refreshToken", refreshToken);
  }

  if (refreshTokenExpiry) {
    localStorage.setItem("refreshTokenExpiry", refreshTokenExpiry);
    sessionStorage.setItem("refreshTokenExpiry", refreshTokenExpiry);
  }

  if (role) {
    localStorage.setItem("userRole", role);
    sessionStorage.setItem("userRole", role);
  }

  if (user) {
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("accountsUser", JSON.stringify(user));
    sessionStorage.setItem("user", JSON.stringify(user));
  }

  if (mergedProfile) {
    localStorage.setItem("profile", JSON.stringify(mergedProfile));
    localStorage.setItem("accountsProfile", JSON.stringify(mergedProfile));
    sessionStorage.setItem("profile", JSON.stringify(mergedProfile));
  }

  if (session?.email || user?.email || mergedProfile?.email) {
    const email = session?.email || user?.email || mergedProfile?.email;
    localStorage.setItem("userEmail", email);
    sessionStorage.setItem("userEmail", email);
  }

  if (mergedProfile) {
    localStorage.setItem("fullProfile", JSON.stringify(mergedProfile));
    sessionStorage.setItem("fullProfile", JSON.stringify(mergedProfile));

    const profileId = mergedProfile.id || mergedProfile.profile_id || mergedProfile.profileId;

    if (profileId) {
      localStorage.setItem("profileId", profileId);
      sessionStorage.setItem("profileId", profileId);
    }

    if (mergedProfile.user_type || mergedProfile.userType) {
      const userType = mergedProfile.user_type || mergedProfile.userType;
      localStorage.setItem("profileType", userType);
      sessionStorage.setItem("profileType", userType);
    }
  }

  window.dispatchEvent(new Event("auth:changed"));

  return { authenticated: true, session };
};

export const logoutAccountsSession = async () => {
  const sessionUrl = getAccountsSessionUrl();
  if (sessionUrl) {
    try {
      await fetch(sessionUrl, {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // Keep local logout working even if Accounts is temporarily unavailable.
    }
  }

  if (typeof window !== "undefined") {
    localStorage.removeItem("authToken");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("access_token");
    sessionStorage.removeItem("authToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("refresh_token");
    sessionStorage.removeItem("refreshToken");
    localStorage.removeItem("refreshTokenExpiry");
    sessionStorage.removeItem("refreshTokenExpiry");
    localStorage.removeItem("fullProfile");
    localStorage.removeItem("profile");
    localStorage.removeItem("accountsProfile");
    localStorage.removeItem("user");
    localStorage.removeItem("accountsUser");
    sessionStorage.removeItem("fullProfile");
    sessionStorage.removeItem("profile");
    sessionStorage.removeItem("user");
    localStorage.removeItem("userRole");
    sessionStorage.removeItem("userRole");
    localStorage.removeItem("profileId");
    sessionStorage.removeItem("profileId");
    window.dispatchEvent(new Event("auth:changed"));
  }
};

export const isAllowedAccountsOrigin = (origin: string) => {
  const configuredOrigins =
    process.env.NEXT_PUBLIC_AUTH_REDIRECT_ORIGINS ||
    process.env.NEXT_PUBLIC_ALLOWED_REDIRECT_ORIGINS ||
    "";

  const allowed = new Set(
    configuredOrigins
      .split(",")
      .map((item) => stripTrailingSlash(item.trim()))
      .filter(Boolean)
  );

  allowed.add(stripTrailingSlash(getAccountsBaseUrl()));

  return allowed.has(stripTrailingSlash(origin));
};
