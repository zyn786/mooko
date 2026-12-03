import { expect, test, type Page } from "@playwright/test"
import { ADMIN_EMAIL, AUTH_FILES, E2E, fillStable, signIn, STATUS_RESTAURANT_SLUG } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.use({ storageState: AUTH_FILES.admin })

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test("every admin page renders without horizontal overflow", async ({ page }) => {
  for (const path of [
    "/super-admin",
    "/super-admin/restaurants",
    "/super-admin/categories",
    "/super-admin/plans",
    "/super-admin/users",
    "/super-admin/audit-logs",
    "/super-admin/subscriptions",
  ]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await noHorizontalOverflow(page)
  }
})

test.describe("admin operations", () => {
  test.describe.configure({ mode: "serial" })
  test.beforeEach(({}, info) => {
    test.skip(info.project.name !== "desktop", "mutates shared platform data; run once")
  })

  test("search and open a restaurant's team", async ({ page }) => {
    await page.goto("/super-admin/restaurants")
    await page.getByLabel("Search restaurants").fill("e2e-cafe")
    await page.getByRole("button", { name: "Search" }).click()
    await expect(page).toHaveURL(/q=e2e-cafe/)
    await page.getByRole("link", { name: "E2E Café", exact: true }).click()
    await expect(page.getByRole("heading", { level: 1, name: "E2E Café" })).toBeVisible()
    const sections = page.getByRole("navigation", { name: "Restaurant sections" })
    await sections.getByRole("link", { name: /^Team/ }).click()
    await expect(page).toHaveURL(/tab=team/)
    await expect(page.getByRole("listitem").filter({ hasText: E2E.ownerEmail }).first()).toBeVisible()
  })

  // Uses the status fixture, not e2e-cafe: cancelling a plan takes a restaurant's public
  // pages offline, and other projects browse e2e-cafe in parallel.
  test("assign and cancel a plan; activity is audited", async ({ page }) => {
    await page.goto(`/super-admin/restaurants?q=${STATUS_RESTAURANT_SLUG}`)
    await page.getByRole("link", { name: "E2E Status Café", exact: true }).click()
    await expect(page.getByRole("heading", { level: 1, name: "E2E Status Café" })).toBeVisible()
    const sections = page.getByRole("navigation", { name: "Restaurant sections" })
    await sections.getByRole("link", { name: "Plan" }).click()

    await page.getByRole("button", { name: "Assign plan" }).click()
    await expect(page.getByText("Plan assigned.")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText(/Current: Starter \(active\)/)).toBeVisible()

    page.once("dialog", (d) => void d.accept())
    await page.getByRole("button", { name: "Cancel" }).click()
    await expect(page.getByText("Subscription ended.")).toBeVisible({ timeout: 15_000 })
    await expect(page.getByText("No plan assigned.")).toBeVisible()

    // Leave the fixture entitled again for the suspend/reactivate test below.
    await page.getByRole("button", { name: "Assign plan" }).click()
    await expect(page.getByText(/Current: Starter \(active\)/)).toBeVisible({ timeout: 15_000 })

    // Activity tab records it, and the full log can be filtered to this restaurant
    await sections.getByRole("link", { name: "Activity" }).click()
    await expect(page.getByText("subscription.insert").first()).toBeVisible()
    await page.getByRole("link", { name: /Full audit log for/ }).click()
    await expect(page).toHaveURL(/audit-logs\?restaurant=/)
    await expect(page.getByText(/One restaurant/)).toBeVisible()
    await expect(page.getByText("subscription.insert").first()).toBeVisible()
  })

  test("suspending takes the public page offline immediately; reactivating restores it", async ({ page, browser }) => {
    await page.goto(`/super-admin/restaurants?q=${STATUS_RESTAURANT_SLUG}`)
    page.on("dialog", (d) => void d.accept())
    await page.getByRole("button", { name: /Change status of E2E Status Café/ }).click()
    await page.getByRole("menuitem", { name: "Suspend" }).click()
    await expect(page.getByText(/E2E Status Café: suspended/)).toBeVisible({ timeout: 15_000 })

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    const g = await guest.newPage()
    await g.goto(`/b/${STATUS_RESTAURANT_SLUG}`)
    await expect(g.getByRole("heading", { name: /isn.t available/ })).toBeVisible()

    await page.getByRole("button", { name: /Change status of E2E Status Café/ }).click()
    await page.getByRole("menuitem", { name: "Reactivate" }).click()
    await expect(page.getByText(/E2E Status Café: active/)).toBeVisible({ timeout: 15_000 })
    await g.goto(`/b/${STATUS_RESTAURANT_SLUG}`)
    await expect(g.getByRole("heading", { level: 1, name: "E2E Status Café" })).toBeVisible()
    await guest.close()
  })

  test("categories and plans can be added", async ({ page }) => {
    const tag = Date.now().toString(36)
    await page.goto("/super-admin/categories")
    const add = page.locator("h2", { hasText: "Add a category" }).locator("xpath=following-sibling::*[1]")
    await fillStable(add.getByLabel("Name"), `E2E Cat ${tag}`)
    await fillStable(add.getByLabel("Slug"), `e2e-cat-${tag}`)
    await add.getByRole("button", { name: "Add" }).click()
    await expect(page.getByText("Category added.")).toBeVisible({ timeout: 15_000 })

    await page.goto("/super-admin/plans")
    const plan = page.locator("h2", { hasText: "Add a plan" }).locator("xpath=following-sibling::*[1]")
    await fillStable(plan.getByLabel("Name"), `E2E Plan ${tag}`)
    await fillStable(plan.getByLabel("Slug"), `e2e-plan-${tag}`)
    await fillStable(plan.getByLabel("Price / month (PKR)"), "4999")
    await fillStable(plan.getByLabel("Branches"), "3")
    await fillStable(plan.getByLabel("Features (one per line)"), "Digital menu\nQR codes")
    await plan.getByRole("button", { name: "Add plan" }).click()
    await expect(page.getByText("Plan added.")).toBeVisible({ timeout: 15_000 })
    await page.reload()
    await expect(page.getByLabel("Name").filter({ hasText: "" }).first()).toBeVisible()
    await expect(page.locator(`input[value="E2E Plan ${tag}"]`)).toHaveCount(1)
  })

  test("grant and revoke a platform admin; can't revoke yourself", async ({ page }) => {
    await page.goto("/super-admin/users")
    await expect(page.getByText(`${ADMIN_EMAIL}`).first()).toBeVisible()
    // No remove button on your own row
    await expect(page.getByRole("listitem").filter({ hasText: "(you)" }).getByRole("button", { name: "Remove" })).toHaveCount(0)

    await fillStable(page.getByLabel("Email"), "e2e-admin2@test.mooko.app")
    await page.getByRole("button", { name: "Make platform admin" }).click()
    await expect(page.getByText(/is now a platform admin/)).toBeVisible({ timeout: 15_000 })
    // Scoped to <main>: the success toast is also a listitem containing the email.
    const row = page.getByRole("main").getByRole("listitem").filter({ hasText: "e2e-admin2@test.mooko.app" })
    await expect(row).toBeVisible()
    page.once("dialog", (d) => void d.accept())
    await row.getByRole("button", { name: "Remove" }).click()
    await expect(page.getByText("Admin access removed.")).toBeVisible({ timeout: 15_000 })

    await page.goto("/super-admin/audit-logs?action=admin.")
    await expect(page.getByText("admin.revoke").first()).toBeVisible()
    await expect(page.getByText("admin.grant").first()).toBeVisible()
  })
})

