import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"
import { optionalEmail, optionalPhone, optionalText } from "@/lib/validation"
import { FEEDBACK_HIGHLIGHTS, PHONE_MESSAGE } from "./constants"

const rating = z.coerce.number().int().min(1, "Choose 1 to 5 stars.").max(5)
/** 0 / empty / missing = not rated. */
const optionalRating = z.preprocess(
  (v) => v ?? 0,
  z.coerce
    .number()
    .int()
    .min(0)
    .max(5)
    .transform((v) => (v === 0 ? null : v)),
)

export const submitFeedbackSchema = z
  .object({
    restaurantId: z.uuid(),
    requestId: requestIdSchema,
    overall: rating,
    food: optionalRating,
    service: optionalRating,
    atmosphere: optionalRating,
    /** Ticked topics; duplicates dropped. */
    highlights: z
      .array(z.enum(FEEDBACK_HIGHLIGHTS))
      .max(FEEDBACK_HIGHLIGHTS.length)
      .optional()
      .default([])
      .transform((v) => [...new Set(v)]),
    // Missing keys count as empty (the sheet doesn't send email any more). `prefault` runs "" through
    // the transforms, so the result is null like an empty field.
    message: optionalText(2000, "Message").prefault(""),
    contactName: optionalText(80, "Name").prefault(""),
    contactEmail: optionalEmail.prefault(""),
    contactPhone: optionalPhone.prefault(""),
    /** Honeypot: hidden from people, filled by naive bots. Must stay empty. */
    website: z.string().max(0).optional().default(""),
  })
  .superRefine((v, ctx) => {
    // Contact details are optional ("Reply to me later"), but a name alone gives nobody to reply to.
    if (v.contactName && !v.contactPhone && !v.contactEmail) {
      ctx.addIssue({ code: "custom", path: ["contactPhone"], message: PHONE_MESSAGE })
    }
  })

export const FEEDBACK_STATUSES = ["new", "reviewed", "archived"] as const
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number]

export const setStatusSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
  status: z.enum(FEEDBACK_STATUSES),
})

export const markAllReviewedSchema = z.object({ restaurantId: z.uuid() })

export const feedbackFilterSchema = z.object({
  status: z.enum([...FEEDBACK_STATUSES, "all"]).catch("new"),
  rating: z.enum(["all", "low", "mid", "high"]).catch("all"),
  sort: z.enum(["newest", "oldest", "lowest"]).catch("newest"),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  /** Free-text search in the guest's comment. */
  q: z.string().trim().max(80).catch("").default(""),
})
export type FeedbackFilter = z.infer<typeof feedbackFilterSchema>
