import "server-only"
import { cookies } from "next/headers"
import { isV2Enabled } from "@/config/flags"
import { friendlyDbError } from "@/lib/errors"
import { rateLimit } from "@/lib/security/rate-limit"
import { getClientIp, hashIdentifier } from "@/lib/security/request"
import { createAdminClient } from "@/lib/supabase/admin"
import { sessionCookieOptions } from "@/lib/supabase/options"
import type { EventHandler } from "@/lib/engines/events"
import { getWhatsAppProvider, type InboundTextMessage } from "@/lib/whatsapp"
import {
  CUSTOMER_COOKIE,
  codesInMessage,
  hashVerificationCode,
  newVerificationCode,
  parseCustomerCookie,
  verificationMessage,
  type CustomerStage,
} from "./customer"
import { DEVICE_COOKIE_MAX_AGE, hashDeviceSecret, newDeviceSecret } from "./device"

/**
 * Customer half of the Identity engine (V2, M4; docs/v2/M4-customers-plan.md). Owns customers,
 * customer_devices, verification_requests and consents. Customers have no Supabase Auth user:
 * the browser holds an httpOnly cookie and every call goes through service-role RPCs keyed by
 * its hash. Nothing here is reachable while V2_CUSTOMERS is off (pages 404, actions refuse).
 */

type Result<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; field?: string }

export function isCustomersEnabled(): boolean {
  return isV2Enabled("CUSTOMERS")
}

export type CustomerProfile = {
  id: string
  stage: CustomerStage
  name: string | null
  whatsapp: string | null
  verifiedAt: string | null
  email: string | null
  birthMonth: number | null
  birthDay: number | null
}

type CustomerRow = {
  id: string
  stage: CustomerStage
  name: string | null
  whatsapp: string | null
  verified_at: string | null
  email: string | null
  birth_month: number | null
  birth_day: number | null
}

function toProfile(row: unknown): CustomerProfile | null {
  if (!row || typeof row !== "object") return null
  const r = row as CustomerRow
  return {
    id: r.id,
    stage: r.stage,
    name: r.name,
    whatsapp: r.whatsapp,
    verifiedAt: r.verified_at,
    email: r.email,
    birthMonth: r.birth_month,
    birthDay: r.birth_day,
  }
}

const UNAVAILABLE = "Profiles aren't available right now. Please try again later."
const GONE = "We couldn't find your profile. Create it again to continue."

async function readSecretHash(): Promise<string | null> {
  const secret = parseCustomerCookie((await cookies()).get(CUSTOMER_COOKIE)?.value)
  return secret ? hashDeviceSecret(secret) : null
}

/** The customer this browser opted in as, or null. */
export async function getCurrentCustomer(): Promise<CustomerProfile | null> {
  const hash = await readSecretHash()
  const admin = createAdminClient()
  if (!hash || !admin) return null
  const { data, error } = await admin.rpc("customer_get", { p_secret_hash: hash })
  if (error) throw new Error(`Failed to load customer: ${error.message}`)
  return toProfile(data)
}

/** Opt-in: creates the customer and sets the cookie. Returns the existing one if already set. */
export async function createCustomerProfile(): Promise<Result<CustomerProfile>> {
  const existing = await getCurrentCustomer()
  if (existing) return { ok: true, data: existing }
  const admin = createAdminClient()
  if (!admin) return { ok: false, error: UNAVAILABLE }
  // Guests on one restaurant Wi-Fi share an address, so the limit is generous.
  if (!(await rateLimit(`customer:create:${hashIdentifier(await getClientIp())}`, 30, 60 * 60))) {
    return { ok: false, error: "Too many new profiles from this network. Please try again later." }
  }
  const secret = newDeviceSecret()
  const { data, error } = await admin.rpc("customer_create", { p_secret_hash: hashDeviceSecret(secret) })
  const profile = toProfile(data)
  if (error || !profile) return { ok: false, error: error ? friendlyDbError(error, "customers.create") : UNAVAILABLE }
  ;(await cookies()).set(CUSTOMER_COOKIE, secret, {
    httpOnly: true,
    secure: sessionCookieOptions.secure,
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE,
  })
  return { ok: true, data: profile, message: "Profile created." }
}

export type ProfileInput = { name: string | null; email: string | null; birthMonth: number | null; birthDay: number | null }

