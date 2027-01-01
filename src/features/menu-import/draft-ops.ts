import { parseMajorToMinor } from "@/lib/money"
import type { ApplyInput, DraftCategory, DraftItem, DraftMenu, ItemFlag } from "./schema"

/** Name without case, punctuation or extra spaces, to compare dishes and categories. */
export function normKey(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim()
}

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
  return mapItems(menu, (item) => {
    if (item.id !== itemId) return item
    const next = withPriceFlag({ ...item, ...patch })
    // A price the owner typed is a price the owner checked.
    return patch.price === undefined ? next : { ...next, flags: next.flags.filter((f) => f !== "price_outlier") }
  })
}

/** "Looks right": the owner checked it. A missing price still has to be filled in. */
export function acceptItem(menu: DraftMenu, itemId: string): DraftMenu {
  return mapItems(menu, (item) =>
    item.id === itemId ? { ...item, flags: item.flags.filter((f) => f === "missing_price"), note: null } : item,
  )
}

/** The live menu's names, to spot dishes that are already on it. */
export type ExistingCategory = { name: string; items: string[] }

/**
 * Flags dishes the live menu already has. Same category: unticked, because adding would show it
 * twice. Another category: still ticked, since "Chicken" can be both a pizza and a burger.
 */
export function markExisting(menu: DraftMenu, existing: ExistingCategory[]): DraftMenu {
  const byCategory = new Map<string, Set<string>>()
  const anywhere = new Set<string>()
  for (const cat of existing) {
    const names = byCategory.get(normKey(cat.name)) ?? new Set<string>()
    for (const name of cat.items) {
      names.add(normKey(name))
      anywhere.add(normKey(name))
    }
    byCategory.set(normKey(cat.name), names)
  }
  const flag = (item: DraftItem, f: ItemFlag): DraftItem => ({ ...item, flags: [...item.flags, f] })
  return {
    ...menu,
    categories: menu.categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => {
        const key = normKey(item.name)
        if (!key) return item
        if (byCategory.get(normKey(cat.name))?.has(key)) return { ...flag(item, "on_menu"), include: false }
        return anywhere.has(key) ? flag(item, "on_menu_elsewhere") : item
      }),
    })),
  }
}

/** Adds newly scanned pages to the draft being checked. What the owner already edited stays. */
export function mergeDrafts(base: DraftMenu, next: DraftMenu): DraftMenu {
  const categories = base.categories.map((cat) => ({ ...cat, items: [...cat.items] }))
  const price = (i: DraftItem) => JSON.stringify([i.price, i.variants])
  for (const cat of next.categories) {
    const same = categories.find((c) => normKey(c.name) === normKey(cat.name))
    if (!same) {
      categories.push(cat)
      continue
    }
    const before = [...same.items]
    for (const item of cat.items) {
      const twins = before.filter((i) => normKey(i.name) === normKey(item.name))
      same.items.push(
        twins.length === 0
          ? item
          : {
              ...item,
              flags: item.flags.includes("duplicate") ? item.flags : [...item.flags, "duplicate"],
              // The same dish at the same price: a page photographed twice.
              include: item.include && !twins.some((i) => price(i) === price(item)),
            },
      )
    }
  }
  return { currency: base.currency ?? next.currency, categories, notes: [...new Set([...base.notes, ...next.notes])].slice(0, 10) }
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

/** Flags that ask the owner to look. "on_menu" only explains why an item is unticked. */
const needsCheck = (item: DraftItem) => item.include && item.flags.some((f) => f !== "on_menu")

export function countNeedingCheck(menu: DraftMenu): number {
  return menu.categories.reduce((n, cat) => n + cat.items.filter(needsCheck).length, 0)
}

/** What stops this item from being added, or null. */
function itemProblem(item: DraftItem, categoryName: string): string | null {
  const name = item.name.trim()
  const where = name ? ` for ${name}` : ""
  const sizes = item.variants.map((v) => v.label.trim().toLowerCase())
  if (!name) return `Give every item a name${categoryName.trim() ? ` (in ${categoryName.trim()})` : ""}.`
  if (sizes.length === 1) return `Add a second size${where}, or remove the size.`
  if (sizes.some((s) => !s)) return `Name every size${where}.`
  if (new Set(sizes).size < sizes.length) return `Give each size a different name${where}.`
  if (!hasValidPrice(item)) return `Enter a price like 650 or 650.50${where}.`
  return null
}

/** Ticked items that are flagged, or that can't be added as they are. */
export function idsToCheck(menu: DraftMenu): string[] {
  return menu.categories.flatMap((cat) =>
    cat.items.filter((i) => needsCheck(i) || (i.include && itemProblem(i, cat.name) !== null)).map((i) => i.id),
  )
}

/** Problems that block adding (the server rejects the same things). */
export function validateDraft(menu: DraftMenu): string[] {
  const problems: string[] = []
  for (const cat of menu.categories) {
    const included = cat.items.filter((i) => i.include)
    if (included.length > 0 && !cat.name.trim()) problems.push("Give every category a name.")
    for (const item of included) {
      const problem = itemProblem(item, cat.name)
      if (problem) problems.push(problem)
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
