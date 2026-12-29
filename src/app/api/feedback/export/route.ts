import { NextResponse, type NextRequest } from "next/server"
import { feedbackCsv } from "@/features/feedback/csv"
import { getFeedbackForExport } from "@/features/feedback/queries"
import { feedbackFilterSchema } from "@/features/feedback/schemas"
import { getSessionUser } from "@/features/auth/session"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { rateLimit } from "@/lib/security/rate-limit"

/**
 * Feedback of the active restaurant as CSV, with the inbox's filters (?status=&rating=&sort=&q=),
 * every page. Contains guest names, phones and emails, so: owners and managers only (staff never
 * see contact details), RLS still applies, private/no-store, rate limited per user.
 * Signed-out requests get 401 (a download must fail, not save the sign-in page as a CSV).
 */
export async function GET(request: NextRequest) {
  if (!(await getSessionUser())) return new NextResponse("Sign in required", { status: 401, headers: { "Cache-Control": "no-store" } })
  const access = await getRestaurantAccess(["owner", "manager"])
  if (access.kind !== "ok") {
    return new NextResponse(access.kind === "no-restaurant" ? "Not found" : "Forbidden", {
      status: access.kind === "no-restaurant" ? 404 : 403,
    })
  }
  if (!(await rateLimit(`feedback-export:${access.ctx.user.id}`, 20, 60 * 60))) {
    return new NextResponse("Too many downloads. Try again in an hour.", {
      status: 429,
      headers: { "Retry-After": "3600" },
    })
  }

  const { id, slug, timezone } = access.active.restaurant
  const filter = feedbackFilterSchema.parse(Object.fromEntries(request.nextUrl.searchParams))
  const rows = await getFeedbackForExport(id, filter)
  const today = new Date().toLocaleDateString("en-CA", { timeZone: timezone })

  return new NextResponse(feedbackCsv(rows, timezone), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mooko-${slug}-feedback-${filter.status}-${today}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  })
}
