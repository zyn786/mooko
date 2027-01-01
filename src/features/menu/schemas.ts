import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"
import { parseMajorToMinor } from "@/lib/money"
import { optionalHttpsUrl, optionalText } from "@/lib/validation"
import { MENU_TAGS } from "./tags"
import { FEATURED_BADGES } from "./featured"

export const categorySchema = z.object({
  restaurantId: z.uuid(),
  categoryId: z.uuid().optional(),
  requestId: requestIdSchema,
  name: z.string().trim().min(1, "Category name is required.").max(60),
  description: optionalText(300, "Description"),
  isVisible: z.boolean(),
})

/** Optional whole number typed into a text box: "" → null. */
const optionalWholeNumber = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .default("")
    .transform((value, ctx) => {
      if (!value) return null
      const n = /^\d{1,6}$/.test(value) ? Number(value) : NaN
      if (!Number.isInteger(n) || n < min || n > max) {
        ctx.addIssue({ code: "custom", message: `${label} must be a whole number from ${min} to ${max}.` })
        return z.NEVER
      }
      return n
    })

export const MAX_VARIANTS = 6

export const itemSchema = z
  .object({
    restaurantId: z.uuid(),
    itemId: z.uuid().optional(),
    requestId: requestIdSchema,
    categoryId: z.uuid("Choose a category."),
    name: z.string().trim().min(1, "Item name is required.").max(80),
    description: optionalText(500, "Description"),
    /** Single price; ignored when the item has sizes (the cheapest size becomes the price). */
    price: z.string().trim().default(""),
    /** Optional regular price before a discount (single-price items only). */
    regularPrice: z.string().trim().default(""),
    servingSize: z.string().default("").pipe(optionalText(40, "Serving size")),
    prepMinutes: optionalWholeNumber("Prep time", 1, 240),
    calories: optionalWholeNumber("Calories", 0, 10000),
    variants: z
      .array(
        z.object({
          label: z.string().trim().min(1, "Name this size.").max(30, "Keep size names to 30 characters."),
          price: z.string().trim(),
        }),
      )
      .max(MAX_VARIANTS, `Up to ${MAX_VARIANTS} sizes.`)
      .default([]),
    imageUrl: optionalHttpsUrl("Image"),
    isAvailable: z.boolean(),
    isVisible: z.boolean(),
    isFeatured: z.boolean().default(false),
    /** Label on the guest Featured card; ignored (saved as none) when the item isn't featured. */
    featuredBadge: z.enum(FEATURED_BADGES).nullable().default(null),
    /** Deduped and put in MENU_TAGS order (the DB checks the same set). */
    tags: z
      .array(z.enum(MENU_TAGS))
      .max(MENU_TAGS.length)
      .default([])
      .transform((tags) => MENU_TAGS.filter((t) => tags.includes(t))),
  })
  .transform((data, ctx) => {
    const PRICE_HINT = "Enter a price like 650 or 650.50."
    if (data.variants.length === 0) {
      const price = parseMajorToMinor(data.price)
      if (price === null) {
        ctx.addIssue({ code: "custom", path: ["price"], message: PRICE_HINT })
        return z.NEVER
      }
      let regularPrice: number | null = null
      if (data.regularPrice) {
        regularPrice = parseMajorToMinor(data.regularPrice)
        if (regularPrice === null) {
          ctx.addIssue({ code: "custom", path: ["regularPrice"], message: PRICE_HINT })
          return z.NEVER
        }
        if (regularPrice <= price) {
          ctx.addIssue({
            code: "custom",
            path: ["regularPrice"],
            message: "The regular price must be higher than the price guests pay.",
          })
          return z.NEVER
        }
      }
      return { ...data, price, regularPrice, variants: [] as { label: string; price_minor: number }[] }
    }

    if (data.variants.length === 1) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: "Add at least two sizes, or remove sizes." })
      return z.NEVER
    }
    const seen = new Set<string>()
    const variants: { label: string; price_minor: number }[] = []
    data.variants.forEach((v, i) => {
      const key = v.label.toLowerCase()
      if (seen.has(key))
        ctx.addIssue({ code: "custom", path: ["variants", i, "label"], message: "Each size needs its own name." })
      seen.add(key)
      const minor = parseMajorToMinor(v.price)
      if (minor === null) ctx.addIssue({ code: "custom", path: ["variants", i, "price"], message: PRICE_HINT })
      else variants.push({ label: v.label, price_minor: minor })
    })
    if (variants.length !== data.variants.length || seen.size !== data.variants.length) return z.NEVER
    // No discount price with sizes (the DB check agrees).
    return { ...data, price: Math.min(...variants.map((v) => v.price_minor)), regularPrice: null, variants }
  })
export type ItemInput = z.input<typeof itemSchema>

export const deleteSchema = z.object({ restaurantId: z.uuid(), id: z.uuid() })

export const moveSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
  direction: z.enum(["up", "down"]),
})

/** Drag to reorder: the full new order. `parentId` is the category (items) or omitted (categories). */
export const reorderSchema = z.object({
  restaurantId: z.uuid(),
  parentId: z.uuid().optional(),
  ids: z.array(z.uuid()).min(1).max(500),
})

export const categoryBulkSchema = z.object({
  restaurantId: z.uuid(),
  categoryId: z.uuid(),
  value: z.boolean(),
})

/** Mark one category sold out or available. `itemIds` (undo) limits the change to those items. */
export const categoryAvailabilitySchema = categoryBulkSchema.extend({
  itemIds: z.array(z.uuid()).min(1).max(500).optional(),
})

export const availabilitySchema = z.object({
  restaurantId: z.uuid(),
  itemId: z.uuid(),
  isAvailable: z.boolean(),
})

/** Dishes saved in the guest's browser (localStorage), so anything could be in here. */
export const savedDishesSchema = z.object({
  cafes: z
    .array(z.object({ slug: z.string().trim().toLowerCase().min(1).max(80), ids: z.array(z.string().max(64)).max(200) }))
    .max(20),
})
