import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"

/** V1 dashboard roles. `staff` exists in the DB for the V2 terminal but is not offered. */
export const V1_TEAM_ROLES = ["owner", "manager"] as const

export const inviteMemberSchema = z.object({
  restaurantId: z.uuid(),
  email: emailSchema,
  fullName: z.string().trim().max(120).optional().transform((v) => (v ? v : undefined)),
  role: z.enum(V1_TEAM_ROLES),
})

export const changeRoleSchema = z.object({
  memberId: z.uuid(),
  role: z.enum(V1_TEAM_ROLES),
})

export const setMemberActiveSchema = z.object({
  memberId: z.uuid(),
  active: z.boolean(),
})
