'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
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
  ExternalLink,
  Grid,
  CreditCard,
  Bookmark,
  HelpCircle,
  Moon,
  Sun,
  Shield,
  Globe,
} from 'lucide-react';
import ThemeToggle from '@/components/theme/ThemeToggle';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import AdaptiveImage from '../ui/image';
import Logo from './logo';

import {
  hydrateAppAuthFromAccountsSession,
  logoutAccountsSession,
} from '@/services/account-session';
import {
  clearAllAuthData,
  clearRefreshToken,
  getAuthToken,
  getProfileData,
  getUserRole,
  logoutUser,
  notifySessionExpired,
  setLoggingOut,
} from '@/services/auth';
import { getCurrentUserProfile } from '@/services/profile';
import { getStreamUrl } from '@/utils/fileStreaming';
import { isTokenExpired } from '@/utils/tokenUtils';

const MURIKA_MAIN_URL = process.env.NEXT_PUBLIC_MURIKA_MAIN_URL || 'https://murika.rw';

const NAV_FONT_FAMILY = 'var(--font-body)';

const isUnauthorizedError = (error: unknown): boolean => {
  const status = (error as any)?.response?.status;
  return status === 401 || status === 403;
};

const normalizeAccountType = (value?: string | null) => {
  return String(value || '').toUpperCase().replace(/-/g, '_');
};

const isCreativeAccountType = (value?: string | null) => {
  const type = normalizeAccountType(value);

  return type === 'CREATIVE_HUB' || type === 'CREATIVE_ARTIST';
};

type AccountMenuItem = {
  path?: string;
  href?: string;
  key: string;
  label: string;
  icon: LucideIcon;
};

type HeaderProps = {
  forceShow?: boolean;
};

const CURRENT_USER_PROFILE_QUERY_KEY = ['currentUserProfile'] as const;
const fetchCurrentUserProfile = async () => {
  const response = await getCurrentUserProfile();
  return response.data;
};

