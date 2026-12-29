import { NextResponse, type NextRequest } from "next/server"
import { requireAdminAal2 } from "@/features/super-admin/guard"
import { createBrandUploadSignature, UPLOAD_MAX_BYTES } from "@/lib/cloudinary"
import { isSameOrigin } from "@/lib/security/origin"
import { rateLimit } from "@/lib/security/rate-limit"

const noStore = { "Cache-Control": "no-store" }

/** Signed upload into mooko/brand (the /b/mooko founder photo). Super Admin with MFA only. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: noStore })
  const admin = await requireAdminAal2()
  if (!admin) return NextResponse.json({ error: "Admin verification required." }, { status: 403, headers: noStore })
  // Own bucket: an admin who also owns a restaurant keeps a separate budget for that restaurant's uploads.
  if (!(await rateLimit(`brand-upload:${admin.id}`, 60, 60 * 60))) {
    return NextResponse.json({ error: "Too many uploads. Try again later." }, { status: 429, headers: noStore })
  }
  const signed = createBrandUploadSignature()
  if (!signed) return NextResponse.json({ error: "Image uploads are not configured." }, { status: 503, headers: noStore })
  return NextResponse.json({ ...signed, maxBytes: UPLOAD_MAX_BYTES }, { headers: noStore })
}
