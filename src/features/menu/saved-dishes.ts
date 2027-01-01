"use server"

import { getPublicRestaurant } from "@/features/public-page/queries"
import type { ActionResult } from "@/lib/action-result"
import { isCustomersEnabled } from "@/lib/engines/identity"
import { getPublicMenu, type MenuItem } from "./queries"
import { savedDishesSchema } from "./schemas"

export type SavedDish = Pick<MenuItem, "id" | "name" | "imageUrl" | "priceMinor" | "regularPriceMinor" | "currency" | "isAvailable">
export type SavedCafe = { slug: string; name: string; dishes: SavedDish[] }

/**
 * Names, photos and prices for the dishes a guest saved in their browser. Public menus only, and
 * nothing is stored: a dish taken off its menu, or a café that is offline, is left out.
 */
export async function savedDishesAction(input: unknown): Promise<ActionResult<SavedCafe[]>> {
  if (!isCustomersEnabled()) return { ok: false, error: "This feature isn't available." }
  const parsed = savedDishesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Couldn't load your saved dishes." }
  const cafes = await Promise.all(
    parsed.data.cafes.map(async ({ slug, ids }): Promise<SavedCafe[]> => {
      const state = await getPublicRestaurant(slug)
      if (state.kind !== "active" || !state.restaurant.sections.menu) return []
      const wanted = new Set(ids)
      const dishes = (await getPublicMenu(state.restaurant.id)).categories
        .flatMap((c) => c.items)
        .filter((i) => wanted.has(i.id))
        .map(({ id, name, imageUrl, priceMinor, regularPriceMinor, currency, isAvailable }) => ({
          id, name, imageUrl, priceMinor, regularPriceMinor, currency, isAvailable,
        }))
      return dishes.length ? [{ slug: state.restaurant.slug, name: state.restaurant.name, dishes }] : []
    }),
  )
  return { ok: true, data: cafes.flat() }
}
