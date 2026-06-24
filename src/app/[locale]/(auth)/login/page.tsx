'use client';

import { useState, useEffect, useCallback } from 'react';
import Loading from '@/components/Loading';
import { useTranslations, useLocale } from 'next-intl';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  storeTokens,
  loginWithEmail,
  clearAllAuthData,
  storeProfileData,
  getUserRole,
  storeUserRole,
  getProfileData,
} from '@/services/auth';
import { getCurrentUserProfile, getProfileCompleteness } from '@/services/profile';
import { useTranslations as useCommonTranslations } from 'next-intl';
import { isTokenExpired } from '@/utils/tokenUtils';
import { withAuth } from '@/hoc/withAuth';
import AuthArtworkImage from '@/components/auth/AuthArtworkImage';
import Logo from '@/components/common/logo';

function LoginPage() {
  const router = useRouter();
  const locale = useLocale();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isMounted, setIsMounted] = useState(false);
  const [checkingProfile, setCheckingProfile] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const t = useTranslations('auth');
  const tc = useCommonTranslations('common');

  const homePath = `/${locale}`;

  useEffect(() => {
    router.replace(`/${locale}/signin`);
  }, [locale, router]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const resolveProfilePath = (userType?: string | null) => {
    if (userType === 'CREATIVE_HUB') {
      return `/${locale}/profile/creative-hub`;
    }

    return `/${locale}/profile`;
  };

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

    router.replace(homePath);
  };

  const redirectAfterSuccessfulAuth = (userType?: string | null) => {
    if (consumeApplyJobRedirect()) return;

    const nextPath = resolveProfilePath(userType);
    setProfileSkeletonFlag(nextPath);
    router.replace(nextPath);
  };

  const fastRedirect = (userTypeHint?: string | null) => {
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

    const userType = cachedProfile?.user_type || userTypeHint;

    if (!Number.isNaN(cachedScore) && cachedScore === 100) {
      const nextPath = resolveProfilePath(userType);
      setProfileSkeletonFlag(nextPath);
      router.replace(nextPath);
    }
  };

  const refreshProfileInBackground = async (userTypeHint?: string | null) => {
    try {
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
        router.replace(`/${locale}/complete-profile`);
        return;
      }

      const completenessResponse = await getProfileCompleteness(profile.id);
      const score = completenessResponse.data?.score ?? 0;

      if (score === 100) {
        const profilePath = resolveProfilePath(profile.user_type || userTypeHint);
        setProfileSkeletonFlag(profilePath);
        router.replace(profilePath);
      }
    } catch (refreshError: any) {
      const storedRole = getUserRole();

      if (storedRole === 'USER') {
        redirectNormalUserHome();
        return;
      }

      console.error('Background profile refresh failed:', refreshError);
    }
  };

  useEffect(() => {
    if (!isMounted) return;

    const checkAndRedirect = async () => {
      const justLoggedOut = sessionStorage.getItem('justLoggedOut');

      if (justLoggedOut) {
        sessionStorage.removeItem('justLoggedOut');
        setCheckingProfile(false);
        return;
      }

      const token = localStorage.getItem('authToken');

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
          const nextPath = resolveProfilePath(userType);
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
          const profilePath = resolveProfilePath(profile.user_type || getUserTypeHint());
          setProfileSkeletonFlag(profilePath);
          router.replace(profilePath);
          return;
        }

        setCheckingProfile(false);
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

  useEffect(() => {
    const checkAndRedirect = async () => {
      const justLoggedOut = sessionStorage.getItem('justLoggedOut');

      if (justLoggedOut) {
        sessionStorage.removeItem('justLoggedOut');
        return;
      }

      const token = localStorage.getItem('authToken');

      if (!token) return;

      if (isTokenExpired(token)) {
        console.warn('Token expired, clearing auth data');
        clearAllAuthData();
        return;
      }

      if (consumeApplyJobRedirect()) return;

      const userTypeHint = getUserTypeHint();

      fastRedirect(userTypeHint);
      void refreshProfileInBackground(userTypeHint);
    };

    checkAndRedirect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginMutation = useMutation({
    mutationFn: () => loginWithEmail({ username: email }),

    onMutate: () => {
      setSubmitting(true);
    },

    onSuccess: (data) => {
      const directToken = data?.data?.token;
      const otpSessionId = data?.data?.sessionId;

      if (directToken) {
        storeTokens(
          directToken,
          data?.data?.refreshToken,
          data?.data?.refreshTokenExpiry
        );

        const role = (data as any)?.data?.user?.role || (data as any)?.user?.role;

        if (role) {
          storeUserRole(role);
        }

        localStorage.setItem('userEmail', email);
        localStorage.removeItem('pendingEmail');
        localStorage.removeItem('sessionId');

        const profile = data?.data?.profile;

        if (profile) {
          storeProfileData(profile);
        }

        if (role === 'ADMIN') {
          router.replace(`/${locale}/admin/dashboard`);
          setSubmitting(false);
          return;
        }

        if (isNormalUserAccount(data, profile)) {
          redirectNormalUserHome();
          setSubmitting(false);
          return;
        }

        const completeness = Number(
          profile?.profile_completeness_score ??
          profile?.score ??
          0
        );

        if (!Number.isNaN(completeness) && completeness === 100) {
          redirectAfterSuccessfulAuth(profile?.user_type || getUserTypeHint(data));
        } else {
          router.replace(`/${locale}/complete-profile`);
        }

        setSubmitting(false);
        return;
      }

      if (otpSessionId) {
        localStorage.setItem('pendingEmail', email);
        localStorage.setItem('sessionId', otpSessionId);
        localStorage.setItem('userEmail', email);
        router.replace('./verify');
      } else {
        setError(t('loginFailed'));
      }

      setSubmitting(false);
    },

    onError: (error: any) => {
      setError(error.response?.data?.message || t('loginFailed'));
      setSubmitting(false);
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError(t('enterEmail'));
      return;
    }

    setSubmitting(true);
    loginMutation.mutate();
  };

  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );

  if (checkingProfile || submitting) {
    return <Loading message="Checking profile..." fullScreen />;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex flex-1">
        <div className="hidden md:flex md:w-[60%] relative items-center justify-center">
          <div className="w-full h-screen overflow-hidden flex items-center justify-center bg-red-50">
            <AuthArtworkImage className="w-full h-screen max-h-screen object-cover" />
          </div>
        </div>

        <div className="w-full md:w-[40%] flex items-center justify-center py-8 lg:px-16">
          <div className="w-full max-w-md space-y-6 px-4">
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

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <input
                  type="email"
                  placeholder={t('emailPlaceholder')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loginMutation.isPending}
                  className="w-full px-4 py-3 rounded-full border border-primary focus:ring-2 focus:ring-[#F71749] outline-none transition-all pr-10"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 cursor-pointer text-white font-semibold py-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-murika-dark-purple"
              >
                {loginMutation.isPending ? t('logging') : t('login')}
              </button>
            </form>

            <div className="text-center">
              <p className="text-gray-600">
                {t('dontHaveAccount')}{' '}
                <Link href="./signup" className="text-primary hover:text-orange-600 font-semibold">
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

export default withAuth(LoginPage);