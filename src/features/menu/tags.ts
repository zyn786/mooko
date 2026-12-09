/**
 * Guest-facing item tags. Must match the `menu_items_tags_check` constraint
 * (supabase/migrations/20261209070935_menu_item_tags.sql). No allergen tags in V1:
 * a missing "contains nuts" would read as "nut-free".
 */
export const MENU_TAGS = ["veg", "spicy", "new"] as const
export type MenuTag = (typeof MENU_TAGS)[number]

export const TAG_LABEL: Record<MenuTag, string> = { veg: "Vegetarian", spicy: "Spicy", new: "New" }
/** Shorter label for small pills on menu cards. */
export const TAG_SHORT: Record<MenuTag, string> = { veg: "Veg", spicy: "Spicy", new: "New" }

/** Narrow DB/JSON input to known tags, deduped, in MENU_TAGS order. */
export function parseTags(value: unknown): MenuTag[] {
  if (!Array.isArray(value)) return []
  return MENU_TAGS.filter((t) => value.includes(t))
}
