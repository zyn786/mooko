import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E, fillStable, openUntilVisible } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function restaurantId(slug: string) {
  const { data } = await adminClient().from("restaurants").select("id").eq("slug", slug).single()
  return data!.id as string
}

test.describe("visitor", () => {
  test("sees a published restaurant page without signing in", async ({ page }) => {
    const response = await page.goto(`/b/${E2E.restaurantSlug}`)
    expect(response?.status()).toBe(200)
    await expect(page.getByRole("heading", { level: 1, name: "E2E Café" })).toBeVisible()
    await expect(page.getByText(/Powered by/)).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test("unknown and unpublished restaurants are not shown", async ({ page }) => {
    await page.goto("/b/this-restaurant-does-not-exist")
    await expect(page.getByRole("heading", { name: /isn.t available/ })).toBeVisible()
    await page.goto(`/b/${E2E.otherRestaurantSlug}`)
    await expect(page.getByRole("heading", { name: /isn.t available/ })).toBeVisible()
    await expect(page.getByText("E2E Other Café")).toHaveCount(0)
  })

  test("Wi-Fi API refuses unpublished restaurants and cross-site requests", async ({ page, request }) => {
    const otherId = await restaurantId(E2E.otherRestaurantSlug)
    await page.goto("/")
    const status = await page.evaluate(async (id) => {
      const res = await fetch("/api/wifi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: id }),
      })
      return res.status
    }, otherId)
    expect(status).toBe(404)

    const cafeId = await restaurantId(E2E.restaurantSlug)
    const crossSite = await request.post("/api/wifi", {
      headers: { Origin: "https://evil.example", "Content-Type": "application/json" },
      data: { restaurantId: cafeId },
    })
    expect(crossSite.status()).toBe(403)
  })
})

test.describe("owner → visitor", () => {
  // Serial with the Wi-Fi test below: both edit the same e2e-cafe profile.
  test.describe.configure({ mode: "serial" })

  test("social links save (new and existing) and show on the public page", async ({ browser }, info) => {
    test.skip(info.project.name !== "desktop", "shared fixture row; one project is enough")
    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const o = await owner.newPage()
    // Socials have their own tab with the same "Save changes" bar as Details.
    await o.goto("/dashboard/profile?tab=socials")
    const instagram = o.getByLabel("Instagram", { exact: true })
    const save = o.getByRole("button", { name: "Save changes" })

    // Clear first so the next save takes the insert path (skip the save when it's already empty).
    if (await instagram.inputValue()) {
      await fillStable(instagram, "")
      await save.click()
      await expect(o.getByText("Social links saved.")).toBeVisible({ timeout: 15_000 })
    }

    await fillStable(instagram, "@e2ecafe")
    await save.click()
    await expect(o.getByText("Social links saved.").first()).toBeVisible({ timeout: 15_000 })
    // Normalised on save: the handle becomes the full link.
    await expect(instagram).toHaveValue("https://instagram.com/e2ecafe")

    // Second save of an existing row takes the update path (this used to fail with
    // "You don't have permission to do that." because of an upsert).
    await o.reload()
    await fillStable(o.getByLabel("Instagram", { exact: true }), "@e2ecafe.lahore")
    await o.getByRole("button", { name: "Save changes" }).click()
    await expect(o.getByText("Social links saved.").first()).toBeVisible({ timeout: 15_000 })
    await expect(o.getByText("You don't have permission to do that.")).toHaveCount(0)
    await owner.close()

    const visitor = await browser.newContext()
    const page = await visitor.newPage()
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "Instagram" })).toHaveAttribute("href", /instagram\.com\/e2ecafe\.lahore/)
    await visitor.close()
  })

  test("Wi-Fi and hours set in the dashboard appear on the public page", async ({ browser }) => {
    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const ownerPage = await owner.newPage()
    await ownerPage.goto("/dashboard/profile")
    // Wi-Fi: a tab on wide screens (lg, 1024px+), a collapsible row ("Wi-Fi" + status) on
    // phones/tablets. Pick by viewport: the content streams in, so isVisible() can race it.
    const wide = (ownerPage.viewportSize()?.width ?? 0) >= 1024
    await openUntilVisible(
      wide ? ownerPage.getByRole("tab", { name: "Wi-Fi" }) : ownerPage.getByRole("button", { name: /^Wi-Fi/ }),
      ownerPage.getByLabel("Network name (SSID)"),
    )
    await expect(ownerPage).toHaveURL(/tab=wifi/)

    await fillStable(ownerPage.getByLabel("Network name (SSID)"), "E2E-Guest")
    await fillStable(ownerPage.getByLabel("Password", { exact: true }), "coffee-1234")
    await ownerPage.getByRole("button", { name: "Save Wi-Fi" }).click()
    await expect(ownerPage.getByText("Wi-Fi saved.")).toBeVisible({ timeout: 15_000 })

    await ownerPage.goto("/dashboard/profile?tab=hours")
    const monday = ownerPage.getByRole("switch", { name: "Monday open" })
    if ((await monday.getAttribute("aria-checked")) !== "true") await monday.click()
    await expect(ownerPage.getByLabel("Monday opens")).toBeVisible()
    await ownerPage.getByRole("button", { name: "Copy Monday to all days" }).click()
    await ownerPage.getByRole("button", { name: "Save hours" }).click()
    await expect(ownerPage.getByText("Opening hours saved.")).toBeVisible({ timeout: 15_000 })
    await owner.close()

    const visitor = await browser.newContext()
    const page = await visitor.newPage()
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("heading", { name: "Opening hours" })).toBeVisible()
    // Badge on the cover from 640px; on phones the meta line under the name says it.
    await expect(
      page
        .getByText(/Open now|Closed now|Open until|Closed · Opens/)
        .filter({ visible: true })
        .first(),
    ).toBeVisible()

    // The network name is public on the tile (owner decision 2026-12-06)…
    await expect(page.getByRole("button", { name: /^Wi-Fi/ })).toContainText("E2E-Guest")
    // …through an RPC that returns only the name, and nothing for unknown/non-public restaurants.
    const { createClient } = await import("@supabase/supabase-js")
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
    const missing = await anon.rpc("restaurant_wifi_ssid", { p_restaurant: "00000000-0000-4000-8000-000000000000" })
    expect(missing.error).toBeNull()
    expect(missing.data).toBeNull()
    // Password is not in the page HTML…
    expect(await page.content()).not.toContain("coffee-1234")
    // …only revealed on request.
    await page.getByRole("button", { name: "Wi-Fi" }).click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByText("E2E-Guest").first()).toBeVisible({ timeout: 15_000 })
    // Masked until the guest asks to see it.
    await expect(sheet.getByText("coffee-1234")).toHaveCount(0)
    await sheet.getByRole("button", { name: "Show password" }).click()
    await expect(sheet.getByText("coffee-1234")).toBeVisible()
    await expect(sheet).toContainText("WPA / WPA2 / WPA3")
    await sheet.getByRole("button", { name: "Copy Password" }).click()
    await expect(sheet.getByRole("button", { name: "Password copied" })).toBeVisible()
    await sheet.getByText("Connect another phone").click()
    await expect(sheet.getByRole("img", { name: "QR code to join E2E-Guest" })).toBeVisible()
    await sheet.getByRole("button", { name: "Close" }).click()
    await expect(sheet).toHaveCount(0)
    await visitor.close()
  })
})
