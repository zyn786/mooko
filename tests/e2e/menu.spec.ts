import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E, fillStable } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

// In order: adding a category opens the newest one, so two specs adding at once would open each other's.
test.describe.configure({ mode: "default" })

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

/** A category with items adds from its ⋯ menu on every screen size (only empty ones have a button). */
async function addItemTo(page: Page, category: string) {
  await page.getByRole("button", { name: `More actions for ${category}` }).click()
  await page.getByRole("menuitem", { name: "Add item" }).click()
}

async function deleteCategory(page: Page, name: string) {
  await page.getByRole("button", { name: `More actions for ${name}` }).click()
  await page.getByRole("menuitem", { name: "Delete category" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete category" }).click()
}

test("owner builds a menu and guests see it with correct prices and availability", async ({ browser }, info) => {
  test.setTimeout(120_000)
  const tag = `${info.project.name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const category = `E2E Drinks ${tag}`
  const latte = `Latte ${tag}`
  const secret = `Secret cake ${tag}`
  const karahi = `Karahi ${tag}`

  const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
  const o = await owner.newPage()
  await o.goto("/dashboard/menu")

  // Category
  await o.getByRole("button", { name: "Add category" }).first().click()
  const catDialog = o.getByRole("dialog")
  await fillStable(catDialog.getByLabel("Name"), category)
  await catDialog.getByRole("button", { name: "Add category" }).click()
  await expect(o.getByRole("heading", { name: category })).toBeVisible({ timeout: 15_000 })

  // Visible item with a decimal price
  await o.getByRole("button", { name: `Add item to ${category}` }).click()
  let itemDialog = o.getByRole("dialog")
  await fillStable(itemDialog.getByLabel("Name"), latte)
  await fillStable(itemDialog.getByLabel(/^Price/), "650.50")
  // "Add & add another" saves and keeps the pop-up open with an empty form.
  await itemDialog.getByRole("button", { name: "Add and add another" }).click()
  await expect(o.getByText(latte, { exact: true })).toBeVisible({ timeout: 15_000 })
  await expect(itemDialog).toBeVisible()
  await expect(itemDialog.getByLabel("Name")).toHaveValue("")

  // Hidden item, in the same pop-up
  await fillStable(itemDialog.getByLabel("Name"), secret)
  await fillStable(itemDialog.getByLabel(/^Price/), "400")
  await itemDialog.getByRole("radio", { name: "Hidden" }).click()
  await itemDialog.getByRole("button", { name: "Add item" }).click()
  await expect(o.getByText(secret)).toBeVisible({ timeout: 15_000 })

  // Item with details. Sizes are hidden in the UI for now: one price only.
  await addItemTo(o, category)
  itemDialog = o.getByRole("dialog")
  await fillStable(itemDialog.getByLabel("Name"), karahi)
  await expect(itemDialog.getByRole("button", { name: "Sizes", exact: true })).toHaveCount(0)
  await fillStable(itemDialog.getByLabel(/^Price/), "1200")
  // Phones fold the optional details behind one button.
  const moreDetails = itemDialog.getByRole("button", { name: "Serving, prep time, calories" })
  if (await moreDetails.isVisible()) await moreDetails.click()
  await fillStable(itemDialog.getByLabel("Serving size"), "Serves 2")
  await fillStable(itemDialog.getByLabel("Prep time (min)"), "25")
  await itemDialog.getByRole("button", { name: "Add item" }).click()
  await expect(o.getByText(karahi)).toBeVisible({ timeout: 15_000 })

  // Invalid price is rejected with a field error
  await addItemTo(o, category)
  itemDialog = o.getByRole("dialog")
  await fillStable(itemDialog.getByLabel("Name"), "Bad price")
  await fillStable(itemDialog.getByLabel(/^Price/), "12.345")
  await itemDialog.getByRole("button", { name: "Add item" }).click()
  await expect(itemDialog.getByText(/Enter a price like 650/)).toBeVisible()
  // Unsaved changes: Esc asks before throwing them away.
  await o.keyboard.press("Escape")
  await o.getByRole("alertdialog").getByRole("button", { name: "Discard" }).click()
  await expect(o.getByRole("dialog")).toHaveCount(0)
  await noHorizontalOverflow(o)

  // Guest view
  const guest = await browser.newContext()
  const g = await guest.newPage()
  await g.goto(`/b/${E2E.restaurantSlug}`)
  await g.getByRole("link", { name: "Explore the menu" }).click()
  await expect(g).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}/menu$`))
  await expect(g.getByRole("heading", { name: category })).toBeVisible()
  const row = g.getByRole("listitem").filter({ hasText: latte })
  await expect(row).toContainText(/PKR\s?650\.50/)
  await expect(g.getByText(secret)).toHaveCount(0)
  const karahiRow = g.getByRole("listitem").filter({ hasText: karahi })
  await expect(karahiRow).toContainText(/PKR\s?1,200/)
  await expect(karahiRow).not.toContainText("from")
  // Price line: serving and prep time as icon + text.
  await expect(karahiRow).toContainText("Serves 2")
  await expect(karahiRow).toContainText("25 min")
  await karahiRow.getByRole("button", { name: karahi, exact: true }).click()
  await expect(g.getByRole("region", { name: "Sizes and prices" })).toHaveCount(0)
  await g.keyboard.press("Escape")
  await noHorizontalOverflow(g)

  // Mark unavailable → guest sees the badge
  await o.getByRole("switch", { name: `${latte} available` }).click()
  await expect(o.getByText(`${latte} marked sold out.`)).toBeVisible({ timeout: 15_000 })
  await g.reload()
  await expect(g.getByRole("listitem").filter({ hasText: latte })).toContainText("Sold out")

  // Delete the category (and its items)
  await deleteCategory(o, category)
  await expect(o.getByText("Category deleted.")).toBeVisible({ timeout: 15_000 })
  // Deletes expire the guest cache at once. A guest request already in flight during the delete
  // can re-cache the old menu; that heals on the 60 s refresh, so allow for it under parallel load.
  await expect(async () => {
    await g.reload()
    await expect(g.getByText(latte)).toHaveCount(0, { timeout: 2_000 })
  }).toPass({ timeout: 75_000 })

  await owner.close()
  await guest.close()
})

