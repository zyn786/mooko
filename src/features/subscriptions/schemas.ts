import { z } from "zod"

export const paymentSchema = z.object({
  restaurantId: z.uuid(),
  planId: z.uuid(),
  methodId: z.uuid(),
  amount: z.string().min(1, "Enter the amount you paid."),
  currency: z.string().regex(/^[A-Z]{3}$/),
  interval: z.enum(["monthly", "yearly", "one_time"]),
  reference: z.string().trim().min(3, "Enter the transaction/reference ID.").max(120),
  paymentDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the payment date.")
    .optional()
    .or(z.literal("")),
  proofPath: z.string().trim().max(500).optional().or(z.literal("")),
  note: z.string().trim().max(1000).optional().or(z.literal("")),
})
