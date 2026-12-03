import { NextResponse, type NextRequest } from "next/server"
import { requireAdminAal2 } from "@/features/super-admin/guard"
import { getPaymentForAdmin, getPaymentProofUrl } from "@/features/subscriptions/admin-queries"

/**
 * SUPER_ADMIN-only signed URL for a private payment proof (spec §6/§13).
 * Proofs never become public; this redirect expires in 60 seconds.
 */
export async function GET(_request: NextRequest, { params }: RouteContext<"/api/admin/payments/[id]/proof">) {
  const admin = await requireAdminAal2()
  if (!admin) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const { id } = await params
  const payment = await getPaymentForAdmin(id)
  if (!payment || !payment.proofStoragePath) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const url = await getPaymentProofUrl(payment.proofStoragePath)
  if (!url) return NextResponse.json({ error: "Unavailable" }, { status: 503 })
  return NextResponse.redirect(url, { status: 302 })
}
