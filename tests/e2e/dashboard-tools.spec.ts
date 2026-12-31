import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, E2E } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.use({ storageState: AUTH_FILES.owner })

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test("menu search filters items; duplicate makes a hidden copy guests can't see", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "writes shared menu fixtures")
  await page.goto("/dashboard/menu")
  const search = page.getByRole("searchbox", { name: "Search menu items" })
  await search.fill("fixture espresso")
  await expect(page.getByText("Fixture Espresso", { exact: true })).toBeVisible()
  await expect(page.getByText("Fixture Kashmiri Chai", { exact: true })).toHaveCount(0)
  // No reordering while a filter is active.
  await expect(page.getByRole("button", { name: /^Move / })).toHaveCount(0)

  await page.getByRole("button", { name: "More actions for Fixture Espresso", exact: true }).click()
  await page.getByRole("menuitem", { name: "Duplicate" }).click()
  await expect(page.getByText(/Copy added/)).toBeVisible({ timeout: 15_000 })
  // The copy opens for editing straight away.
  await expect(page.getByRole("dialog").getByLabel("Name")).toHaveValue("Fixture Espresso (copy)")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  const copy = page.getByRole("listitem").filter({ hasText: "Fixture Espresso (copy)" })
  await expect(copy).toContainText("Hidden")

  const guest = await browser.newContext()
  const g = await guest.newPage()
  await g.goto(`/b/${E2E.restaurantSlug}/menu`)
  await expect(g.getByText("Fixture Espresso", { exact: true }).first()).toBeVisible()
  await expect(g.getByText("Fixture Espresso (copy)")).toHaveCount(0)
  await guest.close()

  await copy.getByRole("button", { name: "More actions for Fixture Espresso (copy)" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete item" }).click()
  await expect(page.getByText("Fixture Espresso (copy)")).toHaveCount(0, { timeout: 15_000 })

  await search.fill("zzz-nothing")
  await expect(page.getByText(/No items match/)).toBeVisible()
  await noHorizontalOverflow(page)
})

test("QR print sheet: cards on screen, dashboard chrome hidden when printing", async ({ page }) => {
  await page.goto("/dashboard/qr/print")
  await expect(page.getByRole("heading", { level: 1, name: "Print table cards" })).toBeVisible()
  await noHorizontalOverflow(page)
  await page.emulateMedia({ media: "print" })
  await expect(page.getByRole("heading", { level: 1, name: "Print table cards" })).toBeHidden()
  await expect(page.getByRole("navigation", { name: "Dashboard" })).toBeHidden()
  await expect(page.getByRole("navigation", { name: "Quick navigation" })).toBeHidden()
  const cards = page.getByRole("img", { name: /^QR code for / })
  if ((await cards.count()) > 0) await expect(cards.first()).toBeVisible()
  await page.emulateMedia({ media: "screen" })
})
