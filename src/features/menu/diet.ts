import type { MenuTag } from "./tags"

/** Tags a guest can filter the menu by ("New" is a label, not a diet). */
export const DIETARY: readonly MenuTag[] = ["veg", "spicy"]

/** The dietary chips worth showing: only tags at least one item carries (no chip that finds nothing). */
export function dietaryOptions(items: readonly { tags: readonly MenuTag[] }[]): MenuTag[] {
  return DIETARY.filter((t) => items.some((i) => i.tags.includes(t)))
}

/** The words of a folded search; "croissants" also finds "croissant". */
export function searchWords(query: string): string[] {
  return query
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => (w.length > 3 ? w.replace(/s$/, "") : w))
}

/**
 * Search words and dietary chips together: an item shows when it matches all of them (none =
 * everything matches). `haystack` is the item's folded search text.
 */
export function matchesMenuFilter(
  item: { tags: readonly MenuTag[] },
  haystack: string,
  words: readonly string[],
  diet: readonly MenuTag[],
): boolean {
  return words.every((w) => haystack.includes(w)) && diet.every((t) => item.tags.includes(t))
}
