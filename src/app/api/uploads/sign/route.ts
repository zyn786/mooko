import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getSessionUser } from "@/features/auth/session"
import { createUploadSignature, UPLOAD_MAX_BYTES } from "@/lib/cloudinary"
import { isSameOrigin } from "@/lib/security/origin"
import { rateLimit } from "@/lib/security/rate-limit"
import { createClient } from "@/lib/supabase/server"

const bodySchema = z.object({
  restaurantId: z.uuid(),
  kind: z.enum(["logo", "cover", "menu"]),
})

const noStore = { "Cache-Control": "no-store" }

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore })
  }
  const user = await getSessionUser()
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401, headers: noStore })

  const parsed = bodySchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400, headers: noStore })
  }
  const { restaurantId, kind } = parsed.data

  // Only owners/managers of this restaurant may upload into its folder.
  const supabase = await createClient()
  const { data: member } = await supabase
    .from("restaurant_members")
    .select("id")
    .eq("restaurant_id", restaurantId)
    .eq("user_id", user.id)
    .eq("status", "active")
    .in("role", ["owner", "manager"])
    .maybeSingle()
  if (!member) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore })

  if (!(await rateLimit(`upload:${user.id}`, 60, 60 * 60))) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429, headers: noStore })
  }

  const signed = createUploadSignature(restaurantId, kind)
  if (!signed) {
    return NextResponse.json({ error: "Image uploads are not configured." }, { status: 503, headers: noStore })
  }
  return NextResponse.json({ ...signed, maxBytes: UPLOAD_MAX_BYTES }, { headers: noStore })
}
