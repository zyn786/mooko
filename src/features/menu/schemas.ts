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

export const itemSchema = z.object({
  restaurantId: z.uuid(),
  itemId: z.uuid().optional(),
  requestId: requestIdSchema,
  categoryId: z.uuid("Choose a category."),
  name: z.string().trim().min(1, "Item name is required.").max(80),
  description: optionalText(500, "Description"),
  price: z
    .string()
    .trim()
    .transform((value, ctx) => {
      const minor = parseMajorToMinor(value)
      if (minor === null) {
        ctx.addIssue({ code: "custom", message: "Enter a price like 650 or 650.50." })
        return z.NEVER
      }
      return minor
    }),
  imageUrl: optionalHttpsUrl("Image"),
  isAvailable: z.boolean(),
  isVisible: z.boolean(),
  isFeatured: z.boolean().default(false),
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
