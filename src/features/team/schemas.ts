import { z } from "zod"
import { emailSchema } from "@/features/auth/schemas"

/** V1 team roles. Staff (D19): menu availability + read-only feedback, optional branch scope. */
export const V1_TEAM_ROLES = ["owner", "manager", "staff"] as const
export type TeamRole = (typeof V1_TEAM_ROLES)[number]

export const inviteMemberSchema = z.object({
  restaurantId: z.uuid(),
  email: emailSchema,
  fullName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : undefined)),
  role: z.enum(V1_TEAM_ROLES),
})

export const changeRoleSchema = z.object({
  memberId: z.uuid(),
  role: z.enum(V1_TEAM_ROLES),
})

export const setMemberBranchesSchema = z.object({
  memberId: z.uuid(),
  /** Empty = all branches. */
  branchIds: z.array(z.uuid()).max(50),
})

export const setMemberActiveSchema = z.object({
  memberId: z.uuid(),
  active: z.boolean(),
})
