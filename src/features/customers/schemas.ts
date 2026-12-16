import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

/** Name, optional email, optional birthday (month and day only, both or neither). */
export const customerProfileSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name.").max(60, "Use 60 characters or fewer."),
    email: z.union([z.literal(""), emailSchema]).transform((v) => v || null),
    birthMonth: z.number().int().min(1).max(12).nullable(),
    birthDay: z.number().int().min(1).max(31).nullable(),
  })
  .superRefine((v, ctx) => {
    if ((v.birthMonth === null) !== (v.birthDay === null)) {
      ctx.addIssue({ code: "custom", path: ["birthday"], message: "Choose both the day and the month, or neither." })
    } else if (v.birthMonth !== null && v.birthDay !== null && v.birthDay > DAYS_IN_MONTH[v.birthMonth - 1]) {
      ctx.addIssue({ code: "custom", path: ["birthday"], message: "That day doesn't exist in this month." })
    }
  })

export const verificationRequestSchema = z.object({ requestId: z.uuid() })
