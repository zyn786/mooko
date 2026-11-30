import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { EVENT_TYPES, recordEvent } from "@/features/engagement/record"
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
  if (parsed.success) await recordEvent(parsed.data.restaurantId, parsed.data.type)
  return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } })
}
