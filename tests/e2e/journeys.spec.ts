import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E, ensureUser, fillStable, openUntilVisible, signIn } from "./support/fixtures"

/**
 * End-to-end journeys, each in one go as a real person would do it (Phase 9 + the Phase 10
 * V1 critical journey). All create data, so they run once (desktop); the signup and V1
 * journeys clean up after themselves.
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
  await page.getByRole("link", { name: "Explore the menu" }).click()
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
    // Printed link: /b/<slug>/<code>; scan it exactly as printed.
    const scanPath = new URL((await card.locator("code").textContent())!.trim()).pathname
    expect(scanPath).toMatch(new RegExp(`^/b/${slug}/[a-hj-km-np-z2-9]{10}$`))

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
    await g.goto(scanPath)
    await expect(g).toHaveURL(new RegExp(`/b/${slug}$`))
    await g.getByRole("link", { name: "Explore the menu" }).click()
    await expect(g.getByText("Doodh Patti")).toBeVisible()
    await guest.close()
  } finally {
    if (restaurantId) await admin.from("restaurants").delete().eq("id", restaurantId)
    await admin.auth.admin.deleteUser(userId)
  }
})

/** A number from an analytics "Totals" tile (0 when the tile shows a dash). */
async function statValue(page: Page, label: string) {
  const tile = page.locator("section[aria-label='Totals'] [data-slot='card']").filter({ hasText: label }).first()
  const text = (await tile.locator("p.font-heading").textContent()) ?? ""
  return Number(text.replace(/[^\d]/g, "") || "0")
}

/** A number from the analytics "Guest actions" list (Wi-Fi, review taps and the other actions). */
async function actionValue(page: Page, label: string) {
  const card = page.locator("[data-slot='card']").filter({ has: page.getByText("Guest actions", { exact: true }) })
  const row = card.locator("li").filter({ has: page.getByText(label, { exact: true }) }).first()
  const text = (await row.locator("span.font-heading").textContent()) ?? ""
  return Number(text.replace(/[^\d]/g, "") || "0")
}

/**
 * The V1 critical journey (IMPLEMENTATION_PLAN.md), chained in one test on a fresh restaurant:
 * admin creates restaurant → owner invited & signs in → completes profile → builds menu →
 * creates QR → visitor scans → sees profile → browses menu → reveals Wi-Fi → opens Google
 * Reviews → submits private feedback → owner reviews it → analytics show scan, views, feedback.
 * Fresh restaurant = every analytics count starts at zero, so each assertion is about this run.
 */
