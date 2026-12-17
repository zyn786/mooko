import { z } from "zod"
import { optionalPhone } from "@/lib/validation"

export const notificationPrefsSchema = z.object({
  feedbackEmail: z.boolean().default(true),
  feedbackLowOnly: z.boolean().default(false),
})
export type NotificationPrefs = z.infer<typeof notificationPrefsSchema>

export function parseNotificationPrefs(value: unknown): NotificationPrefs {
  const raw = value && typeof value === "object" ? value : {}
  const parsed = notificationPrefsSchema.safeParse(raw)
  return parsed.success ? parsed.data : { feedbackEmail: true, feedbackLowOnly: false }
}

export const restaurantSettingsSchema = z.object({
  restaurantId: z.uuid(),
  timezone: z.string().min(1).max(64),
})

/** Feedback email alerts (Feedback page). */
export const feedbackAlertsSchema = notificationPrefsSchema.extend({ restaurantId: z.uuid() })

export const accountSchema = z.object({
  fullName: z.string().trim().min(1, "Enter your name.").max(120),
  phone: optionalPhone,
})
