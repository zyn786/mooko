import type { MetadataRoute } from "next"
import { appUrl } from "@/config/env"

/**
 * Public marketing pages and restaurant guest pages may be indexed; private areas may not.
 * (Those pages also send `noindex`; this keeps well-behaved crawlers out entirely.)
 */
export default function robots(): MetadataRoute.Robots {
  const production = appUrl.startsWith("https://") && !appUrl.includes("localhost")
  return {
    rules: production
      ? {
          userAgent: "*",
          allow: "/",
          disallow: ["/api/", "/auth/", "/dashboard", "/super-admin", "/onboarding", "/t/", "/offline", "/unavailable"],
        }
      : // Staging and local builds are never indexed.
        { userAgent: "*", disallow: "/" },
    sitemap: production ? `${appUrl}/sitemap.xml` : undefined,
  }
}
