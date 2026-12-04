import { expect, test } from "@playwright/test"
import { adminClient } from "./support/fixtures"

// One shared fixture whose subscription the tests flip: run serially, and on one project
// only — parallel projects would cancel each other's activation. Redirects don't depend
// on the viewport.
test.describe.configure({ mode: "serial" })
const ONLY_PROJECT = "desktop"

/**
 * Subscription entitlement lifecycle (spec §17), guest-facing half:
 * expired restaurant → every public surface redirects home with zero leak;
 * reactivation through the QR short-link restores it immediately.
 * Fixture is idempotent and always left in the expired state.
 */
const SLUG = "e2e-expired-cafe"
const NAME = "E2E Expired Cafe"

async function ensureExpired() {
  const admin = adminClient()
  const { data: plan } = await admin.from("plans").select("id").eq("slug", "starter").single()
  if (!plan) throw new Error("starter plan missing")
  const { data: existing } = await admin.from("restaurants").select("id").eq("slug", SLUG).maybeSingle()
  let id = existing?.id as string | undefined
  if (!id) {
    const { data: created, error } = await admin
      .from("restaurants")
      .insert({
        slug: SLUG,
        name: NAME,
        city: "Lahore",
        phone: "+923009876543",
        address: "E2E street",
        status: "active",
        is_published: true,
      })
      .select("id")
      .single()
    if (error && error.code !== "23505") throw error
    if (created) id = created.id
    if (!id) {
      const { data: raced } = await admin.from("restaurants").select("id").eq("slug", SLUG).single()
      id = raced?.id
    }
    // QR code entry point — like a printed code on the wall.
    const { data: existingAp } = await admin.from("access_points").select("id").eq("code", "e2eexpcafe").maybeSingle()
    if (!existingAp) {
      await admin.from("access_points").insert({
        restaurant_id: id,
        code: "e2eexpcafe",
        label: "E2E expired QR",
        destination: "profile",
        is_active: true,
      })
    }
  }
  // Always end expired: cancel anything current and insert an expired trial.
  await admin
    .from("restaurant_subscriptions")
    .update({ status: "cancelled" })
    .eq("restaurant_id", id)
    .in("status", ["trialing", "active", "past_due"])
  await admin.from("restaurant_subscriptions").insert({
    restaurant_id: id,
    plan_id: plan.id,
    status: "expired",
    trial_started_at: new Date(Date.now() - 40 * 86_400_000).toISOString(),
    trial_ends_at: new Date(Date.now() - 10 * 86_400_000).toISOString(),
  })
  return id as string
}

async function activate(id: string) {
  const admin = adminClient()
  const { data: plan } = await admin.from("plans").select("id").eq("slug", "starter").single()
  await admin
    .from("restaurant_subscriptions")
    .update({ status: "cancelled" })
    .eq("restaurant_id", id)
    .in("status", ["trialing", "active", "past_due"])
  await admin.from("restaurant_subscriptions").insert({
    restaurant_id: id,
    plan_id: plan!.id,
    status: "active",
    current_period_start: new Date().toISOString(),
    current_period_end: new Date(Date.now() + 30 * 86_400_000).toISOString(),
  })
}

test.beforeAll(async ({}, info) => {
  test.skip(info.project.name !== ONLY_PROJECT, "mutates a shared fixture; run once")
  await ensureExpired()
})

test.afterAll(async ({}, info) => {
  if (info.project.name === ONLY_PROJECT) await ensureExpired()
})

test("expired profile shows the friendly unavailable page with no restaurant data", async ({ page }) => {
  await page.goto(`/b/${SLUG}`)
  await expect(page).toHaveURL(/\/unavailable$/, { timeout: 15_000 })
  await expect(page.getByRole("heading", { name: "This page is taking a short break" })).toBeVisible()
  await expect(page.getByText(NAME)).toHaveCount(0)
})

test("expired menu, play and feedback all land on the unavailable page", async ({ page }) => {
  for (const path of [`/b/${SLUG}/menu`, `/b/${SLUG}/play`, `/feedback/${SLUG}`]) {
    await page.goto(path)
    await expect(page).toHaveURL(/\/unavailable$/, { timeout: 15_000 })
    await expect(page.getByText(NAME)).toHaveCount(0)
  }
})

test("expired QR code lands on the unavailable page; approval restores it immediately", async ({ page }) => {
  await page.goto("/t/e2eexpcafe")
  await expect(page).toHaveURL(/\/unavailable$/, { timeout: 15_000 })

  // Admin approves a payment → active subscription; the same printed code works again.
  const id = await ensureExpired()
  await activate(id)
  // Activated straight in the DB (no Server Action to expire the page cache), so check the
  // QR route itself: it re-checks entitlement on every scan and now points at the live page.
  const res = await page.request.get("/t/e2eexpcafe", { maxRedirects: 0 })
  expect(res.status()).toBe(302)
  expect(res.headers().location).toMatch(new RegExp(`/b/${SLUG}$`))
})
