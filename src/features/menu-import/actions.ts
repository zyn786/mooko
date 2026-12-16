"use server"

import { refresh } from "next/cache"
import { requireUser } from "@/features/auth/session"
import { invalidatePublicRestaurant } from "@/features/public-page/invalidate"
import { getMyRestaurants } from "@/features/restaurants/queries"
import type { ActionResult } from "@/lib/action-result"
import { currencyExponent, parseMajorToMinor } from "@/lib/money"
import { createClient } from "@/lib/supabase/server"
import type { Json } from "@/types/database"
import { applyInputSchema } from "./schema"

const ERRORS: Record<string, string> = {
  not_authorized: "You don't have permission to edit this menu.",
  too_many_categories: "That would take the menu over 50 categories. Untick some categories and try again.",
  too_many_items: "That would take the menu over 500 items. Untick some items and try again.",
  plan_limit_reached: "That's more items than your plan allows. Untick some items, or upgrade your plan.",
  empty_menu: "Tick at least one item to add.",
  invalid_price: "Check the prices: use numbers like 650 or 650.50.",
}

type Added = { categories: number; items: number }

/**
 * Adds the reviewed scan to the menu. Add only: existing items are never changed; a category with
 * the same name gets the new items at its end. Prices go from the typed major units to integer
 * minor units here (no floats); the database checks everything again in one transaction.
 */
export async function applyMenuImportAction(input: unknown): Promise<ActionResult<Added>> {
  const parsed = applyInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the menu and try again." }
  const { restaurantId, categories } = parsed.data

  const user = await requireUser()
  const membership = (await getMyRestaurants(user.id)).find((m) => m.restaurant.id === restaurantId)
  if (!membership || !["owner", "manager"].includes(membership.role)) return { ok: false, error: ERRORS.not_authorized! }

  const supabase = await createClient()
  const { data: restaurant } = await supabase.from("restaurants").select("currency").eq("id", restaurantId).maybeSingle()
  const exponent = currencyExponent(restaurant?.currency ?? "PKR")
  const menu: { name: string; items: unknown[] }[] = []
  for (const cat of categories) {
    const items = []
    for (const item of cat.items) {
      const where = ` for ${item.name}`
      let priceMinor: number | null
      let variants: { label: string; price_minor: number }[] = []
      if (item.variants.length > 0) {
        if (item.variants.length < 2) return { ok: false, error: `Add a second size${where}, or remove the size.` }
        const seen = new Set<string>()
        for (const v of item.variants) {
          const minor = parseMajorToMinor(v.price, exponent)
          if (minor === null || minor <= 0) return { ok: false, error: `Enter a price like 650 or 650.50${where}.` }
          if (seen.has(v.label.toLowerCase())) return { ok: false, error: `Give each size a different name${where}.` }
          seen.add(v.label.toLowerCase())
          variants.push({ label: v.label, price_minor: minor })
        }
        // The item's own price is the cheapest size, as in the menu editor.
        priceMinor = Math.min(...variants.map((v) => v.price_minor))
      } else {
        priceMinor = parseMajorToMinor(item.price, exponent)
        if (priceMinor === null || priceMinor <= 0) return { ok: false, error: `Enter a price like 650 or 650.50${where}.` }
        variants = []
      }
      items.push({ name: item.name, description: item.description, price_minor: priceMinor, variants, tags: item.tags })
    }
    menu.push({ name: cat.name, items })
  }

  const { data, error } = await supabase.rpc("menu_import_apply", {
    p_restaurant: restaurantId,
    p_menu: { categories: menu } as unknown as Json,
  })
  if (error) {
    const known = ERRORS[error.message]
    if (!known) console.error("[menu-import] apply failed", error.code, error.message)
    return { ok: false, error: known ?? "We couldn't add these items. Check names and prices, then try again." }
  }
  const added = data as unknown as Added
  invalidatePublicRestaurant(restaurantId, [membership.restaurant.slug])
  refresh()
  const n = added.items
  return { ok: true, message: `Added ${n} ${n === 1 ? "item" : "items"} to your menu.`, data: added }
}
