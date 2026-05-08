'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { verifyCode, storeTokens, storeProfileData, clearAllAuthData, storeUserRole, getUserRole, getProfileData } from '@/services/auth'
import { getCurrentUserProfile, getProfileCompleteness } from '@/services/profile'
import { isTokenExpired } from '@/utils/tokenUtils'
import Link from 'next/link'
import { useTranslations, useLocale } from 'next-intl'
import AuthHeader from '@/components/AuthHeader'
import AuthArtworkImage from '@/components/auth/AuthArtworkImage'

export default function VerifyPage() {
    const router = useRouter()
    const locale = useLocale()
    const [code, setCode] = useState<string[]>(['', '', '', '', '', ''])
    const inputsRef = useRef<Array<HTMLInputElement | null>>([])
    const [error, setError] = useState('')
    const [email, setEmail] = useState<string>('')
    const hasAutoSubmittedRef = useRef(false)
    const codeOnErrorRef = useRef<string>('')
    const [isMounted, setIsMounted] = useState(false)
    const t = useTranslations('auth')

    useEffect(() => {
        setIsMounted(true)
    }, [])

    const resolveProfilePath = (userType?: string | null) => {
        if (userType === 'CREATIVE_HUB') {
            return `/${locale}/profile/creative-hub`
        }
        return `/${locale}/profile`
    }

    const getUserTypeHint = (loginData?: any) => {
        const loginUserType =
            loginData?.data?.user?.user_type ||
            loginData?.user?.user_type ||
            loginData?.data?.user?.userType ||
            loginData?.user?.userType
        const cachedProfile = getProfileData()
        const cachedUserType = cachedProfile?.user_type || cachedProfile?.userType
        return loginUserType || cachedUserType || null
    }

    const setProfileSkeletonFlag = (nextPath: string) => {
        if (typeof window === 'undefined') return
        if (nextPath.includes('/profile')) {
            sessionStorage.setItem('showProfileSkeleton', 'true')
        }
    }

    const fastRedirect = (userTypeHint?: string | null) => {
        const role = getUserRole()
        if (role === 'ADMIN') {
            router.replace(`/${locale}/admin/dashboard`)
            return
        }

        const cachedProfile = getProfileData()
        const cachedScore = Number(
            cachedProfile?.profile_completeness_score ??
            cachedProfile?.score ??
            cachedProfile?.completionScore
        )

        if (!Number.isNaN(cachedScore) && cachedScore === 100) {
            const userType = cachedProfile?.user_type || userTypeHint
            const nextPath = resolveProfilePath(userType)
            setProfileSkeletonFlag(nextPath)
            router.replace(nextPath)
            return
        }

        // If score is not 100, go to complete-profile
        router.replace(`/${locale}/complete-profile`)
    }

    const refreshProfileInBackground = async (userTypeHint?: string | null) => {
        try {
            const profileResponse = await getCurrentUserProfile()
            const profile = profileResponse.data

            storeProfileData(profile)

            if (!profile || !profile.id) {
                router.replace(`/${locale}/complete-profile`)
                return
            }

            const completenessResponse = await getProfileCompleteness(profile.id)
            const score = completenessResponse.data?.score ?? 0

            if (score === 100) {
                const profilePath = resolveProfilePath(profile.user_type || userTypeHint)
                router.replace(profilePath)
            } else {
                router.replace(`/${locale}/complete-profile`)
            }
        } catch (refreshError: any) {
            console.error('Background profile refresh failed:', refreshError)
        }
    }

    useEffect(() => {
        if (!isMounted) return
        const checkAndRedirect = async () => {
            const token = localStorage.getItem('authToken');
            if (token) {
                if (isTokenExpired(token)) {
                    console.warn('Token expired, clearing auth data');
                    clearAllAuthData();
                    return;
                }
                const userTypeHint = getUserTypeHint()
                fastRedirect(userTypeHint)
                void refreshProfileInBackground(userTypeHint)
            }
        };
        checkAndRedirect();
    }, [isMounted]);

    const redirectAfterLogin = (loginData?: any) => {
        const userTypeHint = getUserTypeHint(loginData)
        fastRedirect(userTypeHint)
        void refreshProfileInBackground(userTypeHint)
    };

    useEffect(() => {
        if (!isMounted) return
        if (typeof window !== 'undefined') {
            const sessionId = localStorage.getItem('sessionId');
            const pendingEmail = localStorage.getItem('pendingEmail');

            if (sessionId) {
                setEmail(sessionId);
            } else {
                router.push('./signin');
                return;
            }
        }
    }, [router, email])

    const verifyMutation = useMutation({
        mutationFn: async () => {
            const pin = code.join('')
            return await verifyCode({ sessionId: email, otp: pin })
        },
        onSuccess: async (data) => {
            if (data?.data?.token) {
                storeTokens(data?.data?.token, data?.data?.refreshToken, data?.data?.refreshTokenExpiry);
                const role =
                    (data as any)?.data?.user?.role ||
                    (data as any)?.user?.role;
                if (role) {
                    storeUserRole(role);
                }
                if (typeof window !== 'undefined') {
                    const pendingEmail = localStorage.getItem('pendingEmail');
                    if (pendingEmail) {
                        localStorage.setItem('userEmail', pendingEmail);
                        console.log('✅ Email saved to localStorage after verification:', pendingEmail);
                    }
                    localStorage.removeItem('pendingEmail')
                    localStorage.removeItem('sessionId')
                }
                redirectAfterLogin(data);
            }
        },
        onError: (err: any) => {
            setError(err?.response?.data?.message || t('verifyFailed'));
            codeOnErrorRef.current = code.join('');
            hasAutoSubmittedRef.current = false;
        }
    })

    const handleChange = (index: number, value: string) => {
        if (!/^[0-9]*$/.test(value)) return
        const next = [...code]
        next[index] = value.slice(-1)
        setCode(next)
        if (value && index < 5) {
            inputsRef.current[index + 1]?.focus()
        }
    }

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault()
        const pastedData = e.clipboardData.getData('text')
        const digits = pastedData.replace(/\D/g, '').slice(0, 6)

        if (digits.length > 0) {
            const newCode = [...code]
            for (let i = 0; i < 6; i++) {
                newCode[i] = digits[i] || ''
            }
            setCode(newCode)

            const lastFilledIndex = Math.min(digits.length - 1, 5)
            if (lastFilledIndex < 5) {
                inputsRef.current[lastFilledIndex + 1]?.focus()
            } else {
                inputsRef.current[5]?.focus()
            }
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
        if (e.key === 'Backspace' && !code[idx] && idx > 0) {
            inputsRef.current[idx - 1]?.focus()
        }
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        const pin = code.join('')
        if (pin.length !== 6) {
            setError(t('enterPinError'))
            return
        }
        hasAutoSubmittedRef.current = true
        codeOnErrorRef.current = ''
        verifyMutation.mutate()
    }

    useEffect(() => {
        const pin = code.join('')
        const isComplete = pin.length === 6
        const codeChangedSinceError = codeOnErrorRef.current === '' || pin !== codeOnErrorRef.current
        const canSubmit = !hasAutoSubmittedRef.current && !verifyMutation.isPending && codeChangedSinceError

        if (isComplete && canSubmit) {
            const timer = setTimeout(() => {
                const currentPin = code.join('')
                const stillChangedSinceError = codeOnErrorRef.current === '' || currentPin !== codeOnErrorRef.current
                if (currentPin.length === 6 && !hasAutoSubmittedRef.current && !verifyMutation.isPending && stillChangedSinceError) {
                    hasAutoSubmittedRef.current = true
                    codeOnErrorRef.current = ''
                    verifyMutation.mutate()
                }
            }, 150)
            return () => clearTimeout(timer)
        }
    }, [code, verifyMutation.isPending])

    useEffect(() => {
        const pin = code.join('')
        if (pin.length < 6) {
            hasAutoSubmittedRef.current = false
            codeOnErrorRef.current = ''
        } else {
            if (codeOnErrorRef.current && pin !== codeOnErrorRef.current) {
                codeOnErrorRef.current = ''
            }
        }
    }, [code])


    return (
        <div className="min-h-screen flex flex-col">
            <div className="flex flex-1">
                <div className="hidden md:flex md:w-[60%] relative items-center justify-center">
                    <div className="w-full h-screen overflow-hidden flex items-center justify-center bg-red-50">
                        <AuthArtworkImage className="w-full h-screen max-h-screen object-cover" />
                    </div>
                </div>

                <div className="w-full md:w-[40%] flex items-center justify-center py-8 lg:px-16">
                    <div className="w-full max-w-md space-y-8 px-4">
                        <div className="text-center">
                            <p className="text-lg uppercase font-bold mb-2">{t('enterPin')}</p>
                        </div>

                        {error && <div className="text-red-600 text-center">{error}</div>}

                        <form onSubmit={handleSubmit} className="space-y-6">
                            <div className="flex gap-3 justify-center">
                                {code.map((c, i) => (
                                    <input
                                        key={i}
                                        ref={(el) => { inputsRef.current[i] = el }}
                                        value={c}
                                        onChange={(e) => handleChange(i, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(e, i)}
                                        onPaste={i === 0 ? handlePaste : undefined}
                                        maxLength={1}
                                        inputMode="numeric"
                                        autoComplete="one-time-code"
                                        className="w-12 h-12 border rounded-md text-center text-xl focus:outline-none focus:ring-2 focus:ring-brand-dark-purple focus:border-transparent"
                                    />
                                ))}
                            </div>

                            <button type="submit" className="w-full bg-primary hover:bg-primary/90 cursor-pointer text-white font-semibold py-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed" disabled={verifyMutation.isPending}>
                                {verifyMutation.isPending ? t('verifying') : t('verify')}
                            </button>
                        </form>

                        <div className="text-center">
                            <Link href="./signin" className="text-primary">{t('loginWithPassword')}</Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
