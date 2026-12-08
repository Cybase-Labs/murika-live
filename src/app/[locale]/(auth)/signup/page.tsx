'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import {
    registerUser,
    storeTokens,
    loginUser,
    storeUserRole,
    storeProfileData,
    loginWithGoogle,
} from '@/services/auth';
import Link from 'next/link';
import { Eye, EyeOff, Loader2, Pencil, UserRound } from 'lucide-react';
import ProfileTypeSelectionModal from '@/components/ProfileTypeSelectionModal';
import { UserType } from '@/services/profile';
import AuthArtworkImage from '@/components/auth/AuthArtworkImage';
import Loading from '@/components/Loading';
import Logo from '@/components/common/logo';

const PROFILE_TYPE_LABELS: Partial<Record<UserType, string>> = {
    [UserType.CLIENT]: 'Client User',
    [UserType.CREATIVE_ARTIST]: 'Creative Artist',
    [UserType.CREATIVE_HUB]: 'Creative Hub',
    [UserType.CREATIVE_SUPPORTER]: 'Creative Supporter',
    [UserType.CREATIVE_SUPPORTER_COMPANY]: 'Creative Supporter Company',
    [UserType.GUEST_USER]: 'Guest User',
};

const PROFILE_TYPE_HINTS: Partial<Record<UserType, string>> = {
    [UserType.CLIENT]: 'Discover and book creative experiences',
    [UserType.CREATIVE_ARTIST]: 'Stream, sell access and get paid',
    [UserType.CREATIVE_HUB]: 'Run your venue, events and team',
    [UserType.CREATIVE_SUPPORTER]: 'Offer your services to creatives',
    [UserType.CREATIVE_SUPPORTER_COMPANY]: 'Set up your company support profile',
    [UserType.GUEST_USER]: 'Explore streams and follow creators',
};

