import '../disable-logging-production'
import "./globals.css"
import type { Metadata } from 'next'
import localFont from 'next/font/local'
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

const vortania = localFont({
  src: [
    {
      path: "../../public/fonts/vortania/VORTANIA-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/vortania/VORTANIA-Regular.woff",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-heading",
  display: "swap",
})

const glancyr = localFont({
  src: [
    { path: "../../public/fonts/glancyr/Glancyr-Thin.woff2", weight: "100", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-ThinItalic.woff2", weight: "100", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-ExtraLight.woff2", weight: "200", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-ExtraLightItalic.woff2", weight: "200", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-Light.woff2", weight: "300", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-LightItalic.woff2", weight: "300", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-Italic.woff2", weight: "400", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-MediumItalic.woff2", weight: "500", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-SemiBold.woff2", weight: "600", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-SemiBoldItalic.woff2", weight: "600", style: "italic" },
    { path: "../../public/fonts/glancyr/Glancyr-Bold.woff2", weight: "700", style: "normal" },
    { path: "../../public/fonts/glancyr/Glancyr-BoldItalic.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-body",
  display: "swap",
})

const blocklyn = localFont({
  src: [
    {
      path: "../../public/fonts/blocklyn/Blocklyn-Condensed.woff",
      weight: "100 900",
      style: "normal",
    },
    {
      path: "../../public/fonts/blocklyn/Blocklyn-Condensed.woff2",
      weight: "100 900",
      style: "normal",
    },
  ],
  variable: "--font-blocklyn",
  display: "swap",
})

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID

  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
      className={`${vortania.variable} ${glancyr.variable} ${blocklyn.variable}`}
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
