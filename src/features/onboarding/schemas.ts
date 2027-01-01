import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"
import { optionalHttpsUrl, optionalReviewUrl, optionalText } from "@/lib/validation"
import { MAX_TABLES } from "./setup"

/** Step 1 (/register): who you are. */
export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name.").max(120, "Name is too long."),
  email: emailSchema,
  terms: z.literal("on", { error: "Please accept the terms to continue." }),
  /** Honeypot: hidden from people, filled by naive bots. Must stay empty. */
  website: z.string().max(0).optional().default(""),
})

/** "Name your place": creates the café, or saves these three things on an existing one. */
export const placeSchema = z.object({
  restaurantId: z.uuid().optional(),
  name: z.string().trim().min(2, "Enter your café's name.").max(80, "Name is too long."),
  city: optionalText(80, "City"),
  logoUrl: optionalHttpsUrl("Logo").optional(),
})

export const restaurantIdSchema = z.object({ restaurantId: z.uuid() })

export const tableCodesSchema = z.object({
  restaurantId: z.uuid(),
  tables: z.number().int().min(1, "Choose at least one table.").max(MAX_TABLES, `Up to ${MAX_TABLES} tables at a time.`),
})

export const reviewLinkSchema = z.object({
  restaurantId: z.uuid(),
  url: optionalReviewUrl("Google review link").refine((v) => v !== null, "Paste your Google review link."),
})
