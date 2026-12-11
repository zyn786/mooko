import { NextResponse, type NextRequest } from "next/server"
import { analyticsCsv } from "@/features/analytics/csv"
import { getAnalytics } from "@/features/analytics/queries"
import { resolveRange } from "@/features/analytics/range"
import { getRestaurantAccess } from "@/features/restaurants/context"

/**
 * Daily analytics of the active restaurant as CSV, for the same range as the Analytics page
 * (?range= or ?from=&to=). Same roles as the page; RLS on the aggregation RPCs still applies.
 * Aggregate counts only, never guest data.
 */
export async function GET(request: NextRequest) {
  const access = await getRestaurantAccess()
  if (access.kind !== "ok") {
    return new NextResponse(access.kind === "no-restaurant" ? "Not found" : "Forbidden", {
      status: access.kind === "no-restaurant" ? 404 : 403,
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
