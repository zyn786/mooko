import { z } from "zod"

const b64url = (min: number, max: number) =>
  z
    .string()
    .regex(/^[A-Za-z0-9_-]+={0,2}$/, "Invalid key")
    .min(min)
    .max(max)

/** A browser PushSubscription (toJSON()) plus the platform it came from. */
export const pushSubscribeSchema = z.object({
  restaurantId: z.uuid(),
  endpoint: z
    .url()
    .max(1000)
    .refine((u) => u.startsWith("https://"), "Push endpoints are https"),
  keys: z.object({ p256dh: b64url(40, 200), auth: b64url(16, 50) }),
  platform: z.enum(["android", "ios", "desktop", "other"]),
  offers: z.boolean(),
})

export const pushUnsubscribeSchema = z.object({ endpoint: z.url().max(1000) })

export const offersConsentSchema = z.object({ restaurantId: z.uuid(), granted: z.boolean() })

export const guestRuleSchema = z.object({
  restaurantId: z.uuid(),
  ruleKey: z.string().regex(/^[a-z][a-z0-9_]{1,40}$/),
  enabled: z.boolean(),
})

export const weeklyDigestSchema = z.object({ restaurantId: z.uuid(), enabled: z.boolean() })
