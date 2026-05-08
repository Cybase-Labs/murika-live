'use client';

import { useEffect, useState, useCallback } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { getCurrentUserProfile, getProfileCompleteness } from '@/services/profile';
import { getAuthToken } from '@/services/auth';

/**
 * Check if a profile is complete by fetching the completeness score from the API.
 * A profile is considered complete if the score is 100.
 * Falls back to basic field checks if the API call fails.
 */
export async function isProfileComplete(profile: any): Promise<boolean> {
  if (!profile || !profile.id) return false;

  try {
    const response = await getProfileCompleteness(profile.id);
    const score = response.data?.score ?? 0;
    return score >= 100;
  } catch (error) {
    // If completeness API fails, fall back to basic check
    console.warn('Failed to fetch completeness score, falling back to basic check:', error);
    return !!profile.username?.trim() && !!profile.official_name?.trim();
  }
}

export interface UseProfileRedirectOptions {
  /** If true, redirects to login if not authenticated */
  requireAuth?: boolean;
  /** If true, redirects to complete-profile if no profile exists */
  requireProfile?: boolean;
  /** Custom callback when profile is found */
  onProfileFound?: (profile: any) => void;
  /** Custom callback when no profile is found */
  onNoProfile?: () => void;
  /** Custom callback when not authenticated */
  onNotAuthenticated?: () => void;
}

export interface UseProfileRedirectReturn {
  /** Whether the check is still in progress */
  isChecking: boolean;
  /** Whether the user is authenticated */
  isAuthenticated: boolean;
  /** Whether the user has a profile */
  hasProfile: boolean;
  /** The user's profile data (if exists) */
  profile: any | null;
  /** Error if any occurred during the check */
  error: Error | null;
  /** Manually trigger a profile check */
  checkProfile: () => Promise<void>;
  /** Navigate to profile or complete-profile based on profile existence */
  navigateToProfile: () => void;
}

/**
 * Hook to check if the logged-in user has a profile and handle redirects accordingly.
 * 
 * Usage:
 * ```tsx
 * const { isChecking, hasProfile, navigateToProfile } = useProfileRedirect();
 * 
 * // When user clicks "My Profile" button:
 * <button onClick={navigateToProfile}>My Profile</button>
 * ```
 */
export function useProfileRedirect(options: UseProfileRedirectOptions = {}): UseProfileRedirectReturn {
  const {
    requireAuth = false,
    requireProfile = false,
    onProfileFound,
    onNoProfile,
    onNotAuthenticated,
  } = options;

  const locale = useLocale();
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [hasProfile, setHasProfile] = useState(false);
  const [profile, setProfile] = useState<any | null>(null);
  const [error, setError] = useState<Error | null>(null);

  const checkProfile = useCallback(async () => {
    setIsChecking(true);
    setError(null);

    try {
      // Check if user is authenticated
      const token = getAuthToken();

      if (!token) {
        setIsAuthenticated(false);
        setHasProfile(false);
        setProfile(null);

        if (requireAuth) {
          onNotAuthenticated?.();
          router.replace(`/${locale}/signin`);
        }

        setIsChecking(false);
        return;
      }

      // Check for ADMIN role first
      const role = localStorage.getItem('userRole');
      if (role === 'ADMIN') {
        console.log('👑 [useProfileRedirect] User is ADMIN, redirecting to dashboard');
        setIsAuthenticated(true);
        // Admins don't need a "profile" in the same sense, so we effectively say they "have" what they need
        // But technically hasProfile=false (no creative profile), but we redirect away anyway.
        setHasProfile(false);
        setProfile(null);

        router.replace(`/${locale}/admin/dashboard`);
        setIsChecking(false);
        return;
      }

      setIsAuthenticated(true);

      // Try to fetch user's profile
      try {
        const response = await getCurrentUserProfile();
        const profileData = response.data;

        const complete = await isProfileComplete(profileData);
        if (complete) {
          setHasProfile(true);
          setProfile(profileData);
          onProfileFound?.(profileData);
        } else {
          // Profile exists but is incomplete - treat as no profile
          setHasProfile(false);
          setProfile(profileData);
          onNoProfile?.();

          if (requireProfile) {
            router.replace(`/${locale}/complete-profile`);
          }
        }
      } catch (profileError: any) {
        const statusCode = profileError?.response?.status;

        // 404 means profile doesn't exist
        if (statusCode === 404) {
          setHasProfile(false);
          setProfile(null);
          onNoProfile?.();

          if (requireProfile) {
            router.replace(`/${locale}/complete-profile`);
          }
        } else if (statusCode === 401) {
          // Unauthorized - token might be invalid
          setIsAuthenticated(false);
          setHasProfile(false);
          setProfile(null);

          if (requireAuth) {
            onNotAuthenticated?.();
            router.replace(`/${locale}/signin`);
          }
        } else {
          // Some other error
          setError(profileError);
        }
      }
    } catch (err: any) {
      setError(err);
    } finally {
      setIsChecking(false);
    }
  }, [locale, router, requireAuth, requireProfile, onProfileFound, onNoProfile, onNotAuthenticated]);

  // Check profile on mount
  useEffect(() => {
    checkProfile();
  }, [checkProfile]);

  /**
   * Navigate to the appropriate profile page based on profile existence.
   * - If profile exists → navigate to /profile (or /profile/creative-hub for hubs)
   * - If no profile → navigate to /complete-profile
   */
  const navigateToProfile = useCallback(() => {
    if (!isAuthenticated) {
      router.push(`/${locale}/signin`);
      return;
    }

    if (hasProfile && profile) {
      // Navigate to appropriate profile page based on user type
      const profilePath = profile.user_type === 'CREATIVE_HUB'
        ? `/${locale}/profile/creative-hub`
        : `/${locale}/profile`;
      router.push(profilePath);
    } else {
      // No profile - navigate to complete profile
      router.push(`/${locale}/complete-profile`);
    }
  }, [isAuthenticated, hasProfile, profile, locale, router]);

  return {
    isChecking,
    isAuthenticated,
    hasProfile,
    profile,
    error,
    checkProfile,
    navigateToProfile,
  };
}

/**
 * Simple utility to check if user has a profile and navigate accordingly.
 * Can be used outside of React components.
 */
export async function checkAndNavigateToProfile(locale: string): Promise<{
  hasProfile: boolean;
  profilePath: string;
}> {
  const token = getAuthToken();

  if (!token) {
    return {
      hasProfile: false,
      profilePath: `/${locale}/signin`,
    };
  }

  try {
    const response = await getCurrentUserProfile();
    const profile = response.data;

    const complete = await isProfileComplete(profile);
    if (!complete) {
      return {
        hasProfile: false,
        profilePath: `/${locale}/complete-profile`,
      };
    }

    const profilePath = profile.user_type === 'CREATIVE_HUB'
      ? `/${locale}/profile/creative-hub`
      : `/${locale}/profile`;

    return {
      hasProfile: true,
      profilePath,
    };
  } catch (error: any) {
    const statusCode = error?.response?.status;

    if (statusCode === 404) {
      return {
        hasProfile: false,
        profilePath: `/${locale}/complete-profile`,
      };
    }

    if (statusCode === 401) {
      return {
        hasProfile: false,
        profilePath: `/${locale}/signin`,
      };
    }

    // Default to complete-profile for other errors
    return {
      hasProfile: false,
      profilePath: `/${locale}/complete-profile`,
    };
  }
}

export default useProfileRedirect;
