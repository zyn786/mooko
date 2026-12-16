import type { MetadataRoute } from "next"
import { headers } from "next/headers"
import { SITE_URL } from "@/config/site"

/**
 * The only robots.txt (no public/robots.txt). Public marketing pages and restaurant guest pages
 * may be indexed; private areas may not (those pages also send `noindex`).
 *
 * Indexing is decided by the host the request arrived on, not by NEXT_PUBLIC_APP_URL: the
 * canonical host gets the real rules, every other host (*.vercel.app staging/previews,
 * localhost) gets "Disallow: /". A misconfigured env var can't hide production again.
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const h = await headers()
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim().toLowerCase()
  const canonical = host === new URL(SITE_URL).host

  if (!canonical) return { rules: { userAgent: "*", disallow: "/" } }

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/auth/",
        "/dashboard",
        "/super-admin",
        "/onboarding",
        "/login",
        "/forgot-password",
        "/feedback/",
        "/t/",
        "/t-not-found",
        "/offline",
        "/unavailable",
        "/u/",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
