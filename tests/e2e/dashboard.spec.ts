import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, fillStable } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

async function openNav(page: Page) {
  const menu = page.getByRole("button", { name: "Open menu" })
  if (await menu.isVisible()) await menu.click()
}

test.describe("owner", () => {
  test.use({ storageState: AUTH_FILES.owner })

  test("sees their restaurant, setup checklist and navigation", async ({ page }) => {
    await page.goto("/dashboard")
    await expect(page.getByRole("heading", { level: 1, name: "E2E Café" })).toBeVisible()
    await expect(page.getByText("Set up your profile")).toBeVisible()
    await expect(page.getByText("E2E Other Café")).toHaveCount(0)
    await noHorizontalOverflow(page)

    await openNav(page)
    await page.getByRole("link", { name: "Team" }).first().click()
    await expect(page).toHaveURL(/\/dashboard\/staff$/)
    await expect(page.getByRole("button", { name: "Invite" })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test("edits the profile and the change persists", async ({ page }) => {
    const description = `Fresh coffee, test run ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    await page.goto("/dashboard/profile")
    await fillStable(page.getByLabel("Description"), description)
    await page.getByRole("button", { name: "Save changes" }).click()
    await expect(page.getByText("Profile saved.")).toBeVisible({ timeout: 15_000 })
    await page.reload()
    await expect(page.getByLabel("Description")).toHaveValue(description)
    await noHorizontalOverflow(page)
  })

  test("rejects an invalid slug with a field error", async ({ page }) => {
    await page.goto("/dashboard/profile")
    await fillStable(page.getByLabel("Web address"), "Not Valid!")
    await page.getByRole("button", { name: "Save changes" }).click()
    await expect(page.getByText(/lowercase letters, numbers and single hyphens/i)).toBeVisible()
  })

  test("edits the main branch", async ({ page }) => {
    const city = `Lahore ${Date.now() % 100000}`
    await page.goto("/dashboard/branches")
    await page.getByRole("button", { name: /^Edit / }).first().click()
    await fillStable(page.getByLabel("City"), city)
    await page.getByRole("button", { name: "Save branch" }).click()
    await expect(page.getByText(city)).toBeVisible({ timeout: 15_000 })
  })

  test("invites a manager", async ({ page }) => {
    await page.goto("/dashboard/staff")
    await page.getByRole("button", { name: "Invite" }).click()
    await page.getByLabel("Email").fill("e2e-invitee@test.mooko.app")
    await page.getByRole("button", { name: "Send invitation" }).click()
    // Resend may not be configured: either an email is sent or a share link is shown.
    await expect(page.getByText(/Invitation emailed|Share this link/i).first()).toBeVisible({ timeout: 20_000 })
  })

  test("non-admins get a 404 for Super Admin", async ({ page }) => {
    await page.goto("/super-admin")
    await expect(page.getByText(/could not be found|404/i).first()).toBeVisible()
  })
})

test.describe("manager", () => {
  test.use({ storageState: AUTH_FILES.manager })

  test("sees the team read-only", async ({ page }) => {
    await page.goto("/dashboard/staff")
    await expect(page.getByText(/Only owners can change the team/)).toBeVisible()
    await expect(page.getByRole("button", { name: "Invite" })).toHaveCount(0)
    await expect(page.getByRole("button", { name: "Remove access" })).toHaveCount(0)
  })
})

test.describe("isolation", () => {
  test.use({ storageState: AUTH_FILES.outsider })

  test("an owner of another restaurant cannot see E2E Café", async ({ page }) => {
    await page.goto("/dashboard")
    await expect(page.getByRole("heading", { level: 1, name: "E2E Other Café" })).toBeVisible()
    await expect(page.getByText("E2E Café", { exact: true })).toHaveCount(0)
  })

  test("upload signing refuses restaurants you don't manage", async ({ page }) => {
    await page.goto("/dashboard")
    const status = await page.evaluate(async () => {
      const res = await fetch("/api/uploads/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ restaurantId: "00000000-0000-4000-8000-000000000000", kind: "logo" }),
      })
      return res.status
    })
    expect(status).toBe(403)
  })
})
