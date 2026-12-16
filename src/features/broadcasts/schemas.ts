import { z } from "zod"
import {
  BODY_MAX,
  BROADCAST_CHANNELS,
  BROADCAST_SEGMENTS,
  TITLE_MAX,
} from "@/lib/engines/notification/broadcast-core"

/** Owner's composer (V2, M9). `sendAt` is a local wall-clock time in the restaurant's time zone. */
export const createBroadcastSchema = z
  .object({
    restaurantId: z.uuid(),
    segment: z.enum(BROADCAST_SEGMENTS),
    channels: z.array(z.enum(BROADCAST_CHANNELS)).min(1, "Choose how to send it.").max(2),
    title: z.string().trim().min(1, "Write a short title.").max(TITLE_MAX, `Keep the title under ${TITLE_MAX} characters.`),
    body: z.string().trim().min(1, "Write the message.").max(BODY_MAX, `Keep the message under ${BODY_MAX} characters.`),
    when: z.enum(["now", "later"]),
    sendAt: z.string().trim().max(16).optional(),
  })
  .superRefine((d, ctx) => {
    if (d.when === "later" && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(d.sendAt ?? "")) {
      ctx.addIssue({ code: "custom", path: ["sendAt"], message: "Pick a date and time." })
    }
  })

export const broadcastIdSchema = z.object({ id: z.uuid() })

export const audienceSchema = z.object({ restaurantId: z.uuid() })

export const emailOffersSchema = z.object({ restaurantId: z.uuid(), granted: z.boolean() })

export const unsubscribeSchema = z.object({ token: z.uuid() })