test.describe("access control", () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test("an admin without MFA in this session must verify before anything loads", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "one fresh sign-in")
    await signIn(page, ADMIN_EMAIL, "/super-admin")
    await expect(page.getByRole("heading", { name: "Two-factor verification" })).toBeVisible({ timeout: 20_000 })
    await expect(page.getByRole("heading", { name: "Platform overview" })).toHaveCount(0)
  })

  test("restaurant owners get a 404 for every admin page", async ({ browser }) => {
    const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
    const o = await owner.newPage()
    for (const path of ["/super-admin/restaurants", "/super-admin/plans", "/super-admin/audit-logs"]) {
      await o.goto(path)
      await expect(o.getByText(/could not be found|404/i).first()).toBeVisible()
    }
    await owner.close()
  })
})

test.describe("navigation and subscriptions", () => {
  test("quick search from any admin page opens filtered restaurants", async ({ page }, info) => {
    await page.goto("/super-admin/plans")
    const quick = page.getByRole("searchbox", { name: "Quick search: restaurants" }).locator("visible=true")
    await quick.fill("e2e-cafe")
    await quick.press("Enter")
    await expect(page).toHaveURL(/\/super-admin\/restaurants\?q=e2e-cafe/)
    await expect(page.getByRole("link", { name: "E2E Café", exact: true })).toBeVisible()
    if (info.project.name === "desktop") {
      await expect(page.getByRole("complementary").getByRole("link", { name: "Restaurants" })).toHaveAttribute("aria-current", "page")
    }
  })

  test("subscriptions list filters by status", async ({ page }) => {
    await page.goto("/super-admin/subscriptions")
    await expect(page.getByRole("heading", { level: 1, name: "Subscriptions" })).toBeVisible()
    const filters = page.getByRole("navigation", { name: "Filter by status" })
    await filters.getByRole("link", { name: "All" }).click()
    await expect(page).toHaveURL(/status=all/)
    await expect(filters.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true")
    await noHorizontalOverflow(page)
  })
})
