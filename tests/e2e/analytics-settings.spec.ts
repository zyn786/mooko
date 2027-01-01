import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, E2E, ensureUser, fillStable, ownAddress, signIn } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function statValue(page: Page, label: string) {
  const tile = page.locator("section[aria-label='Totals'] [data-slot='card']").filter({ hasText: label }).first()
  const text = (await tile.locator("p.font-heading").textContent()) ?? ""
  return Number(text.replace(/[^\d]/g, "") || "0")
}

test.describe("analytics", () => {
  test("real visits show up; range filters and keyboard chart work", async ({ browser }) => {
    // A guest visit today
    const guest = await browser.newContext({ extraHTTPHeaders: ownAddress() })
    const g = await guest.newPage()
    // The page reports the visit itself, after it loads: wait for that before closing it.
    await Promise.all([g.waitForResponse((r) => r.url().endsWith("/api/events")), g.goto(`/b/${E2E.restaurantSlug}`)])
    await guest.close()

    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const o = await owner.newPage()
    await expect(async () => {
      await o.goto("/dashboard/analytics?range=7")
      expect(await statValue(o, "Visitors")).toBeGreaterThan(0)
    }).toPass({ timeout: 20_000 })
    await expect(o.getByRole("heading", { level: 1, name: "Analytics" })).toBeVisible()
    await expect(o.getByText("Last 7 days").first()).toBeVisible()
    await noHorizontalOverflow(o)

    // Keyboard on the chart reveals a value
    const chart = o.getByRole("img", { name: /Visitors per day/ })
    await chart.focus()
    await o.keyboard.press("ArrowLeft")
    await expect(o.getByRole("status").filter({ hasText: /visitors ·/ })).toBeVisible()

    // Custom range
    await o.getByLabel("From", { exact: true }).fill("2026-11-01")
    await o.getByLabel("To", { exact: true }).fill("2026-11-15")
    await o.getByRole("button", { name: "Apply" }).click()
    await expect(o).toHaveURL(/from=2026-11-01&to=2026-11-15/)
    await expect(o.getByText("1 Nov – 15 Nov").first()).toBeVisible()

    // Junk params fall back safely
    await o.goto("/dashboard/analytics?from=garbage&to=2026-99-99&range=13")
    await expect(o.getByText("Last 30 days").first()).toBeVisible()

    // Overview of a new café shows its scans and feedback; self-signup.spec covers the full 7-day card.
    await o.goto("/dashboard")
    await expect(o.getByRole("heading", { level: 2, name: "Scans" })).toBeVisible()
    await owner.close()
  })

  test("another restaurant's analytics don't include E2E Café visits", async ({ browser }) => {
    const outsider = await browser.newContext({ storageState: AUTH_FILES.outsider })
    const x = await outsider.newPage()
    await x.goto("/dashboard/analytics?range=90")
    // e2e-other-cafe is unpublished, so it can't have any visits.
    expect(await statValue(x, "Visitors")).toBe(0)
    expect(await statValue(x, "Menu views")).toBe(0)
    await outsider.close()
  })
})

/** Picks `zone` again until Save reacts: a choice made before hydration is not seen by the form. */
async function saveTimeZone(page: Page, zone: string, other: string) {
  const select = page.getByLabel("Time zone")
  const save = page.getByRole("button", { name: "Save time zone" })
  await expect(async () => {
    await select.selectOption(other)
    await select.selectOption(zone)
    await expect(save).toBeEnabled({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
  await save.click()
}

test.describe("settings", () => {
  test("restaurant settings and account details save", async ({ browser }, info) => {
    test.skip(info.project.name !== "desktop", "mutates shared settings; run once")
    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const o = await owner.newPage()

    // Time zone lives on Profile → Hours.
    await o.goto("/dashboard/profile?tab=hours")
    await saveTimeZone(o, "Asia/Dubai", "Asia/Karachi")
    await expect(o.getByText("Time zone saved.")).toBeVisible({ timeout: 15_000 })
    await o.reload()
    await expect(o.getByLabel("Time zone")).toHaveValue("Asia/Dubai")
    await saveTimeZone(o, "Asia/Karachi", "Asia/Dubai")
    await expect(o.getByText("Time zone saved.")).toBeVisible({ timeout: 15_000 })

    // Feedback emails live on the Feedback page and save on each switch.
    await o.goto("/dashboard/feedback")
    await o.getByRole("button", { name: /Email alerts/ }).click()
    const lowOnly = o.getByRole("switch", { name: "Only for 1–3 star feedback" })
    await lowOnly.click()
    await expect(o.getByText("You'll get an email for 1–3 star feedback.")).toBeVisible({ timeout: 15_000 })
    await lowOnly.click()
    await expect(o.getByText("You'll get an email for all new feedback.")).toBeVisible({ timeout: 15_000 })
    await o.keyboard.press("Escape")

    await o.goto("/dashboard/settings/account")
    await fillStable(o.getByLabel("Your name"), "E2E Owner")
    await fillStable(o.getByLabel("Phone (optional)"), "0300 1234567")
    await o.getByRole("button", { name: "Save account" }).click()
    await expect(o.getByText("Account saved.")).toBeVisible({ timeout: 15_000 })
    await o.reload()
    await expect(o.getByLabel("Phone (optional)")).toHaveValue("+923001234567")

    await fillStable(o.getByLabel("Phone (optional)"), "12")
    await o.getByRole("button", { name: "Save account" }).click()
    await expect(o.getByText(/valid phone number/)).toBeVisible()
    await owner.close()
  })

  test("sign out everywhere revokes the session", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one throwaway account")
    await ensureUser("e2e-signout@test.mooko.app", "E2E Sign-out")
    await signIn(page, "e2e-signout@test.mooko.app", "/dashboard/settings/account")
    await expect(page.getByRole("heading", { name: /Sign out everywhere/ })).toBeVisible({ timeout: 20_000 })
    await page.getByRole("button", { name: "Sign out of all devices" }).click()
    await expect(page).toHaveURL(/\/login/)
    await page.goto("/dashboard")
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/)
  })
})
