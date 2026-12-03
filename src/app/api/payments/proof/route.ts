import { NextResponse, type NextRequest } from "next/server"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { createClient } from "@/lib/supabase/server"

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
}
const MAX_BYTES = 5 * 1024 * 1024

/**
 * Owner uploads payment proof into the private `payment-proofs` bucket.
 * Path: <restaurantId>/<uuid>.<ext> — storage RLS allows the owner of that
 * restaurant (and super admins) to read it, nobody else (spec §5/§13).
 */
export async function POST(request: NextRequest) {
  const access = await getRestaurantAccess(["owner"])
  if (access.kind !== "ok") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  const restaurantId = String(form?.get("restaurantId") ?? "")
  if (restaurantId !== access.active.restaurant.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Attach a payment proof file." }, { status: 400 })
  }
  const ext = ALLOWED_TYPES[file.type]
  if (!ext) {
    return NextResponse.json({ error: "Unsupported file type. Use JPG, PNG, WebP or PDF." }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "File too large (max 5 MB)." }, { status: 400 })
  }

  const supabase = await createClient()
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from("payment-proofs").upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) {
    console.error("[billing] proof upload failed", error.message)
    return NextResponse.json({ error: "Upload failed. Try again." }, { status: 500 })
  }
  return NextResponse.json({ path })
}
