"use server"

import { refresh } from "next/cache"
import { type ActionResult, zodFieldErrors } from "@/lib/action-result"
import {
  createCustomerProfile,
  deleteCustomerProfile,
  getVerificationStatus,
  isCustomersEnabled,
  startWhatsappVerification,
  updateCustomerProfile,
  type VerificationStatus,
} from "@/lib/engines/identity"
import { customerProfileSchema, verificationRequestSchema } from "./schemas"

/*
 * Customer actions (V2, M4). Customers have no login: the engine identifies them by their httpOnly
 * cookie and every RPC is keyed by its hash, so a request can only ever touch its own profile.
 */

const OFF: ActionResult = { ok: false, error: "This feature isn't available." }

export async function createCustomerProfileAction(): Promise<ActionResult> {
  if (!isCustomersEnabled()) return OFF
  const result = await createCustomerProfile()
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  return { ok: true }
}

export async function updateCustomerProfileAction(input: unknown): Promise<ActionResult> {
  if (!isCustomersEnabled()) return OFF
  const parsed = customerProfileSchema.safeParse(input)
  if (!parsed.success) {
    const fieldErrors = zodFieldErrors(parsed.error.issues)
    return { ok: false, error: Object.values(fieldErrors)[0] ?? "Check the form.", fieldErrors }
  }
  const result = await updateCustomerProfile(parsed.data)
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  return { ok: true, message: result.message }
}

export async function startVerificationAction(): Promise<
  ActionResult<{ requestId: string; code: string; link: string; expiresAt: string }>
> {
  if (!isCustomersEnabled()) return OFF
  const result = await startWhatsappVerification()
  if (!result.ok) return { ok: false, error: result.error }
  return { ok: true, data: result.data }
}

export async function verificationStatusAction(input: unknown): Promise<ActionResult<VerificationStatus>> {
  if (!isCustomersEnabled()) return OFF
  const parsed = verificationRequestSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Not found." }
  const status = await getVerificationStatus(parsed.data.requestId)
  if (status === "verified") refresh()
  return { ok: true, data: status }
}

export async function deleteCustomerProfileAction(): Promise<ActionResult> {
  if (!isCustomersEnabled()) return OFF
  const result = await deleteCustomerProfile()
  if (!result.ok) return { ok: false, error: result.error }
  refresh()
  return { ok: true, message: result.message }
}