export async function updateCustomerProfile(input: ProfileInput): Promise<Result<CustomerProfile>> {
  const hash = await readSecretHash()
  const admin = createAdminClient()
  if (!admin) return { ok: false, error: UNAVAILABLE }
  if (!hash) return { ok: false, error: GONE }
  const { data, error } = await admin.rpc("customer_update_profile", {
    p_secret_hash: hash,
    p_name: input.name ?? "",
    p_email: input.email ?? "",
    // null clears the birthday; the generated types don't mark the arguments nullable.
    p_birth_month: input.birthMonth as number,
    p_birth_day: input.birthDay as number,
  })
  if (error) {
    if (error.message === "not_found") return { ok: false, error: GONE }
    return { ok: false, error: friendlyDbError(error, "customers.update") }
  }
  return { ok: true, data: toProfile(data) ?? undefined, message: "Saved." }
}

/**
 * The guest's per-restaurant marketing consent (consents.grant / revoke), from this browser.
 * `push` covers engagement notifications from that restaurant (reminders, birthday treats, broadcasts);
 * `email_marketing` covers its broadcasts by email (M9) and needs an email address on the profile.
 */
export async function setRestaurantConsent(
  restaurantId: string,
  type: "push" | "email_marketing",
  granted: boolean,
): Promise<Result> {
  const hash = await readSecretHash()
  const admin = createAdminClient()
  if (!admin) return { ok: false, error: UNAVAILABLE }
  if (!hash) return { ok: false, error: GONE }
  const { error } = await admin.rpc("customer_set_consent", {
    p_secret_hash: hash,
    p_restaurant: restaurantId,
    p_type: type,
    p_granted: granted,
    p_source: "prompt",
  })
  if (error) {
    if (error.message === "not_found") return { ok: false, error: GONE }
    if (error.message === "email_required") return { ok: false, error: "Add your email address to your profile first." }
    return { ok: false, error: friendlyDbError(error, "customers.consent") }
  }
  return { ok: true }
}
/**
 * visit.recorded (V2, M7): a guest with a profile opened a restaurant's page or their card.
 * At most once per guest, restaurant and local day (the RPC's idempotency key). Never throws:
 * counting a visit must not break the page.
 */
export async function recordVisit(restaurantId: string, source: "page" | "card"): Promise<boolean> {
  try {
    const hash = await readSecretHash()
    const admin = createAdminClient()
    if (!hash || !admin) return false
    const { data, error } = await admin.rpc("identity_record_visit", {
      p_secret_hash: hash,
      p_restaurant: restaurantId,
      p_source: source,
    })
    if (error) {
      console.error("[identity] record visit failed", error.message)
      return false
    }
    return data === true
  } catch (error) {
    console.error("[identity] record visit failed", error)
    return false
  }
}
/** Wipes the profile on every browser and forgets this one. */
export async function deleteCustomerProfile(): Promise<Result> {
  const hash = await readSecretHash()
  const admin = createAdminClient()
  if (!admin) return { ok: false, error: UNAVAILABLE }
  const jar = await cookies()
  if (hash) {
    const { error } = await admin.rpc("customer_delete", { p_secret_hash: hash })
    if (error) return { ok: false, error: friendlyDbError(error, "customers.delete") }
  }
  jar.delete(CUSTOMER_COOKIE)
  return { ok: true, message: "Your profile was deleted." }
}

// ---------------------------------------------------------------------------------------------
// WhatsApp verification: the guest sends a code to Mooko's number, Meta's webhook delivers it.
// ---------------------------------------------------------------------------------------------

export function isWhatsAppConfigured(): boolean {
  return getWhatsAppProvider() !== null
}

export type VerificationStart = { requestId: string; code: string; link: string; expiresAt: string }

