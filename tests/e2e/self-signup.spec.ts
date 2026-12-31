import { expect, test, type Page } from "@playwright/test"
import { adminClient, ensureUser, fillStable, signIn } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test("register: validation keeps typed values; terms required; bots get no email", async ({ page }) => {
  await page.goto("/register")
  await expect(page.getByRole("heading", { level: 1, name: "Register your restaurant" })).toBeVisible()
  await noHorizontalOverflow(page)

  await fillStable(page.getByLabel("Your name"), "Ayesha Khan")
  await fillStable(page.getByLabel("Work email"), "not-an-email")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByText("Enter a valid email address.")).toBeVisible()
  await expect(page.getByText("Please accept the terms to continue.")).toBeVisible()
  // A failed attempt never wipes what was typed.
  await expect(page.getByLabel("Your name")).toHaveValue("Ayesha Khan")

  // Honeypot filled → same "check your email" screen, nothing sent.
  await fillStable(page.getByLabel("Work email"), "bot@example.com")
  await page.getByRole("checkbox").check()
  await page.locator("input[name=mk_trap_7f3]").evaluate((el: HTMLInputElement) => (el.value = "spam"))
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page).toHaveURL(/\/auth\/verify/)

  // Legal pages exist (linked from the form).
  for (const path of ["/terms", "/privacy"]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await noHorizontalOverflow(page)
  }
})

test("onboarding: a new owner registers a restaurant that goes live on a 30-day trial", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "creates platform data; run once")
  test.setTimeout(90_000)
  const tag = Date.now().toString(36)
  const email = `e2e-signup-${tag}@test.mooko.app`
  const admin = adminClient()
  const userId = await ensureUser(email, "E2E Signup")
  let restaurantId: string | null = null
  try {
    await signIn(page, email, "/onboarding")
    await expect(page.getByRole("heading", { level: 1, name: "Set up your restaurant" })).toBeVisible({ timeout: 20_000 })

    await fillStable(page.getByLabel("Restaurant name"), `E2E Signup Café ${tag}`)
    // The web address follows the name until edited.
    await expect(page.getByLabel("Web address")).toHaveValue(`e2e-signup-cafe-${tag}`)
    await fillStable(page.getByLabel("City"), "Karachi")
    await fillStable(page.getByLabel("Phone (optional)"), "123")
    await page.getByRole("button", { name: "Create my restaurant" }).click()
    await expect(page.getByText(/valid phone number/)).toBeVisible()
    await expect(page.getByLabel("City")).toHaveValue("Karachi")

    await fillStable(page.getByLabel("Phone (optional)"), "0300 7654321")
    await page.getByRole("button", { name: "Create my restaurant" }).click()
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/, { timeout: 20_000 })
    await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^E2E Signup Café ${tag}`) })).toBeVisible()
    await expect(page.getByRole("region", { name: "Your restaurant" }).getByText("Live", { exact: true })).toBeVisible()

    // D26: registration publishes immediately and starts a 30-day trial.
    const { data } = await admin.from("restaurants").select("id, status, is_published, phone").eq("slug", `e2e-signup-cafe-${tag}`).single()
    restaurantId = data!.id
    expect(data).toMatchObject({ status: "active", is_published: true, phone: "+923007654321" })
    const { data: sub } = await admin
      .from("restaurant_subscriptions")
      .select("status, trial_ends_at")
      .eq("restaurant_id", restaurantId)
      .single()
    expect(sub!.status).toBe("trialing")
    const days = (new Date(sub!.trial_ends_at!).getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(29)
    expect(days).toBeLessThanOrEqual(30)

    // Public right away.
    const guest = await browser.newContext()
    const g = await guest.newPage()
    await g.goto(`/b/e2e-signup-cafe-${tag}`)
    await expect(g.getByRole("heading", { level: 1, name: `E2E Signup Café ${tag}` })).toBeVisible()
    await guest.close()
  } finally {
    if (restaurantId) await admin.from("restaurants").delete().eq("id", restaurantId)
    await admin.auth.admin.deleteUser(userId)
  }
})