export default function SignupPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const locale = useLocale();
    const t = useTranslations('auth');

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [names, setName] = useState('');

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [selectedProfileType, setSelectedProfileType] = useState<UserType | null>(null);
    const [showProfileTypeModal, setShowProfileTypeModal] = useState(true);
    const [isRedirecting, setIsRedirecting] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    const isGuestUser = selectedProfileType === UserType.GUEST_USER;

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const buildPath = useCallback(
        (path: string) => `/${locale}${path}`,
        [locale]
    );

    const normalizeInternalRedirect = useCallback(
        (value?: string | null) => {
            if (!value) return null;

            let decodedValue = value;

            try {
                decodedValue = decodeURIComponent(value);
            } catch { }

            if (!decodedValue) return null;

            if (typeof window !== 'undefined' && decodedValue.startsWith('http')) {
                try {
                    const url = new URL(decodedValue);

                    if (url.origin !== window.location.origin) return null;

                    decodedValue = `${url.pathname}${url.search}${url.hash}`;
                } catch {
                    return null;
                }
            }

            if (!decodedValue.startsWith('/')) return null;

            const blockedAuthPaths = [
                `/${locale}/signup`,
                `/${locale}/signin`,
                `/${locale}/login`,
            ];

            if (blockedAuthPaths.some((path) => decodedValue.startsWith(path))) {
                return null;
            }

            return decodedValue;
        },
        [locale]
    );

    const getPostSignupRedirect = useCallback(() => {
        if (typeof window === 'undefined') return `/${locale}`;

        const candidates = [
            searchParams.get('redirect'),
            localStorage.getItem('murikaPostLoginRedirect'),
            sessionStorage.getItem('murikaPostLoginRedirect'),
            localStorage.getItem('applyJobRedirect'),
            sessionStorage.getItem('applyJobRedirect'),
        ];

        for (const candidate of candidates) {
            const redirect = normalizeInternalRedirect(candidate);

            if (redirect) return redirect;
        }

        return `/${locale}/dashboard`;
    }, [locale, normalizeInternalRedirect, searchParams]);

    const clearPostAuthRedirects = useCallback(() => {
        if (typeof window === 'undefined') return;

        try {
            localStorage.removeItem('murikaPostLoginRedirect');
            sessionStorage.removeItem('murikaPostLoginRedirect');
            localStorage.removeItem('applyJobRedirect');
            sessionStorage.removeItem('applyJobRedirect');
        } catch { }
    }, []);

    const redirectAfterSignup = useCallback(
        (profileTypeOverride?: UserType | null) => {
            setIsRedirecting(true);

            const finalProfileType = profileTypeOverride || selectedProfileType;

            if (finalProfileType === UserType.GUEST_USER) {
                const redirectUrl = getPostSignupRedirect();
                const isWatchPage = /\/browse\/streams\/|\/player|\/watch/.test(redirectUrl);

                clearPostAuthRedirects();
                router.replace(isWatchPage ? `/${locale}/dashboard` : redirectUrl);
                return;
            }

            router.replace(`/${locale}/complete-profile`);
        },
        [
            selectedProfileType,
            getPostSignupRedirect,
            clearPostAuthRedirects,
            router,
            locale,
        ]
    );

    useEffect(() => {
        if (!isMounted) return;

        if (typeof window !== 'undefined') {
            const storedProfileType = sessionStorage.getItem('selectedProfileType') as UserType | null;
            const token = localStorage.getItem('authToken');

            if (token && storedProfileType) {
                redirectAfterSignup(storedProfileType);
                return;
            }

            if (storedProfileType) {
                setSelectedProfileType(storedProfileType);
                setShowProfileTypeModal(false);
            }
        }
    }, [isMounted, redirectAfterSignup]);

    const storeSignupContext = useCallback(
        (signupEmail?: string) => {
            if (typeof window === 'undefined') return;

            const finalEmail = signupEmail || email.trim();

            if (selectedProfileType) {
                sessionStorage.setItem('selectedProfileType', selectedProfileType);
                localStorage.setItem('selectedProfileType', selectedProfileType);
            }

            if (finalEmail) {
                sessionStorage.setItem('signupEmail', finalEmail);
                sessionStorage.setItem('userEmail', finalEmail);
                localStorage.setItem('signupEmail', finalEmail);
                localStorage.setItem('userEmail', finalEmail);
            }

            if (isGuestUser && names.trim()) {
                sessionStorage.setItem('names', names.trim());
                localStorage.setItem('names', names.trim());
            }
        },
        [selectedProfileType, email, isGuestUser, names]
    );

    const getAuthResponseData = (data: any) => {
        return data?.data || data || {};
    };

    const getEmailFromAuthResponse = (data: any) => {
        const responseData = getAuthResponseData(data);

        return (
            responseData?.user?.email ||
            responseData?.email ||
            responseData?.profile?.email ||
            ''
        );
    };

    const storeAuthFromResponse = useCallback((data: any) => {
        const responseData = getAuthResponseData(data);

        const token = responseData?.token;
        const refreshToken = responseData?.refreshToken;
        const refreshTokenExpiry = responseData?.refreshTokenExpiry;

        if (!token) {
            throw new Error('No token received from Google signup.');
        }

        storeTokens(token, refreshToken, refreshTokenExpiry);

        const finalRole =
            responseData?.user?.role ||
            responseData?.role ||
            responseData?.profile?.user_type ||
            responseData?.user?.user_type ||
            'USER';

        if (finalRole) {
            storeUserRole(finalRole);
        }

        const profile = responseData?.profile;

        if (profile) {
            storeProfileData(profile);

            if (typeof window !== 'undefined') {
                if (profile.id) {
                    localStorage.setItem('profileId', profile.id);
                    sessionStorage.setItem('profileId', profile.id);
                }

                if (profile.user_type) {
                    localStorage.setItem('profileType', profile.user_type);
                    sessionStorage.setItem('profileType', profile.user_type);
                }
            }
        }

        const emailToSave = getEmailFromAuthResponse(data);

        if (emailToSave && typeof window !== 'undefined') {
            localStorage.setItem('userEmail', emailToSave);
            sessionStorage.setItem('userEmail', emailToSave);
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('auth:changed'));
        }

        return {
            emailToSave,
            profile,
            role: finalRole,
        };
    }, []);

    const googleSignupMutation = useMutation({
        mutationFn: (googleAccessToken: string) => {
            return loginWithGoogle({
                token: googleAccessToken,
            } as any);
        },

        onSuccess: async (data) => {
            try {
                const { emailToSave } = storeAuthFromResponse(data);

                storeSignupContext(emailToSave);
                redirectAfterSignup();
            } catch (err: any) {
                setError(err?.message || t('googleFailed'));
                setIsRedirecting(false);
            }
        },

        onError: (err: any) => {
            console.error('Google signup error:', err);

            setError(
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                t('googleFailed')
            );

            setIsRedirecting(false);
        },
    });

    const handleGoogleSignup = () => {
        setError('');

        if (!selectedProfileType) {
            setError('Please select a profile type.');
            return;
        }

        if (typeof window === 'undefined') return;

        if (!(window as any).google) {
            setError('Google signup is not ready. Please refresh and try again.');
            return;
        }

        const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';

        if (!clientId) {
            setError('Google signup is not configured.');
            return;
        }

        try {
            const tokenClient = (window as any).google.accounts.oauth2.initTokenClient({
                client_id: clientId,
                scope: 'openid email profile',
                callback: (tokenResponse: any) => {
                    if (tokenResponse?.access_token) {
                        googleSignupMutation.mutate(tokenResponse.access_token);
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

    const signupMutation = useMutation({
        mutationFn: () => {
            const payload: {
                email: string;
                names?: string;
                password: string;
                role: 'USER';
            } = {
                email: email.trim(),
                password,
                role: 'USER',
            };

            if (isGuestUser && names.trim()) {
                payload.names = names.trim();
            }

            return registerUser(payload);
        },

        onSuccess: async (data) => {
            if (!data) return;

            storeSignupContext();

            let token = data.data?.token || (data as any).token;

            if (token) {
                const refreshToken =
                    data.data?.refreshToken || (data as any).refreshToken;

                const refreshTokenExpiry =
                    data.data?.refreshTokenExpiry || (data as any).refreshTokenExpiry;

                storeTokens(token, refreshToken, refreshTokenExpiry);

                const role =
                    (data as any)?.data?.user?.role ||
                    (data as any)?.user?.role ||
                    'USER';

                storeUserRole(role);

                redirectAfterSignup();
                return;
            }

            try {
                const loginResponse = await loginUser({
                    username: email.trim(),
                    password,
                });

                if (loginResponse?.data?.token) {
                    token = loginResponse.data.token;

                    const refreshToken = loginResponse.data?.refreshToken;
                    const refreshTokenExpiry = loginResponse.data?.refreshTokenExpiry;

                    storeTokens(token, refreshToken, refreshTokenExpiry);

                    const role =
                        (loginResponse as any)?.data?.user?.role ||
                        (loginResponse as any)?.user?.role ||
                        'USER';

                    storeUserRole(role);

                    redirectAfterSignup();
                    return;
                }

                token =
                    (loginResponse as any).token ||
                    (loginResponse as any).data?.token;

                if (token) {
                    const refreshToken =
                        (loginResponse as any).refreshToken ||
                        loginResponse.data?.refreshToken;

                    const refreshTokenExpiry =
                        (loginResponse as any).refreshTokenExpiry ||
                        loginResponse.data?.refreshTokenExpiry;

                    storeTokens(token, refreshToken, refreshTokenExpiry);

                    const role =
                        (loginResponse as any)?.data?.user?.role ||
                        (loginResponse as any)?.user?.role ||
                        'USER';

                    storeUserRole(role);

                    redirectAfterSignup();
                    return;
                }

                throw new Error('No token received from automatic login');
            } catch (loginError: any) {
                const errorMessage =
                    loginError.response?.data?.message ||
                    loginError.message ||
                    'Account created successfully! Please log in to continue.';

                setError(errorMessage);
                setIsRedirecting(false);

                setTimeout(() => {
                    router.push('./signin');
                }, 3000);
            }
        },

        onError: (err: any) => {
            console.error('Registration error:', err);

            const message =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                t('signupFailed');

            setError(message);

            const isDuplicateAccount =
                err?.response?.status === 409 ||
                (err?.response?.status === 400 &&
                    /(account already exists|already registered|already in use)/i.test(message));

            if (isDuplicateAccount) {
                if (typeof window !== 'undefined') {
                    sessionStorage.setItem('signupEmail', email.trim());
                    sessionStorage.setItem('userEmail', email.trim());
                    localStorage.setItem('signupEmail', email.trim());
                    localStorage.setItem('userEmail', email.trim());

                    if (isGuestUser) {
                        sessionStorage.setItem('names', names.trim());
                        localStorage.setItem('names', names.trim());
                    }
                }

                setTimeout(() => {
                    router.push('./signin');
                }, 1500);
            }
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!selectedProfileType) {
            setError('Please select a profile type.');
            return;
        }

        if (!email.trim() || !password) {
            setError(t('fillAllFields'));
            return;
        }

        if (isGuestUser && !names.trim()) {
            setError('Please enter your name.');
            return;
        }

        signupMutation.mutate();
    };

    const handleProfileTypeSelect = (type: UserType) => {
        setSelectedProfileType(type);

        if (typeof window !== 'undefined') {
            sessionStorage.setItem('selectedProfileType', type);
            localStorage.setItem('selectedProfileType', type);

            const token = localStorage.getItem('authToken');

            if (token) {
                redirectAfterSignup(type);
                return;
            }
        }

        setShowProfileTypeModal(false);
        setError('');
    };

    const handleChangeProfileType = () => {
        setSelectedProfileType(null);

        if (typeof window !== 'undefined') {
            sessionStorage.removeItem('selectedProfileType');
            localStorage.removeItem('selectedProfileType');
        }

        setError('');
        setShowProfileTypeModal(true);
    };

    const profileTypeLabel = selectedProfileType
        ? PROFILE_TYPE_LABELS[selectedProfileType] ?? ''
        : '';

    const profileTypeHint = selectedProfileType
        ? PROFILE_TYPE_HINTS[selectedProfileType] ?? ''
        : '';

    if (showProfileTypeModal) {
        return (
            <div className="min-h-screen flex flex-col">
                <ProfileTypeSelectionModal
                    onSelect={handleProfileTypeSelect}
                    isLoading={false}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col relative">
            {(signupMutation.isPending ||
                googleSignupMutation.isPending ||
                isRedirecting) && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-white animate-in fade-in duration-300">
                        <Loading />
                    </div>
                )}

            <div className="flex flex-col md:flex-row flex-1">
                <div className="hidden md:flex md:w-3/5 relative items-center justify-center">
                    <div className="w-full h-full overflow-hidden flex items-center justify-center bg-red-50">
                        <AuthArtworkImage className="w-full h-full object-cover" />
                    </div>
                </div>

                <div className="w-full md:w-2/5 flex items-center justify-center px-4 py-6 sm:py-8 md:py-0 lg:px-8 bg-white">
                    <div className="w-full max-w-md space-y-8 px-4">
                        <div>
                            <Link
                                href={buildPath('/')}
                                className="text-center font-bold text-primary shrink-0 tracking-tight hover:opacity-80 transition-opacity"
                            >
                                <Logo width={100} height={100} />
                            </Link>

                            <h2 className="text-3xl md:text-4xl tracking-wider font-semibold mb-2 uppercase">
                                {t('createAccount')}
                            </h2>

                            <p className="text-secondary text-xs sm:text-sm">
                                {isGuestUser
                                    ? 'Create your guest account to explore livestreams, follow creators, and manage your events.'
                                    : 'Create your Murika account, then complete your profile for your chosen type.'}
                            </p>

                            <div className="mt-6">
                                <div className="mt-2 flex items-center gap-3 rounded-2xl border border-[0.5px] border-border bg-background-card p-3.5 shadow-[0_6px_16px_-14px_rgba(16,24,40,0.35)] transition-shadow hover:shadow-[0_10px_22px_-16px_rgba(16,24,40,0.35)]">
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                                        <UserRound className="h-5 w-5" />
                                    </span>

                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-text">
                                            {profileTypeLabel}
                                        </p>
                                        <p className="truncate text-xs text-secondary">
                                            {profileTypeHint}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleChangeProfileType}
                                        aria-label="Change profile type"
                                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary/10 px-3.5 py-2 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white! focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                                    >
                                        <Pencil className="h-3.5 w-3.5" />
                                        Change
                                    </button>
                                </div>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                            {isGuestUser && (
                                <input
                                    value={names}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Name"
                                    className="w-full px-4 py-3 border border-primary rounded-full focus:ring-2 focus:ring-[#F71749] outline-none transition-all"
                                />
                            )}

                            <input
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder={t('emailPlaceholder')}
                                type="email"
                                className="w-full px-4 py-3 border border-primary rounded-full focus:ring-2 focus:ring-[#F71749] outline-none transition-all"
                            />

                            <div className="relative">
                                <input
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder={t('passwordPlaceholder')}
                                    type={showPassword ? 'text' : 'password'}
                                    className="w-full px-4 py-3 border border-primary rounded-full pr-10 focus:ring-2 focus:ring-[#F71749] outline-none transition-all"
                                />

                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute inset-y-0 right-4 flex items-center text-gray-500 focus:outline-none"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? (
                                        <EyeOff className="w-5 h-5" />
                                    ) : (
                                        <Eye className="w-5 h-5" />
                                    )}
                                </button>
                            </div>

                            {error && <div className="text-red-600">{error}</div>}

                            <button
                                type="submit"
                                className="w-full bg-primary hover:bg-murika-primary/90 cursor-pointer text-white font-semibold py-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={signupMutation.isPending || googleSignupMutation.isPending}
                            >
                                {signupMutation.isPending ? t('registering') : t('createAccount')}
                            </button>
                        </form>

                        <div className="space-y-4">
                            <div className="relative flex items-center">
                                <div className="flex-grow border-t border-gray-200" />
                                <span className="flex-shrink-0 mx-4 text-gray-400 text-sm">
                                    Or sign up with Google
                                </span>
                                <div className="flex-grow border-t border-gray-200" />
                            </div>

                            <button
                                type="button"
                                onClick={handleGoogleSignup}
                                disabled={googleSignupMutation.isPending}
                                className="w-full flex items-center justify-center gap-3 py-3 px-4 border border-primary rounded-full hover:bg-gray-50 transition-colors bg-white text-gray-700 font-medium disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {googleSignupMutation.isPending ? (
                                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                ) : (
                                    <svg
                                        width="20"
                                        height="20"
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

                                {googleSignupMutation.isPending
                                    ? t('signing')
                                    : 'Sign up with Google'}
                            </button>
                        </div>

                        <div className="text-center">
                            <Link href="./signin" className="text-primary hover:text-primary/80">
                                <span className="text-secondary">
                                    {t('alreadyHaveAccount')}{' '}
                                </span>
                                {t('login')}
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
