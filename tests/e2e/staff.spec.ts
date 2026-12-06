import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.use({ storageState: AUTH_FILES.staff })

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test("staff land on the availability board and only see Menu and Feedback", async ({ page }) => {
  await page.goto("/dashboard")
  await expect(page).toHaveURL(/\/dashboard\/menu$/)
  await expect(page.getByRole("heading", { level: 1, name: "Menu availability" })).toBeVisible()
  await expect(page.getByRole("switch", { name: "Fixture Espresso available" })).toBeVisible()
  // No editing tools.
  await expect(page.getByRole("button", { name: /Add category|Add item|Edit/ })).toHaveCount(0)
  await noHorizontalOverflow(page)

  // Phones/tablets: the tab bar (its "More" sheet lists only pages the tabs don't show: none for
  // staff). Wide screens: the sidebar.
  const tabs = page.getByRole("navigation", { name: "Quick navigation" })
  const nav = (await tabs.isVisible()) ? tabs : page.getByRole("navigation", { name: "Dashboard" }).first()
  await expect(nav.getByRole("link")).toHaveText([/Menu/, /Feedback/])
})

test("every other dashboard page is off-limits", async ({ page }) => {
  for (const path of ["/dashboard/profile", "/dashboard/branches", "/dashboard/staff", "/dashboard/qr", "/dashboard/analytics", "/dashboard/settings"]) {
    await page.goto(path)
    await expect(page.getByText("You don't have access to this page"), path).toBeVisible()
  }
})

test("staff mark an item sold out and guests see it; then back", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "shared fixture item")
  await page.goto("/dashboard/menu")
  const toggle = page.getByRole("switch", { name: "Fixture Kashmiri Chai available" })
  if ((await toggle.getAttribute("aria-checked")) !== "true") {
    await toggle.click()
    await expect(page.getByText("Marked available.")).toBeVisible({ timeout: 15_000 })
  }
  await toggle.click()
  await expect(page.getByText("Marked unavailable.")).toBeVisible({ timeout: 15_000 })

  const guest = await browser.newContext()
  const g = await guest.newPage()
  await g.goto(`/b/${E2E.restaurantSlug}/menu`)
  await expect(g.getByRole("listitem").filter({ hasText: "Fixture Kashmiri Chai" }).first()).toContainText("Sold out")
  await guest.close()

  await toggle.click()
  await expect(page.getByText("Marked available.")).toBeVisible({ timeout: 15_000 })
})

test("feedback is read-only for staff, without guest contact details", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "shared fixture rows")
  const admin = adminClient()
  const { data: cafe } = await admin.from("restaurants").select("id").eq("slug", E2E.restaurantSlug).single()
  const message = `E2E feedback staff-view ${Date.now().toString(36)}`
  await admin.from("feedback").insert({
    restaurant_id: cafe!.id,
    overall_rating: 4,
    message,
    contact_email: "private-guest@example.com",
  })
  try {
    await page.goto(`/dashboard/feedback?status=all&q=${encodeURIComponent("staff-view")}`)
    const card = page.getByRole("listitem").filter({ hasText: message })
    await expect(card).toBeVisible()
    await expect(card).not.toContainText("private-guest@example.com")
    await expect(card.getByRole("button")).toHaveCount(0)
    expect(await page.content()).not.toContain("private-guest@example.com")
  } finally {
    await admin.from("feedback").delete().eq("message", message)
  }
})
