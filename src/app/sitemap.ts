import type { MetadataRoute } from "next"
import { appUrl } from "@/config/env"

/**
 * Marketing pages only. Restaurant pages are found through their own QR codes, links and
 * Google Business profiles; listing them here would publish the full customer list.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${appUrl}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${appUrl}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${appUrl}/register`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${appUrl}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${appUrl}/terms`, changeFrequency: "yearly", priority: 0.2 },
  ]
}
