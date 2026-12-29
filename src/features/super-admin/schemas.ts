import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"
import { slugSchema } from "@/features/restaurants/schemas"
import { parseMajorToMinor } from "@/lib/money"
import { optionalPhone, optionalText } from "@/lib/validation"

export const createRestaurantSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  slug: slugSchema,
  categoryId: z.uuid("Choose a category."),
  ownerEmail: emailSchema,
  ownerName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined)),
  phone: optionalPhone.prefault(""),
  city: optionalText(80, "City").prefault(""),
  address: optionalText(300, "Address").prefault(""),
  /** true = starts approved (active); false = pending, approve later from its page. */
  approve: z.boolean().prefault(false),
})

export type CreateRestaurantInput = z.input<typeof createRestaurantSchema>

export const RESTAURANT_STATUSES = ["pending", "active", "suspended", "archived"] as const

export const setStatusSchema = z.object({
  restaurantId: z.uuid(),
  status: z.enum(RESTAURANT_STATUSES),
  reason: z.string().trim().max(500).optional(),
})

export const adminListFilterSchema = z.object({
  q: z.string().max(60).catch(""),
  status: z.enum([...RESTAURANT_STATUSES, "all"]).catch("all"),
  /** Follow-up views: overview cards and the list's filter chips (AdminPlanFilter). */
  plan: z.enum(["none", "trial-ending", "never-scanned", "not-live"]).nullable().catch(null),
  sort: z.enum(["newest", "oldest", "name"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
})

const kebab = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Enter a short web name, e.g. coffee-shop.")
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens.")
  .max(40, "Keep it under 40 characters.")

// Written messages for every rule the admin forms can hit (Zod's defaults read
// "Too small: expected string to have >=2 characters").
const displayName = z.string().trim().min(2, "Name must be at least 2 characters.").max(60, "Keep the name under 60 characters.")
const sortOrder = z.coerce
  .number({ error: "Enter a whole number." })
  .int("Enter a whole number.")
  .min(0, "Use 0 or more.")
  .max(10000, "Use 10,000 or less.")

export const categorySchema = z.object({
  id: z.uuid().optional(),
  slug: kebab,
  name: displayName,
  sortOrder,
  isActive: z.boolean(),
})

const limit = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null
    const n = Number(v)
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000) {
      ctx.addIssue({ code: "custom", message: "Whole number, or blank for unlimited." })
      return z.NEVER
    }
    return n
  })

export const PLAN_LIMIT_KEYS = ["branches", "menu_items", "access_points", "team_members"] as const

/**
 * V2 limits, shown only while their feature is on (table tags: V2_ORDERS, broadcasts a month:
 * V2_BROADCASTS). A save keeps the stored value of every key the form didn't show.
 */
export const V2_PLAN_LIMIT_KEYS = ["tables", "broadcasts_per_month"] as const
export type V2PlanLimitKey = (typeof V2_PLAN_LIMIT_KEYS)[number]

export const planSchema = z.object({
  id: z.uuid().optional(),
  slug: kebab,
  name: displayName,
  description: z
    .string()
    .trim()
    .max(300, "Keep the description under 300 characters.")
    .transform((v) => v || null),
  price: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const minor = parseMajorToMinor(v || "0")
      if (minor === null) {
        ctx.addIssue({ code: "custom", message: "Enter a price like 2500." })
        return z.NEVER
      }
      return minor
    }),
  billingPeriod: z.enum(["monthly", "yearly", "one_time"]),
  priceYearly: z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (!v) return null
      const minor = parseMajorToMinor(v)
      if (minor === null || minor <= 0) {
        ctx.addIssue({ code: "custom", message: "Enter a yearly price like 25000, or leave blank." })
        return z.NEVER
      }
      return minor
    }),
  limits: z.object(
    Object.fromEntries(PLAN_LIMIT_KEYS.map((k) => [k, limit])) as Record<(typeof PLAN_LIMIT_KEYS)[number], typeof limit>,
  ),
  /** Only the V2 keys the form showed; absent keys keep their stored value. */
  v2Limits: z.object({ tables: limit.optional(), broadcasts_per_month: limit.optional() }).default({}),
  /** One feature per line; blank lines dropped. */
  features: z
    .string()
    .max(2000)
    .default("")
    .transform((v) =>
      v
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.string().max(120, "Keep each feature under 120 characters.")).max(20, "Up to 20 features.")),
  isActive: z.boolean(),
  sortOrder,
})

const limitField = z
  .union([z.literal(""), z.coerce.number().int("Whole numbers only.").min(0, "Can't be negative.").max(1_000_000, "Use 1,000,000 or less.")])
  .optional()
  .transform((v) => (v === "" || v === undefined ? undefined : v))

/** Super Admin: set plan, status, renewal date and (Chain) custom limits in place. */
export const setSubscriptionSchema = z
  .object({
    restaurantId: z.uuid(),
    planId: z.uuid("Choose a plan."),
    status: z.enum(["trialing", "active", "past_due", "suspended"]),
    renewsOn: z
      .string()
      .trim()
      .transform((v) => v || null)
      .refine((v) => v === null || /^\d{4}-\d{2}-\d{2}$/.test(v), "Use a valid date."),
    useCustomLimits: z.boolean(),
    limits: z.object({
      branches: limitField,
      menu_items: limitField,
      team_members: limitField,
      access_points: limitField,
    }),
    note: z.string().trim().max(500, "Keep the note under 500 characters."),
  })
  .superRefine((d, ctx) => {
    if ((d.status === "trialing" || d.status === "past_due") && !d.renewsOn) {
      ctx.addIssue({
        code: "custom",
        path: ["renewsOn"],
        message: d.status === "trialing" ? "Set when the trial ends." : "Set when payment was due (grace runs 7 days from it).",
      })
    }
  })

export const endSubscriptionSchema = z.object({
  restaurantId: z.uuid(),
  subscriptionId: z.uuid(),
  status: z.enum(["cancelled", "expired", "past_due"]),
})

export const addOwnerSchema = z.object({ restaurantId: z.uuid(), email: emailSchema })
export const grantAdminSchema = z.object({ email: emailSchema })
export const revokeAdminSchema = z.object({ userId: z.uuid() })

export const contactStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["new", "handled"]),
})
