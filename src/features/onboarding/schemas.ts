import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"
import { isValidSlug } from "@/features/restaurants/slug"
import { normalizePhone } from "@/lib/phone"

/** Step 1 (/register): who you are. */
export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(120, "Name is too long."),
  email: emailSchema,
  terms: z.literal("on", { error: "Please accept the terms to continue." }),
  /** Honeypot: hidden from people, filled by naive bots. Must stay empty. */
  website: z.string().max(0).optional().default(""),
})

/** Step 2 (/onboarding): your restaurant. */
export const restaurantSignupSchema = z.object({
  name: z.string().trim().min(2, "Enter your restaurant's name.").max(80, "Name is too long."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine(isValidSlug, "Use 3–48 lowercase letters, numbers and single hyphens (some words are reserved)."),
  categoryId: z.union([z.uuid(), z.literal("")]).transform((v) => (v ? v : null)),
  city: z.string().trim().min(2, "Enter your city.").max(80, "City is too long."),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return ""
      const e164 = normalizePhone(v)
      if (!e164) {
        ctx.addIssue({ code: "custom", message: "Enter a valid phone number, e.g. 0300 1234567." })
        return z.NEVER
      }
      return e164
    }),
  address: z.string().trim().max(300, "Address is too long.").default(""),
})