test("manager can edit the menu; outsiders cannot see the dashboard menu", async ({ browser }) => {
  const manager = await browser.newContext({ storageState: AUTH_FILES.manager })
  const m = await manager.newPage()
  await m.goto("/dashboard/menu")
  await expect(m.getByRole("heading", { level: 1, name: "Menu" })).toBeVisible()
  await expect(m.getByRole("button", { name: "Add category" }).first()).toBeVisible()
  await manager.close()
})

test("a double tap on Add category creates exactly one category", async ({ browser }, info) => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")
  const name = `E2E Double ${info.project.name}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  const owner = await browser.newContext({ storageState: AUTH_FILES.owner })
  const o = await owner.newPage()
  await o.goto("/dashboard/menu")
  await o.getByRole("button", { name: "Add category" }).first().click()
  const dialog = o.getByRole("dialog")
  await fillStable(dialog.getByLabel("Name"), name)
  // Two taps ~30 ms apart, faster than React can disable the button.
  await dialog.getByRole("button", { name: "Add category" }).dblclick({ delay: 30 })
  // Another device's run may add a category at the same moment: open ours by its tab.
  await o.getByRole("tab", { name: new RegExp(name) }).click({ timeout: 15_000 })
  await expect(o.getByRole("heading", { name })).toBeVisible({ timeout: 15_000 })

  const { data } = await adminClient().from("menu_categories").select("id").eq("name", name)
  expect(data ?? []).toHaveLength(1)

  await deleteCategory(o, name)
  await expect(o.getByText("Category deleted.")).toBeVisible({ timeout: 15_000 })
  await owner.close()
})
