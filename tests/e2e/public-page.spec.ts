import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E, fillStable } from "./support/fixtures"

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
  test("Wi-Fi and hours set in the dashboard appear on the public page", async ({ browser }) => {
    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const ownerPage = await owner.newPage()
    await ownerPage.goto("/dashboard/profile")

    await fillStable(ownerPage.getByLabel("Network name (SSID)"), "E2E-Guest")
    await fillStable(ownerPage.getByLabel("Password", { exact: true }), "coffee-1234")
    await ownerPage.getByRole("button", { name: "Save Wi-Fi" }).click()
    await expect(ownerPage.getByText("Wi-Fi saved.")).toBeVisible({ timeout: 15_000 })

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
    await expect(page.getByText(/Open now|Closed now/)).toBeVisible()

    // Password is not in the page HTML…
    expect(await page.content()).not.toContain("coffee-1234")
    // …only revealed on request.
    await page.getByRole("button", { name: "Wi-Fi" }).click()
    await expect(page.getByText("E2E-Guest")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText("coffee-1234")).toBeVisible()
    await visitor.close()
  })
})
