import { createClient } from "@supabase/supabase-js"
import { expect, type Locator, type Page } from "@playwright/test"

/**
 * The menu builder's item/category editor: an inline pane on wide screens (≥1024 px),
 * a sheet (dialog) on tablets and phones. Both are named "New item", "Edit category", …
 */
export function menuEditor(page: Page): Locator {
  const name = /^(New|Edit) (item|category)$/
  return page.getByRole("dialog", { name }).or(page.getByRole("complementary", { name }))
}

/** Deletes a category from the builder: ⋯ → Delete category → confirm. */
export async function deleteMenuCategory(page: Page, name: string) {
  await page.getByRole("button", { name: `More actions for ${name}` }).first().click()
  await page.getByRole("menuitem", { name: "Delete category" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete category" }).click()
  await expect(page.getByText("Category deleted.")).toBeVisible({ timeout: 15_000 })
}

/**
 * Fill and verify, retrying until the value sticks. Under parallel load, hydration
 * can re-render between Playwright's select-all and insert, appending instead of
 * replacing text.
 */
export async function fillStable(field: Locator, value: string, enables?: Locator) {
  await expect(async () => {
    // Text typed before hydration is in the DOM but unseen by the form: retype until it counts.
    await field.fill("")
    await field.fill(value)
    await expect(field).toHaveValue(value, { timeout: 1_000 })
    if (enables) await expect(enables).toBeEnabled({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
}

/** Click until `target` shows (a click before hydration does nothing). */
export async function openUntilVisible(trigger: Locator, target: Locator) {
  await expect(async () => {
    if (!(await target.isVisible())) await trigger.click()
    await expect(target).toBeVisible({ timeout: 1_000 })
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
  /** Stress fixture: long Urdu/English name, 150 items with photos, 3 branches, 10 team members. */
  bigOwnerEmail: "e2e-big-owner@test.mooko.app",
  bigRestaurantSlug: "e2e-big-cafe",
  bigRestaurantName: "کیفے لاہور · The Extraordinarily Long Chai House",
}

/** Saved sessions written by auth.setup.ts and reused by specs. */
export const AUTH_FILES = {
  owner: "tests/e2e/.auth/owner.json",
  manager: "tests/e2e/.auth/manager.json",
  staff: "tests/e2e/.auth/staff.json",
  outsider: "tests/e2e/.auth/outsider.json",
  big: "tests/e2e/.auth/big.json",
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
  await page.goto(`/auth/callback?token_hash=${encodeURIComponent(tokenHash)}&type=magiclink&next=${encodeURIComponent(next)}`)
}
