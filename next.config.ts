import type { NextConfig } from 'next'

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : ''} https://va.vercel-scripts.com https://vercel.live`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://tile.openstreetmap.org",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://vercel.live",
  "frame-src https://checkout.stripe.com https://vercel.live",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://checkout.stripe.com",
].join('; ')

const config: NextConfig = {
  poweredByHeader: false,
  // Les adresses françaises sont réécrites sans préfixe : la prédiction de routes du navigateur les prendrait pour des langues et bouclerait.
  experimental: { optimisticRouting: false },
  serverExternalPackages: ['exceljs'],
  images: { formats: ['image/avif', 'image/webp'], qualities: [72, 80], localPatterns: [{ pathname: '/photos/**' }, { pathname: '/api/media/**' }] },
  async rewrites() { return { beforeFiles: ['/favicon.ico', '/favicon.png'].map(source => ({ source, destination: '/icons/site-192.png' })), afterFiles: [], fallback: [] } },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
        ],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ]
  },
}
export default config
