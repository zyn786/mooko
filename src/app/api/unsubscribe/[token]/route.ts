import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { isBroadcastsEnabled, unsubscribeFromBroadcast } from "@/lib/engines/notification"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"

/**
 * One-tap unsubscribe from broadcasts (V2, M9). POST is the one-click endpoint mail apps call
 * (RFC 8058, List-Unsubscribe-Post) and the "Stop offers" action on a notification uses; the
 * message id in the path is the token. GET (a person opening the link) goes to the page, so a
 * link scanner never unsubscribes anyone.
 */
export async function POST(_request: NextRequest, { params }: RouteContext<"/api/unsubscribe/[token]">) {
  if (!isBroadcastsEnabled()) return NextResponse.json({ error: "Not found" }, { status: 404 })
  const { token } = await params
  if (!z.uuid().safeParse(token).success) return NextResponse.json({ error: "Not found" }, { status: 404 })
  if (!(await rateLimit(`unsubscribe:${hashIdentifier(await getClientIp())}`, 60, 60 * 60))) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 })
  }
  const done = await unsubscribeFromBroadcast(token)
  if (!done) return NextResponse.json({ error: "Not found" }, { status: 404 })
  return NextResponse.json({ ok: true, restaurant: done.restaurantName, channel: done.channel })
}

export async function GET(request: NextRequest, { params }: RouteContext<"/api/unsubscribe/[token]">) {
  const { token } = await params
  return NextResponse.redirect(new URL(`/u/${encodeURIComponent(token)}`, request.url), 303)
}