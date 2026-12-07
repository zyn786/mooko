import type { NextRequest } from "next/server"
import { handleScan } from "@/features/access-points/scan"

/**
 * QR / NFC link with the restaurant's name in it: https://mooko.app/b/<slug>/<code>.
 * `/b/<slug>/menu` is a page and wins over this dynamic segment; codes are always 10 characters.
 */
export async function GET(request: NextRequest, { params }: RouteContext<"/b/[slug]/[code]">) {
  const { code } = await params
  return handleScan(request.url, code)
}
