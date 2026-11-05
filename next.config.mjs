
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

/** @type {import('next').NextConfig} */
const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains; preload',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'Permissions-Policy',
    value:
      'camera=(self), microphone=(self), display-capture=(self), autoplay=(self), geolocation=(), payment=(), usb=(), interest-cohort=()',
  },
];

const nextConfig = {
  // Generate a standalone Next.js server for Docker production.
  output: 'standalone',

  // Disable the X-Powered-By response header.
  poweredByHeader: false,

  // Image configuration
  images: {
    unoptimized: true,

    remotePatterns: [
      // Development image server
      {
        protocol: 'https',
        hostname: 'files-api.develop.murika.rw',
        pathname: '/**',
      },

      // Staging image server
      {
        protocol: 'https',
        hostname: 'files-api.staging.murika.rw',
        pathname: '/**',
      },

      // Production file server
      {
        protocol: 'https',
        hostname: 'files.murika.rw',
        pathname: '/**',
      },

      // Production NestJS API
      {
        protocol: 'https',
        hostname: 'api.murika.rw',
        pathname: '/**',
      },

      // Freepik images
      {
        protocol: 'https',
        hostname: 'img.freepik.com',
        pathname: '/**',
      },
    ],
  },

  // HTTP security headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

// Enable next-intl with the existing request configuration.
export default withNextIntl(nextConfig);
