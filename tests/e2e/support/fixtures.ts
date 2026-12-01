import { createClient } from "@supabase/supabase-js"
import { expect, type Locator, type Page } from "@playwright/test"

/**
 * Fill and verify, retrying until the value sticks. Under parallel load, hydration
 * can re-render between Playwright's select-all and insert, appending instead of
 * replacing text.
 */
export async function fillStable(field: Locator, value: string) {
  await expect(async () => {
    await field.fill(value)
    await expect(field).toHaveValue(value, { timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
}

/**
 * Stable E2E fixtures on the staging project (idempotent; never deleted, so the
 * append-only audit trail stays intact). Uses the service role from .env.local.
 */
export const E2E = {
  ownerEmail: "e2e-owner@test.mooko.app",
  managerEmail: "e2e-manager@test.mooko.app",
  staffEmail: "e2e-staff@test.mooko.app",
  outsiderEmail: "e2e-outsider@test.mooko.app",
  restaurantSlug: "e2e-cafe",
  otherRestaurantSlug: "e2e-other-cafe",
}

/** Saved sessions written by auth.setup.ts and reused by specs. */
export const AUTH_FILES = {
  owner: "tests/e2e/.auth/owner.json",
  manager: "tests/e2e/.auth/manager.json",
  staff: "tests/e2e/.auth/staff.json",
  outsider: "tests/e2e/.auth/outsider.json",
  /** Super Admin with an MFA-verified (AAL2) session. */
  admin: "tests/e2e/.auth/admin.json",
} as const

export const ADMIN_EMAIL = "e2e-admin@test.mooko.app"
export const STATUS_RESTAURANT_SLUG = "e2e-status-cafe"

export function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("E2E needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY")
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}

export async function ensureUser(email: string, fullName: string) {
  const admin = adminClient()
  const { data } = await admin.from("profiles").select("id").eq("email", email).maybeSingle()
  if (data) return data.id as string
  const created = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  })
  if (created.error) throw created.error
  return created.data.user.id
}

/** Sign in through the real /auth/callback route using a one-time token hash. */
export async function signIn(page: Page, email: string, next = "/dashboard") {
  const admin = adminClient()
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email })
  if (error) throw error
  const tokenHash = data.properties.hashed_token
  await page.goto(
    `/auth/callback?token_hash=${encodeURIComponent(tokenHash)}&type=magiclink&next=${encodeURIComponent(next)}`,
  )
}
