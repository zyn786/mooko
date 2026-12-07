import "server-only"
import { after, NextResponse } from "next/server"
import { isValidCode } from "@/features/access-points/code"
import { visitorSessionHash } from "@/features/engagement/record"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createAdminClient } from "@/lib/supabase/admin"

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }

/**
 * QR / NFC scan: validates the code, counts the scan, then redirects to the restaurant's live page.
 * Serves both link formats:
 *   https://mooko.app/b/<slug>/<code>  (printed from 2026-12-08)
 *   https://mooko.app/t/<code>         (older prints and NFC tags; keeps working forever)
 * The code alone identifies the restaurant. The slug in the new format is for people reading the
 * link: owners can rename their web address, and printed codes must keep working, so a stale or
 * wrong slug still lands on the code's own restaurant (never another one).
 * Checks, in order: code format → rate limit → code exists and is active → restaurant approved and
 * published → subscription active (else /unavailable; codes recover when it is reactivated).
 */
export async function handleScan(requestUrl: string, rawCode: string): Promise<NextResponse> {
  const code = rawCode.toLowerCase()
  const notFound = NextResponse.redirect(new URL("/t-not-found", requestUrl), { status: 302, headers: noStore })
  const unavailable = NextResponse.redirect(new URL("/unavailable", requestUrl), { status: 302, headers: noStore })

  if (!isValidCode(code)) return notFound

  const admin = createAdminClient()
  if (!admin) return new NextResponse("Unavailable", { status: 503, headers: noStore })

  // Rate limit and lookup run in parallel (one database round trip instead of two); the
  // limit is still enforced before anything is recorded or revealed.
  const [allowed, { data: ap }] = await Promise.all([
    // failOpen: a limiter error must not take every printed QR code offline.
    rateLimit(`scan:${hashIdentifier(await getClientIp())}`, 120, 60, { failOpen: true }),
    admin
      .from("access_points")
      .select("id, destination, is_active, restaurant:restaurants!inner(slug, id, status, is_published)")
      .eq("code", code)
      .maybeSingle(),
  ])
  if (!allowed) return new NextResponse("Too many requests", { status: 429, headers: noStore })

  if (!ap || !ap.is_active || ap.restaurant.status !== "active" || !ap.restaurant.is_published) {
    return notFound
  }

  if ((await getEntitlement(ap.restaurant.id)) !== "active") return unavailable

  // Count the scan after the redirect is sent: the guest never waits for the insert.
  const sessionHash = await visitorSessionHash()
  after(async () => {
    const { error } = await admin.rpc("record_scan", { p_access_point: ap.id, p_session_hash: sessionHash })
    if (error) console.error("[scan] record failed", error.code, error.message)
  })

  const path = ap.destination === "menu" ? `/b/${ap.restaurant.slug}/menu` : `/b/${ap.restaurant.slug}`
  return NextResponse.redirect(new URL(path, requestUrl), { status: 302, headers: noStore })
}
