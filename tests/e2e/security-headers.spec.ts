import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, E2E } from "./support/fixtures"

/** Record every CSP violation the browser reports on this page. */
async function watchCsp(page: Page) {
  await page.addInitScript(() => {
    ;(window as unknown as { __csp: string[] }).__csp = []
    document.addEventListener("securitypolicyviolation", (e) => {
      ;(window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`)
    })
  })
}
const violations = (page: Page) => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)

test("CSP and security headers are present everywhere", async ({ request }) => {
  for (const path of ["/", "/login", `/b/${E2E.restaurantSlug}`]) {
    const res = await request.get(path)
    const h = res.headers()
    expect(h["content-security-policy"], path).toContain("object-src 'none'")
    expect(h["content-security-policy"], path).toContain("base-uri 'self'")
    expect(h["content-security-policy"], path).not.toContain("unsafe-eval") // production build
    expect(h["x-content-type-options"], path).toBe("nosniff")
    expect(h["cross-origin-opener-policy"], path).toBe("same-origin")
    expect(h["referrer-policy"], path).toBe("strict-origin-when-cross-origin")
  }
})

test("guest pages run without CSP violations", async ({ page }) => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging fixtures")
  await watchCsp(page)
  await page.goto("/")
  await page.goto(`/b/${E2E.restaurantSlug}`)
  await page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: /^Feedback/ }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect(await violations(page)).toEqual([])
  await page.goto(`/b/${E2E.restaurantSlug}/menu`)
  await page.goto(`/b/${E2E.restaurantSlug}/play`)
  expect(await violations(page)).toEqual([])
})

test.describe("signed in", () => {
  test.use({ storageState: AUTH_FILES.owner })
  test("dashboard pages (incl. live preview iframe and QR images) run without CSP violations", async ({ page }) => {
    test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging fixtures")
    await watchCsp(page)
    for (const path of ["/dashboard", "/dashboard/profile", "/dashboard/menu", "/dashboard/qr", "/dashboard/analytics"]) {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
      expect(await violations(page), path).toEqual([])
    }
  })
})
