import { after, NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { recordEvent, visitorSessionHash } from "@/features/engagement/record"
import { parseSections } from "@/features/public-page/schemas"
import { decryptSecret } from "@/lib/crypto"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { isSameOrigin } from "@/lib/security/origin"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createAdminClient } from "@/lib/supabase/admin"

const bodySchema = z.object({ restaurantId: z.uuid() })
const headers = { "Cache-Control": "no-store, private", "X-Robots-Tag": "noindex" }

/**
 * Reveals a restaurant's guest Wi-Fi password. The password is never in any public
 * table or page HTML: it is decrypted here, per request, for approved + published
 * restaurants with the Wi-Fi section enabled, and rate limited per visitor.
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers })

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400, headers })
  const { restaurantId } = parsed.data

  const admin = createAdminClient()
  if (!admin) return NextResponse.json({ error: "Unavailable" }, { status: 503, headers })

  // One parallel database round trip instead of four. Every check below still runs before
  // the password is decrypted or returned; denied requests reveal nothing.
  const visitor = hashIdentifier(await getClientIp())
  const [allowed, { data: restaurant }, entitlement, { data: wifi }] = await Promise.all([
    rateLimit(`wifi:${visitor}:${restaurantId}`, 20, 60 * 60),
    admin.from("restaurants").select("status, is_published, section_visibility").eq("id", restaurantId).maybeSingle(),
    getEntitlement(restaurantId),
    admin
      .from("restaurant_wifi")
      .select("ssid, security, password_ciphertext, is_visible")
      .eq("restaurant_id", restaurantId)
      .is("branch_id", null)
      .maybeSingle(),
  ])
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429, headers })
  }
  if (
    !restaurant ||
    restaurant.status !== "active" ||
    !restaurant.is_published ||
    !parseSections(restaurant.section_visibility).wifi
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers })
  }
  // Expired subscription: never reveal Wi-Fi credentials (spec §2/§9).
  if (entitlement !== "active") return NextResponse.json({ error: "Not found" }, { status: 404, headers })
  if (!wifi || !wifi.is_visible) return NextResponse.json({ error: "Not found" }, { status: 404, headers })

  let password: string | null = null
  if (wifi.security !== "nopass" && wifi.password_ciphertext) {
    try {
      password = decryptSecret(wifi.password_ciphertext, restaurantId)
    } catch {
      console.error("[wifi] decrypt failed", restaurantId)
      return NextResponse.json({ error: "Unavailable" }, { status: 500, headers })
    }
  }

  const session = await visitorSessionHash()
  after(() => recordEvent(restaurantId, "wifi_reveal", session))
  return NextResponse.json({ ssid: wifi.ssid, security: wifi.security, password }, { headers })
}
