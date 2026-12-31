import "server-only"
import { headers } from "next/headers"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createAdminClient } from "@/lib/supabase/admin"

export const EVENT_TYPES = [
  "profile_view",
  "menu_view",
  "wifi_reveal",
  "review_click",
  "social_click",
  "contact_click",
  "directions_click",
] as const
export type EventType = (typeof EVENT_TYPES)[number]

/**
 * Anonymous visitor key: keyed hash of IP + user agent + UTC date. Rotates daily,
 * can't be reversed to an IP, and is never stored with anything identifying.
 * No cookies are set.
 */
export async function visitorSessionHash(): Promise<string> {
  const h = await headers()
  const day = new Date().toISOString().slice(0, 10)
  return hashIdentifier(`${await getClientIp()}|${h.get("user-agent") ?? ""}|${day}`)
}

/** Records an engagement event for a live restaurant. Best effort: never throws. */
export async function recordEvent(restaurantId: string, type: EventType, sessionHash?: string) {
  try {
    const session = sessionHash ?? (await visitorSessionHash())
    // Per café: guests of different cafés can share an address (mobile carriers) and a phone model.
    if (!(await rateLimit(`event:${session}:${restaurantId}`, 60, 60))) return
    const admin = createAdminClient()
    if (!admin) return
    const { data: restaurant } = await admin
      .from("restaurants")
      .select("id")
      .eq("id", restaurantId)
      .eq("status", "active")
      .eq("is_published", true)
      .maybeSingle()
    if (!restaurant) return
    // Expired subscription: guests never reach the page, so no events should land either.
    if ((await getEntitlement(restaurantId)) !== "active") return
    const { error } = await admin.from("engagement_events").insert({ restaurant_id: restaurantId, type, session_hash: session })
    if (error) console.error("[events] insert failed", error.code, error.message)
  } catch (error) {
    console.error("[events] record failed", error)
  }
}
