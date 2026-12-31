import type { NextConfig } from "next"
import { isV2Enabled } from "./src/config/flag-rules"

const isDev = process.env.NODE_ENV !== "production"
const supabaseOrigin = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin : ""
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ? "https://challenges.cloudflare.com" : ""

/**
 * Content-Security-Policy (allow-list; see SECURITY_MODEL §10e).
 * Nonce-based CSP would force dynamic rendering of every page (no cached guest pages), so
 * scripts are limited to our own origin + inline (Next's hydration data). The strong parts:
 * no eval in production, and the browser may only talk to us, Supabase and Cloudinary —
 * so even injected code can't exfiltrate anywhere else.
 */
function csp(frameAncestors: "'none'" | "'self'") {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(isDev ? ["'unsafe-eval'"] : []), turnstile].filter(Boolean),
    "style-src": ["'self'", "'unsafe-inline'"],
    // Supabase: signed URLs for private images (guest feedback photos in the dashboard).
    "img-src": ["'self'", "data:", "blob:", "https://res.cloudinary.com", supabaseOrigin].filter(Boolean),
    "font-src": ["'self'"],
    // res.cloudinary.com: the service worker fetches guest photos to cache them, and a worker's
    // fetch() is checked against connect-src (img-src alone left every photo broken after install).
    "connect-src": ["'self'", supabaseOrigin, "https://api.cloudinary.com", "https://res.cloudinary.com", ...(isDev ? ["ws:"] : [])].filter(
      Boolean,
    ),
    "frame-src": ["'self'", turnstile].filter(Boolean),
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": [frameAncestors],
  }
  const policy = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`)
  // Only on real HTTPS deployments (a local prod build on http://localhost must keep working).
  if (process.env.NEXT_PUBLIC_APP_URL?.startsWith("https://")) policy.push("upgrade-insecure-requests")
  return policy.join("; ")
}

const permissions = (camera: string) =>
  `camera=${camera}, microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`

const baseHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: permissions("()") },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
]
// Everything (dashboard, admin, auth, API) refuses to be framed.
const securityHeaders = [
  ...baseHeaders,
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: csp("'none'") },
]
// V2 loyalty (M5): the counter and the dashboard scan guests' card QR codes with the camera.
// All of /dashboard, because a client-side navigation keeps the first document's policy.
// Same rule as the app (trimmed value, dependencies on), so the camera is allowed only when the
// loyalty pages that need it are actually served.
const cameraPaths = isV2Enabled("LOYALTY") ? ["/staff", "/staff/:path*", "/dashboard", "/dashboard/:path*"] : []

// Public guest pages may be framed by Mooko itself only — the dashboard's live preview.
const guestPageHeaders = [
  ...baseHeaders,
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: csp("'self'") },
]

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // Only local files go through next/image (guest photos are Cloudinary <img> with their own
  // srcset). AVIF first, and only the widths our layouts use (perf 2026-12-11).
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 640, 768, 1080, 1440],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // One-page site: old marketing URLs land on the matching section of the home page.
  // (/pricing is a real page since 2026-12-04.)
  async redirects() {
    // 308 (permanent): old links, bookmarks and search results move here for good.
    return [
      { source: "/about", destination: "/#founder", permanent: true },
      ...["features", "how-it-works", "contact", "updates"].map((section) => ({
        source: `/${section}`,
        destination: `/#${section}`,
        permanent: true,
      })),
      // Mini-game removed from V1 (2026-12-04); shared links land on the guest page.
      { source: "/b/:slug/play", destination: "/b/:slug", permanent: true },
      // UX audit Step 8 (2026-12-18): Settings collapsed to 4 entries; these pages moved.
      { source: "/dashboard/branches", destination: "/dashboard/profile?tab=locations", permanent: true },
      { source: "/dashboard/settings/notifications", destination: "/dashboard/profile?tab=hours", permanent: true },
      { source: "/dashboard/settings/security", destination: "/dashboard/settings/account", permanent: true },
      { source: "/dashboard/settings/privacy", destination: "/dashboard/settings/account", permanent: true },
      // Step 12: Devices merged into Team & devices.
      { source: "/dashboard/settings/devices", destination: "/dashboard/staff#devices", permanent: true },
      // Sign-in is email-code only: the old "no password to forget" page was unreachable (UX audit).
      { source: "/forgot-password", destination: "/login", permanent: true },
      // Next also serves the home page at /index: never a duplicate, always 301 to the root.
      { source: "/index", destination: "/", statusCode: 301 },
    ]
  },
  async headers() {
    return [
      // Each path gets exactly one of the two sets (no duplicate X-Frame-Options).
      { source: "/((?!b/|feedback/).*)", headers: securityHeaders },
      { source: "/b/:path*", headers: guestPageHeaders },
      { source: "/feedback/:path*", headers: guestPageHeaders },
      // Later rules win for the same header key: this only widens the camera on the paths above.
      ...cameraPaths.map((source) => ({ source, headers: [{ key: "Permissions-Policy", value: permissions("(self)") }] })),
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
