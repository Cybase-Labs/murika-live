'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Loading from '@/components/Loading';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import {
  loginUser,
  storeTokens,
  storeProfileData,
  clearAllAuthData,
  storeUserRole,
  getUserRole,
  getProfileData,
  loginWithGoogle,
} from '@/services/auth';
import { getCurrentUserProfile, getProfileCompleteness } from '@/services/profile';
import { isTokenExpired } from '@/utils/tokenUtils';
import Link from 'next/link';
import { useTranslations, useLocale } from 'next-intl';
import { Eye, EyeOff } from 'lucide-react';
import AuthArtworkImage from '@/components/auth/AuthArtworkImage';
import Logo from '@/components/common/logo';

export default function PasswordLogin() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const locale = useLocale();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isMounted, setIsMounted] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const t = useTranslations('auth');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const audienceDashboardPath = `/${locale}/dashboard`;
  const creativeDashboardPath = `/${locale}/dashboard/creative`;
  const redirectParam = searchParams.get('redirect');

  const getSafeRedirectPath = useCallback(() => {
    if (!redirectParam) return null;

    if (!redirectParam.startsWith('/') || redirectParam.startsWith('//')) {
      return null;
    }

    if (
      redirectParam.includes('/signin') ||
      redirectParam.includes('/signup') ||
      redirectParam.includes('/verify') ||
      redirectParam.includes('/login')
    ) {
      return null;
    }

    if (redirectParam === '/' || redirectParam === `/${locale}` || redirectParam === `/${locale}/`) {
      return null;
    }

    if (redirectParam.startsWith(`/${locale}/`)) {
      return redirectParam;
    }

    const pathWithoutLocale = redirectParam.replace(/^\/[a-z]{2}(?=\/)/, '');

    if (pathWithoutLocale === '/' || pathWithoutLocale === '') {
      return null;
    }

    return `/${locale}${pathWithoutLocale}`;
  }, [redirectParam, locale]);

  const buildAuthPath = useCallback(
    (path: string) => {
      const safeRedirect = getSafeRedirectPath();

      return `/${locale}${path}${safeRedirect ? `?redirect=${encodeURIComponent(safeRedirect)}` : ''
        }`;
    },
    [locale, getSafeRedirectPath]
  );

  const isCreativeUserType = (userType?: string | null) => {
    return userType === 'CREATIVE_HUB' || userType === 'CREATIVE_ARTIST';
  };

  const resolvePostAuthPath = (userType?: string | null) => {
    if (isCreativeUserType(userType)) {
      return creativeDashboardPath;
    }

    return audienceDashboardPath;
  };

  // Signing in mid-stream must land on the dashboard, not resume the player.
  const isWatchDestination = (path?: string | null) =>
    Boolean(path && /\/browse\/streams\/|\/player|\/watch/.test(path));

  const setProfileSkeletonFlag = (nextPath: string) => {
    if (typeof window === 'undefined') return;

    if (nextPath.includes('/profile')) {
      sessionStorage.setItem('showProfileSkeleton', 'true');
    }
  };

  const consumeApplyJobRedirect = () => {
    const applyJobRedirectUrl = localStorage.getItem('applyJobRedirect');

    if (!applyJobRedirectUrl) return false;

    localStorage.removeItem('applyJobRedirect');
    router.replace(applyJobRedirectUrl);
    return true;
  };

  const getAuthRole = (loginData?: any) => {
    return (
      loginData?.data?.user?.role ||
      loginData?.user?.role ||
      getUserRole() ||
      null
    );
  };

  const getUserTypeHint = (loginData?: any) => {
    const loginUserType =
      loginData?.data?.profile?.user_type ||
      loginData?.data?.user?.user_type ||
      loginData?.user?.user_type ||
      loginData?.data?.user?.userType ||
      loginData?.user?.userType;

    const cachedProfile = getProfileData();
    const cachedUserType = cachedProfile?.user_type || cachedProfile?.userType;

    return loginUserType || cachedUserType || null;
  };

  const isNormalUserAccount = (loginData?: any, profileOverride?: any) => {
    const role = getAuthRole(loginData);
    const profile = profileOverride || loginData?.data?.profile || loginData?.profile || null;

    const userType =
      profile?.user_type ||
      profile?.userType ||
      loginData?.data?.user?.user_type ||
      loginData?.user?.user_type ||
      loginData?.data?.user?.userType ||
      loginData?.user?.userType ||
      null;

    return role === 'USER' && !userType;
  };

  const redirectNormalUserHome = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('profileId');
      sessionStorage.removeItem('profileId');
      sessionStorage.removeItem('selectedProfileType');
    }

    const safeRedirect = getSafeRedirectPath();

    router.replace(
      safeRedirect && !isWatchDestination(safeRedirect)
        ? safeRedirect
        : audienceDashboardPath
    );
  };

  const redirectAfterSuccessfulAuth = (userType?: string | null) => {
    if (consumeApplyJobRedirect()) return;

    const safeRedirect = getSafeRedirectPath();

    if (safeRedirect && !isWatchDestination(safeRedirect)) {
      router.replace(safeRedirect);
      return;
    }

    const nextPath = resolvePostAuthPath(userType);
    setProfileSkeletonFlag(nextPath);
    router.replace(nextPath);
  };

  useEffect(() => {
    if (!isMounted) return;

    const pending = typeof window !== 'undefined' ? localStorage.getItem('pendingEmail') : null;

    if (pending) setEmail(pending);
  }, [isMounted]);

  useEffect(() => {
    if (!isMounted) return;

    const checkAndRedirect = async () => {
      if (typeof window !== 'undefined') {
        const justLoggedOut = sessionStorage.getItem('justLoggedOut');

        if (justLoggedOut) {
          sessionStorage.removeItem('justLoggedOut');
          clearAllAuthData();
          setCheckingProfile(false);
          return;
        }
      }

      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

      if (!token) {
        setCheckingProfile(false);
        return;
      }

      if (isTokenExpired(token)) {
        clearAllAuthData();
        setCheckingProfile(false);
        return;
      }

      if (consumeApplyJobRedirect()) return;

      try {
        const cachedProfile = getProfileData();

        if (isNormalUserAccount(undefined, cachedProfile)) {
          redirectNormalUserHome();
          return;
        }

        const cachedScore = Number(
          cachedProfile?.profile_completeness_score ??
          cachedProfile?.score ??
          cachedProfile?.completionScore
        );

        const userType = cachedProfile?.user_type || getUserTypeHint();

        if (!Number.isNaN(cachedScore) && cachedScore === 100) {
          const safeRedirect = getSafeRedirectPath();

          if (safeRedirect) {
            router.replace(safeRedirect);
            return;
          }

          const nextPath = resolvePostAuthPath(userType);
          setProfileSkeletonFlag(nextPath);
          router.replace(nextPath);
          return;
        }

        const profileResponse = await getCurrentUserProfile();
        const profile = profileResponse.data;

        if (profile) {
          storeProfileData(profile);
        }

        if (isNormalUserAccount(undefined, profile)) {
          redirectNormalUserHome();
          return;
        }

        if (!profile || !profile.id) {
          const storedRole = getUserRole();

          if (storedRole === 'USER') {
            redirectNormalUserHome();
            return;
          }

          router.replace(`/${locale}/complete-profile`);
          return;
        }

        const completenessResponse = await getProfileCompleteness(profile.id);
        const score = completenessResponse.data?.score ?? 0;

        if (score === 100) {
          const safeRedirect = getSafeRedirectPath();

          if (safeRedirect) {
            router.replace(safeRedirect);
            return;
          }

          const profilePath = resolvePostAuthPath(profile.user_type || getUserTypeHint());
          setProfileSkeletonFlag(profilePath);
          router.replace(profilePath);
          return;
        }

        router.replace(`/${locale}/complete-profile`);
      } catch (err) {
        const storedRole = getUserRole();

        if (storedRole === 'USER') {
          redirectNormalUserHome();
          return;
        }

        setCheckingProfile(false);
      }
    };

    checkAndRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMounted]);

  const loginMutation = useMutation({
    mutationFn: () => loginUser({ username: email, password }),

    onMutate: () => {
      setSubmitting(true);
    },

    onSuccess: async (data) => {
      setSubmitting(false);

      if (data?.data?.token) {
        storeTokens(
          data?.data?.token,
          data?.data?.refreshToken,
          data?.data?.refreshTokenExpiry
        );

        let finalRole =
          (data as any)?.data?.user?.role ||
          (data as any)?.user?.role;

        if (!finalRole && (data as any)?.data?.user?.user_type) {
          finalRole = (data as any)?.data?.user?.user_type;
        }

        if (!finalRole && (data as any)?.user?.user_type) {
          finalRole = (data as any)?.user?.user_type;
        }

        if (!finalRole && data?.data?.profile?.user_type) {
          finalRole = data?.data?.profile?.user_type;
        }

        if (finalRole) {
          storeUserRole(finalRole);
        }

        if (typeof window !== 'undefined') {
          localStorage.setItem('userEmail', email);
          localStorage.removeItem('pendingEmail');
          localStorage.removeItem('sessionId');
        }

        if (finalRole === 'ADMIN') {
          router.replace(`/${locale}/admin/dashboard`);
          return;
        }

        const profile = data?.data?.profile;

        if (profile?.id) {
          localStorage.setItem('profileId', profile.id);
          sessionStorage.setItem('profileId', profile.id);
        }

        if (profile?.user_type) {
          const mappedType = profile.user_type.toLowerCase().replace('_', '-');
          localStorage.setItem('profileType', mappedType);
        }

        if (profile) {
          storeProfileData(profile);
        }

        if (isNormalUserAccount(data, profile)) {
          redirectNormalUserHome();
          return;
        }

        const completeness = Number(profile?.profile_completeness_score ?? 0);

        if (!Number.isNaN(completeness) && completeness === 100) {
          redirectAfterSuccessfulAuth(profile?.user_type || getUserTypeHint(data));
          return;
        }

        router.replace(`/${locale}/complete-profile`);
      }
    },

    onError: (err: any) => {
      setSubmitting(false);
      setError(err?.response?.data?.message || t('loginFailed'));
    },
  });

  const googleLoginMutation = useMutation({
    mutationFn: (token: string) => loginWithGoogle({ token }),

    onSuccess: async (data) => {
      let emailToSave = null;

      if (data?.data?.user?.email) {
        emailToSave = data.data.user.email;
      } else if (data?.data?.email) {
        emailToSave = data.data.email;
      } else if ((data as any)?.user?.email) {
        emailToSave = (data as any).user.email;
      }

      if (!emailToSave) {
        try {
          const profileResponse = await getCurrentUserProfile();

          if (profileResponse?.data?.email) {
            emailToSave = profileResponse.data.email;
          }
        } catch (err) {
          console.log('Could not get email from profile:', err);
        }
      }

      if (emailToSave) {
        localStorage.setItem('userEmail', emailToSave);
        sessionStorage.setItem('userEmail', emailToSave);
      } else {
        console.warn('⚠️ Email not found in Google login response or profile');
      }

      if (data?.data?.token) {
        storeTokens(
          data?.data?.token,
          data?.data?.refreshToken,
          data?.data?.refreshTokenExpiry
        );
      }

      if (data?.data?.profile?.id) {
        localStorage.setItem('profileId', data?.data?.profile?.id);
        sessionStorage.setItem('profileId', data?.data?.profile?.id);
      }

      let finalRole =
        (data as any)?.data?.user?.role ||
        (data as any)?.user?.role;

      if (!finalRole && (data as any)?.data?.user?.user_type) {
        finalRole = (data as any)?.data?.user?.user_type;
      }

      if (!finalRole && (data as any)?.user?.user_type) {
        finalRole = (data as any)?.user?.user_type;
      }

      if (!finalRole && data?.data?.profile?.user_type) {
        finalRole = data?.data?.profile?.user_type;
      }

      if (finalRole) {
        storeUserRole(finalRole);
      }

      const profile = data?.data?.profile;
      const role = (data as any)?.data?.user?.role || (data as any)?.user?.role;

      if (role === 'ADMIN') {
        router.replace(`/${locale}/admin/dashboard`);
        return;
      }

      if (profile) {
        storeProfileData(profile);
      }

      if (isNormalUserAccount(data, profile)) {
        redirectNormalUserHome();
        return;
      }

      if (profile && profile.id) {
        const completeness = Number(profile?.profile_completeness_score ?? 0);

        if (!Number.isNaN(completeness) && completeness === 100) {
          redirectAfterSuccessfulAuth(profile.user_type);
          return;
        }

        router.replace(`/${locale}/complete-profile`);
        return;
      }

      router.replace(`/${locale}/complete-profile`);
    },

    onError: (error: any) => {
      console.error('Google login error:', error);
      setError(getGoogleLoginErrorMessage(error, t('googleFailed')));
    },
  });

  const getGoogleLoginErrorMessage = (error: any, fallback: string) => {
    const data = error?.response?.data;
    const status = error?.response?.status;
    const candidate =
      data?.message ||
      data?.error ||
      data?.details ||
      data?.data?.message ||
      data?.data?.error ||
      error?.message;

    if (candidate) {
      return status ? `Google login failed (${status}): ${candidate}` : `Google login failed: ${candidate}`;
    }

    return fallback;
  };

  const handleGoogleLogin = () => {
    if (typeof window !== 'undefined' && (window as any).google) {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

      try {
        const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
          client_id: clientId,
          scope: 'openid email profile',
          callback: async (tokResponse: any) => {
            if (tokResponse && tokResponse.access_token) {
              try {
                const infoResponse = await fetch(
                  'https://www.googleapis.com/oauth2/v3/userinfo',
                  { headers: { Authorization: `Bearer ${tokResponse.access_token}` } }
                );
                if (infoResponse.ok) {
                  const info = await infoResponse.json();
                  if (info?.picture) {
                    localStorage.setItem('googleAvatarUrl', info.picture);
                    sessionStorage.setItem('googleAvatarUrl', info.picture);
                  }
                  if (info?.name) {
                    localStorage.setItem('googleName', info.name);
                    sessionStorage.setItem('googleName', info.name);
                  }
                }
              } catch {
                // Avatar fallback is best-effort; login should still proceed.
              }
              googleLoginMutation.mutate(tokResponse.access_token);
            } else {
              setError(t('googleTokenFailed'));
            }
          },
        });

        tokenClient.requestAccessToken();
      } catch (err) {
        setError('Google initialization failed');
      }
    }
  };

  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError(t('fillAllFields'));
      return;
    }

    loginMutation.mutate();
  };

  if (checkingProfile) {
    return <Loading message="Checking profile..." fullScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex flex-1 min-h-screen">
        <div className="hidden md:flex md:w-[60%] h-screen fixed top-0 left-0 z-0">
          <div className="w-full h-full overflow-hidden flex items-start justify-center bg-red-50">
            <AuthArtworkImage className="w-full h-full max-h-screen object-cover object-top" />
          </div>
        </div>

        <div className="w-full md:ml-[60%] md:w-[40%] flex items-center justify-center py-8 lg:px-16 min-h-screen relative z-10 bg-white">
          <div className="w-full max-w-md space-y-4 px-4">
            <div className="text-center flex flex-col items-center justify-center">
              <Link
                href={buildPath('/')}
                className="text-center font-bold text-primary shrink-0 tracking-tight hover:opacity-80 transition-opacity"
              >
                <Logo width={100} height={100} />
              </Link>

              <h2 className="text-3xl md:text-4xl tracking-wider font-semibold mb-2 uppercase">
                {t('loginMessage')}
              </h2>

              <p className="text-secondary text-sm">
                {t('loginSubtitle')}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                className="w-full px-4 py-3 rounded-full border border-primary focus:ring-2 focus:ring-[#F71749] outline-none transition-all pr-10"
              />

              <div className="relative">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('passwordPlaceholder')}
                  type={showPassword ? 'text' : 'password'}
                  className="w-full px-4 py-3 rounded-full border border-primary focus:ring-2 focus:ring-[#F71749] outline-none transition-all pr-10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-500 focus:outline-none"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              {error && <p className="text-red-600">{error}</p>}

              <Link href={buildAuthPath('/forgot-password')} className="block text-secondary text-sm text-center">
                {t('forgotPassword')}
              </Link>

              <button
                type="submit"
                className="w-full bg-primary hover:bg-primary/90 cursor-pointer text-white font-semibold py-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={submitting}
              >
                {submitting ? t('logging') : t('login')}
              </button>
            </form>

            <Link
              href={buildAuthPath('/login')}
              className="block text-center text-primary hover:text-primary/80"
              onClick={(e) => {
                if (
                  window.location.pathname.endsWith('/login') ||
                  window.location.pathname.endsWith('/signin')
                ) {
                  e.preventDefault();
                }
              }}
            >
              {t('loginWithoutPassword')}
            </Link>

            <div className="space-y-4 mb-6">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-gray-200" />
                <span className="flex-shrink-0 mx-4 text-gray-400 text-sm">
                  Or login with email
                </span>
                <div className="flex-grow border-t border-gray-200" />
              </div>

              <button
                onClick={handleGoogleLogin}
                disabled={googleLoginMutation.isPending}
                type="button"
                className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-primary rounded-full hover:bg-gray-50 transition-colors bg-white text-gray-700 font-medium"
              >
                <svg width="20" height="20" viewBox="0 0 533.5 544.3" xmlns="http://www.w3.org/2000/svg">
                  <path fill="#4285F4" d="M533.5 278.4c0-18.5-1.6-36.3-4.6-53.6H272v101.4h146.9c-6.3 34.1-25.3 62.9-54 82.1v68.1h87.3c51.1-47 80.3-116.3 80.3-198z" />
                  <path fill="#34A853" d="M272 544.3c73.6 0 135.5-24.4 180.7-66.4l-87.3-68.1c-24.3 16.3-55.6 26-93.4 26-71.8 0-132.7-48.4-154.5-113.3H29.2v71.3C74.4 483 165.8 544.3 272 544.3z" />
                  <path fill="#FBBC05" d="M117.5 323.5c-10.6-31.3-10.6-64.9 0-96.2V156H29.2C10.4 196.2 0 233.5 0 272s10.4 75.8 29.2 116l88.3-64.5z" />
                  <path fill="#EA4335" d="M272 109.7c39.9 0 75.8 13.7 104 40.6l77.8-77.8C407.8 24.7 345.9 0 272 0 165.8 0 74.4 61.3 29.2 156l88.3 71.3C139.3 158.1 200.2 109.7 272 109.7z" />
                </svg>

                {googleLoginMutation.isPending ? t('signing') : t('continueWithGoogle')}
              </button>
            </div>

            <div className="text-center space-y-6">
              <p className="text-gray-600">
                {t('dontHaveAccount')}{' '}
                <Link href={buildAuthPath('/signup')} className="text-primary hover:text-primary/80 font-semibold">
                  {t('signUpCTA')}
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
