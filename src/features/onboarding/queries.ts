import "server-only"
import { getPrograms, isLoyaltyEnabled } from "@/lib/engines/loyalty"
import { createClient } from "@/lib/supabase/server"

/** What the setup checklist needs beyond what the dashboard home already loads. */
export async function getSetupExtras(restaurantId: string) {
  const supabase = await createClient()
  const [codes, wifi, programs] = await Promise.all([
    supabase.from("access_points").select("scan_count").eq("restaurant_id", restaurantId).eq("kind", "qr").eq("is_active", true),
    supabase.from("restaurant_wifi").select("id").eq("restaurant_id", restaurantId).is("branch_id", null).maybeSingle(),
    isLoyaltyEnabled() ? getPrograms(restaurantId) : null,
  ])
  if (codes.error) throw new Error(`Failed to load QR codes: ${codes.error.message}`)
  if (wifi.error) throw new Error(`Failed to load Wi-Fi: ${wifi.error.message}`)
  return {
    qrCodes: codes.data.length,
    scans: codes.data.reduce((n, c) => n + c.scan_count, 0),
    hasWifi: Boolean(wifi.data),
    loyalty: programs ? programs.some((p) => p.kind === "stamp_card") : null,
  }
}
