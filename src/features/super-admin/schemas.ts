import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"
import { slugSchema } from "@/features/restaurants/schemas"

export const createRestaurantSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  slug: slugSchema,
  categoryId: z.uuid("Choose a category."),
  ownerEmail: emailSchema,
  ownerName: z.string().trim().max(120).optional().transform((v) => (v ? v : undefined)),
})

export type CreateRestaurantInput = z.input<typeof createRestaurantSchema>

export const RESTAURANT_STATUSES = ["pending", "active", "suspended", "archived"] as const

export const setStatusSchema = z.object({
  restaurantId: z.uuid(),
  status: z.enum(RESTAURANT_STATUSES),
  reason: z.string().trim().max(500).optional(),
})
