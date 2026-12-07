import "server-only"
import { appUrl } from "@/config/env"
import { resolveRange } from "@/features/analytics/range"
import { qrSvgDataUrl } from "@/lib/qr"
import { createClient } from "@/lib/supabase/server"

/** Link printed in QR codes and written to NFC tags. Old `/t/<code>` links keep working too. */
export const accessPointUrl = (slug: string, code: string) => `${appUrl}/b/${slug}/${code}`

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

/**
 * Scans per code over the last 7 days (restaurant's local calendar), from engagement_events
 * via the same RPC analytics uses. Map of access point id → scans; codes with none are absent.
 */
export async function getWeeklyScans(restaurantId: string, timeZone: string): Promise<Map<string, number>> {
  const supabase = await createClient()
  const range = resolveRange({ range: "7" }, timeZone)
  const { data, error } = await supabase.rpc("restaurant_scans_by_access_point", {
    p_restaurant: restaurantId,
    p_from: range.from,
    p_to: range.to,
  })
  if (error) throw new Error(`Failed to load scans: ${error.message}`)
  return new Map((data ?? []).map((r) => [r.access_point_id, Number(r.scans)]))
}

/** Number of active QR/NFC codes (Home quick action). Count only: no rows, no QR images. */
export async function countActiveAccessPoints(restaurantId: string): Promise<number> {
  const supabase = await createClient()
  const { count, error } = await supabase
    .from("access_points")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
  if (error) throw new Error(`Failed to count QR codes: ${error.message}`)
  return count ?? 0
}

export async function getAccessPoints(restaurantId: string, slug: string): Promise<AccessPoint[]> {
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
      url: accessPointUrl(slug, ap.code),
      label: ap.label,
      kind: ap.kind as "qr" | "nfc",
      destination: ap.destination as "profile" | "menu",
      isActive: ap.is_active,
      scanCount: ap.scan_count,
      lastScannedAt: ap.last_scanned_at,
      qrDataUrl: await qrSvgDataUrl(accessPointUrl(slug, ap.code)),
    })),
  )
}
