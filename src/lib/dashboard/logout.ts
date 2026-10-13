import { logoutAccountsSession } from "@/services/account-session";
import {
  clearAllAuthData,
  clearRefreshToken,
  logoutUser,
  setLoggingOut,
} from "@/services/auth";

export async function logoutFromDashboard(locale: string) {
  setLoggingOut(true);
  clearAllAuthData();
  clearRefreshToken();

  await logoutAccountsSession();

  if (typeof window !== "undefined") {
    localStorage.removeItem("authToken");
    sessionStorage.removeItem("authToken");
    sessionStorage.setItem("justLoggedOut", "true");
    window.dispatchEvent(new Event("murika:auth-changed"));
    window.dispatchEvent(new Event("auth:changed"));
  }

  logoutUser().catch(() => {});

  if (typeof window !== "undefined") {
    window.location.replace(`/${locale}`);
  }
}
