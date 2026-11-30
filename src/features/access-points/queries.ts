import "server-only"
import { appUrl } from "@/config/env"
import { qrSvgDataUrl } from "@/lib/qr"
import { createClient } from "@/lib/supabase/server"

export const accessPointUrl = (code: string) => `${appUrl}/t/${code}`

export type AccessPoint = {
  id: string
  code: string
  url: string
  label: string
  kind: "qr" | "nfc"
  destination: "profile" | "menu"
  isActive: boolean
  scanCount: number
  lastScannedAt: string | null
  qrDataUrl: string
}

export async function getAccessPoints(restaurantId: string): Promise<AccessPoint[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("access_points")
    .select("id, code, label, kind, destination, is_active, scan_count, last_scanned_at")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: true })
  if (error) throw new Error(`Failed to load QR codes: ${error.message}`)

  return Promise.all(
    (data ?? []).map(async (ap) => ({
      id: ap.id,
      code: ap.code,
      url: accessPointUrl(ap.code),
      label: ap.label,
      kind: ap.kind as "qr" | "nfc",
      destination: ap.destination as "profile" | "menu",
      isActive: ap.is_active,
      scanCount: ap.scan_count,
      lastScannedAt: ap.last_scanned_at,
      qrDataUrl: await qrSvgDataUrl(accessPointUrl(ap.code)),
    })),
  )
}
