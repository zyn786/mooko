import { ImageResponse } from "next/og"
import { getPublicRestaurant } from "@/features/public-page/queries"
import { RestaurantQrCard, toRenderableName } from "@/lib/og/cards"
import { loadOgFonts } from "@/lib/og/fonts"
import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/og/tokens"
import { qrSvgDataUrl } from "@/lib/qr"
import { absoluteUrl } from "@/lib/seo/site"

/*
 * Link preview for a restaurant's public page (WhatsApp, Facebook, X). Public by design: shows only
 * the restaurant's name and a QR code of its public page URL, never owner data or internal IDs.
 * No session needed: getPublicRestaurant uses the server's own client and its own cache.
 *
 * The QR encodes https://www.mooko.app/b/<slug>, the page's canonical URL and the link its Share
 * button shares. Printed stands and NFC tags use per-table codes (/b/<slug>/<code>) that count
 * scans; a preview must not add scans to a table's statistics.
 */

export const alt = "Mooko restaurant page: scan the QR code for the menu, Wi-Fi, directions and reviews"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,62})$/

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const fonts = await loadOgFonts()
  let name: string | null = null
  let qrSrc: string | null = null
  let found = false

  try {
    const slug = (await params).slug.toLowerCase()
    if (SLUG.test(slug)) {
      const state = await getPublicRestaurant(slug)
      // Missing, unpublished, lapsed or suspended: the generic card (no name, no QR).
      if (state.kind === "active") {
        found = true
        name = toRenderableName(state.restaurant.name)
        qrSrc = await qrSvgDataUrl(absoluteUrl(`/b/${state.restaurant.slug}`))
      }
    }
  } catch (error) {
    // A lookup failure must never turn a link preview into a 500.
    console.error("[og] restaurant image fell back to the generic card", error)
    found = false
    name = null
    qrSrc = null
  }

  return new ImageResponse(<RestaurantQrCard name={name} qrSrc={qrSrc} />, {
    ...size,
    fonts,
    headers: {
      // Renames show up within an hour; the generic card is re-checked sooner.
      "Cache-Control": found
        ? "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400"
        : "public, max-age=300, s-maxage=300",
    },
  })
}
