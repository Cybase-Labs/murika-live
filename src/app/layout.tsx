// import '../disable-logging-production'
// import "./globals.css"
// import type { Metadata } from 'next'
// import ClientAuthGate from '../components/ClientAuthGate'
// import { ProtectionProvider } from "@/components/protection-provider"
// import localFont from 'next/font/local';
// import Script from 'next/script'
// import AnalyticsTracker from '@/components/AnalyticsTracker'

// export const metadata: Metadata = {
//   title: 'Murika',
//   description: 'Murika by Cybase Labs',
// }

// const vortania = localFont({
//   src: [
//     {
//       path: "../../public/fonts/vortania/VORTANIA-Regular.woff2",
//       weight: "400",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/vortania/VORTANIA-Regular.woff",
//       weight: "400",
//       style: "normal",
//     },
//   ],
//   variable: "--font-heading",
//   display: "swap",
// });

// const glancyr = localFont({
//   src: [
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Thin.woff2",
//       weight: "100",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-ThinItalic.woff2",
//       weight: "100",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-ExtraLight.woff2",
//       weight: "200",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-ExtraLightItalic.woff2",
//       weight: "200",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Light.woff2",
//       weight: "300",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-LightItalic.woff2",
//       weight: "300",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Regular.woff2",
//       weight: "400",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Italic.woff2",
//       weight: "400",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Medium.woff2",
//       weight: "500",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-MediumItalic.woff2",
//       weight: "500",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-SemiBold.woff2",
//       weight: "600",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-SemiBoldItalic.woff2",
//       weight: "600",
//       style: "italic",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-Bold.woff2",
//       weight: "700",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/glancyr/Glancyr-BoldItalic.woff2",
//       weight: "700",
//       style: "italic",
//     },
//   ],
//   variable: "--font-body",
//   display: "swap",
// });

// const blocklyn = localFont({
//   src: [
//     {
//       path: "../../public/fonts/blocklyn/Blocklyn-Condensed.woff",
//       weight: "100 900",
//       style: "normal",
//     },
//     {
//       path: "../../public/fonts/blocklyn/Blocklyn-Condensed.woff2",
//       weight: "100 900",
//       style: "normal",
//     },
//   ],
//   variable: "--font-blocklyn",
//   display: "swap",
// });

// export default function RootLayout({ children }: { children: React.ReactNode }) {
//   return (
//     <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${vortania.variable} ${glancyr.variable} ${blocklyn.variable}`}>
//       <head>
//         {process.env.NODE_ENV === 'production' && (
//           <script
//             dangerouslySetInnerHTML={{
//               __html: `(function(){var n=function(){};console.log=n;console.info=n;console.warn=n;console.debug=n;console.error=n;})();`,
//             }}
//           />
//         )}
//         <script src="https://accounts.google.com/gsi/client" async defer></script>
//         {/* <Script
//           src="https://www.googletagmanager.com/gtag/js?id=G-1QY1HF3N6L"
//           strategy="afterInteractive"
//         />

//         <Script id="google-analytics" strategy="afterInteractive">
//           {`
//             window.dataLayer = window.dataLayer || [];
//             function gtag(){dataLayer.push(arguments);}
//             gtag('js', new Date());
//             gtag('config', 'G-1QY1HF3N6L');
//           `}
//         </Script> */}
//       </head>
//       <body suppressHydrationWarning>
//       <AnalyticsTracker />
//         {/* <ProtectionProvider> */}
//         {/* <ClientAuthGate /> */}
//         {children}
//         {/* </ProtectionProvider> */}
//       </body>
//     </html>
//   )
// }
import '../disable-logging-production'
import "./globals.css"
import type { Metadata } from 'next'
import localFont from 'next/font/local'
import { GoogleAnalytics } from '@next/third-parties/google'

export const metadata: Metadata = {
  title: 'Murika',
  description: 'Murika by Cybase Labs',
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