import { NextResponse, type NextRequest } from "next/server"
import { analyticsCsv } from "@/features/analytics/csv"
import { getAnalytics } from "@/features/analytics/queries"
import { resolveRange } from "@/features/analytics/range"
import { getSessionUser } from "@/features/auth/session"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { rateLimit } from "@/lib/security/rate-limit"

/**
 * Daily analytics of the active restaurant as CSV, for the same range as the Analytics page
 * (?range= or ?from=&to=). Same roles as the page; RLS on the aggregation RPCs still applies.
 * Aggregate counts only, never guest data. Signed-out requests get 401; 30 downloads per hour
 * per user (each one runs the page's aggregation queries).
 */
export async function GET(request: NextRequest) {
  if (!(await getSessionUser())) return new NextResponse("Sign in required", { status: 401, headers: { "Cache-Control": "no-store" } })
  const access = await getRestaurantAccess()
  if (access.kind !== "ok") {
    return new NextResponse(access.kind === "no-restaurant" ? "Not found" : "Forbidden", {
      status: access.kind === "no-restaurant" ? 404 : 403,
    })
  }
  if (!(await rateLimit(`analytics-export:${access.ctx.user.id}`, 30, 60 * 60))) {
    return new NextResponse("Too many downloads. Try again in an hour.", {
      status: 429,
      headers: { "Retry-After": "3600", "Cache-Control": "no-store" },
    })
  }
  const { id, slug, timezone } = access.active.restaurant
  const range = resolveRange(Object.fromEntries(request.nextUrl.searchParams), timezone)
  const data = await getAnalytics(id, range)

  return new NextResponse(analyticsCsv(data.series), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mooko-${slug}-analytics-${range.from}-to-${range.to}.csv"`,
      "Cache-Control": "private, no-store",
    },
  })
}
