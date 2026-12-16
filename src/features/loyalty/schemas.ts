import { z } from "zod"

const uuid = z.uuid()
const label = (max: number, what: string) =>
  z.string().trim().min(1, `Enter ${what}.`).max(max, `Use ${max} characters or fewer.`)
const status = z.enum(["active", "paused"])

export const stampCardSchema = z
  .object({
    restaurantId: uuid,
    template: z.enum(["visit", "buy_x"]),
    stampsRequired: z.number().int().min(2, "Use 2 to 30 stamps.").max(30, "Use 2 to 30 stamps."),
    rewardLabel: label(60, "the reward"),
    itemLabel: z.string().trim().max(40, "Use 40 characters or fewer.").transform((v) => v || null),
    cooldownHours: z.number().int().min(0).max(72),
    dailyCap: z.number().int().min(1).max(10),
    stampExpiryDays: z.number().int().min(30, "Use 30 to 730 days.").max(730, "Use 30 to 730 days.").nullable(),
    rewardValidDays: z.number().int().min(1, "Use 1 to 365 days.").max(365, "Use 1 to 365 days."),
    branchIds: z.array(uuid).max(100),
    status,
  })
  .superRefine((v, ctx) => {
    if (v.template === "buy_x" && !v.itemLabel) {
      ctx.addIssue({ code: "custom", path: ["itemLabel"], message: "Enter what guests buy, e.g. coffees." })
    }
  })

export const perkSchema = z.object({
  restaurantId: uuid,
  kind: z.enum(["perk_birthday", "perk_profile"]),
  rewardLabel: label(60, "the reward"),
  rewardValidDays: z.number().int().min(1, "Use 1 to 365 days.").max(365, "Use 1 to 365 days."),
  status,
})

/** A scanned or typed card code. `branchId` only from the dashboard (the counter uses its device's branch). */
const counter = { code: z.string().trim().min(1, "Scan or type the code.").max(80), branchId: uuid.nullable() }
export const counterOpenSchema = z.object(counter)
export const counterStampSchema = z.object({ ...counter, key: uuid })
export const counterRedeemSchema = z.object({ ...counter, rewardId: uuid })

export const restaurantSlugSchema = z.object({ slug: z.string().trim().toLowerCase().min(1).max(80) })
