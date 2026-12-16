import { after, NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { EVENT_TYPES, recordEvent, visitorSessionHash } from "@/features/engagement/record"
import { isAnalyticsEnabled } from "@/lib/engines/analytics"
import { isCustomersEnabled, recordVisit } from "@/lib/engines/identity"
import { isSameOrigin } from "@/lib/security/origin"

const bodySchema = z.object({
  restaurantId: z.uuid(),
  // wifi_reveal is recorded server-side by /api/wifi, not accepted from clients.
  type: z.enum(EVENT_TYPES).exclude(["wifi_reveal"]),
})

/** Anonymous engagement beacon from public pages. Always 204 to avoid leaking state. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return new NextResponse(null, { status: 403 })
  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (parsed.success) {
    // Recorded after the response is sent: the beacon reply never waits on the database.
    const { restaurantId, type } = parsed.data
    const session = await visitorSessionHash()
    after(() => recordEvent(restaurantId, type, session))
    // V2 (M7): a guest with a Mooko profile opening the page counts as a visit (once a day).
    // Anonymous guests have no profile cookie, so nothing is recorded for them.
    if ((type === "profile_view" || type === "menu_view") && isAnalyticsEnabled() && isCustomersEnabled()) {
      after(() => recordVisit(restaurantId, "page"))
    }
  }
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } })
}
