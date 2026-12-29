import { NextResponse, type NextRequest } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { optionalServerEnv } from "@/config/server-env"
import { notifyRestaurantOwner } from "@/features/subscriptions/notify"
import { bearerMatches } from "@/lib/security/secret"

/**
 * Internal cron endpoint (spec §9/§10), poked hourly by pg_cron → pg_net with a
 * Vault-stored bearer secret. Idempotent: expiry sweep + deduped reminder emails.
 */
export async function POST(request: NextRequest) {
  const secret = optionalServerEnv("CRON_SECRET")
  if (!secret) return NextResponse.json({ error: "Cron disabled" }, { status: 503 })
  if (!bearerMatches(request.headers.get("authorization"), secret)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const admin = createAdminClient()
  if (!admin) return NextResponse.json({ error: "Unavailable" }, { status: 503 })

  const now = Date.now()
  const day = 86_400_000
  const daysLeft = (end: string) => Math.ceil((new Date(end).getTime() - now) / day)

  // 1. Expire elapsed trials and paid periods (status sync; per-request checks don't depend on this).
  const { error: sweepError } = await admin.rpc("subscriptions_maintenance")
  if (sweepError) console.error("[cron] maintenance failed", sweepError.message)

  const sent = { trial_reminder: 0, trial_expired: 0, paid_reminder: 0, subscription_expired: 0 }

  // 2. Trial reminders (10/5/2 days) and trial-expired notices.
  const { data: trials } = await admin
    .from("restaurant_subscriptions")
    .select("restaurant_id, status, trial_ends_at, restaurants!inner(name)")
    .in("status", ["trialing", "expired"])
  for (const t of trials ?? []) {
    if (!t.trial_ends_at) continue
    const end = t.trial_ends_at
    const name = t.restaurants?.name ?? "Your restaurant"
    if (t.status === "trialing") {
      const d = daysLeft(end)
      if ([10, 5, 2].includes(d)) {
        if (
          await notifyRestaurantOwner(
            t.restaurant_id,
            { kind: "trial_reminder", days: d, endsAt: new Date(end), name },
            `${end.slice(0, 10)}:${d}`,
          )
        ) {
          sent.trial_reminder++
        }
      }
    } else {
      const ageDays = (now - new Date(end).getTime()) / day
      if (ageDays <= 2) {
        if (await notifyRestaurantOwner(t.restaurant_id, { kind: "trial_expired", name }, end.slice(0, 10))) {
          sent.trial_expired++
        }
      }
    }
  }

  // 3. Paid reminders (7/3 days) and subscription-expired notices.
  const { data: paid } = await admin
    .from("restaurant_subscriptions")
    .select("restaurant_id, status, current_period_end, price_snapshot_minor, price_snapshot_currency, restaurants!inner(name)")
    .in("status", ["active", "expired"])
  for (const s of paid ?? []) {
    if (!s.current_period_end) continue
    const end = s.current_period_end
    const name = s.restaurants?.name ?? "Your restaurant"
    if (s.status === "active") {
      const d = daysLeft(end)
      if ([7, 3].includes(d)) {
        if (
          await notifyRestaurantOwner(
            s.restaurant_id,
            { kind: "paid_reminder", days: d, endsAt: new Date(end), name },
            `${end.slice(0, 10)}:${d}`,
          )
        ) {
          sent.paid_reminder++
        }
      }
    } else {
      const ageDays = (now - new Date(end).getTime()) / day
      if (ageDays <= 2) {
        if (await notifyRestaurantOwner(s.restaurant_id, { kind: "subscription_expired", name }, end.slice(0, 10))) {
          sent.subscription_expired++
        }
      }
    }
  }

  // The emails above are independent of the sweep, so they still go out; the job reports the
  // failed sweep instead of a plain "ok" (500, so pg_net's response log shows it).
  if (sweepError) return NextResponse.json({ ok: false, sweep: "failed", sent }, { status: 500 })
  return NextResponse.json({ ok: true, sent })
}

export function GET() {
  return NextResponse.json({ ok: true })
}
