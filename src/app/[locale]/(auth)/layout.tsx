import type { Metadata } from "next";
import "../../globals.css";
import { NextIntlClientProvider } from 'next-intl'
import { notFound } from 'next/navigation'
import { locales } from '@/i18n/config'
import { setRequestLocale } from 'next-intl/server'
import { Toaster } from 'react-hot-toast'
import { Providers } from "@/app/providers";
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
        <div className="shell-light min-h-screen bg-white">{children}</div>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#fff',
              color: '#363636',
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