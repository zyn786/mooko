import { z } from "zod"
import { requestIdSchema } from "@/lib/idempotency"

export const ACCESS_KINDS = ["qr", "nfc"] as const
export const DESTINATIONS = ["profile", "menu"] as const

export const createAccessPointSchema = z.object({
  restaurantId: z.uuid(),
  requestId: requestIdSchema,
  label: z.string().trim().min(1, "Give it a name, e.g. Table 4 or Counter.").max(60),
  kind: z.enum(ACCESS_KINDS),
  destination: z.enum(DESTINATIONS),
})

export const updateAccessPointSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
  label: z.string().trim().min(1).max(60),
  destination: z.enum(DESTINATIONS),
  isActive: z.boolean(),
})

export const deleteAccessPointSchema = z.object({
  restaurantId: z.uuid(),
  id: z.uuid(),
})
