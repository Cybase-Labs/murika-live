"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Menu,
  X,
  User,
  Settings,
  LogOut,
  LayoutGrid,
  Radio,
  Clock3,
  Film,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import AccountModal from "../AccountModal";
import AdaptiveImage from "../ui/image";
import Logo from "./logo";

import {
  clearAllAuthData,
  clearRefreshToken,
  getAuthToken,
  getProfileData,
  getRefreshToken,
  getUserRole,
  isRefreshTokenExpired,
  logoutUser,
  refreshAccessToken,
  setLoggingOut,
} from "@/services/auth";
import {
  getCurrentUserProfile,
  getProfileCompleteness,
} from "@/services/profile";
import { getStreamUrl } from "@/utils/fileStreaming";
import { isTokenExpired } from "@/utils/tokenUtils";

const isUnauthorizedError = (error: unknown): boolean => {
  const status = (error as any)?.response?.status;
  return status === 401 || status === 403;
};

export default function Header() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);
  const hasValidatedSessionRef = useRef(false);

  const [showAccountModal, setShowAccountModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [profileImageFilename, setProfileImageFilename] = useState<string | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [profileImageLoaded, setProfileImageLoaded] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const userRole = useMemo(() => {
    if (typeof window === "undefined") return null;
    return localStorage.getItem("userRole");
  }, []);

  const buildPath = useCallback(
    (path: string) => {
      if (!path) return `/${locale}`;
      return `/${locale}${path}`;
    },
    [locale],
  );

  const isActive = useCallback(
    (path: string) => {
      const fullPath = buildPath(path);
      return pathname === fullPath || pathname?.startsWith(`${fullPath}/`);
    },
    [pathname, buildPath],
  );

  const browseNavItems = useMemo(
    () => [
      {
        key: "live",
        label: "Live",
        path: "/browse/see-all/live",
        icon: Radio,
      },
      {
        key: "liveSoon",
        label: "Live Soon",
        path: "/browse/see-all/upcoming",
        icon: Clock3,
      },
      {
        key: "vod",
        label: "Videos on Demand",
        path: "/browse/see-all/vod",
        icon: Film,
      },
      {
        key: "replays",
        label: "Recent Replays",
        path: "/browse/see-all/replays",
        icon: RotateCcw,
      },
    ],
    [],
  );

  useEffect(() => {
    const checkAuth = async () => {
      const token = getAuthToken();

      if (!token) {
        setIsAuthenticated(false);
        setIsAuthChecking(false);

        try {
          if (typeof window !== "undefined") {
            localStorage.removeItem("userEmail");
            localStorage.removeItem("signupEmail");
            localStorage.removeItem("fullProfile");
          }
        } catch {
          // ignore
        }

        return;
      }

      if (isTokenExpired(token)) {
        const refreshToken = getRefreshToken();

        if (!refreshToken || isRefreshTokenExpired()) {
          clearAllAuthData();
          clearRefreshToken();
          setIsAuthenticated(false);
          setIsAuthChecking(false);
          return;
        }

        try {
          const newToken = await refreshAccessToken();

          if (!newToken) {
            clearAllAuthData();
            clearRefreshToken();
            setIsAuthenticated(false);
            setIsAuthChecking(false);
            return;
          }

          setIsAuthenticated(true);
          setIsAuthChecking(false);
          queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
        } catch {
          clearAllAuthData();
          clearRefreshToken();
          setIsAuthenticated(false);
          setIsAuthChecking(false);
        }

        return;
      }

      setIsAuthenticated(true);
      setIsAuthChecking(false);

      if (!hasValidatedSessionRef.current) {
        const role = getUserRole();

        if (role === "ADMIN") {
          hasValidatedSessionRef.current = true;
          return;
        }

        try {
          await getCurrentUserProfile();
        } catch (error) {
          if (isUnauthorizedError(error)) {
            clearAllAuthData();
            setIsAuthenticated(false);
          }
        } finally {
          hasValidatedSessionRef.current = true;
        }
      }
    };

    const timeout = window.setTimeout(checkAuth, 50);

    const handleStorageChange = () => {
      checkAuth();
    };

    window.addEventListener("storage", handleStorageChange);
    const interval = window.setInterval(checkAuth, 30000);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("storage", handleStorageChange);
      window.clearInterval(interval);
    };
  }, [queryClient]);

  const { data: profile } = useQuery({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      try {
        const response = await getCurrentUserProfile();
        return response.data;
      } catch {
        return null;
      }
    },
    enabled: isAuthenticated && userRole !== "ADMIN",
    staleTime: 1000 * 60 * 2,
    retry: false,
  });

  const { data: completenessScore } = useQuery({
    queryKey: ["profileCompleteness", profile?.id],
    queryFn: async () => {
      try {
        const response = await getProfileCompleteness(profile!.id);
        return response.data?.score ?? 0;
      } catch {
        return 0;
      }
    },
    enabled: Boolean(profile?.id),
    staleTime: 1000 * 60 * 5,
    retry: false,
  });

  const isNormalUserAccount = useMemo(() => {
    if (!isAuthenticated || userRole !== "USER") return false;
    if (profile === undefined) return false;

    if (typeof window === "undefined") return !profile?.user_type;

    const cachedProfile = getProfileData();
    const cachedUserType =
      cachedProfile?.user_type ||
      cachedProfile?.userType ||
      profile?.user_type ||
      profile?.userType;

    const storedProfileType =
      localStorage.getItem("selectedProfileType") ||
      sessionStorage.getItem("selectedProfileType") ||
      localStorage.getItem("profileType") ||
      sessionStorage.getItem("profileType");

    const hasFullProfileType =
      Boolean(cachedUserType) ||
      Boolean(storedProfileType && storedProfileType !== "GUEST_USER");

    return !hasFullProfileType;
  }, [isAuthenticated, userRole, profile]);

  useEffect(() => {
    if (!profile) {
      setProfileImageFilename(null);
      setProfileImageUrl(null);
      setProfileImageLoaded(true);
      return;
    }

    let fileId: string | null = null;

    if (profile.profile_image_file_id) {
      fileId = profile.profile_image_file_id;
    } else if (profile.profile_image_url) {
      const patterns = [
        /\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i,
        /\/files\/stream\/id\/([a-f0-9-]{36})(?:\/|$|\.)/i,
        /\/v1\/files\/([a-f0-9-]{36})(?:\/|$|\.)/i,
      ];

      for (const pattern of patterns) {
        const match = profile.profile_image_url.match(pattern);

        if (match?.[1]) {
          fileId = match[1];
          break;
        }
      }
    }

    if (fileId) {
      setProfileImageFilename(fileId);
      setProfileImageUrl(profile.profile_image_url || null);
      setProfileImageLoaded(true);
      return;
    }

    if (profile.profile_image_url) {
      setProfileImageUrl(profile.profile_image_url);
      setProfileImageFilename(null);
      setProfileImageLoaded(true);
      return;
    }

    setProfileImageFilename(null);
    setProfileImageUrl(null);
    setProfileImageLoaded(true);
  }, [profile]);

  const avatarSrc = useMemo(() => {
    if (profileImageFilename) {
      return getStreamUrl(profileImageFilename) || "";
    }

    if (profileImageUrl) return profileImageUrl;

    return null;
  }, [profileImageFilename, profileImageUrl]);

  const dashboardPath = useMemo(() => {
    if (userRole === "ADMIN") return "/admin/dashboard";

    if (isNormalUserAccount) return "";

    let path = "/complete-profile";

    if (profile && completenessScore !== undefined && completenessScore >= 100) {
      path =
        profile.user_type === "CREATIVE_HUB"
          ? "/profile/creative-hub"
          : "/profile";
    }

    return path;
  }, [profile, completenessScore, userRole, isNormalUserAccount]);

  const publicProfilePath = useMemo(() => {
    if (profile?.username) return `/creative/${profile.username}`;
    return null;
  }, [profile]);

  const accountMenuItems = useMemo(() => {
    if (userRole === "ADMIN") {
      return [
        {
          path: "/admin/dashboard",
          key: "adminDashboard",
          label: "Admin Dashboard",
          icon: LayoutGrid,
        },
      ];
    }

    if (isNormalUserAccount) {
      return [
        {
          path: "",
          key: "home",
          label: "Home",
          icon: LayoutGrid,
        },
        {
          path: "/browse",
          key: "murikaPlus",
          label: "Murika+",
          icon: Film,
        },
      ];
    }

    const items: Array<{
      path: string;
      key: string;
      label: string;
      icon: typeof User;
    }> = [
        {
          path: dashboardPath,
          key: "dashboard",
          label: "Manage Profile",
          icon: User,
        },
        {
          path: "/streamer/studio",
          key: "streamerStudio",
          label: "Streamer Studio",
          icon: Radio,
        },
      ];

    if (publicProfilePath) {
      items.push({
        path: publicProfilePath,
        key: "publicProfile",
        label: "Public Profile",
        icon: User,
      });
    }

    return items;
  }, [dashboardPath, publicProfilePath, userRole, isNormalUserAccount]);

  const isBrowseExperienceRoute = /^\/[^/]+\/browse(\/|$)/.test(pathname || "");
  const isPlayerRoute =
    /^\/[^/]+\/browse\/streams\/[^/]+\/player(\/|$)/.test(pathname || "") ||
    /^\/[^/]+\/browse\/events\/[^/]+\/player(\/|$)/.test(pathname || "");

  const useTransparentHeader = isBrowseExperienceRoute;
  const shouldHideSiteChrome = isPlayerRoute;

  useEffect(() => {
    if (!useTransparentHeader) {
      setIsScrolled(false);
      return;
    }

    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 24);
    };

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });

    return () => window.removeEventListener("scroll", updateScrollState);
  }, [useTransparentHeader]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showDropdown]);

  useEffect(() => {
    const handleClickOutsideMobile = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target) &&
        !mobileMenuToggleRef.current?.contains(target)
      ) {
        setShowMobileMenu(false);
      }
    };

    if (showMobileMenu) {
      document.body.style.overflow = "hidden";
      document.addEventListener("mousedown", handleClickOutsideMobile);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("mousedown", handleClickOutsideMobile);
    };
  }, [showMobileMenu]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    queryClient.clear();
    clearAllAuthData();
    clearRefreshToken();

    if (typeof window !== "undefined") {
      localStorage.removeItem("authToken");
      sessionStorage.removeItem("authToken");
      sessionStorage.setItem("justLoggedOut", "true");
    }

    logoutUser().catch(() => { });
    window.location.replace(`/${locale}/signin`);
  }, [locale, queryClient]);

  const closeDropdown = useCallback(() => setShowDropdown(false), []);
  const closeMobileMenu = useCallback(() => setShowMobileMenu(false), []);

  if (shouldHideSiteChrome) {
    return null;
  }

  const headerClassName = useTransparentHeader
    ? `absolute left-0 right-0 top-0 z-[1450] m-0 min-h-0 p-0 transition-opacity duration-300 md:px-8 md:py-4 lg:px-16 ${isScrolled ? "pointer-events-none opacity-0" : "opacity-100"
    }`
    : "relative left-0 right-0 z-[1350] m-0 min-h-0 border-0 bg-white p-0 shadow-none md:static md:px-8 md:py-4 lg:px-16";

  const desktopNavLinkClass = useTransparentHeader
    ? "text-sm font-bold uppercase tracking-wide text-white/85 transition hover:text-white hover:underline hover:underline-offset-4 hover:decoration-[#f71849]"
    : "text-sm font-bold uppercase tracking-wide text-[#3B424E]/75 transition hover:text-[#f71849] hover:underline hover:underline-offset-4 hover:decoration-[#f71849]";

  const activeDesktopNavLinkClass = useTransparentHeader
    ? "text-white underline underline-offset-4 decoration-[#f71849]"
    : "text-[#f71849] underline underline-offset-4 decoration-[#f71849]";

  const signInClass = useTransparentHeader
    ? "px-5 py-2 text-sm font-black uppercase text-white transition hover:text-white/80"
    : "px-5 py-2 text-sm font-black uppercase text-[#f71849] transition hover:text-[#d81440]";

  return (
    <>
      <header className={headerClassName}>
        <div className="mx-auto hidden w-full max-w-7xl items-center justify-between md:flex">
          <Link
            href={buildPath("/")}
            className="shrink-0 text-xl font-bold tracking-tight text-[#f71849] transition hover:opacity-80 md:text-2xl"
            aria-label="Murika home"
          >
            <Logo width={150} height={100} />
          </Link>

          <nav className="hidden flex-1 items-center justify-center gap-8 px-6 lg:flex">
            {browseNavItems.map((item) => (
              <Link
                key={item.key}
                href={buildPath(item.path)}
                className={[
                  desktopNavLinkClass,
                  isActive(item.path) ? activeDesktopNavLinkClass : "",
                ].join(" ")}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <Link
              href={buildPath("/browse")}
              className={
                useTransparentHeader
                  ? "hidden rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-black uppercase tracking-wide text-white backdrop-blur transition hover:bg-white/15 xl:inline-flex"
                  : "hidden rounded-full border border-[#EAECF0] bg-white px-4 py-2 text-xs font-black uppercase tracking-wide text-[#3B424E] shadow-sm transition hover:border-[#f71849]/30 hover:text-[#f71849] xl:inline-flex"
              }
            >
              Browse
            </Link>

            <div className="relative" ref={dropdownRef}>
              {isAuthChecking ? (
                <div className="h-11 w-11 animate-pulse rounded-full bg-gray-200" />
              ) : isAuthenticated && profileImageLoaded && avatarSrc ? (
                <button
                  type="button"
                  onClick={() => setShowDropdown((current) => !current)}
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gray-200 shadow-md transition hover:ring-2 hover:ring-[#f71849]"
                  aria-label="User menu"
                  aria-expanded={showDropdown}
                >
                  <AdaptiveImage
                    src={avatarSrc}
                    alt="Profile"
                    width={100}
                    height={100}
                    className="rounded-full object-cover"
                    unoptimized
                    onError={(event) => {
                      const img = event.target as HTMLImageElement;
                      img.style.display = "none";
                      setProfileImageFilename(null);
                      setProfileImageUrl(null);
                    }}
                  />
                </button>
              ) : isAuthenticated && profileImageLoaded ? (
                <button
                  type="button"
                  onClick={() => setShowDropdown((current) => !current)}
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gray-200 shadow-md transition hover:ring-2 hover:ring-[#f71849]"
                  aria-label="User menu"
                  aria-expanded={showDropdown}
                >
                  <User className="h-5 w-5 text-gray-500" />
                </button>
              ) : (
                <div className="hidden items-center gap-3 md:flex">
                  <Link href={`/${locale}/signin`} className={signInClass}>
                    Login
                  </Link>

                  <Link
                    href={`/${locale}/signup`}
                    className="rounded-full bg-[#d81440] px-6 py-2 text-sm font-black uppercase text-white transition hover:bg-[#f71849]"
                  >
                    Sign up
                  </Link>
                </div>
              )}

              {showDropdown && isAuthenticated && (
                <div className="absolute right-0 z-50 mt-3 w-60 overflow-hidden rounded-2xl border border-gray-200 bg-white py-2 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
                  {accountMenuItems.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Link
                        key={item.key}
                        href={buildPath(item.path)}
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-[#f71849] ${isActive(item.path) ? "bg-gray-50 text-[#f71849]" : ""
                          }`}
                        onClick={closeDropdown}
                      >
                        <Icon className="h-4 w-4 text-gray-400" />
                        {item.label}
                      </Link>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountModal(true);
                      closeDropdown();
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-[#f71849]"
                  >
                    <Settings className="h-4 w-4 text-gray-400" />
                    Account
                  </button>

                  <div className="my-1 border-t border-gray-200" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-3 md:hidden">
          <Link href={buildPath("/")} aria-label="Murika home">
            <Logo width={118} height={78} />
          </Link>

          <button
            ref={mobileMenuToggleRef}
            type="button"
            onClick={() => setShowMobileMenu((current) => !current)}
            className={
              useTransparentHeader
                ? "flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur"
                : "flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-white text-[#3B424E] shadow-sm"
            }
            aria-label="Toggle navigation"
            aria-expanded={showMobileMenu}
          >
            {showMobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {showMobileMenu && (
        <div className="fixed inset-0 z-[1600] bg-black/60 backdrop-blur-sm md:hidden">
          <div
            ref={mobileMenuRef}
            className="absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-[#08080f] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <Logo width={118} height={78} />

              <button
                type="button"
                onClick={closeMobileMenu}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <div className="space-y-2">
                {browseNavItems.map((item) => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.key}
                      href={buildPath(item.path)}
                      onClick={closeMobileMenu}
                      className={`flex items-center gap-3 rounded-2xl px-4 py-4 text-sm font-black uppercase tracking-wide transition ${isActive(item.path)
                          ? "bg-[#f71849] text-white"
                          : "bg-white/[0.06] text-white/80 hover:bg-white/[0.1] hover:text-white"
                        }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-7 border-t border-white/10 pt-5">
                {isAuthChecking ? (
                  <div className="h-12 animate-pulse rounded-2xl bg-white/10" />
                ) : isAuthenticated ? (
                  <div className="space-y-2">
                    {accountMenuItems.map((item) => {
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.key}
                          href={buildPath(item.path)}
                          onClick={closeMobileMenu}
                          className="flex items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-4 text-sm font-bold text-white/80 transition hover:bg-white/[0.1] hover:text-white"
                        >
                          <Icon className="h-5 w-5" />
                          {item.label}
                        </Link>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountModal(true);
                        closeMobileMenu();
                      }}
                      className="flex w-full items-center gap-3 rounded-2xl bg-white/[0.06] px-4 py-4 text-left text-sm font-bold text-white/80 transition hover:bg-white/[0.1] hover:text-white"
                    >
                      <Settings className="h-5 w-5" />
                      Account
                    </button>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-3 rounded-2xl bg-red-500/10 px-4 py-4 text-left text-sm font-bold text-red-300 transition hover:bg-red-500/15"
                    >
                      <LogOut className="h-5 w-5" />
                      Logout
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-3">
                    <Link
                      href={`/${locale}/signin`}
                      onClick={closeMobileMenu}
                      className="flex h-12 items-center justify-center rounded-full border border-white/15 text-sm font-black uppercase text-white"
                    >
                      Login
                    </Link>

                    <Link
                      href={`/${locale}/signup`}
                      onClick={closeMobileMenu}
                      className="flex h-12 items-center justify-center rounded-full bg-[#f71849] text-sm font-black uppercase text-white"
                    >
                      Sign up
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}

      <AccountModal
        isOpen={showAccountModal}
        onClose={() => setShowAccountModal(false)}
        userType={profile?.user_type || ""}
        profile={profile}
        onProfileUpdate={() =>
          queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] })
        }
      />
    </>
  );
}