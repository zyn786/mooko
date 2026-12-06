import { after, NextResponse, type NextRequest } from "next/server"
import { isValidCode } from "@/features/access-points/code"
import { visitorSessionHash } from "@/features/engagement/record"
import { getEntitlement } from "@/lib/subscriptions/entitlement"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createAdminClient } from "@/lib/supabase/admin"

const noStore = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }

/**
 * Universal QR / NFC entry point: https://mooko.app/t/<code>
 * Counts the scan, then redirects to the restaurant's live page. Printed codes keep
 * working when the restaurant changes its web address; lost tags can be deactivated.
 * Lapsed (past the 7-day grace) or suspended subscriptions land on /unavailable — codes are
 * never regenerated, so links recover the moment the admin reactivates or a payment is approved.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/t/[code]">) {
  const { code: raw } = await params
  const code = raw.toLowerCase()
  const notFound = NextResponse.redirect(new URL("/t-not-found", request.url), { status: 302, headers: noStore })
  const unavailable = NextResponse.redirect(new URL("/unavailable", request.url), { status: 302, headers: noStore })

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
  return NextResponse.redirect(new URL(path, request.url), { status: 302, headers: noStore })
}
