import { createHash, timingSafeEqual } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { isV2Enabled } from "@/config/flags"
import { optionalServerEnv } from "@/config/server-env"
import { tick } from "@/lib/engines/events"
import { registerAllHandlers } from "@/lib/engines/handlers"
import { sendDueNotifications } from "@/lib/engines/notification"

export const maxDuration = 60

function sameSecret(given: string, expected: string) {
  const a = createHash("sha256").update(given).digest()
  const b = createHash("sha256").update(expected).digest()
  return timingSafeEqual(a, b)
}

/**
 * V2 event engine tick, called every minute by pg_cron → pg_net with the Vault-stored bearer
 * secret (enabled with `select app.set_event_tick(true, ...)`). Emits due schedule events and
 * delivers pending events, then starts due broadcasts (M9) and sends queued notifications (held
 * over quiet hours, broadcast messages) within a time budget. Not served while
 * V2_EVENTS is off.
 */
export async function POST(request: NextRequest) {
  if (!isV2Enabled("EVENTS")) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const secret = optionalServerEnv("CRON_SECRET")
  if (!secret) return NextResponse.json({ error: "Cron disabled" }, { status: 503 })
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  registerAllHandlers()
  const result = await tick()
  let notifications = null
  try {
    notifications = await sendDueNotifications()
  } catch (error) {
    result.errors.push(`notifications: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (result.errors.length) console.error("[cron/tick]", result.errors.join(" | "))
  return NextResponse.json(
    {
      ok: result.errors.length === 0,
      scheduled: result.scheduled,
      delivery: result.delivery,
      notifications,
    },
    { status: result.errors.length ? 500 : 200 },
  )
}
