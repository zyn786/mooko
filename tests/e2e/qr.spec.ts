import { expect, test } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E, fillStable, ownAddress } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

test("QR code lifecycle: create, download, scan, retarget, deactivate", async ({ browser, baseURL }, info) => {
  test.setTimeout(120_000)
  const label = `E2E QR ${info.project.name}-${Date.now().toString(36)}`

  const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
  const o = await owner.newPage()
  await o.goto("/dashboard/qr")
  await o.getByRole("button", { name: /New QR \/ NFC|Create QR code/ }).first().click()
  const dialog = o.getByRole("dialog")
  await fillStable(dialog.getByLabel("Name"), label)
  await dialog.getByRole("button", { name: "Create" }).click()

  const card = o.getByRole("list", { name: "Your codes" }).getByRole("listitem").filter({ hasText: label })
  await expect(card).toBeVisible({ timeout: 15_000 })
  await expect(card).toContainText("0 scans")
  const url = (await card.locator("code").textContent())!.trim()
  // Printed link carries the restaurant's web address: /b/<slug>/<code>
  const code = url.split(`/b/${E2E.restaurantSlug}/`)[1]!
  expect(code).toMatch(/^[a-hj-km-np-z2-9]{10}$/)

  // Downloads (authenticated)
  const pngHref = await card.getByRole("link", { name: "PNG" }).getAttribute("href")
  const png = await o.request.get(pngHref!)
  expect(png.status()).toBe(200)
  expect(png.headers()["content-type"]).toBe("image/png")
  expect([...(await png.body()).subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])
  const svg = await o.request.get(pngHref!.replace("format=png", "format=svg"))
  expect(await svg.text()).toContain("<svg")

  // Outsider can't download someone else's code
  const outsider = await browser.newContext({ storageState: AUTH_FILES.outsider })
  expect((await outsider.request.get(new URL(pngHref!, baseURL).toString())).status()).toBe(404)
  await outsider.close()

  // Guest scans → restaurant page, scan counted
  const guest = await browser.newContext()
  const g = await guest.newPage()
  await g.goto(`/b/${E2E.restaurantSlug}/${code}`)
  await expect(g).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
  await o.reload()
  await expect(o.getByRole("list", { name: "Your codes" }).getByRole("listitem").filter({ hasText: label })).toContainText("1 scan")
  // Older prints (/t/<code>) and a stale web address in the link still reach this restaurant.
  await g.goto(`/t/${code}`)
  await expect(g).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
  await g.goto(`/b/old-name-${Date.now().toString(36)}/${code}`)
  await expect(g).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))

  // Retarget to the menu
  await o.getByRole("combobox", { name: `${label} opens` }).click()
  await o.getByRole("option", { name: "Opens menu" }).click()
  await expect(o.getByText("Saved.").first()).toBeVisible({ timeout: 15_000 })
  await g.goto(`/b/${E2E.restaurantSlug}/${code}`)
  await expect(g).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}/menu$`))

  // Deactivate → "code not active"
  await o.getByRole("switch", { name: `${label} active` }).click()
  await expect(o.getByText(/Deactivated/)).toBeVisible({ timeout: 15_000 })
  await g.goto(`/b/${E2E.restaurantSlug}/${code}`)
  await expect(g.getByRole("heading", { name: /isn.t active/ })).toBeVisible()

  // Remove for good (confirmed): the card disappears and the link stays dead.
  const codes = o.getByRole("list", { name: "Your codes" })
  await codes.getByRole("button", { name: `Remove ${label}` }).click()
  await o.getByRole("alertdialog").getByRole("button", { name: /Remove (code|tag)/ }).click()
  await expect(o.getByText("Code removed.").first()).toBeVisible({ timeout: 15_000 })
  await expect(codes.getByRole("heading", { name: label })).toHaveCount(0)
  await g.goto(`/t/${code}`)
  await expect(g.getByRole("heading", { name: /isn.t active/ })).toBeVisible()

  await owner.close()
  await guest.close()
})

test("unknown and malformed codes show 'code not active'", async ({ page }) => {
  await page.goto("/t/zzzzzzzzzz")
  await expect(page.getByRole("heading", { name: /isn.t active/ })).toBeVisible()
  await page.goto("/t/..%2F..%2Fetc")
  await expect(page.getByRole("heading", { name: /isn.t active/ })).toBeVisible()
  await page.goto(`/b/${E2E.restaurantSlug}/zzzzzzzzzz`)
  await expect(page.getByRole("heading", { name: /isn.t active/ })).toBeVisible()
  await page.goto(`/b/${E2E.restaurantSlug}/not-a-code`)
  await expect(page.getByRole("heading", { name: /isn.t active/ })).toBeVisible()
  // The menu page is not mistaken for a code.
  await page.goto(`/b/${E2E.restaurantSlug}/menu`)
  await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}/menu$`))
})

test("visiting the public page records an anonymous profile view", async ({ page }) => {
  const admin = adminClient()
  const { data: r } = await admin.from("restaurants").select("id").eq("slug", E2E.restaurantSlug).single()
  const since = new Date(Date.now() - 1000).toISOString()

  await page.setExtraHTTPHeaders(ownAddress())
  await page.goto(`/b/${E2E.restaurantSlug}`)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

  await expect(async () => {
    const { count } = await admin
      .from("engagement_events")
      .select("id", { count: "exact", head: true })
      .eq("restaurant_id", r!.id)
      .eq("type", "profile_view")
      .gte("created_at", since)
    expect(count ?? 0).toBeGreaterThan(0)
  }).toPass({ timeout: 15_000 })

  // No identifying data stored: only a short opaque hash.
  const { data: latest } = await admin
    .from("engagement_events")
    .select("session_hash")
    .eq("restaurant_id", r!.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .single()
  expect(latest!.session_hash).toMatch(/^[A-Za-z0-9_-]{32}$/)
})
