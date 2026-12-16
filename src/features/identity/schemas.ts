import { z } from "zod"

const uuid = z.uuid()
const pin = z.string().regex(/^\d{4}$/, "Enter 4 digits.")
const shortName = z.string().trim().min(1, "Enter a name.").max(40, "Use 40 characters or fewer.")

export const addCounterStaffSchema = z.object({
  restaurantId: uuid,
  name: shortName,
  branchIds: z.array(uuid).max(100),
  pin,
})

export const setCounterPinSchema = z.object({ memberId: uuid, pin })
export const counterMemberSchema = z.object({ memberId: uuid })

export const registerDeviceSchema = z.object({
  restaurantId: uuid,
  branchId: uuid,
  label: shortName,
})
export const deviceSchema = z.object({ deviceId: uuid })

export const pinSignInSchema = z.object({ memberId: uuid, pin })
export const counterAvailabilitySchema = z.object({ itemId: uuid, isAvailable: z.boolean() })

export const confirmIdentitySchema = z.object({ next: z.string().max(512) })
