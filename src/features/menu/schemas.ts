import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"
import { parseMajorToMinor } from "@/lib/money"
import { optionalHttpsUrl, optionalText } from "@/lib/validation"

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
  })
  .transform((data, ctx) => {
    const PRICE_HINT = "Enter a price like 650 or 650.50."
    if (data.variants.length === 0) {
      const price = parseMajorToMinor(data.price)
      if (price === null) {
        ctx.addIssue({ code: "custom", path: ["price"], message: PRICE_HINT })
        return z.NEVER
      }
      return { ...data, price, variants: [] as { label: string; price_minor: number }[] }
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
    return { ...data, price: Math.min(...variants.map((v) => v.price_minor)), variants }
  })
export type ItemInput = z.input<typeof itemSchema>

export const deleteSchema = z.object({ restaurantId: z.uuid(), id: z.uuid() })

export const moveSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
  direction: z.enum(["up", "down"]),
})

export const availabilitySchema = z.object({
  restaurantId: z.uuid(),
  itemId: z.uuid(),
  isAvailable: z.boolean(),
})

/** Show/hide or feature/unfeature one item. At least one flag. */
export const itemFlagsSchema = z
  .object({
    restaurantId: z.uuid(),
    itemId: z.uuid(),
    isVisible: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
  })
  .refine((v) => v.isVisible !== undefined || v.isFeatured !== undefined, "Nothing to change.")

export const categoryVisibilitySchema = z.object({
  restaurantId: z.uuid(),
  categoryId: z.uuid(),
  isVisible: z.boolean(),
})

/** Full new order: every category of the menu, or every item of one category. */
export const reorderSchema = z.object({
  restaurantId: z.uuid(),
  categoryId: z.uuid().optional(),
  ids: z.array(z.uuid()).min(1).max(500),
})

export const moveToCategorySchema = z.object({
  restaurantId: z.uuid(),
  itemId: z.uuid(),
  categoryId: z.uuid(),
})

/** A deleted item row sent back for undo. Same limits as the DB; RLS, FKs and CHECKs apply on insert. */
export const restoreItemSchema = z.object({
  restaurantId: z.uuid(),
  row: z.object({
    id: z.uuid(),
    category_id: z.uuid(),
    name: z.string().trim().min(1).max(80),
    description: z.string().max(500).nullable(),
    image_url: z.string().url().max(2048).nullable(),
    price_minor: z.number().int().min(0).max(100_000_000_000),
    currency: z.string().length(3),
    is_available: z.boolean(),
    is_visible: z.boolean(),
    is_featured: z.boolean(),
    serving_size: z.string().max(40).nullable(),
    prep_minutes: z.number().int().min(1).max(240).nullable(),
    calories_kcal: z.number().int().min(0).max(10000).nullable(),
    variants: z
      .array(z.object({ label: z.string().min(1).max(30), price_minor: z.number().int().min(0) }).strict())
      .max(MAX_VARIANTS),
    sort_order: z.number().int().min(0).max(100_000),
  }),
})
