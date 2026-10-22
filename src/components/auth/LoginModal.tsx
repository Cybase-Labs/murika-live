'use client';

import { useCallback, useEffect, useState } from 'react';
import { X, Loader2, ArrowRight } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import {
  loginWithGoogle,
  storeTokens,
  storeUserRole,
  storeProfileData,
} from '@/services/auth';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: () => void;
  onSignupClick?: () => void;
}

export default function LoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  onSignupClick,
}: LoginModalProps) {
  const t = useTranslations('auth');
  const locale = useLocale();
  const router = useRouter();

  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setError('');
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const getCurrentReturnUrl = useCallback(() => {
    if (typeof window === 'undefined') return `/${locale}/browse`;

    return `${window.location.pathname}${window.location.search}`;
  }, [locale]);

  const saveReturnUrl = useCallback(() => {
    if (typeof window === 'undefined') return `/${locale}/browse`;

    const returnUrl = getCurrentReturnUrl();

    try {
      localStorage.setItem('murikaPostLoginRedirect', returnUrl);
    } catch { }

    return returnUrl;
  }, [getCurrentReturnUrl, locale]);

  const finalizeSuccessfulLogin = useCallback(() => {
    setError('');

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('auth:changed'));
    }

    onLoginSuccess();
    onClose();
  }, [onClose, onLoginSuccess]);

  const handleAuthResponse = useCallback(
    (data: any) => {
      const responseData = data?.data || data;

      if (responseData?.token) {
        storeTokens(
          responseData.token,
          responseData.refreshToken,
          responseData.refreshTokenExpiry
        );

        const role = responseData.user?.role || responseData.role;

        let finalRole = role;

        if (!finalRole && responseData.profile?.user_type) {
          finalRole = responseData.profile.user_type;
        }

        if (!finalRole && responseData.user?.user_type) {
          finalRole = responseData.user.user_type;
        }

        if (finalRole) {
          storeUserRole(finalRole);
        }

        if (responseData.profile) {
          storeProfileData(responseData.profile);

          if (typeof window !== 'undefined') {
            localStorage.setItem('profileId', responseData.profile.id);
            localStorage.setItem('profileType', responseData.profile.user_type);
          }
        }
// Store user email
        if (
          (responseData.user?.email || responseData.email) &&
          typeof window !== 'undefined'
        ) {
          localStorage.setItem(
            'userEmail',
            responseData.user?.email || responseData.email
          );
        }

        finalizeSuccessfulLogin();
        return;
      }

      setError(t('loginFailed'));
    },
    [finalizeSuccessfulLogin, t]
  );

  const googleLoginMutation = useMutation({
    mutationFn: (token: string) => loginWithGoogle({ token }),
    onSuccess: data => handleAuthResponse(data),
    onError: (err: any) =>
      setError(err?.response?.data?.message || t('googleFailed')),
  });

  const handleGoogleLogin = () => {
    setError('');

    if (typeof window === 'undefined') return;

    if (!(window as any).google) {
      setError('Google login is not ready. Please refresh and try again.');
      return;
    }

    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

    if (!clientId) {
      setError('Google login is not configured.');
      return;
    }

    try {
      const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (tokenResponse: any) => {
          if (tokenResponse?.access_token) {
            googleLoginMutation.mutate(tokenResponse.access_token);
          } else {
            setError(t('googleTokenFailed'));
          }
        },
      });

      tokenClient.requestAccessToken();
    } catch {
      setError('Google initialization failed.');
    }
  };

  const handlePasswordLogin = () => {
    const returnUrl = saveReturnUrl();

    onClose();

    router.push(
      `/${locale}/signin?redirect=${encodeURIComponent(
        returnUrl || `/${locale}/browse`
      )}`
    );
  };

  const handleSignupClick = () => {
    const returnUrl = saveReturnUrl();

    onClose();

    if (onSignupClick) {
      onSignupClick();
      return;
    }

    router.push(
      `/${locale}/signup?redirect=${encodeURIComponent(
        returnUrl || `/${locale}/browse`
      )}`
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1500] flex items-center justify-center bg-black/70 px-4 py-6">
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-3xl bg-white shadow-[0_24px_80px_rgba(0,0,0,0.35)] animate-in fade-in zoom-in duration-200">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-500 transition hover:border-gray-300 hover:text-gray-900"
          aria-label="Close login modal"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="px-6 pb-6 pt-7">
          <div className="pr-10">
            <h2 className="text-2xl font-black uppercase leading-tight tracking-wide text-gray-950">
              Login to continue
            </h2>

            <p className="mt-2 text-sm font-medium leading-6 text-gray-500">
              Sign in to continue watching, saving shows, buying tickets, or
              completing your action.
            </p>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
              {error}
            </div>
          )}

          <div className="mt-6 space-y-4">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoginMutation.isPending}
              className="flex h-13 cursor-pointer w-full items-center justify-center gap-3 rounded-full border border-gray-200 bg-white px-5 py-3 text-sm font-black text-gray-800 shadow-sm transition hover:border-primary hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {googleLoginMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              ) : (
                <svg
                  width="21"
                  height="21"
                  viewBox="0 0 533.5 544.3"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fill="#4285F4"
                    d="M533.5 278.4c0-18.5-1.6-36.3-4.6-53.6H272v101.4h146.9c-6.3 34.1-25.3 62.9-54 82.1v68.1h87.3c51.1-47 80.3-116.3 80.3-198z"
                  />
                  <path
                    fill="#34A853"
                    d="M272 544.3c73.6 0 135.5-24.4 180.7-66.4l-87.3-68.1c-24.3 16.3-55.6 26-93.4 26-71.8 0-132.7-48.4-154.5-113.3H29.2v71.3C74.4 483 165.8 544.3 272 544.3z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M117.5 323.5c-10.6-31.3-10.6-64.9 0-96.2V156H29.2C10.4 196.2 0 233.5 0 272s10.4 75.8 29.2 116l88.3-64.5z"
                  />
                  <path
                    fill="#EA4335"
                    d="M272 109.7c39.9 0 75.8 13.7 104 40.6l77.8-77.8C407.8 24.7 345.9 0 272 0 165.8 0 74.4 61.3 29.2 156l88.3 71.3C139.3 158.1 200.2 109.7 272 109.7z"
                  />
                </svg>
              )}

              {googleLoginMutation.isPending
                ? t('signing')
                : t('continueWithGoogle')}
            </button>

            <div className="relative flex items-center py-1">
              <div className="h-px flex-1 bg-gray-200" />
              <button
                type="button"
                onClick={handlePasswordLogin}
                className="mx-4 text-xs font-black uppercase tracking-[0.18em] text-gray-500 transition hover:text-primary"
              >
                Login with password
              </button>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            <button
              type="button"
              onClick={handlePasswordLogin}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full border border-gray-200 bg-primary px-5 text-sm font-black text-white transition hover:border-primary hover:text-white cursor-pointer"
            >
              Continue to sign in
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleSignupClick}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-5 text-sm font-black text-primary transition hover:border-primary/50 hover:bg-primary/15"
            >
              Sign up to continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
