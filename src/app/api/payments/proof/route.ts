import { NextResponse, type NextRequest } from "next/server"
import { getSessionUser } from "@/features/auth/session"
import { getRestaurantAccess } from "@/features/restaurants/context"
import { sniffFileType } from "@/lib/file-sniff"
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
/** Every answer is private to this request: never cached anywhere. */
const reply = (body: Record<string, string>, status: number) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } })

/**
 * Owner uploads payment proof into the private `payment-proofs` bucket.
 * Path: <restaurantId>/<uuid>.<ext> — storage RLS allows the owner of that
 * restaurant (and super admins) to read it, nobody else (spec §5/§13).
 */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return reply({ error: "Forbidden" }, 403)
  if (!(await getSessionUser())) return reply({ error: "Sign in required" }, 401)
  const access = await getRestaurantAccess(["owner"])
  if (access.kind !== "ok") return reply({ error: "Forbidden" }, 403)
  if (!(await rateLimit(`proof:${access.active.restaurant.id}`, 20, 60 * 60))) {
    return reply({ error: "Too many uploads. Try again later." }, 429)
  }

  const form = await request.formData().catch(() => null)
  const file = form?.get("file")
  const restaurantId = String(form?.get("restaurantId") ?? "")
  if (restaurantId !== access.active.restaurant.id) return reply({ error: "Forbidden" }, 403)
  if (!(file instanceof File) || file.size === 0) return reply({ error: "Attach a payment proof file." }, 400)
  const ext = ALLOWED_TYPES[file.type]
  if (!ext) return reply({ error: "Unsupported file type. Use JPG, PNG, WebP or PDF." }, 400)
  if (file.size > MAX_BYTES) return reply({ error: "File too large (max 5 MB)." }, 400)
  const real = sniffFileType(new Uint8Array(await file.slice(0, 16).arrayBuffer()))
  if (real !== file.type) return reply({ error: "That file doesn't look like a JPG, PNG, WebP or PDF." }, 400)

  const supabase = await createClient()
  const path = `${restaurantId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from("payment-proofs").upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) {
    console.error("[billing] proof upload failed", error.message)
    return reply({ error: "Upload failed. Try again." }, 500)
  }
  return reply({ path }, 200)
}
