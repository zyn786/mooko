import type { NextRequest } from "next/server"
import { handleScan } from "@/features/access-points/scan"

/** Original QR / NFC link format (https://mooko.app/t/<code>); still on printed codes and NFC tags. */
export async function GET(request: NextRequest, { params }: RouteContext<"/t/[code]">) {
  const { code } = await params
  return handleScan(request.url, code)
}
