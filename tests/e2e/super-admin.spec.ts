import { expect, test, type Page } from "@playwright/test"
import { ADMIN_EMAIL, AUTH_FILES, E2E, fillStable, signIn, STATUS_RESTAURANT_SLUG } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.use({ storageState: AUTH_FILES.admin })

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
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
    "/super-admin/brand-page",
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

  // Uses the status fixture, not e2e-cafe: changing billing takes a restaurant's public
  // pages offline, and other projects browse e2e-cafe in parallel.
  test("manual billing: past due keeps a 7-day grace, suspended shows 'unavailable', reactivating restores; audited", async ({
    page,
    browser,
  }) => {
    const ymd = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)
    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    const g = await guest.newPage()

    await page.goto(`/super-admin/restaurants?q=${STATUS_RESTAURANT_SLUG}`)
    await page.getByRole("link", { name: "E2E Status Café", exact: true }).click()
    await expect(page.getByRole("heading", { level: 1, name: "E2E Status Café" })).toBeVisible()
    const sections = page.getByRole("navigation", { name: "Restaurant sections" })
    await sections.getByRole("link", { name: "Plan" }).click()

    async function setStatus(label: string, date: string | null) {
      await page.getByRole("combobox", { name: "Status" }).click()
      await page.getByRole("option", { name: label, exact: true }).click()
      if (date) await page.locator("#renewsOn").fill(date)
      await page.getByRole("button", { name: "Save subscription" }).click()
      // Wait for the saved state itself — an earlier "Subscription updated." toast may still be on screen.
      await expect(page.getByText(new RegExp(`Current: .* \\(${label.toLowerCase()}\\)`))).toBeVisible({ timeout: 15_000 })
    }

    // Past due 3 days ago → inside the 7-day grace: still live.
    await setStatus("Past due", ymd(-3))
    await expect(page.getByText(/Current: .* \(past due\) · was due/)).toBeVisible()
    await g.goto(`/b/${STATUS_RESTAURANT_SLUG}`)
    await expect(g.getByRole("heading", { level: 1, name: "E2E Status Café" })).toBeVisible()

    // Suspended → friendly page, no restaurant data.
    await setStatus("Suspended", null)
    await g.goto(`/b/${STATUS_RESTAURANT_SLUG}`)
    await expect(g).toHaveURL(/\/unavailable$/)
    await expect(g.getByRole("heading", { name: "This page is taking a short break" })).toBeVisible()
    await expect(g.getByText("E2E Status Café")).toHaveCount(0)

    // Reactivate any time: active with a new renewal date.
    await setStatus("Active", ymd(30))
    await expect(page.getByText(/Current: .* \(active\) · renews/)).toBeVisible()
    await g.goto(`/b/${STATUS_RESTAURANT_SLUG}`)
    await expect(g.getByRole("heading", { level: 1, name: "E2E Status Café" })).toBeVisible()
    await guest.close()

    // Activity tab records it, and the full log can be filtered to this restaurant
    await sections.getByRole("link", { name: "Activity" }).click()
    await expect(page.getByText("subscription.admin_set").first()).toBeVisible()
    await page.getByRole("link", { name: /Full audit log for/ }).click()
    await expect(page).toHaveURL(/audit-logs\?restaurant=/)
    await expect(page.getByText(/One restaurant/)).toBeVisible()
  })
  test("suspending takes the public page offline immediately; reactivating restores it", async ({ page, browser }) => {
    await page.goto(`/super-admin/restaurants?q=${STATUS_RESTAURANT_SLUG}`)
    await page.getByRole("button", { name: /Change status of E2E Status Café/ }).click()
    await page.getByRole("menuitem", { name: "Suspend" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Suspend" }).click()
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

  // Edits the single live brand_page row that the owner also edits on staging. Opt-in only:
  // E2E_BRAND_PAGE=1 pnpm test:e2e tests/e2e/super-admin.spec.ts
  test("Mooko page: admin edits go live at /b/mooko at once; bad links are refused", async ({ page, browser }) => {
    test.skip(process.env.E2E_BRAND_PAGE !== "1", "edits the live Mooko page content; opt-in")
    await page.goto("/super-admin/brand-page")
    await expect(page.getByRole("heading", { level: 1, name: "Platform settings" })).toBeVisible()
    await expect(page.getByRole("navigation", { name: "Platform settings" }).getByRole("link", { name: "Mooko page" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    const subtitle = page.getByLabel("Subtitle")
    const original = await subtitle.inputValue()
    const tag = `E2E subtitle ${Date.now().toString(36)}`

    // An unsafe link is refused with a field error; nothing is saved.
    await page.getByRole("button", { name: "Add link" }).click()
    const last = page.getByLabel("Goes to").last()
    await last.fill("javascript:alert(1)")
    await page.getByLabel("Label").last().fill("Bad")
    await page.getByRole("button", { name: "Save page" }).click()
    await expect(page.getByText("Use a page like /pricing, or a full https:// link.")).toBeVisible({ timeout: 15_000 })
    await page.getByRole("button", { name: "Remove Bad" }).click()

    const founderFields = {
      Name: "E2E Founder",
      Role: "Founder, Mooko",
      About: "Builds Mooko.",
      "Profile link (optional)": "https://www.linkedin.com/in/e2e-founder",
    }
    const founderOriginal: Record<string, string> = {}
    // The founder card is folded while it has no name.
    const addFounder = page.getByRole("button", { name: "Add a founder profile" })
    if (await addFounder.isVisible()) await addFounder.click()
    for (const [label, value] of Object.entries(founderFields)) {
      const field = page.getByLabel(label, { exact: true })
      founderOriginal[label] = await field.inputValue()
      await fillStable(field, value)
    }
    await fillStable(subtitle, tag)
    await page.getByRole("button", { name: "Save page" }).click()
    await expect(page.getByText("Page saved. It's live now.")).toBeVisible({ timeout: 15_000 })

    const guest = await browser.newContext({ storageState: { cookies: [], origins: [] } })
    const g = await guest.newPage()
    await g.goto("/b/mooko")
    await expect(g.getByText(tag)).toBeVisible()
    await expect(g.getByRole("link", { name: /Plans and pricing/ })).toHaveAttribute("href", "/pricing")
    const made = g.getByRole("region", { name: "Made by" })
    await expect(made.getByText("E2E Founder")).toBeVisible()
    await expect(made.getByRole("link", { name: /Follow on LinkedIn/ })).toHaveAttribute(
      "href",
      "https://www.linkedin.com/in/e2e-founder",
    )
    await noHorizontalOverflow(g)

    // Restore, and check the change was audited.
    for (const [label, value] of Object.entries(founderOriginal)) await fillStable(page.getByLabel(label, { exact: true }), value)
    await fillStable(subtitle, original)
    await page.getByRole("button", { name: "Save page" }).click()
    // The first toast may still be showing, so wait on the live page itself.
    await expect(async () => {
      await g.goto("/b/mooko")
      await expect(g.getByText(tag)).toHaveCount(0)
    }).toPass({ timeout: 15_000 })
    await guest.close()
    await page.goto("/super-admin/audit-logs")
    await expect(page.getByText("Mooko page edited").first()).toBeVisible()
  })

  test("categories and plans can be added", async ({ page }) => {
    const tag = Date.now().toString(36)
    await page.goto("/super-admin/categories")
    // The add form is folded behind its button.
    await page.locator("summary", { hasText: "Add a category" }).click()
    const add = page.locator("details", { hasText: "Add a category" })
    await fillStable(add.getByLabel("Name"), `E2E Cat ${tag}`)
    // Short code fills itself from the name.
    await expect(add.getByLabel("Short code")).toHaveValue(`e2e-cat-${tag}`)
    await add.getByRole("button", { name: "Add category" }).click()
    await expect(page.getByText("Category added.")).toBeVisible({ timeout: 15_000 })

    // New category lands last; moving it up swaps its position number.
    const list = page.getByRole("list", { name: "All categories" })
    const row = list.getByRole("listitem").filter({ hasText: `E2E Cat ${tag}` })
    const before = Number(
      await row
        .locator("[title='Position in the category picker']")
        .innerText()
        .then((t) => t.replace(/\D/g, "")),
    )
    await row.getByRole("button", { name: `Move E2E Cat ${tag} up` }).click()
    await expect(page.getByText(`E2E Cat ${tag} moved up.`)).toBeVisible({ timeout: 15_000 })
    await expect(row.locator("[title='Position in the category picker']")).toContainText(String(before - 1))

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
    const own = page.getByRole("main").getByRole("listitem").filter({ hasText: ADMIN_EMAIL })
    await expect(own.getByText("You", { exact: true })).toBeVisible()
    await expect(own.getByRole("button", { name: "Remove" })).toHaveCount(0)

    await fillStable(page.getByLabel("Email"), "e2e-admin2@test.mooko.app")
    await page.getByRole("button", { name: "Make platform admin" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Make platform admin" }).click()
    await expect(page.getByText(/is now a platform admin/)).toBeVisible({ timeout: 15_000 })
    // Scoped to <main>: the success toast is also a listitem containing the email.
    const row = page.getByRole("main").getByRole("listitem").filter({ hasText: "e2e-admin2@test.mooko.app" })
    await expect(row).toBeVisible()
    await row.getByRole("button", { name: "Remove" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove access" }).click()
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
    await expect(page.getByRole("heading", { level: 1, name: "Overview", exact: true })).toHaveCount(0)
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
    // Sidebar on desktop, inside the menu on phones; tablets have a link to the search page instead.
    if (info.project.name === "tablet") await page.getByRole("link", { name: "Find a restaurant" }).locator("visible=true").click()
    else if (info.project.name !== "desktop") await page.getByRole("button", { name: "Open menu" }).click()
    const quick =
      info.project.name === "tablet"
        ? page.getByLabel("Search restaurants")
        : page.getByRole("searchbox", { name: "Quick search: restaurants" }).locator("visible=true")
    await quick.fill("e2e-cafe")
    await quick.press("Enter")
    await expect(page).toHaveURL(/\/super-admin\/restaurants\?q=e2e-cafe/)
    await expect(page.getByRole("link", { name: "E2E Café", exact: true })).toBeVisible()
    if (info.project.name === "desktop") {
      await expect(page.getByRole("complementary").getByRole("link", { name: "Restaurants" })).toHaveAttribute(
        "aria-current",
        "page",
      )
    }
  })

  test("subscriptions list filters by status", async ({ page }) => {
    await page.goto("/super-admin/subscriptions")
    await expect(page.getByRole("heading", { level: 1, name: "Billing" })).toBeVisible()
    await expect(page.getByRole("navigation", { name: "Billing" }).getByRole("link", { name: "Subscriptions" })).toHaveAttribute(
      "aria-current",
      "page",
    )
    const filters = page.getByRole("navigation", { name: "Filter by status" })
    await filters.getByRole("link", { name: "All" }).click()
    await expect(page).toHaveURL(/status=all/)
    await expect(filters.getByRole("link", { name: "All" })).toHaveAttribute("aria-current", "true")
    await noHorizontalOverflow(page)
  })
})