export async function startWhatsappVerification(): Promise<Result<VerificationStart>> {
  const provider = getWhatsAppProvider()
  const admin = createAdminClient()
  if (!provider || !admin) return { ok: false, error: "WhatsApp verification isn't set up yet." }
  const customer = await getCurrentCustomer()
  const hash = await readSecretHash()
  if (!customer || !hash) return { ok: false, error: GONE }
  if (!(await rateLimit(`customer:verify:${customer.id}`, 5, 15 * 60))) {
    return { ok: false, error: "Too many codes. Please wait a few minutes." }
  }
  // A 6-character code can clash with another live code; one retry is plenty.
  for (let attempt = 0; attempt < 2; attempt++) {
    const code = newVerificationCode()
    const { data, error } = await admin.rpc("customer_start_verification", {
      p_secret_hash: hash,
      p_code_hash: hashVerificationCode(code),
    })
    if (error?.code === "23505") continue
    if (error || !data) return { ok: false, error: error ? friendlyDbError(error, "customers.verify.start") : UNAVAILABLE }
    const started = data as { request_id: string; expires_at: string }
    return {
      ok: true,
      data: {
        requestId: started.request_id,
        code,
        link: provider.chatLink(verificationMessage(code)),
        expiresAt: started.expires_at,
      },
    }
  }
  return { ok: false, error: "Please try again." }
}

export type VerificationStatus = "pending" | "verified" | "expired" | "cancelled" | "not_found"

export async function getVerificationStatus(requestId: string): Promise<VerificationStatus> {
  const hash = await readSecretHash()
  const admin = createAdminClient()
  if (!hash || !admin) return "not_found"
  const { data, error } = await admin.rpc("customer_verification_status", { p_secret_hash: hash, p_request: requestId })
  if (error) throw new Error(`Failed to load verification: ${error.message}`)
  return (data ?? "not_found") as VerificationStatus
}

export type InboundOutcome = "verified" | "merged" | "already" | "duplicate" | "no_match" | "expired" | "limited"

/**
 * customers.completeVerificationFromInbound. Matches a code in the message to a pending request;
 * the message text itself is never stored. Idempotent on Meta's message id.
 */
export async function completeVerificationFromInbound(message: InboundTextMessage): Promise<InboundOutcome> {
  const admin = createAdminClient()
  if (!admin) throw new Error("Service role client unavailable")
  const codes = codesInMessage(message.text)
  if (codes.length === 0) return "no_match"
  // Guests with a WhatsApp username may have no visible number: their user id stands in for it.
  const sender = message.from ?? message.userId
  if (!sender) return "no_match"
  if (!(await rateLimit(`customer:inbound:${hashIdentifier(sender)}`, 10, 60 * 60))) return "limited"
  let outcome: InboundOutcome = "no_match"
  for (const code of codes) {
    const { data, error } = await admin.rpc("customer_complete_verification", {
      p_code_hash: hashVerificationCode(code),
      // Either may be null; the generated types don't mark the arguments nullable.
      p_whatsapp: message.from as string,
      p_message_id: message.id,
      p_whatsapp_user: message.userId as string,
    })
    if (error) throw new Error(`Verification failed: ${error.message}`)
    outcome = data as InboundOutcome
    if (outcome !== "no_match") break
  }
  return outcome
}

/** GET handshake from Meta. */
export function verifyWhatsAppSubscription(params: URLSearchParams): string | null {
  return getWhatsAppProvider()?.verifySubscription(params) ?? null
}

/**
 * POST from Meta. 401 on a bad signature; 200 once every message was handled, so Meta retries
 * (safely, by message id) only when something failed.
 */
export async function handleWhatsAppWebhook(rawBody: string, signature: string | null): Promise<number> {
  const provider = getWhatsAppProvider()
  if (!provider) return 404
  const messages = provider.parseWebhook(rawBody, signature)
  if (messages === null) return 401
  for (const message of messages) await completeVerificationFromInbound(message)
  return 200
}

// ---------------------------------------------------------------------------------------------
// Event handlers
// ---------------------------------------------------------------------------------------------

/**
 * customers.listBirthdays as events: on schedule.daily for the first of a month, one
 * customer.birthday per customer born that month. schedule.daily fires once per restaurant;
 * the event key (customer + month) makes the repeats no-ops.
 */
export function registerIdentityHandlers(subscribe: (type: string, handler: string, fn: EventHandler) => void): void {
  subscribe("schedule.daily", "identity.onDailyBirthdays", async (event) => {
    if (!isCustomersEnabled()) return
    const date = typeof event.payload.date === "string" ? event.payload.date : ""
    if (!/^\d{4}-\d{2}-01$/.test(date)) return
    const admin = createAdminClient()
    if (!admin) throw new Error("Service role client unavailable")
    const { error } = await admin.rpc("customer_publish_birthdays", { p_date: date })
    if (error) throw new Error(`customer_publish_birthdays failed: ${error.message}`)
  })
}