import type { MetadataRoute } from "next"
import { TAGLINE } from "@/config/site"

/** Web App Manifest → /manifest.webmanifest */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Mooko",
    short_name: "Mooko",
    description: `${TAGLINE} Your restaurant's menu, Wi-Fi, reviews and feedback.`,
    // The installed app is for restaurant teams: open the dashboard (signed out → /login).
    // id stays "/" so existing installs are updated, not duplicated.
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    theme_color: "#111111",
    background_color: "#FFFFFF",
    lang: "en",
    categories: ["food", "business", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Dashboard", url: "/dashboard", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Digital menu", url: "/dashboard/menu", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Feedback", url: "/dashboard/feedback", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  }
}
