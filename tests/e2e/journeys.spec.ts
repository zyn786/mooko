import { expect, test } from "@playwright/test"
import { adminClient, E2E, ensureUser, fillStable, openUntilVisible, signIn } from "./support/fixtures"

/**
 * Phase 9 end-to-end journeys, each in one go as a real person would do it.
 * Both create data, so they run once (desktop); the signup journey cleans up after itself.
 */
test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

test("guest: scan a QR code → restaurant page → menu → item → private feedback", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "records a scan and a feedback row; run once")
  test.setTimeout(90_000)
  const admin = adminClient()
  const { data: r } = await admin.from("restaurants").select("id").eq("slug", E2E.restaurantSlug).single()
  // A table code of our own ("E2E QR …" codes are cleaned up by global setup).
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
  const code = Array.from({ length: 10 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("")
  const { error } = await admin
    .from("access_points")
    .insert({ restaurant_id: r!.id, code, label: `E2E QR journey ${code}`, destination: "profile" })
  if (error) throw error

  // Scan
  await page.goto(`/t/${code}`)
  await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
  await expect(page.getByRole("heading", { level: 1 })).toContainText("E2E")

  // Menu → item details
  await page.getByRole("link", { name: "View menu" }).click()
  await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}/menu$`))
  const sheet = page.getByRole("dialog")
  // Retries until hydrated: a tap before React attaches handlers does nothing.
  await openUntilVisible(page.getByRole("button", { name: /Fixture Kashmiri Chai/ }).first(), sheet)
  await expect(sheet).toContainText(/PKR\s?380\.50/)
  await sheet.getByRole("button", { name: "Close" }).click()

  // Back to the page, then feedback
  await page.goBack()
  await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
  const message = `E2E feedback journey-${Date.now().toString(36)}`
  await page.goto(`/feedback/${E2E.restaurantSlug}`)
  await page
    .getByRole("radio", { name: /^4 stars/ })
    .first()
    .check({ force: true })
  await fillStable(page.getByLabel(/Note for the team/), message)
  await fillStable(page.getByLabel(/Your name/), "Journey Guest")
  await fillStable(page.getByLabel(/Phone number/), "0321 7654321")
  await page.getByRole("button", { name: "Send Private Feedback" }).click()
  await expect(page.getByRole("heading", { name: /Thanks, Journey Guest/ })).toBeVisible({ timeout: 15_000 })

  const { data: fb } = await admin.from("feedback").select("overall_rating").eq("message", message).single()
  expect(fb!.overall_rating).toBe(4)
})

test("owner: sign up → set up restaurant → first menu item → QR code → print and download", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "creates platform data; run once")
  test.setTimeout(150_000)
  const tag = Date.now().toString(36)
  const email = `e2e-journey-${tag}@test.mooko.app`
  const slug = `e2e-journey-cafe-${tag}`
  const admin = adminClient()
  const userId = await ensureUser(email, "E2E Journey")
  let restaurantId: string | null = null
  page.on("dialog", (d) => void d.accept())
  try {
    // Sign up (email link) and register the restaurant
    await signIn(page, email, "/onboarding")
    await expect(page.getByRole("heading", { level: 1, name: "Set up your restaurant" })).toBeVisible({ timeout: 20_000 })
    await fillStable(page.getByLabel("Restaurant name"), `E2E Journey Cafe ${tag}`)
    await expect(page.getByLabel("Web address")).toHaveValue(slug)
    await fillStable(page.getByLabel("City"), "Lahore")
    await page.getByRole("button", { name: "Create my restaurant" }).click()
    await expect(page).toHaveURL(/\/dashboard\?welcome=1/, { timeout: 20_000 })
    const { data } = await admin.from("restaurants").select("id").eq("slug", slug).single()
    restaurantId = data!.id

    // First menu: one category, one item
    await page.goto("/dashboard/menu")
    await page.getByRole("button", { name: "Add category" }).first().click()
    let dialog = page.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Chai")
    await dialog.getByRole("button", { name: "Add category" }).click()
    await expect(page.getByRole("heading", { name: "Chai" })).toBeVisible({ timeout: 15_000 })
    await page.getByRole("button", { name: "Add item to Chai" }).click()
    dialog = page.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Doodh Patti")
    await fillStable(dialog.getByLabel(/^Price/), "220")
    await dialog.getByRole("button", { name: "Add item" }).click()
    await expect(page.getByText("Doodh Patti")).toBeVisible({ timeout: 15_000 })

    // First QR code
    await page.goto("/dashboard/qr")
    await page
      .getByRole("button", { name: /New QR \/ NFC|Create QR code/ })
      .first()
      .click()
    dialog = page.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Table 1")
    await dialog.getByRole("button", { name: "Create" }).click()
    const card = page.getByRole("list", { name: "Your codes" }).getByRole("listitem").filter({ hasText: "Table 1" })
    await expect(card).toBeVisible({ timeout: 15_000 })
    const code = (await card.locator("code").textContent())!.trim().split("/t/")[1]!

    // Download the card image
    const pngHref = await card.getByRole("link", { name: "PNG" }).getAttribute("href")
    const png = await page.request.get(pngHref!)
    expect(png.status()).toBe(200)
    expect([...(await png.body()).subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])

    // Print sheet shows the card
    await page.goto("/dashboard/qr/print")
    await expect(page.getByText("Table 1").first()).toBeVisible()

    // A guest scanning it lands on the live menu-ready page
    const guest = await browser.newContext()
    const g = await guest.newPage()
    await g.goto(`/t/${code}`)
    await expect(g).toHaveURL(new RegExp(`/b/${slug}$`))
    await g.getByRole("link", { name: "View menu" }).click()
    await expect(g.getByText("Doodh Patti")).toBeVisible()
    await guest.close()
  } finally {
    if (restaurantId) await admin.from("restaurants").delete().eq("id", restaurantId)
    await admin.auth.admin.deleteUser(userId)
  }
})
