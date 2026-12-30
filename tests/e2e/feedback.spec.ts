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

  // Nothing to send before a rating.
  await expect(g.getByRole("button", { name: "Send feedback" })).toHaveCount(0)
  const note = g.getByLabel("Anything to add?")
  await expect(async () => {
    await g.getByRole("radio", { name: "Poor" }).dispatchEvent("click")
    await expect(note).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
  await fillStable(note, message)
  await g.getByLabel("Food wasn’t right").check({ force: true })
  // A failed attempt keeps what the guest typed.
  await g.getByRole("switch", { name: /Reply to me later/ }).check()
  await fillStable(g.getByLabel("Name", { exact: true }), "E2E Guest")
  await g.getByRole("button", { name: "Send feedback" }).click()
  await expect(g.getByText(/Enter a full mobile number/)).toBeVisible()
  await expect(note).toHaveValue(message)
  await fillStable(g.getByLabel("Mobile number"), "0300 1234567")
  // Photo: shrunk in the browser, uploaded by the server into the private bucket.
  await g.locator('input[type="file"]').setInputFiles("public/icons/icon-512.png")
  await expect(g.getByText("Photo added")).toBeVisible({ timeout: 10_000 })
  await g.getByRole("button", { name: "Send feedback" }).click()

  await expect(g.getByRole("heading", { name: "Thanks, E2E" })).toBeVisible({ timeout: 15_000 })
  // Same optional Google prompt regardless of rating (no review gating).
  await expect(g.getByRole("link", { name: /Review us on Google/ })).toBeVisible()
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
  await expect(card.getByRole("list", { name: "Topics" })).toHaveText("Food")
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
