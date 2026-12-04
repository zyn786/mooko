import { NextResponse, type NextRequest } from "next/server"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { isSameOrigin } from "@/lib/security/origin"
import { rateLimit } from "@/lib/security/rate-limit"
import { createClient } from "@/lib/supabase/server"

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
}
const MAX_BYTES = 5 * 1024 * 1024
const noStore = { "Cache-Control": "no-store" }

/** The file's real type from its first bytes; the browser-reported type is only a hint. */
function sniff(head: Uint8Array): string | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((b, j) => head[i + j] === b)
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg"
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png"
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "image/webp"
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return "application/pdf"
  return null
}

/**
 * Owner uploads payment proof into the private `payment-proofs` bucket.
 * Path: <restaurantId>/<uuid>.<ext> — storage RLS allows the owner of that
 * restaurant (and super admins) to read it, nobody else (spec §5/§13).
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore })
  const access = await getRestaurantAccess(["owner"])
  if (access.kind !== "ok") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore })
  }
  if (!(await rateLimit(`proof:${access.active.restaurant.id}`, 20, 60 * 60))) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429, headers: noStore })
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
  const real = sniff(new Uint8Array(await file.slice(0, 16).arrayBuffer()))
  if (real !== file.type) {
    return NextResponse.json({ error: "That file doesn't look like a JPG, PNG, WebP or PDF." }, { status: 400, headers: noStore })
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
