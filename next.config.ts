import type { NextConfig } from "next"

// Baseline security headers. A nonce-based CSP is added in the security phase.
const baseHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
]
// Everything (dashboard, admin, auth, API) refuses to be framed.
const securityHeaders = [...baseHeaders, { key: "X-Frame-Options", value: "DENY" }]
// Public guest pages may be framed by Mooko itself only — the dashboard's live preview.
const guestPageHeaders = [
  ...baseHeaders,
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // One-page site: old marketing URLs land on the matching section of the home page.
  async redirects() {
    return ["features", "how-it-works", "pricing", "about", "contact"].map((section) => ({
      source: `/${section}`,
      destination: `/#${section}`,
      permanent: false,
    }))
  },
  async headers() {
    return [
      // Each path gets exactly one of the two sets (no duplicate X-Frame-Options).
      { source: "/((?!b/|feedback/).*)", headers: securityHeaders },
      { source: "/b/:path*", headers: guestPageHeaders },
      { source: "/feedback/:path*", headers: guestPageHeaders },
      {
        // Browsers must always re-check the service worker so updates roll out.
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ]
  },
}

export default nextConfig
