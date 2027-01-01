import { z } from "zod"

const tag = z.string().regex(/^[a-hj-km-np-z2-9]{10}$/i)
const note = z.string().trim().max(140).nullable()

export const placeOrderSchema = z.object({
  tag,
  clientKey: z.uuid(),
  note,
  items: z
    .array(
      z.object({
        menuItemId: z.uuid(),
        variant: z.string().trim().min(1).max(60).nullable(),
        qty: z.number().int().min(1).max(20),
        note,
      }),
    )
    .min(1)
    .max(20),
})

export const orderIdSchema = z.object({ orderId: z.uuid() })

export const liveOrdersSchema = z.object({ restaurantId: z.uuid(), branchId: z.uuid().nullable() })

export const newOrderCountSchema = z.object({ restaurantId: z.uuid() })

export const advanceOrderSchema = z.object({
  orderId: z.uuid(),
  to: z.enum(["preparing", "served", "paid", "cancelled"]),
  reason: z.string().trim().max(140).nullable(),
})

export const voidOrderSchema = z.object({ orderId: z.uuid(), reason: z.string().trim().min(3).max(140) })

const label = z.string().trim().min(1, "Give the table a name.").max(40, "Up to 40 characters.")

export const createTableSchema = z.object({ restaurantId: z.uuid(), branchId: z.uuid(), label })

export const updateTableSchema = z.object({
  restaurantId: z.uuid(),
  tableId: z.uuid(),
  label: label.optional(),
  active: z.boolean().optional(),
  newTag: z.boolean().optional(),
})

export const deleteTableSchema = z.object({ restaurantId: z.uuid(), tableId: z.uuid() })

export const counterAlertsSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({
    p256dh: z.string().regex(/^[A-Za-z0-9_-]{40,200}={0,2}$/),
    auth: z.string().regex(/^[A-Za-z0-9_-]{16,50}={0,2}$/),
  }),
  platform: z.enum(["android", "ios", "desktop", "other"]),
})
