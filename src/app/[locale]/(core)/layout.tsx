import type { Metadata } from "next";
import { NextIntlClientProvider } from 'next-intl'
import { notFound } from 'next/navigation'
import { locales } from '@/i18n/config'
import { setRequestLocale } from 'next-intl/server'
import { Providers } from '../../providers'
import { Toaster } from 'react-hot-toast'
import CoreChromeGate from '@/components/common/CoreChromeGate'
import AuthExpiryWatcher from '@/components/auth/AuthExpiryWatcher'

export const metadata: Metadata = {
  title: "Murika",
  description: "Murika by Cybase Labs",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>
}) {
  const { locale } = await params

  if (!locales.includes(locale as any)) notFound()

  setRequestLocale(locale)

  // Load messages directly based on the route param to avoid request-config issues
  const messages = (await import(`../../../messages/${locale}.json`)).default

  return (
    <Providers>
      <NextIntlClientProvider locale={locale} messages={messages}>
        <AuthExpiryWatcher />
        <CoreChromeGate>{children}</CoreChromeGate>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'var(--murika-background-card)',
              color: 'var(--murika-text)',
              border: '1px solid var(--murika-border)',
              boxShadow: '0 18px 48px -24px rgba(16, 24, 40, 0.35)',
            },
            success: {
              duration: 4000,
              iconTheme: {
                primary: '#FC6013',
                secondary: '#fff',
              },
            },
            error: {
              duration: 4000,
              iconTheme: {
                primary: '#ef4444',
                secondary: '#fff',
              },
            },
          }}
        />
      </NextIntlClientProvider>
    </Providers>
  )
}