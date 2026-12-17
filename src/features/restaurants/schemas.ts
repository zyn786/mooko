import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"
import { optionalEmail, optionalHttpsUrl, optionalPhone, optionalReviewUrl, optionalText } from "@/lib/validation"
import { isValidSlug, SLUG_PATTERN, RESERVED_SLUGS } from "./slug"

/**
 * Profile page sections (?tab=). Lives here, not in the "use client" profile-sections module:
 * a server component importing a value from a client module gets a client reference, not the array.
 */
export const PROFILE_SECTIONS = ["details", "hours", "wifi", "social", "sections"] as const
export type ProfileSectionKey = (typeof PROFILE_SECTIONS)[number]

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Web address must be at least 3 characters.")
  .max(48, "Web address must be 48 characters or fewer.")
  .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens.")
  .refine((s) => !RESERVED_SLUGS.has(s), "That web address is reserved.")
  .refine(isValidSlug, "That web address is not allowed.")

export const restaurantProfileSchema = z.object({
  restaurantId: z.uuid(),
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  slug: slugSchema,
  description: optionalText(1000, "Description"),
  categoryId: z
    .string()
    .trim()
    .transform((v) => (v.length === 0 ? null : v))
    .refine((v) => v === null || z.uuid().safeParse(v).success, "Choose a category."),
  phone: optionalPhone,
  email: optionalEmail,
  website: optionalHttpsUrl("Website"),
  address: optionalText(300, "Address"),
  city: optionalText(80, "City"),
  googleMapsUrl: optionalHttpsUrl("Google Maps link"),
  googleReviewUrl: optionalReviewUrl("Google review link"),
  logoUrl: optionalHttpsUrl("Logo"),
  coverUrl: optionalHttpsUrl("Cover image"),
  /** Not sent by the profile form: publishing saves on its own (setRestaurantPublished). */
  isPublished: z.boolean().optional(),
})

export type RestaurantProfileInput = z.input<typeof restaurantProfileSchema>

export const branchSchema = z.object({
  restaurantId: z.uuid(),
  branchId: z.uuid().optional(),
  requestId: requestIdSchema,
  name: z.string().trim().min(1, "Branch name is required.").max(80),
  address: optionalText(300, "Address"),
  city: optionalText(80, "City"),
  phone: optionalPhone,
})

export type BranchInput = z.input<typeof branchSchema>
