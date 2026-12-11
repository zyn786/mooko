import type { MetadataRoute } from "next"
import { SITE_URL } from "@/config/site"

/**
 * Public pages only, on the canonical host. Restaurant pages are left out on purpose: they are
 * found through their own QR codes, links and Google Business profiles, and listing them here
 * would publish the full customer list. /b/mooko is Mooko's own link page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/register`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${SITE_URL}/b/mooko`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/install`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ]
}
