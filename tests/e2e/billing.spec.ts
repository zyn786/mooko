import { expect, test } from "@playwright/test"
import { adminClient, AUTH_FILES } from "./support/fixtures"

/**
 * Manual-payment journey (spec §17 steps 11–18) through the real UI:
 * owner on a trial picks a plan + yearly billing, sees the fixed amount and the
 * configured payment details, submits a reference → pending (nothing activates) →
 * SUPER_ADMIN approves → owner sees an active subscription.
 * Mutates e2e-cafe's billing state, so it runs once (desktop) and serially.
 */
test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.describe.configure({ mode: "serial" })
test.use({ storageState: AUTH_FILES.owner })

const PLAN_SLUG = "e2e-billing-plan"
const PLAN_NAME = "E2E Billing Plan"
const METHOD_NAME = "E2E Bank Transfer"

async function setFixturesActive(active: boolean) {
  const admin = adminClient()
  const { data: plan } = await admin.from("plans").select("id").eq("slug", PLAN_SLUG).maybeSingle()
  if (plan) {
    await admin.from("plans").update({ is_active: active }).eq("id", plan.id)
  } else if (active) {
    const { error } = await admin.from("plans").insert({
      slug: PLAN_SLUG,
      name: PLAN_NAME,
      price_minor: 250_000,
      price_yearly_minor: 2_500_000,
      currency: "PKR",
      billing_period: "monthly",
      features: ["E2E feature one", "E2E feature two"],
      is_active: true,
      sort_order: 999,
    })
    if (error) throw error
  }
  const { data: method } = await admin.from("payment_methods").select("id").eq("name", METHOD_NAME).maybeSingle()
  if (method) {
    await admin.from("payment_methods").update({ is_active: active }).eq("id", method.id)
  } else if (active) {
    const { error } = await admin.from("payment_methods").insert({
      name: METHOD_NAME,
      bank_name: "E2E Bank",
      account_holder: "Mooko Test",
      account_number: "0001234567",
      currency: "PKR",
      is_active: true,
      sort_order: 999,
    })
    if (error) throw error
  }
}

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "desktop", "mutates e2e-cafe billing; run once")
})
test.beforeAll(async () => setFixturesActive(true))
// Inactive fixtures never show to real owners or on /pricing.
test.afterAll(async () => setFixturesActive(false))

test("owner submits a payment; admin approves; subscription becomes active", async ({ page, browser }) => {
  const reference = `E2E-${Date.now().toString(36).toUpperCase()}`

  await page.goto("/dashboard/settings/billing")
  await expect(page.getByText("Your Mooko free trial is active.")).toBeVisible({ timeout: 20_000 })

  // Plan card shows both prices and its feature list.
  const card = page.getByRole("button", { name: new RegExp(PLAN_NAME) })
  await expect(card).toContainText("E2E feature one")
  await card.click()
  await expect(card).toHaveAttribute("aria-pressed", "true")

  // Yearly billing → the amount is fixed by the plan, not typed by the owner.
  await page.getByRole("radio", { name: /year/ }).click()
  const amount = page.getByLabel("Amount to pay")
  await expect(amount).toHaveAttribute("readonly", "")
  await expect(amount).toHaveValue(/25,000/)

  // Configured payment details with copy buttons.
  await page.getByRole("radio", { name: new RegExp(METHOD_NAME) }).check()
  await expect(page.getByText("0001234567")).toBeVisible()
  await expect(page.getByRole("button", { name: "Copy account number" }).first()).toBeVisible()

  await page.getByLabel("Transaction / reference ID").fill(reference)
  await page.getByRole("button", { name: "Submit for verification" }).click()

  // Pending: nothing activates, and a second submission isn't offered.
  await expect(page.getByRole("heading", { name: "Your payment is being reviewed." })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole("button", { name: "Submit for verification" })).toHaveCount(0)
  await expect(page.getByText(reference).first()).toBeVisible()

  // SUPER_ADMIN verifies.
  const adminCtx = await browser.newContext({ storageState: AUTH_FILES.admin })
  const a = await adminCtx.newPage()
  await a.goto("/super-admin/payments")
  const row = a.getByRole("row").filter({ hasText: reference })
  await expect(row).toBeVisible({ timeout: 20_000 })
  await row.getByRole("link").first().click()
  await expect(a.getByText(`${PLAN_NAME} (yearly)`)).toBeVisible()
  await a.getByRole("button", { name: /Approve & activate/ }).click()
  await a.getByRole("alertdialog").getByRole("button", { name: "Approve & activate" }).click()
  await expect(a.getByText(/Payment approved/).first()).toBeVisible({ timeout: 20_000 })
  await adminCtx.close()

  await page.reload()
  await expect(page.getByText("Your subscription is active.")).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(reference).first()).toBeVisible()
  await expect(page.getByText("Approved").first()).toBeVisible()
})
