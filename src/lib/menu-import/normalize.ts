import { MAX_VARIANTS } from "@/features/menu/schemas"
import { MENU_TAGS, type MenuTag } from "@/features/menu/tags"
import { normKey } from "@/features/menu-import/draft-ops"
import {
  IMPORT_LIMITS,
  TEXT_LIMITS,
  type DraftCategory,
  type DraftItem,
  type DraftMenu,
  type ItemFlag,
} from "@/features/menu-import/schema"
import { minorToMajorInput, parseMajorToMinor } from "@/lib/money"

/** One page of model output after coercing it to known shapes. Prices are integer minor units. */
export type ExtractedPage = {
  isMenu: boolean
  currency: string | null
  categories: { name: string; items: ExtractedItem[] }[]
  notes: string[]
  /** Place of its file in the upload. */
  file?: number
}

export type ExtractedItem = {
  name: string
  description: string
  priceMinor: number | null
  sizes: { label: string; priceMinor: number }[]
  sizesTrimmed: boolean
  tags: MenuTag[]
  uncertain: boolean
  reason: string | null
}

const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/g
const ACRONYMS = ["BBQ", "BLT", "XL", "XXL", "KFC"]

export function cleanText(value: unknown, max: number): string {
  if (typeof value !== "string") return ""
  return value.replace(CONTROL_CHARS, " ").replace(/\s+/g, " ").trim().slice(0, max).trim()
}

