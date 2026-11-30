import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { SocialPlatform } from "./schemas"

export type WifiSettings = {
  ssid: string
  security: "WPA" | "WEP" | "nopass"
  isVisible: boolean
  hasPassword: boolean
} | null

/** Owner/manager view. Never returns the ciphertext or the password. */
export async function getPageExtras(restaurantId: string) {
  const supabase = await createClient()
  const [socials, wifi] = await Promise.all([
    supabase.from("restaurant_social_links").select("platform, url").eq("restaurant_id", restaurantId),
    supabase
      .from("restaurant_wifi")
      .select("ssid, security, is_visible, password_ciphertext")
      .eq("restaurant_id", restaurantId)
      .is("branch_id", null)
      .maybeSingle(),
  ])
  if (socials.error) throw new Error(`Failed to load social links: ${socials.error.message}`)
  if (wifi.error) throw new Error(`Failed to load Wi-Fi: ${wifi.error.message}`)

  return {
    socials: Object.fromEntries((socials.data ?? []).map((s) => [s.platform, s.url])) as Partial<
      Record<SocialPlatform, string>
    >,
    wifi: wifi.data
      ? {
          ssid: wifi.data.ssid,
          security: wifi.data.security as "WPA" | "WEP" | "nopass",
          isVisible: wifi.data.is_visible,
          hasPassword: Boolean(wifi.data.password_ciphertext),
        }
      : null,
  } satisfies { socials: Partial<Record<SocialPlatform, string>>; wifi: WifiSettings }
}
