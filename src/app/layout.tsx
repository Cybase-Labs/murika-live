import '../disable-logging-production'
import "./globals.css"
import type { Metadata } from 'next'
import { GoogleAnalytics } from '@next/third-parties/google'

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://murika.live'
  ),
  title: 'Murika Plus',
  description: 'Murika Plus by Cybase Labs',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Murika' },
  icons: { icon: '/icons/murika-192.png', apple: '/icons/murika-192.png' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <head>
        {/* Apply the stored/system theme before first paint to prevent a flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k='murika-theme';var s=localStorage.getItem(k);var dark=s==='dark'||(s!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',dark);r.style.colorScheme=dark?'dark':'light';}catch(e){}})();`,
          }}
        />

        {process.env.NODE_ENV === 'production' && (
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(){var n=function(){};console.log=n;console.info=n;console.warn=n;console.debug=n;console.error=n;})();`,
            }}
          />
        )}

        {/* Google Sign-In (keep this) */}
        <script src="https://accounts.google.com/gsi/client" async defer></script>
      </head>

      <body suppressHydrationWarning>
        {children}

        {/* Google Analytics (GA4) */}
        {process.env.NODE_ENV === "production" && gaId && (
          <GoogleAnalytics gaId={gaId} />
        )}
      </body>
    </html>
  )
}
