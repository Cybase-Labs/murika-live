import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { locales, defaultLocale } from './src/i18n/config'

const PUBLIC_PATHS = ['/', '/favicon.ico', '/robots.txt']

const nextIntlMiddleware = createMiddleware({
  locales,
  defaultLocale, 
  localePrefix: 'always',
})

// ── CSP ──────────────────────────────────────────────────────────────────────

function buildCSP(isDev: boolean): string {
  const scriptSrc = [
    "'self'",
    "'unsafe-inline'",
    "https://www.googletagmanager.com",
    "https://www.google-analytics.com",
    "https://www.youtube.com",
    "https://www.gstatic.com",
    "https://accounts.google.com",
    isDev ? "'unsafe-eval'" : "", // Next.js dev server needs eval for source maps
  ]
    .filter(Boolean)
    .join(" ")

  const connectSrc = [
    "'self'",
    "https://www.google-analytics.com",
    "https://analytics.google.com",
    "https://stats.g.doubleclick.net",
    "https://www.youtube.com",
    "https://www.youtube-nocookie.com",
    "https://accounts.google.com",
    "https://oauth2.googleapis.com",
    "https://www.googleapis.com",
    "https://files-api.develop.murika.rw",
    "https://files-api.staging.murika.rw",
    "https://files.murika.rw",
    "https:",
    isDev ? "ws: wss:" : "", // HMR websocket in dev
  ]
    .filter(Boolean)
    .join(" ")

  const directives = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' data: blob: https://i.ytimg.com https://lh3.googleusercontent.com https://files-api.develop.murika.rw https://files-api.staging.murika.rw https://files.murika.rw https:",
    "font-src 'self' data: https:",
    `connect-src ${connectSrc}`,
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://accounts.google.com https://files-api.develop.murika.rw https://files-api.staging.murika.rw https://files.murika.rw https:",
    "media-src 'self' https:",
    "worker-src 'self' blob:",
    "upgrade-insecure-requests",
  ]

  return directives.join("; ")
}

function applyCSP(response: NextResponse): NextResponse {
  const isDev = process.env.NODE_ENV !== 'production'
  response.headers.set("Content-Security-Policy", buildCSP(isDev))
  return response
}

// ── Middleware ────────────────────────────────────────────────────────────────

export async function middleware(req: NextRequest) {
  const { nextUrl } = req
  const pathname = nextUrl.pathname

  // Pass through Next.js internals, API routes and static assets
  // (these are already excluded by the matcher below, but kept as a safety net)
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/static') ||
    pathname.startsWith('/fonts') ||
    pathname.startsWith('/images') ||
    pathname.includes('.')
  ) {
    // return applyCSP(NextResponse.next())
    return NextResponse.next()
  }

  // Root path
  if (pathname === '/') {
    // return applyCSP(NextResponse.next())
    return NextResponse.next()
  }

  // Explicitly public paths
  if (PUBLIC_PATHS.includes(pathname)) {
    // return applyCSP(NextResponse.next())
    return NextResponse.next()
  }

  // Locale-prefixed paths → let next-intl handle routing, then apply CSP
  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) {
    const response = nextIntlMiddleware(req)
    // return applyCSP(response)
    return response
  }

  // Everything else — client-side auth gate handles protection
  // return applyCSP(NextResponse.next())
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
}