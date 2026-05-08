'use client'

import React, { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useMutation } from '@tanstack/react-query'
import { requestPasswordReset } from '@/services/auth'
import Link from 'next/link'
import { useLocale, useTranslations } from 'next-intl'
import AuthHeader from '@/components/AuthHeader'
import AuthArtworkImage from '@/components/auth/AuthArtworkImage'
import Logo from '@/components/common/logo'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const t = useTranslations('auth')
  const tc = useTranslations('common')
  const locale = useLocale();
  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );
  const resetMutation = useMutation({
    mutationFn: () => requestPasswordReset(email),
    onSuccess: (data) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('resetEmail', email)
      }
      router.push('./reset-password')
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message || t('resetRequestFailed'))
    }
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email) return setError(t('fillAllFields'))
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
            <div className="text-center mb-8">
              <div className="text-center flex flex-col items-center justify-center">
                <Link
                  href={buildPath("/")}
                  className="text-center font-bold text-primary shrink-0 tracking-tight hover:opacity-80 transition-opacity"
                >
                  {/* &lt;{brandName}&gt; */}
                  <Logo width={100} height={100} />
                </Link>
                <h2 className="text-3xl md:text-4xl tracking-wider font-semibold mb-2 uppercase">
                  {t('forgotPassword').split('?').map((part, index, array) => (
                    <span key={index}>
                      {part}
                      {index < array.length - 1 && (
                        <span className="text-lg align-bottom">?</span>
                      )}
                    </span>
                  ))}
                </h2>
                <p className="text-secondary text-sm">
                  {t('resetPasswordSubtitle')}
                </p>
              </div>
            </div>

            {error && <div className="text-red-600">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6">
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('emailPlaceholder')}
                type="email"
                className="w-full px-4 py-3 border border-primary focus:outline-none rounded-full"
              />

              <button
                type="submit"
                className="w-full bg-[#d81440] cursor-pointer text-white font-semibold py-3 rounded-full transition-colors hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={resetMutation.isPending}
              >
                {resetMutation.isPending ? t('sending') : t('sendResetCode')}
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
