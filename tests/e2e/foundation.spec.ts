import { expect, test, type Page } from "@playwright/test"

async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow, "page should not scroll horizontally").toBeLessThanOrEqual(0)
}

test("/forgot-password redirects to sign-in (email codes, no password)", async ({ page }) => {
  await page.goto("/forgot-password")
  await expect(page).toHaveURL(/\/login$/)
})

for (const path of ["/", "/contact", "/login"]) {
  test(`${path} renders without horizontal overflow`, async ({ page }) => {
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page.locator("h1")).toBeVisible()
    await expectNoHorizontalOverflow(page)
  })
}

test("protected routes redirect to login with a safe next param", async ({ page }) => {
  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/)
  await page.goto("/super-admin")
  await expect(page).toHaveURL(/\/login\?next=%2Fsuper-admin$/)
})

test("verify page without a pending login goes back to login", async ({ page }) => {
  await page.goto("/auth/verify")
  await expect(page).toHaveURL(/\/login/)
})

test("login does not reveal whether an account exists", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Work email").fill(`nobody-${Date.now()}@example.com`)
  await page.getByRole("button", { name: /continue with email/i }).click()
  // Round-trips to Supabase Auth (staging is in Tokyo), so allow extra time.
  // Repeated local runs can hit the per-IP rate limit (10 / 15 min); that response is
  // equally generic, so both outcomes prove no account enumeration.
  const verify = page.getByText(/if .* has a mooko account/i).filter({ visible: true })
  const limited = page.locator("#login-error").filter({ hasText: /too many attempts/i })
  await expect(verify.or(limited)).toBeVisible({ timeout: 20_000 })
  if (await verify.isVisible()) await expect(page).toHaveURL(/\/auth\/verify$/)
})

test("login validates email on the server", async ({ page }) => {
  await page.goto("/login")
  await page.getByLabel("Work email").fill("not-an-email")
  await page.getByRole("button", { name: /continue with email/i }).click()
  await expect(page.locator("#login-error")).toContainText(/valid email/i)
})

test("security headers are present", async ({ request }) => {
  const res = await request.get("/")
  expect(res.headers()["x-content-type-options"]).toBe("nosniff")
  expect(res.headers()["x-frame-options"]).toBe("DENY")
  expect(res.headers()["x-powered-by"]).toBeUndefined()
})
