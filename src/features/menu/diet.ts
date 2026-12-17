import type { MenuTag } from "./tags"

/** Tags a guest can filter the menu by ("New" is a label, not a diet). */
export const DIETARY: readonly MenuTag[] = ["veg", "spicy"]

/** The dietary chips worth showing: only tags at least one item carries (no chip that finds nothing). */
export function dietaryOptions(items: readonly { tags: readonly MenuTag[] }[]): MenuTag[] {
  return DIETARY.filter((t) => items.some((i) => i.tags.includes(t)))
}

/**
 * Search text and dietary chip together: an item shows when it matches both (an empty query or no
 * chip matches everything). `haystack` is the item's folded search text.
 */
export function matchesMenuFilter(
  item: { tags: readonly MenuTag[] },
  haystack: string,
  query: string,
  diet: MenuTag | null,
): boolean {
  return (!query || haystack.includes(query)) && (!diet || item.tags.includes(diet))
}
