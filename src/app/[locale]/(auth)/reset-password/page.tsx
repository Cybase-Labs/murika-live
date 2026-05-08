"use client"

import React, { useEffect, useRef, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { confirmPasswordReset } from '@/services/auth'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import AuthHeader from '@/components/AuthHeader'
import { Eye, EyeOff } from 'lucide-react'
import AuthArtworkImage from '@/components/auth/AuthArtworkImage'
import { useLocale } from 'next-intl'
import { useCallback } from 'react'
function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [code, setCode] = useState<string[]>(['', '', '', '', '', ''])
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [error, setError] = useState('')
  const [email, setEmail] = useState<string>('')
  const [token, setToken] = useState<string>('')
  const [hasTokenInUrl, setHasTokenInUrl] = useState(false)
  const t = useTranslations('auth')
  const tc = useTranslations('common')
  const locale = useLocale();
  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );
  useEffect(() => {
    // Check for token in query params
    const urlToken = searchParams.get('token')

    if (urlToken) {
      setToken(urlToken)
      setHasTokenInUrl(true)
    }

    if (typeof window !== 'undefined') {
      const resetEmail = localStorage.getItem('resetEmail')
      if (resetEmail) setEmail(resetEmail)
    }
  }, [searchParams])

  const resetMutation = useMutation({
    mutationFn: async () => {
      const otp = hasTokenInUrl ? '' : code.join('')
      const resetData: any = {
        otp,
        newPassword
      }

      // Only include token if we have one
      if (token) {
        resetData.token = token
      }

      return await confirmPasswordReset(resetData)
    },
    onSuccess: () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('resetEmail')
      }
      router.push('./signin')
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message || t('resetFailed'))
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
    if (e.key === 'Backspace' && !code[idx] && idx > 0) {
      inputsRef.current[idx - 1]?.focus()
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!hasTokenInUrl) {
      const otp = code.join('')
      if (otp.length !== 6) {
        setError(t('enterPinError'))
        return
      }
    }
    if (!newPassword) {
      setError(t('fillAllFields'))
      return
    }
    if (newPassword !== confirmPassword) {
      setError(t('passwordsDoNotMatch'))
      return
    }
    resetMutation.mutate()
  }
  return (
    <div className="min-h-screen flex flex-col">

      <div className="flex flex-1">
        {/* Left side - Image */}
        <div className="hidden md:flex md:w-[60%] relative items-center justify-center">
          <div className="w-full h-screen overflow-hidden flex items-center justify-center bg-red-50">
            <AuthArtworkImage className="w-full h-screen max-h-screen object-cover" />
          </div>
        </div>

        {/* Right */}
        <div className="w-full md:w-[40%] flex items-center justify-center py-8 lg:px-16">
          <div className="w-full max-w-md space-y-8 px-4">
            <div className="text-center">
              <div className="text-center flex flex-col items-center justify-center">
                <Link
                  href={buildPath("/")}
                  className="text-center font-bold text-primary shrink-0 tracking-tight hover:opacity-80 transition-opacity"
                >
                  {/* &lt;{brandName}&gt; */}
                  <Logo width={100} height={100} />
                </Link>
                <h2 className="text-3xl md:text-4xl tracking-wider font-semibold mb-2 uppercase">
                  {t('resetPassword')}
                </h2>
                <p className="text-secondary text-sm">
                  {t('enterCodeAndNewPassword')}
                </p>
              </div>
            </div>

            {error && <div className="text-red-600 text-center">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6">
              {!hasTokenInUrl && (
                <div className="flex gap-3 justify-center">
                  {code.map((c, i) => (
                    <input
                      key={i}
                      ref={(el) => { inputsRef.current[i] = el }}
                      value={c}
                      onChange={(e) => handleChange(i, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(e, i)}
                      className="w-12 h-12 border rounded-md text-center text-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-transparent"
                    />
                  ))}
                </div>
              )}

              <div className="relative">
                <input
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t('newPasswordPlaceholder')}
                  type={showNewPassword ? 'text' : 'password'}
                  className="w-full px-4 py-3 border border-primary focus:outline-none rounded-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(prev => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-500 focus:outline-none"
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                >
                  {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <div className="relative">
                <input
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('confirmPasswordPlaceholder')}
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="w-full px-4 py-3 border border-primary focus:outline-none rounded-full pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(prev => !prev)}
                  className="absolute inset-y-0 right-4 flex items-center text-gray-500 focus:outline-none"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>

              <button type="submit" className="w-full bg-[#d81440] cursor-pointer text-white font-semibold py-3 rounded-full transition-colors hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed" disabled={resetMutation.isPending}>
                {resetMutation.isPending ? t('resetting') : t('resetPassword')}
              </button>
            </form>

            <div className="text-center">
              <Link href="./signin" className="text-primary">{t('backToLogin')}</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import Loading from '@/components/Loading';
import Logo from '@/components/common/logo'

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Loading message="Loading..." fullScreen />}>
      <ResetPasswordContent />
    </Suspense>
  )
}
