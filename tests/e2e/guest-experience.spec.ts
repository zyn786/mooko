import { expect, test, type Page } from "@playwright/test"
import { E2E } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe("restaurant page", () => {
  test("View menu bar, quick tiles, featured, Google button", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "View menu" })).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    const actions = page.getByRole("navigation", { name: "Quick actions" })
    await expect(actions.getByRole("link", { name: /^Feedback/ })).toBeVisible()
    // Wi-Fi + Feedback at most (Wi-Fi depends on other tests' fixture state).
    expect(await actions.locator(":scope > *").count()).toBeLessThanOrEqual(2)
    await expect(page.getByRole("region", { name: "Featured" }).getByText("Fixture Espresso")).toBeVisible()
    await expect(page.getByRole("link", { name: "Review us on Google" })).toHaveAttribute("href", "https://g.page/r/e2e-test/review")
    await noHorizontalOverflow(page)
  })

  test("featured item opens the details sheet", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page.getByRole("button", { name: /Fixture Espresso/ }).click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByRole("heading", { name: "Fixture Espresso" })).toBeVisible()
    await expect(sheet).toContainText(/PKR\s?450/)
    await sheet.getByRole("button", { name: "Done" }).click()
    await expect(sheet).toBeHidden()
  })

  test("location & contact accordion shows address, phone and directions", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const directions = page.getByRole("link", { name: "Get directions" })
    await expect(directions).toBeHidden()
    await page.getByRole("heading", { name: "Location & contact" }).click()
    await expect(page.getByText("12 Test Road, Gulberg, Lahore")).toBeVisible()
    await expect(page.getByRole("link", { name: /1234567/ })).toHaveAttribute("href", "tel:+923001234567")
    await expect(directions).toHaveAttribute("href", /google\.com\/maps/)
    await noHorizontalOverflow(page)
  })
})

test.describe("menu", () => {
  test("search, results, no results, item details and empty category", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    await expect(page.getByRole("region", { name: "Featured" })).toContainText("Fixture Espresso")
    await expect(page.getByRole("region", { name: "E2E Empty" })).toContainText("Nothing in this category yet")

    await page.getByRole("button", { name: "Search the menu" }).click()
    const search = page.getByRole("searchbox", { name: "Search the menu" })
    await search.fill("kashmiri")
    const results = page.getByRole("region", { name: "Search results" })
    await expect(results).toContainText("1 result")
    await expect(results).toContainText("Fixture Kashmiri Chai")

    await search.fill("zzzz-not-on-menu")
    await expect(results).toContainText("No matches")

    await page.getByRole("button", { name: "Close search" }).click()
    await page.getByRole("button", { name: /Fixture Kashmiri Chai/ }).first().click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByRole("heading", { name: "Fixture Kashmiri Chai" })).toBeVisible()
    await expect(sheet).toContainText(/PKR\s?380\.50/)
    await expect(sheet).toContainText("Pink tea with pistachio")
    await noHorizontalOverflow(page)
  })
})

test.describe("feedback copy", () => {
  test("headline, privacy message and separate Google action", async ({ page }) => {
    await page.goto(`/feedback/${E2E.restaurantSlug}`)
    await expect(page.getByRole("heading", { level: 1, name: "How was your visit?" })).toBeVisible()
    await expect(page.getByText("Your feedback is private and goes directly to the restaurant.").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Send Feedback" })).toBeVisible()
    // Google Reviews is reachable from the restaurant page without sending feedback.
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "Review us on Google" })).toBeVisible()
  })
})
