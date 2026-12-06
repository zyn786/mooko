import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, E2E, fillStable } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test("guest sends private feedback; owner triages it; other owners can't see it", async ({ browser }, info) => {
  test.setTimeout(120_000)
  const message = `E2E feedback ${info.project.name}-${Date.now().toString(36)} — latte was cold`

  // Guest
  const guest = await browser.newContext()
  const g = await guest.newPage()
  // Standalone page (used by direct links / QR); the restaurant page uses a sheet.
  await g.goto(`/feedback/${E2E.restaurantSlug}`)
  await noHorizontalOverflow(g)

  // Rating, name and phone are required — and a failed attempt keeps what the guest typed.
  const note = g.getByLabel(/Note for the team/)
  await fillStable(note, "draft that must survive")
  await g.getByRole("button", { name: "Send Private Feedback" }).click()
  await expect(g.getByText("Tap a star to rate your visit.")).toBeVisible()
  await expect(g.getByText("Please enter your name and phone number.")).toBeVisible()
  await expect(note).toHaveValue("draft that must survive")

  await g
    .getByRole("radio", { name: /^2 stars/ })
    .first()
    .check({ force: true })
  await expect(g.getByText("2 / 5 · Could be better")).toBeVisible()
  const food = g.getByRole("button", { name: "Food" })
  await food.click()
  await expect(food).toHaveAttribute("aria-pressed", "true")
  await fillStable(note, message)
  await fillStable(g.getByLabel(/Your name/), "E2E Guest")
  await fillStable(g.getByLabel(/Phone number/), "0300 1234567")
  // Photo: shrunk in the browser, uploaded by the server into the private bucket.
  await g.locator("#feedback-photo").setInputFiles("public/icons/icon-512.png")
  await expect(g.getByText("Photo attached")).toBeVisible({ timeout: 10_000 })
  await g.getByRole("button", { name: "Send Private Feedback" }).click()

  await expect(g.getByRole("heading", { name: "Thanks, E2E Guest!" })).toBeVisible({ timeout: 15_000 })
  // Same optional Google prompt regardless of rating (no review gating).
  await expect(g.getByRole("link", { name: /Leave a Google review/ })).toBeVisible()
  await guest.close()

  // Owner inbox
  const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
  const o = await owner.newPage()
  await o.goto("/dashboard/feedback")
  const card = o.getByRole("listitem").filter({ hasText: message })
  await expect(card).toBeVisible()
  // Score header: big number, stars, "out of 5".
  await expect(card).toContainText(/2\s*out of 5/)
  await expect(card).toContainText("E2E Guest")
  await expect(card.getByRole("list", { name: "What stood out" })).toHaveText("Food")
  // Owner sees the guest's photo through a signed URL that actually loads.
  const photo = card.getByRole("img", { name: "Photo from the guest" })
  await expect(photo).toBeVisible()
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
  await noHorizontalOverflow(o)

  await card.getByRole("button", { name: "Mark reviewed" }).click()
  await expect(o.getByText("Marked as reviewed.")).toBeVisible({ timeout: 15_000 })
  await expect(o.getByRole("listitem").filter({ hasText: message })).toHaveCount(0)

  await o.goto("/dashboard/feedback?status=reviewed&rating=low")
  const reviewed = o.getByRole("listitem").filter({ hasText: message })
  await expect(reviewed).toBeVisible()
  await reviewed.getByRole("button", { name: "Archive" }).click()
  await expect(o.getByText("Archived.")).toBeVisible({ timeout: 15_000 })
  await owner.close()

  // Another restaurant's owner never sees it
  const outsider = await browser.newContext({ storageState: AUTH_FILES.outsider })
  const x = await outsider.newPage()
  await x.goto("/dashboard/feedback?status=all")
  await expect(x.getByRole("heading", { level: 1, name: "Feedback" })).toBeVisible()
  await expect(x.getByText(message)).toHaveCount(0)
  await outsider.close()
})

test("feedback form is unavailable for unpublished restaurants", async ({ page }) => {
  await page.goto(`/feedback/${E2E.otherRestaurantSlug}`)
  await expect(page.getByRole("heading", { name: /isn.t available|could not be found|page not found/i }).first()).toBeVisible()
})
