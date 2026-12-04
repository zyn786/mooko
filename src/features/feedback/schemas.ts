import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"
import { optionalEmail, optionalPhone, optionalText } from "@/lib/validation"
import { CONTACT_REQUIRED_MESSAGE } from "./constants"

export { CONTACT_REQUIRED_MESSAGE }

const rating = z.coerce.number().int().min(1, "Choose 1 to 5 stars.").max(5)
/** 0 / empty = not rated. */
const optionalRating = z.coerce
  .number()
  .int()
  .min(0)
  .max(5)
  .transform((v) => (v === 0 ? null : v))

export const submitFeedbackSchema = z
  .object({
    restaurantId: z.uuid(),
    requestId: requestIdSchema,
    overall: rating,
    food: optionalRating,
    service: optionalRating,
    atmosphere: optionalRating,
    message: optionalText(2000, "Message"),
    contactName: optionalText(80, "Name"),
    contactEmail: optionalEmail,
    contactPhone: optionalPhone,
    /** Guest ticked "may contact me": then a phone or email is required. */
    contactConsent: z.boolean().optional().default(false),
    /** Honeypot: hidden from people, filled by naive bots. Must stay empty. */
    website: z.string().max(0).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.contactConsent && !v.contactPhone && !v.contactEmail) {
      ctx.addIssue({ code: "custom", path: ["contactPhone"], message: CONTACT_REQUIRED_MESSAGE })
      ctx.addIssue({ code: "custom", path: ["contactEmail"], message: CONTACT_REQUIRED_MESSAGE })
    }
  })

export const FEEDBACK_STATUSES = ["new", "reviewed", "archived"] as const
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]

export const setStatusSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
  status: z.enum(FEEDBACK_STATUSES),
})

export const feedbackFilterSchema = z.object({
  status: z.enum([...FEEDBACK_STATUSES, "all"]).catch("new"),
  rating: z.enum(["all", "low", "mid", "high"]).catch("all"),
  sort: z.enum(["newest", "oldest", "lowest"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  /** Free-text search in the guest's comment. */
  q: z.string().trim().max(80).catch("").default(""),
})
export type FeedbackFilter = z.infer<typeof feedbackFilterSchema>