/** Menus are often printed in capitals: "CHICKEN TIKKA PIZZA" becomes "Chicken Tikka Pizza". */
export function smartCase(text: string): string {
  if (text.length < 4 || !/[A-Z]/.test(text) || /[a-z]/.test(text)) return text
  let out = text.toLowerCase().replace(/(^|[\s\-/(&.,])([a-z])/g, (_m, sep: string, ch: string) => sep + ch.toUpperCase())
  for (const acronym of ACRONYMS) out = out.replace(new RegExp(`\\b${acronym}\\b`, "gi"), acronym)
  return out
}

/** "450", "1,250", "Rs. 1,250/-" → minor units (string arithmetic); null unless a positive price. */
export function toMinor(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null
  // Drop any mark before the number ("Rs.", "PKR") and the "/-" suffix, then keep digits, dot, comma.
  const text = String(value)
    .replace(/^[^\d]*/, "")
    .replace(/\/-\s*$/, "")
    .replace(/[^\d.,]/g, "")
  const minor = parseMajorToMinor(text)
  return minor !== null && minor > 0 && minor <= 1_000_000_000 ? minor : null
}

const CURRENCY_ALIASES: Record<string, string> = { RS: "PKR", "RS.": "PKR", "₨": "PKR", $: "USD", "£": "GBP", "€": "EUR" }

export function mapCurrency(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  const key = raw.trim().toUpperCase()
  if (!key) return null
  if (CURRENCY_ALIASES[key]) return CURRENCY_ALIASES[key]
  return /^[A-Z]{3}$/.test(key) ? key : null
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** The model's answer → a safe ExtractedPage. Malformed items are dropped, never fatal. */
export function coerceExtraction(raw: unknown): ExtractedPage {
  const page: ExtractedPage = { isMenu: false, currency: null, categories: [], notes: [] }
  if (!isRecord(raw)) return page
  page.currency = mapCurrency(raw.currency)
  if (Array.isArray(raw.notes)) page.notes = raw.notes.map((n) => cleanText(n, 300)).filter(Boolean).slice(0, 10)

  for (const rc of Array.isArray(raw.categories) ? raw.categories : []) {
    if (!isRecord(rc)) continue
    const name = smartCase(cleanText(rc.name, TEXT_LIMITS.categoryName)) || "Menu"
    const items: ExtractedItem[] = []
    for (const ri of Array.isArray(rc.items) ? rc.items : []) {
      if (!isRecord(ri)) continue
      const itemName = smartCase(cleanText(ri.name, TEXT_LIMITS.itemName))
      if (!itemName) continue
      const sizes = new Map<string, { label: string; priceMinor: number }>()
      for (const rv of Array.isArray(ri.sizes) ? ri.sizes : []) {
        if (!isRecord(rv)) continue
        const label = cleanText(rv.label, TEXT_LIMITS.sizeLabel)
        const priceMinor = toMinor(rv.price)
        if (label && priceMinor !== null && !sizes.has(label.toLowerCase())) sizes.set(label.toLowerCase(), { label, priceMinor })
      }
      const allSizes = [...sizes.values()]
      const tags = Array.isArray(ri.tags) ? MENU_TAGS.filter((t) => (ri.tags as unknown[]).includes(t)) : []
      items.push({
        name: itemName,
        description: cleanText(ri.description, TEXT_LIMITS.description),
        priceMinor: toMinor(ri.price),
        sizes: allSizes.slice(0, MAX_VARIANTS),
        sizesTrimmed: allSizes.length > MAX_VARIANTS,
        tags,
        uncertain: ri.uncertain === true,
        reason: cleanText(ri.uncertain_reason, 300) || null,
      })
    }
    if (items.length > 0) page.categories.push({ name, items })
  }
  page.isMenu = raw.is_menu !== false && page.categories.length > 0
  return page
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2
}

/** Merges pages into one reviewable draft: same-named categories join; flags mark what to check. */
export function buildDraft(pages: ExtractedPage[], idGen: () => string = () => crypto.randomUUID()): { menu: DraftMenu; warnings: string[] } {
  const warnings: string[] = []
  const merged = new Map<string, { name: string; items: (ExtractedItem & { page?: number })[] }>()
  for (const page of pages) {
    for (const cat of page.categories) {
      const key = normKey(cat.name) || cat.name
      const existing = merged.get(key)
      const items = cat.items.map((i) => ({ ...i, page: page.file }))
      if (existing) existing.items.push(...items)
      else merged.set(key, { name: cat.name, items })
    }
  }

  let total = 0
  const categories: DraftCategory[] = []
  for (const cat of merged.values()) {
    if (categories.length >= IMPORT_LIMITS.maxCategories) {
      warnings.push(`Only the first ${IMPORT_LIMITS.maxCategories} categories are shown.`)
      break
    }
    const room = IMPORT_LIMITS.maxItems - total
    if (room <= 0) {
      warnings.push(`Only the first ${IMPORT_LIMITS.maxItems} items are shown.`)
      break
    }
    const slice = cat.items.slice(0, room)
    if (slice.length < cat.items.length) warnings.push(`Some items in "${cat.name}" were left out because the menu is very large.`)
    total += slice.length

    const items: DraftItem[] = slice.map((it) => {
      const flags: ItemFlag[] = []
      let price = it.priceMinor
      let sizes = it.sizes
      // One size is just a price; two or more replace the price (the cheapest becomes it on save).
      if (sizes.length === 1) {
        price = price ?? sizes[0]!.priceMinor
        sizes = []
      }
      if (sizes.length === 0 && price === null) flags.push("missing_price")
      if (it.uncertain) flags.push("unclear")
      if (it.sizesTrimmed) flags.push("sizes_trimmed")
      return {
        id: idGen(),
        name: it.name,
        description: it.description,
        price: sizes.length === 0 && price !== null ? minorToMajorInput(price) : "",
        variants: sizes.map((s) => ({ label: s.label, price: minorToMajorInput(s.priceMinor) })),
        tags: it.tags,
        include: true,
        flags,
        note: it.uncertain ? it.reason : null,
        page: it.page,
      }
    })

    // Same name twice in a category: flag both; an exact repeat (re-photographed page) starts unticked.
    const seen = new Map<string, string[]>()
    for (const item of items) {
      const key = normKey(item.name)
      const sig = JSON.stringify([item.price, item.variants])
      const prior = seen.get(key) ?? []
      if (prior.length > 0) {
        if (!item.flags.includes("duplicate")) item.flags.push("duplicate")
        const first = items.find((o) => o !== item && normKey(o.name) === key)
        if (first && !first.flags.includes("duplicate")) first.flags.push("duplicate")
        if (prior.includes(sig)) item.include = false
      }
      seen.set(key, [...prior, sig])
    }

    // A stray extra or missing digit is the usual misread.
    const priced = items
      .map((i) => ({ item: i, minor: i.variants.length ? null : parseMajorToMinor(i.price) }))
      .filter((p): p is { item: DraftItem; minor: number } => p.minor !== null)
    if (priced.length >= 4) {
      const mid = median(priced.map((p) => p.minor))
      for (const p of priced) if (p.minor > mid * 5 || p.minor * 5 < mid) p.item.flags.push("price_outlier")
    }

    categories.push({ id: idGen(), name: cat.name, items })
  }

  const currency = pages.map((p) => p.currency).find((c): c is string => c !== null) ?? null
  const notes = [...new Set(pages.flatMap((p) => p.notes))].slice(0, 10)
  return { menu: { currency, categories, notes }, warnings }
}
