import { parseMajorToMinor } from "@/lib/money"
import type { ApplyInput, DraftCategory, DraftItem, DraftMenu } from "./schema"

/** Pure helpers the review screen uses to edit a draft. Each returns a new menu. */

function mapItems(menu: DraftMenu, fn: (item: DraftItem) => DraftItem): DraftMenu {
  return { ...menu, categories: menu.categories.map((cat) => ({ ...cat, items: cat.items.map(fn) })) }
}

/** An item has a usable price: one valid price, or two or more sizes that all have one. */
export function hasValidPrice(item: Pick<DraftItem, "price" | "variants">): boolean {
  if (item.variants.length === 0) return parseMajorToMinor(item.price) !== null
  return item.variants.length >= 2 && item.variants.every((v) => parseMajorToMinor(v.price) !== null)
}

function withPriceFlag(item: DraftItem): DraftItem {
  const flags = item.flags.filter((f) => f !== "missing_price")
  return { ...item, flags: hasValidPrice(item) ? flags : [...flags, "missing_price"] }
}

export function updateItem(menu: DraftMenu, itemId: string, patch: Partial<DraftItem>): DraftMenu {
  return mapItems(menu, (item) => (item.id === itemId ? withPriceFlag({ ...item, ...patch }) : item))
}

export function removeItem(menu: DraftMenu, itemId: string): DraftMenu {
  return { ...menu, categories: menu.categories.map((cat) => ({ ...cat, items: cat.items.filter((i) => i.id !== itemId) })) }
}

export function renameCategory(menu: DraftMenu, categoryId: string, name: string): DraftMenu {
  return { ...menu, categories: menu.categories.map((cat) => (cat.id === categoryId ? { ...cat, name } : cat)) }
}

export function setCategoryIncluded(menu: DraftMenu, categoryId: string, include: boolean): DraftMenu {
  return {
    ...menu,
    categories: menu.categories.map((cat) =>
      cat.id === categoryId ? { ...cat, items: cat.items.map((i) => ({ ...i, include })) } : cat,
    ),
  }
}

export function countIncluded(menu: DraftMenu): number {
  return menu.categories.reduce((n, cat) => n + cat.items.filter((i) => i.include).length, 0)
}

export function countNeedingCheck(menu: DraftMenu): number {
  return menu.categories.reduce((n, cat) => n + cat.items.filter((i) => i.include && i.flags.length > 0).length, 0)
}

/** Problems that block adding (the server rejects the same things). */
export function validateDraft(menu: DraftMenu): string[] {
  const problems: string[] = []
  for (const cat of menu.categories) {
    const included = cat.items.filter((i) => i.include)
    if (included.length > 0 && !cat.name.trim()) problems.push("Give every category a name.")
    for (const item of included) {
      const where = item.name.trim() ? ` for ${item.name.trim()}` : ""
      if (!item.name.trim()) problems.push(`Give every item a name${cat.name.trim() ? ` (in ${cat.name.trim()})` : ""}.`)
      if (item.variants.length === 1) problems.push(`Add a second size${where}, or remove the size.`)
      else if (item.variants.some((v) => !v.label.trim())) problems.push(`Name every size${where}.`)
      else if (!hasValidPrice(item)) problems.push(`Enter a price like 650 or 650.50${where}.`)
    }
  }
  return [...new Set(problems)]
}

/** The ticked items, in the shape the server action takes. */
export function toApplyInput(restaurantId: string, menu: DraftMenu): ApplyInput {
  return {
    restaurantId,
    categories: menu.categories
      .map((cat: DraftCategory) => ({
        name: cat.name.trim(),
        items: cat.items
          .filter((i) => i.include)
          .map((i) => ({
            name: i.name.trim(),
            description: i.description.trim(),
            price: i.variants.length ? "" : i.price.trim(),
            variants: i.variants.map((v) => ({ label: v.label.trim(), price: v.price.trim() })),
            tags: i.tags,
          })),
      }))
      .filter((cat) => cat.items.length > 0),
  }
}