export default function Header({ forceShow = false }: HeaderProps) {
  const locale = useLocale();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuToggleRef = useRef<HTMLButtonElement>(null);
  const desktopMenuToggleRef = useRef<HTMLButtonElement>(null);
  const hasValidatedSessionRef = useRef(false);
  const hasHydratedAccountsSessionRef = useRef(false);

  const [showDropdown, setShowDropdown] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [profileImageFilename, setProfileImageFilename] = useState<string | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [profileImageLoaded, setProfileImageLoaded] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [accountsSigninHref, setAccountsSigninHref] = useState(
    () => `/${locale}/signin`
  );
  const [accountsProfileHref, setAccountsProfileHref] = useState(
    () => `/${locale}/profile`
  );

  const userRole = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('userRole');
  }, []);

  const buildPath = useCallback(
    (path: string) => {
      if (!path) return `/${locale}`;
      return `/${locale}${path}`;
    },
    [locale]
  );

  const isActive = useCallback(
    (path: string) => {
      const fullPath = buildPath(path);
      return pathname === fullPath || pathname?.startsWith(`${fullPath}/`);
    },
    [pathname, buildPath]
  );

  const browseNavItems = useMemo(
    () => [
      {
        key: 'live',
        label: 'Live on Murika',
        path: '/browse/see-all/live',
        icon: Radio,
      },
      {
        key: 'liveSoon',
        label: 'Live Soon',
        path: '/browse/see-all/upcoming',
        icon: Clock3,
      },
      {
        key: 'paidWatched',
        label: 'Paid and Watched',
        path: '/watch-history',
        icon: Grid,
      },
      {
        key: 'recentLive',
        label: 'Recent Live Streams',
        path: '/browse/see-all/recent-live',
        icon: Radio,
      },
      {
        key: 'vod',
        label: 'Videos on Demand',
        path: '/browse/see-all/vod',
        icon: Film,
      },
    ],
    []
  );

  const isHomePage = pathname === `/${locale}` || pathname === `/${locale}/`;
  const isBrowseExperienceRoute = /^\/[^/]+\/browse(\/|$)/.test(pathname || '');
  const isWatchHistoryRoute = pathname === `/${locale}/watch-history`;
  const isCreativesRoute = /^\/[^/]+\/creatives(\/|$)/.test(pathname || '');
  const isPublicCreativeProfileRoute = /^\/[^/]+\/creative\/[^/]+\/?$/.test(pathname || '');

  const isLegacyEventPlayerRoute = /^\/[^/]+\/browse\/events\/[^/]+\/player(\/|$)/.test(
    pathname || ''
  );

  const useTransparentHeader = isHomePage || isBrowseExperienceRoute || isWatchHistoryRoute;
  const shouldHideSiteChrome = isLegacyEventPlayerRoute;

  useEffect(() => {
    const updateScrollState = () => {
      setIsScrolled(window.scrollY > 24);
    };

    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });

    return () => window.removeEventListener('scroll', updateScrollState);
  }, [pathname]);

  // Theme toggle only affects pages that follow the theme (home + dashboards).
  // Other route families pin their own palette via .shell-light/.shell-dark.
  const routeFamily = (pathname || '').split('/').filter(Boolean)[1] || '';
  const themeApplies = isHomePage || ['dashboard', 'm'].includes(routeFamily);

  const checkAuth = useCallback(async () => {
    let token = getAuthToken();

    if (!token && !hasHydratedAccountsSessionRef.current) {
      hasHydratedAccountsSessionRef.current = true;

      const result = await hydrateAppAuthFromAccountsSession();
      if (result.authenticated) {
        token = getAuthToken();
        queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
      }
    }

    if (!token) {
      setIsAuthenticated(false);
      setIsAuthChecking(false);
      setProfileImageFilename(null);
      setProfileImageUrl(null);
      setProfileImageLoaded(true);

      try {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('userEmail');
          localStorage.removeItem('signupEmail');
          localStorage.removeItem('fullProfile');
        }
      } catch {
        // Ignore localStorage errors.
      }

      return;
    }

    if (isTokenExpired(token, 0)) {
      notifySessionExpired();
      setIsAuthenticated(false);
      setIsAuthChecking(false);
      return;
    }

    setIsAuthenticated(true);
    setIsAuthChecking(false);

    if (!hasValidatedSessionRef.current) {
      const role = getUserRole();

      if (role === 'ADMIN') {
        hasValidatedSessionRef.current = true;
        return;
      }

      if (!isBrowseExperienceRoute) {
        try {
          await queryClient.fetchQuery({
            queryKey: CURRENT_USER_PROFILE_QUERY_KEY,
            queryFn: fetchCurrentUserProfile,
            staleTime: 1000 * 60 * 2,
          });
        } catch (error) {
          if (isUnauthorizedError(error)) {
            clearAllAuthData();
            setIsAuthenticated(false);
          }
        } finally {
          hasValidatedSessionRef.current = true;
        }
      } else {
        hasValidatedSessionRef.current = true;
      }
    }
  }, [queryClient]);

  useEffect(() => {
    const timeout = window.setTimeout(checkAuth, 50);

    const handleAuthChanged = () => {
      checkAuth();
      queryClient.invalidateQueries({ queryKey: ['currentUserProfile'] });
    };

    window.addEventListener('storage', handleAuthChanged);
    window.addEventListener('auth:changed', handleAuthChanged);

    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('storage', handleAuthChanged);
      window.removeEventListener('auth:changed', handleAuthChanged);
    };
  }, [checkAuth, queryClient]);

  const { data: profile } = useQuery({
    queryKey: CURRENT_USER_PROFILE_QUERY_KEY,
    queryFn: fetchCurrentUserProfile,
    enabled: isAuthenticated && userRole !== 'ADMIN' && !isBrowseExperienceRoute,
    staleTime: 1000 * 60 * 2,
    retry: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    initialData: () => getProfileData() || undefined,
  });

  const isNormalUserAccount = useMemo(() => {
    if (!isAuthenticated || userRole !== 'USER') return false;
    if (profile === undefined) return false;

    if (typeof window === 'undefined') return !profile?.user_type;

    const cachedProfile = getProfileData();
    const cachedUserType =
      cachedProfile?.user_type ||
      cachedProfile?.userType ||
      profile?.user_type ||
      profile?.userType;

    const storedProfileType =
      localStorage.getItem('selectedProfileType') ||
      sessionStorage.getItem('selectedProfileType') ||
      localStorage.getItem('profileType') ||
      sessionStorage.getItem('profileType');

    const hasFullProfileType =
      Boolean(cachedUserType) || Boolean(storedProfileType && storedProfileType !== 'GUEST_USER');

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
      return getStreamUrl(profileImageFilename) || '';
    }

    if (profileImageUrl) return profileImageUrl;

    if (typeof window !== 'undefined') {
      const googleAvatar =
        localStorage.getItem('googleAvatarUrl') ||
        sessionStorage.getItem('googleAvatarUrl');
      if (googleAvatar) return googleAvatar;
    }

    return null;
  }, [profileImageFilename, profileImageUrl]);

  const accountDashboardPath = useMemo(() => {
    if (typeof window === 'undefined') return '/dashboard';

    const cachedProfile = getProfileData();
    const storedType =
      profile?.user_type ||
      profile?.userType ||
      cachedProfile?.user_type ||
      cachedProfile?.userType ||
      localStorage.getItem('selectedProfileType') ||
      sessionStorage.getItem('selectedProfileType') ||
      localStorage.getItem('profileType') ||
      sessionStorage.getItem('profileType');

    return isCreativeAccountType(storedType) ? '/dashboard/creative' : '/dashboard';
  }, [profile?.userType, profile?.user_type]);

  const accountSettingsPath = useMemo(() => {
    return accountDashboardPath === '/dashboard/creative'
      ? '/dashboard/creative/settings'
      : '/dashboard/settings';
  }, [accountDashboardPath]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const currentPath = `${window.location.pathname}${window.location.search}`;

    setAccountsSigninHref(`/${locale}/signin?redirect=${encodeURIComponent(currentPath)}`);
    setAccountsProfileHref(`/${locale}${accountSettingsPath}`);
  }, [accountSettingsPath, locale, pathname]);

  const publicProfilePath = useMemo(() => {
    if (profile?.username) return `/creative/${profile.username}`;
    return null;
  }, [profile]);

  const accountMenuItems = useMemo<AccountMenuItem[]>(() => {
    if (userRole === 'ADMIN') {
      return [
        {
          path: '/dashboard/creative',
          key: 'adminDashboard',
          label: 'Admin Dashboard',
          icon: LayoutGrid,
        },
      ];
    }

    if (isNormalUserAccount) {
      return [
        {
          path: '/dashboard',
          key: 'dashboard',
          label: 'Dashboard',
          icon: LayoutGrid,
        },
      ];
    }

    const items: AccountMenuItem[] = [
      {
        path: accountDashboardPath,
        key: 'dashboard',
        label: 'Dashboard',
        icon: User,
      },
    ];

    if (publicProfilePath) {
      items.push({
        path: publicProfilePath,
        key: 'publicProfile',
        label: 'Public profile',
        icon: User,
      });
    }

    return items;
  }, [accountDashboardPath, publicProfilePath, userRole, isNormalUserAccount]);

  const additionalMenuItems = useMemo<AccountMenuItem[]>(() => {
    const items: AccountMenuItem[] = [];

    items.push({
      path: '/my-shows',
      key: 'myShows',
      label: 'My Shows',
      icon: Bookmark,
    });

    // Payments link for all authenticated users
    items.push({
      path: '/dashboard/payments',
      key: 'payments',
      label: 'Payments',
      icon: CreditCard,
    });

    // Help link
    items.push({
      href: 'https://murika.rw/support',
      key: 'help',
      label: 'Help',
      icon: HelpCircle,
    });

    return items;
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  useEffect(() => {
    const handleClickOutsideMobile = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(target) &&
        !mobileMenuToggleRef.current?.contains(target) &&
        !desktopMenuToggleRef.current?.contains(target)
      ) {
        setShowMobileMenu(false);
      }
    };

    if (showMobileMenu) {
      document.body.style.overflow = 'hidden';
      document.addEventListener('mousedown', handleClickOutsideMobile);
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('mousedown', handleClickOutsideMobile);
    };
  }, [showMobileMenu]);

  const handleLogout = useCallback(async () => {
    setLoggingOut(true);
    queryClient.clear();
    clearAllAuthData();
    clearRefreshToken();
    await logoutAccountsSession();

    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      sessionStorage.removeItem('authToken');
      sessionStorage.setItem('justLoggedOut', 'true');
      window.dispatchEvent(new Event('murika:auth-changed'));
    }

    logoutUser().catch(() => {});
    window.location.replace(`/${locale}`);
  }, [locale, queryClient]);

  const closeDropdown = useCallback(() => setShowDropdown(false), []);
  const closeMobileMenu = useCallback(() => setShowMobileMenu(false), []);

  if (shouldHideSiteChrome && !forceShow) {
    return null;
  }

  const headerClassName = useTransparentHeader
    ? `absolute left-0 right-0 top-0 z-[1450] m-0 min-h-0 bg-transparent p-0 transition-opacity duration-300 md:px-8 md:py-4 lg:px-16 ${
        isScrolled ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`
    : isCreativesRoute
      ? 'sticky left-0 right-0 top-0 z-[1450] m-0 min-h-0 bg-[#0a0a0f] p-0 transition-all duration-300 md:px-8 md:py-3 lg:px-16'
      : isPublicCreativeProfileRoute
        ? 'relative left-0 right-0 top-0 z-[1450] m-0 min-h-0 bg-white p-0 transition-all duration-300 md:px-8 md:py-[19px] lg:px-16'
        : 'sticky left-0 right-0 top-0 z-[1450] m-0 min-h-0 bg-background-card p-0 transition-all duration-300 md:px-8 md:py-3 lg:px-16 dark:bg-[#0a0a0f]';

  const desktopNavLinkClass = useTransparentHeader
    ? 'inline-flex shrink-0 items-center gap-1 whitespace-nowrap leading-none text-white/75 text-[12px] font-black hover:text-primary hover:underline hover:underline-offset-2 hover:decoration-[#f71849] transition-colors xl:text-[13px] 2xl:text-sm'
    : 'inline-flex shrink-0 items-center whitespace-nowrap leading-none text-[12px] font-black tracking-wide text-text-secondary transition hover:text-[#f71849] hover:underline hover:underline-offset-4 hover:decoration-[#f71849] xl:text-[13px] 2xl:text-sm';

  const activeDesktopNavLinkClass = useTransparentHeader
    ? 'text-white underline underline-offset-4 decoration-[#f71849]'
    : 'text-[#f71849] underline underline-offset-4 decoration-[#f71849]';

  const signInClass = useTransparentHeader
    ? 'px-6 py-2 cursor-pointer text-sm uppercase text-white hover:text-primary/90 font-bold transition-colors'
    : 'px-5 py-2 font-black text-[#f71849] transition hover:text-[#d81440]';

  const mobileButtonClass = useTransparentHeader
    ? 'flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur'
    : isCreativesRoute
      ? 'flex h-11 w-11 items-center justify-center rounded-full border border-white bg-white text-[#0a0a0f] shadow-sm'
      : 'flex h-11 w-11 items-center justify-center rounded-full border border-subtle bg-background text-text shadow-sm';

  const mobileMenuCloseButtonClass = isCreativesRoute
    ? 'flex h-12 w-12 items-center justify-center rounded-full bg-[#24242d] text-white transition hover:bg-[#30303a]'
    : 'flex h-12 w-12 items-center justify-center rounded-full bg-border-subtle text-text transition hover:bg-border dark:bg-white/10 dark:text-white dark:hover:bg-white/15';

  const mainSiteButtonClass = useTransparentHeader
    ? 'hidden items-center gap-2 uppercase font-medium rounded-full bg-[#f71849] px-4 py-2 text-xs font-black tracking-wide text-white shadow-[0_16px_40px_rgba(247,24,73,0.25)] transition hover:bg-[#de1642] xl:inline-flex'
    : 'hidden items-center gap-2 rounded-full bg-[#f71849] px-4 py-2 text-xs font-black tracking-wide text-white shadow-sm transition hover:bg-[#de1642] xl:inline-flex';

  return (
    <>
      <header className={headerClassName} style={{ fontFamily: NAV_FONT_FAMILY }}>
        <div className="mx-auto hidden w-full max-w-7xl items-center justify-between gap-4 md:flex">
          <Link
            href={buildPath('/')}
            className="shrink-0 text-xl font-bold tracking-tight text-[#f71849] transition hover:opacity-80 md:text-2xl"
            aria-label="Murika home"
          >
            <Logo width={140} height={94} />
          </Link>

          <nav className="hidden min-w-0 flex-1 flex-nowrap items-center justify-center gap-4 px-2 2xl:flex 2xl:gap-7">
            {browseNavItems.map(item => (
              <Link
                key={item.key}
                href={buildPath(item.path)}
                className={[
                  desktopNavLinkClass,
                  isActive(item.path) ? activeDesktopNavLinkClass : '',
                ].join(' ')}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <button
              ref={desktopMenuToggleRef}
              type="button"
              onClick={() => setShowMobileMenu(current => !current)}
              className={`${mobileButtonClass} hidden md:flex 2xl:hidden`}
              aria-label="Toggle navigation"
              aria-expanded={showMobileMenu}
            >
              {showMobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            {themeApplies && <ThemeToggle />}

            <a
              href={MURIKA_MAIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={mainSiteButtonClass}
            >
              Murika
              <ExternalLink className="h-3.5 w-3.5" />
            </a>

            <div className="relative" ref={dropdownRef}>
              {isAuthChecking ? (
                <div
                  className={
                    useTransparentHeader
                      ? 'h-11 w-11 animate-pulse rounded-full bg-white/20'
                      : 'h-11 w-11 animate-pulse rounded-full bg-gray-200'
                  }
                />
              ) : isAuthenticated && profileImageLoaded && avatarSrc ? (
                <button
                  type="button"
                  onClick={() => setShowDropdown(current => !current)}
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
                    onError={event => {
                      const img = event.target as HTMLImageElement;
                      img.style.display = 'none';
                      setProfileImageFilename(null);
                      setProfileImageUrl(null);
                    }}
                  />
                </button>
              ) : isAuthenticated && profileImageLoaded ? (
                <button
                  type="button"
                  onClick={() => setShowDropdown(current => !current)}
                  className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-gray-200 shadow-md transition hover:ring-2 hover:ring-[#f71849]"
                  aria-label="User menu"
                  aria-expanded={showDropdown}
                >
                  <User className="h-5 w-5 text-gray-500" />
                </button>
              ) : (
                <div className="hidden items-center gap-3 md:flex">
                  <a href={accountsSigninHref} className={signInClass}>
                    Login
                  </a>
                </div>
              )}

              {showDropdown && isAuthenticated && (
                <div className="absolute right-0 z-50 mt-3 w-72 overflow-hidden rounded-2xl bg-background-card py-2 shadow-[0_18px_50px_rgba(0,0,0,0.18)]">
                  {/* Profile header */}
                  <div className="px-4 py-3 border-b border-border-subtle">
                    <div className="flex items-center gap-3">
                      {avatarSrc ? (
                        <AdaptiveImage
                          src={avatarSrc}
                          alt="Profile"
                          width={40}
                          height={40}
                          className="h-10 w-10 rounded-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text truncate">
                          {profile?.official_name || profile?.stage_name || 'Murika User'}
                        </p>
                        <p className="text-xs text-text-secondary truncate">
                          {profile?.email || 'user@murika.rw'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Main menu items */}
                  {accountMenuItems.map(item => {
                    const Icon = item.icon;
                    const itemHref = item.href || buildPath(item.path || '');
                    const itemIsActive = item.path ? isActive(item.path) : false;

                    return item.href ? (
                      <a
                        key={item.key}
                        href={itemHref}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-text transition hover:bg-background-elevated hover:text-primary"
                        onClick={closeDropdown}
                      >
                        <Icon className="h-4 w-4 text-text-secondary" />
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        key={item.key}
                        href={itemHref}
                        className={`flex items-center gap-3 px-4 py-3 text-sm font-semibold text-text transition hover:bg-background-elevated hover:text-primary ${
                          itemIsActive ? 'bg-background-elevated text-primary' : ''
                        }`}
                        onClick={closeDropdown}
                      >
                        <Icon className="h-4 w-4 text-text-secondary" />
                        {item.label}
                      </Link>
                    );
                  })}

                  {/* Additional items */}
                  {additionalMenuItems.map(item => {
                    const Icon = item.icon;
                    const itemHref = item.href || buildPath(item.path || '');

                    return item.href ? (
                      <a
                        key={item.key}
                        href={itemHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-text transition hover:bg-background-elevated hover:text-primary"
                        onClick={closeDropdown}
                      >
                        <Icon className="h-4 w-4 text-text-secondary" />
                        {item.label}
                        <ExternalLink className="h-3 w-3 ml-auto text-text-muted" />
                      </a>
                    ) : (
                      <Link
                        key={item.key}
                        href={itemHref}
                        className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-text transition hover:bg-background-elevated hover:text-primary"
                        onClick={closeDropdown}
                      >
                        <Icon className="h-4 w-4 text-text-secondary" />
                        {item.label}
                      </Link>
                    );
                  })}

                  <a
                    href={accountsProfileHref}
                    onClick={closeDropdown}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-text transition hover:bg-background-elevated hover:text-primary"
                  >
                    <Settings className="h-4 w-4 text-text-secondary" />
                    Account
                  </a>

                  <div className="my-1 border-t border-border-subtle" />

                  {/* Theme toggle in dropdown */}
                  {themeApplies && (
                  <button
                    type="button"
                    onClick={() => {
                      // Toggle theme
                      const isDark = document.documentElement.classList.contains('dark');
                      if (isDark) {
                        document.documentElement.classList.remove('dark');
                        localStorage.setItem('murika-theme', 'light');
                      } else {
                        document.documentElement.classList.add('dark');
                        localStorage.setItem('murika-theme', 'dark');
                      }
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-text transition hover:bg-background-elevated"
                  >
                    <Sun className="h-4 w-4 text-text-secondary dark:hidden" />
                    <Moon className="h-4 w-4 text-text-secondary hidden dark:block" />
                    <span className="dark:hidden">Dark mode</span>
                    <span className="hidden dark:inline">Light mode</span>
                  </button>
                  )}

                  <div className="my-1 border-t border-border-subtle" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm font-semibold text-red-500 dark:text-red-400 transition hover:bg-red-500/10"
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
          <Link href={buildPath('/')} aria-label="Murika home">
            <Logo width={118} height={78} />
          </Link>

          <button
            ref={mobileMenuToggleRef}
            type="button"
            onClick={() => setShowMobileMenu(current => !current)}
            className={mobileButtonClass}
            aria-label="Toggle navigation"
            aria-expanded={showMobileMenu}
          >
            {showMobileMenu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {showMobileMenu && (
        <div
          className="fixed inset-0 z-[1600] bg-black/70 2xl:hidden"
          style={{ fontFamily: NAV_FONT_FAMILY }}
        >
          <div
            ref={mobileMenuRef}
            className={`absolute right-0 top-0 flex h-full w-[86%] max-w-sm flex-col border-l shadow-2xl ${
              isCreativesRoute
                ? 'border-white/10 bg-[#0a0a0f] text-white'
                : 'border-border bg-background-card text-text dark:border-white/10 dark:bg-[#08080f]/95 dark:text-white'
            }`}
          >
            <div className="flex items-center justify-between border-b border-subtle px-5 py-5">
              <Logo width={118} height={78} />

              <button
                type="button"
                onClick={closeMobileMenu}
                className={mobileMenuCloseButtonClass}
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <div className="space-y-1">
                <a
                  href={MURIKA_MAIN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={closeMobileMenu}
                  className="flex items-center gap-4 rounded-2xl bg-[#f71849] px-4 py-4 text-base font-black text-white shadow-[0_18px_44px_rgba(247,24,73,0.25)] transition hover:bg-[#de1642]"
                >
                  <ExternalLink className="h-5 w-5" />
                  Murika
                </a>

                {browseNavItems.map(item => {
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.key}
                      href={buildPath(item.path)}
                      onClick={closeMobileMenu}
                      className={`flex items-center gap-4 rounded-2xl px-4 py-4 text-base font-black text-text-secondary transition dark:text-white/78 ${
                        isActive(item.path)
                          ? 'text-[#f71849]'
                          : 'hover:bg-background-elevated hover:text-text dark:hover:bg-white/[0.06] dark:hover:text-white'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div className="my-6 border-t border-subtle" />

              {isAuthChecking ? (
                <div className="h-14 animate-pulse rounded-2xl bg-border dark:bg-white/10" />
              ) : isAuthenticated ? (
                <div className="space-y-1">
                  {/* Profile header */}
                  <div className="px-4 py-3 border-b border-subtle">
                    <div className="flex items-center gap-3">
                      {avatarSrc ? (
                        <AdaptiveImage
                          src={avatarSrc}
                          alt="Profile"
                          width={40}
                          height={40}
                          className="h-10 w-10 rounded-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <User className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-text dark:text-white truncate">
                          {profile?.official_name || profile?.stage_name || 'Murika User'}
                        </p>
                        <p className="text-xs text-text-muted dark:text-white/60 truncate">
                          {profile?.email || 'user@murika.rw'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {accountMenuItems.map(item => {
                    const Icon = item.icon;
                    const itemHref = item.href || buildPath(item.path || '');

                    return item.href ? (
                      <a
                        key={item.key}
                        href={itemHref}
                        onClick={closeMobileMenu}
                        className="flex items-center gap-4 rounded-2xl px-4 py-4 text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        key={item.key}
                        href={itemHref}
                        onClick={closeMobileMenu}
                        className="flex items-center gap-4 rounded-2xl px-4 py-4 text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    );
                  })}

                  {/* Additional items */}
                  {additionalMenuItems.map(item => {
                    const Icon = item.icon;
                    const itemHref = item.href || buildPath(item.path || '');

                    return item.href ? (
                      <a
                        key={item.key}
                        href={itemHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={closeMobileMenu}
                        className="flex items-center gap-4 rounded-2xl px-4 py-4 text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                        <ExternalLink className="h-4 w-4 ml-auto text-text-muted dark:text-white/40" />
                      </a>
                    ) : (
                      <Link
                        key={item.key}
                        href={itemHref}
                        onClick={closeMobileMenu}
                        className="flex items-center gap-4 rounded-2xl px-4 py-4 text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    );
                  })}

                  <a
                    href={accountsProfileHref}
                    onClick={closeMobileMenu}
                    className="flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  >
                    <Settings className="h-5 w-5" />
                    Account
                  </a>

                  <div className="my-1 border-t border-subtle" />

                  {/* Theme toggle in mobile menu */}
                  {themeApplies && (
                  <button
                    type="button"
                    onClick={() => {
                      const isDark = document.documentElement.classList.contains('dark');
                      if (isDark) {
                        document.documentElement.classList.remove('dark');
                        localStorage.setItem('murika-theme', 'light');
                      } else {
                        document.documentElement.classList.add('dark');
                        localStorage.setItem('murika-theme', 'dark');
                      }
                    }}
                    className="flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left text-base font-bold text-text-secondary transition hover:bg-background-elevated hover:text-text dark:text-white/72 dark:hover:bg-white/[0.06] dark:hover:text-white"
                  >
                    <Sun className="h-5 w-5 text-text-muted dark:text-white/60 dark:hidden" />
                    <Moon className="h-5 w-5 text-text-muted dark:text-white/60 hidden dark:block" />
                    <span className="dark:hidden">Dark mode</span>
                    <span className="hidden dark:inline">Light mode</span>
                  </button>
                  )}

                  <div className="my-1 border-t border-subtle" />

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-4 rounded-2xl px-4 py-4 text-left text-base font-bold text-red-600 transition hover:bg-red-500/10 hover:text-red-500 dark:text-red-300 dark:hover:text-red-200"
                  >
                    <LogOut className="h-5 w-5" />
                    Logout
                  </button>
                </div>
              ) : (
                <div className="grid gap-3">
                  <a
                    href={accountsSigninHref}
                    onClick={closeMobileMenu}
                    className="flex h-13 items-center justify-center rounded-full border border-border px-5 py-4 text-base font-black text-text dark:border-white/15 dark:text-white"
                  >
                    Login
                  </a>
                </div>
              )}
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
