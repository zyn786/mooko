/** The one tagline: hero, metadata, Open Graph image, manifest and footer all use this. */
export const TAGLINE = "One tap. Everything connected."

/**
 * Canonical public origin for search engines: canonical links, robots.txt and sitemap.xml.
 * mooko.app redirects here (Vercel domain redirect). Fixed on purpose: a wrong
 * NEXT_PUBLIC_APP_URL (e.g. http://) once made production serve "Disallow: /" (2026-12-11).
 */
export const SITE_URL = "https://www.mooko.app"

/**
 * Live demo guest page for the marketing site ("Try the live demo", demo card QR code).
 * TODO(owner): set to the demo page URL, e.g. "https://mooko.app/b/<demo-slug>".
 * While null, every demo button and the demo card are hidden.
 */
export const LIVE_DEMO_URL: string | null = null

/** Founder note on the home page (owner brief 2026-12-10): initials tile, no photo. */
export const FOUNDER = { name: "Zyn Jafri", initials: "ZJ", role: "Founder of Mooko" } as const

/** Public Mooko support channels (shown on the website). */
export const SUPPORT_EMAIL = "support@mooko.app"
/** E.164. WhatsApp support (owner-provided 2026-12-01). */
export const SUPPORT_WHATSAPP = "+923249294234"
export const SUPPORT_WHATSAPP_DISPLAY = "+92 324 9294234"
export const SUPPORT_WHATSAPP_URL = `https://wa.me/${SUPPORT_WHATSAPP.replace(/^\+/, "")}?text=${encodeURIComponent(
  "Hi Mooko, I have a question about my restaurant.",
)}`