test("V1 journey: admin creates → owner sets up → guest scans and gives feedback → owner sees it all", async ({
  browser,
}, info) => {
  test.skip(info.project.name !== "desktop", "creates platform data; run once")
  test.setTimeout(240_000)
  const tag = Date.now().toString(36)
  const name = `E2E V1 Journey ${tag}`
  const slug = `e2e-v1-journey-${tag}`
  const email = `e2e-v1-journey-${tag}@test.mooko.app`
  const reviewUrl = `https://g.page/r/e2e-v1-journey-${tag}/review`
  const message = `E2E V1 journey feedback ${tag}`
  const admin = adminClient()

  try {
    // 1. Super Admin creates the restaurant and invites the owner, then approves it.
    const adminCtx = await browser.newContext({ storageState: AUTH_FILES.admin })
    const a = await adminCtx.newPage()
    await a.goto("/super-admin/restaurants/create")
    await fillStable(a.getByLabel("Restaurant name"), name)
    await expect(a.getByLabel("Web address")).toHaveValue(slug)
    await a.getByRole("combobox", { name: "Category" }).click()
    await a.getByRole("option").first().click()
    await fillStable(a.getByLabel("Owner email"), email)
    await fillStable(a.getByLabel("Owner name (optional)"), "E2E V1 Owner")
    await a.getByRole("button", { name: "Create restaurant & invite owner" }).click()
    await expect(a.getByText(`${name} created`)).toBeVisible({ timeout: 20_000 })

    await a.goto(`/super-admin/restaurants?q=${slug}`)
    await a.getByRole("button", { name: `Change status of ${name}` }).click()
    await a.getByRole("menuitem", { name: "Approve" }).click()
    await expect(a.getByText(`${name}: active`)).toBeVisible({ timeout: 15_000 })
    await adminCtx.close()

    // 2. Owner signs in with the invited address; the invitation activates.
    const ownerCtx = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    const o = await ownerCtx.newPage()
    await signIn(o, email, "/dashboard")
    await expect(o).toHaveURL(/\/dashboard/, { timeout: 20_000 })
    await expect(o.getByText(name).filter({ visible: true }).first()).toBeVisible({ timeout: 20_000 })

    // 3. Completes the profile, publishes it, adds guest Wi-Fi.
    await o.goto("/dashboard/profile?tab=details")
    const save = o.getByRole("button", { name: "Save changes" })
    await fillStable(o.getByLabel("Description"), "Chai and parathas, made fresh.", save)
    await fillStable(o.getByLabel("Phone"), "0300 1112233")
    await fillStable(o.getByLabel("Google review link"), reviewUrl)
    await save.click()
    await expect(o.getByText("Profile saved.")).toBeVisible({ timeout: 15_000 })

    const publish = o.getByRole("switch", { name: "Publish profile" })
    await expect(publish).not.toBeChecked()
    await publish.click()
    await expect(o.getByText("Profile published.")).toBeVisible({ timeout: 15_000 })
    // The page link shows once: in the publish card, or from xl (1280px) in the Live preview.
    if ((o.viewportSize()?.width ?? 0) >= 1280) {
      await expect(o.getByRole("complementary", { name: "Live preview" }).getByRole("link", { name: "Preview" })).toBeVisible()
      await expect(o.getByRole("link", { name: /View public page/ })).toBeHidden()
    } else {
      await expect(o.getByRole("link", { name: /View public page/ })).toBeVisible()
    }

    await openUntilVisible(o.getByRole("tab", { name: "Wi-Fi" }), o.getByLabel("Network name (SSID)"))
    await fillStable(o.getByLabel("Network name (SSID)"), "Journey-Guest")
    await fillStable(o.getByLabel("Password", { exact: true }), "journey-chai-42")
    await o.getByRole("button", { name: "Save Wi-Fi" }).click()
    await expect(o.getByText("Wi-Fi saved.")).toBeVisible({ timeout: 15_000 })

    // 4. Builds the menu: one category, one item.
    await o.goto("/dashboard/menu")
    await o.getByRole("button", { name: "Add category" }).first().click()
    let dialog = o.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Chai")
    await dialog.getByRole("button", { name: "Add category" }).click()
    await expect(o.getByRole("heading", { name: "Chai" })).toBeVisible({ timeout: 15_000 })
    await o.getByRole("button", { name: "Add item to Chai" }).click()
    dialog = o.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Doodh Patti")
    await fillStable(dialog.getByLabel(/^Price/), "220")
    await dialog.getByRole("button", { name: "Add item" }).click()
    await expect(o.getByText("Doodh Patti")).toBeVisible({ timeout: 15_000 })

    // 5. Creates a QR code and downloads it.
    await o.goto("/dashboard/qr")
    await o
      .getByRole("button", { name: /New QR \/ NFC|Create QR code/ })
      .first()
      .click()
    dialog = o.getByRole("dialog")
    await fillStable(dialog.getByLabel("Name"), "Table 1")
    await dialog.getByRole("button", { name: "Create" }).click()
    const qr = o.getByRole("list", { name: "Your codes" }).getByRole("listitem").filter({ hasText: "Table 1" })
    await expect(qr).toBeVisible({ timeout: 15_000 })
    const scanPath = new URL((await qr.locator("code").textContent())!.trim()).pathname
    const png = await o.request.get((await qr.getByRole("link", { name: "PNG" }).getAttribute("href"))!)
    expect(png.status()).toBe(200)

    // 6. A guest scans it: profile → menu → Wi-Fi → Google review → private feedback.
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    // Google is outside the test: answer the review link locally.
    await guest.route(/^https:\/\/g\.page\//, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "ok" }))
    const g = await guest.newPage()
    await g.goto(scanPath)
    await expect(g).toHaveURL(new RegExp(`/b/${slug}$`))
    await expect(g.getByRole("heading", { level: 1 })).toContainText(name)

    await g.getByRole("link", { name: "Explore the menu" }).click()
    await expect(g).toHaveURL(new RegExp(`/b/${slug}/menu$`))
    await expect(g.getByText("Doodh Patti").first()).toBeVisible()
    await g.goBack()
    await expect(g).toHaveURL(new RegExp(`/b/${slug}$`))

    const wifi = g.getByRole("dialog")
    await openUntilVisible(g.getByRole("button", { name: /^Wi-Fi/ }), wifi)
    await expect(wifi.getByText("Journey-Guest").first()).toBeVisible({ timeout: 15_000 })
    await wifi.getByRole("button", { name: "Show password" }).click()
    await expect(wifi.getByText("journey-chai-42")).toBeVisible()
    await wifi.getByRole("button", { name: "Close" }).click()
    await expect(wifi).toHaveCount(0)

    const [review] = await Promise.all([
      g.waitForEvent("popup"),
      g.getByRole("link", { name: /^Google review/ }).click(),
    ])
    await expect(review).toHaveURL(reviewUrl)
    await review.close()

    const sheet = g.getByRole("dialog", { name: "Private feedback" })
    await openUntilVisible(g.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: /^Feedback/ }), sheet)
    await sheet.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((x) => x.finished.catch(() => null))))
    // Radios are visually hidden inside a scrolling sheet: dispatch the click directly.
    await sheet.getByRole("radio", { name: /^4 stars/ }).dispatchEvent("click")
    await expect(sheet.getByRole("radio", { name: /^4 stars/ })).toBeChecked()
    await fillStable(sheet.getByLabel(/Note for the team/), message)
    await fillStable(sheet.getByLabel(/Your name/), "Journey Guest")
    await fillStable(sheet.getByLabel(/Phone number/), "0321 7654321")
    await sheet.getByRole("button", { name: "Send Private Feedback" }).click()
    await expect(sheet.getByRole("heading", { name: "Thanks, Journey Guest!" })).toBeVisible({ timeout: 15_000 })
    await guest.close()

    // 7. Owner reviews the feedback.
    await o.goto("/dashboard/feedback")
    const card = o.getByRole("listitem").filter({ hasText: message })
    await expect(card).toBeVisible()
    await expect(card).toContainText("Journey Guest")
    await card.getByRole("button", { name: "Mark reviewed" }).click()
    await expect(o.getByText("Marked as reviewed.")).toBeVisible({ timeout: 15_000 })

    // 8. Analytics show this run's scan, views, Wi-Fi, review tap and rating (events land async).
    await expect(async () => {
      await o.goto("/dashboard/analytics?range=7")
      expect(await statValue(o, "Visitors")).toBeGreaterThan(0)
      expect(await statValue(o, "QR & NFC scans")).toBeGreaterThan(0)
      expect(await statValue(o, "Menu views")).toBeGreaterThan(0)
      expect(await actionValue(o, "Wi-Fi shown")).toBeGreaterThan(0)
      expect(await actionValue(o, "Google review taps")).toBeGreaterThan(0)
      await expect(
        o.locator("section[aria-label='Totals'] [data-slot='card']").filter({ hasText: "Average rating" }),
      ).toContainText("4.0", { timeout: 1_000 })
    }).toPass({ timeout: 30_000 })
    await ownerCtx.close()
  } finally {
    // Remove what this run created (restaurant cascades to its menu, codes, events, feedback).
    await admin.from("restaurants").delete().eq("slug", slug)
    const { data: owner } = await admin.from("profiles").select("id").eq("email", email).maybeSingle()
    if (owner) await admin.auth.admin.deleteUser(owner.id)
  }
})
