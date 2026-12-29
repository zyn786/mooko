import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { accessPointUrl } from "@/features/access-points/queries"
import { getSessionUser } from "@/features/auth/session"
import { slugify } from "@/features/restaurants/slug"
import { qrPng, qrSvg } from "@/lib/qr"
import { rateLimit } from "@/lib/security/rate-limit"
import { createClient } from "@/lib/supabase/server"

/** Authenticated download of a print-ready QR code (SVG or 1024px PNG). */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/qr/[id]">) {
  const { id } = await params
  const format = request.nextUrl.searchParams.get("format") === "png" ? "png" : "svg"
  if (!z.uuid().safeParse(id).success) return new NextResponse("Not found", { status: 404 })

  const user = await getSessionUser()
  if (!user) return new NextResponse("Sign in required", { status: 401 })
  // Each download renders a QR (PNG up to 1,024 px): 120 per hour per user is plenty for printing.
  if (!(await rateLimit(`qr:${user.id}`, 120, 60 * 60))) {
    return new NextResponse("Too many downloads. Try again later.", { status: 429, headers: { "Retry-After": "3600" } })
  }

  // RLS: only owners/managers of the restaurant can read the access point.
  const supabase = await createClient()
  const { data: ap } = await supabase
    .from("access_points")
    .select("code, label, restaurant:restaurants!inner(slug)")
    .eq("id", id)
    .maybeSingle()
  if (!ap) return new NextResponse("Not found", { status: 404 })

  const url = accessPointUrl(ap.restaurant.slug, ap.code)
  const filename = `mooko-${ap.restaurant.slug}-${slugify(ap.label) || ap.code}.${format}`
  const headers = {
    "Content-Disposition": `attachment; filename="${filename}"`,
    "Cache-Control": "private, no-store",
  }
  if (format === "png") {
    const png = await qrPng(url)
    return new NextResponse(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } })
  }
  return new NextResponse(await qrSvg(url), { headers: { ...headers, "Content-Type": "image/svg+xml" } })
}
