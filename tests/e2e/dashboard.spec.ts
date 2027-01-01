import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, fillStable } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

/** Phones/tablets: the full navigation lives under the tab bar's "More". */
async function openNav(page: Page) {
  const more = page.getByRole("navigation", { name: "Quick navigation" }).getByRole("button", { name: "More" })
  if (await more.isVisible()) await more.click()
}

test.describe("owner", () => {
  test.use({ storageState: AUTH_FILES.owner })

  test("sees their restaurant, setup checklist and navigation", async ({ page }) => {
    await page.goto("/dashboard")
    // A new café is greeted; one in use has its name in the card on top.
    await expect(page.getByRole("heading", { name: /^(Salam, )?E2E Café/ }).first()).toBeVisible()
    await expect(page.getByText(/quick things? left/).first()).toBeVisible()
    await expect(page.getByText("E2E Other Café")).toHaveCount(0)
    await noHorizontalOverflow(page)

    // Main nav is 5 items; Team lives under the Settings hub.
    await openNav(page)
    // Sidebar ("Dashboard") on wide screens; the "More" sheet ("More pages") on phones/tablets.
    await page.getByRole("navigation", { name: /^(Dashboard|More pages)$/ }).getByRole("link", { name: "Settings" }).last().click()
    await expect(page).toHaveURL(/\/dashboard\/settings$/)
    await page.getByRole("link", { name: /^Team/ }).click()
    await expect(page).toHaveURL(/\/dashboard\/staff$/)
    await expect(page.getByRole("button", { name: "Invite" })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test("desktop top bar: new-feedback bell and account menu", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "top bar is desktop-only (≥1024px)")
    await page.goto("/dashboard")
    const bell = page.getByRole("button", { name: /new feedback$/ })
    await bell.click()
    const menu = page.getByRole("menu")
    await expect(menu.getByText("New feedback")).toBeVisible()
    await menu.getByRole("menuitem", { name: "Open inbox" }).click()
    await expect(page).toHaveURL(/\/dashboard\/feedback/)

    await page.getByRole("button", { name: "Account menu" }).click()
    await expect(page.getByRole("menu").getByText("e2e-owner@test.mooko.app")).toBeVisible()
    await page.getByRole("menuitem", { name: "Account" }).click()
    await expect(page).toHaveURL(/\/dashboard\/settings\/account$/)
    // Old Settings pages land in their new homes (308).
    for (const [from, to] of [
      ["/dashboard/settings/security", /\/dashboard\/settings\/account$/],
      ["/dashboard/settings/privacy", /\/dashboard\/settings\/account$/],
      ["/dashboard/settings/notifications", /\/dashboard\/profile\?tab=hours$/],
      ["/dashboard/branches", /\/dashboard\/profile\?tab=locations$/],
    ] as const) {
      await page.goto(from)
      await expect(page).toHaveURL(to)
    }
    // Sign-out is reachable from the menu (not clicked: it would end the shared session).
    await page.getByRole("button", { name: "Account menu" }).click()
    await expect(page.getByRole("menu").getByRole("button", { name: "Sign out" })).toBeVisible()
  })

  test("Home heading and guest page link; tab bar on small screens, live preview on wide ones", async ({ page }, info) => {
    await page.goto("/dashboard")
    await expect(page).toHaveTitle(/^Home · /)
    // The fixture café is new (few scans): greeted with what is left to set up. self-signup.spec covers one in use.
    await expect(page.getByRole("heading", { level: 1, name: "Salam, E2E Café." })).toBeVisible()
    await expect(page.getByRole("link", { name: "See guest page" })).toHaveAttribute("href", "/b/e2e-cafe")
    // The sidebar already links Menu, QR & NFC and Feedback: Home has no shortcut tiles.
    await expect(page.getByRole("navigation", { name: "Quick actions" })).toHaveCount(0)

    const tabs = page.getByRole("navigation", { name: "Quick navigation" })
    const preview = page.getByRole("complementary", { name: "Live preview" })
    if (info.project.name.startsWith("desktop")) {
      await expect(tabs).toBeHidden()
      // e2e-cafe is approved and published, so the phone-frame preview shows — and only that.
      const frame = preview.frameLocator("iframe")
      await expect(frame.getByRole("heading", { level: 1, name: "E2E Café" })).toBeVisible({ timeout: 20_000 })
      // Below the phone: the page's QR code with Copy link and Preview (new tab).
      await expect(preview.getByRole("img", { name: /QR code for .*\/b\/e2e-cafe/ })).toBeVisible()
      await expect(preview.getByRole("button", { name: "Copy link" })).toBeVisible()
      await expect(preview.getByRole("link", { name: "Preview" })).toHaveAttribute("href", "/b/e2e-cafe")
      await expect(preview.getByRole("link", { name: "Preview" })).toHaveAttribute("target", "_blank")
      // View-only: links inside the preview don't navigate away from the restaurant page.
      // Wait until the frame is made view-only (its load event can lag behind the visible heading).
      await expect
        .poll(
          () =>
            page.evaluate(
              () =>
                document.querySelector("aside iframe") instanceof HTMLIFrameElement &&
                (document.querySelector("aside iframe") as HTMLIFrameElement).contentDocument?.adoptedStyleSheets.length,
            ),
          { timeout: 20_000 },
        )
        .toBeGreaterThan(0)
      // Dispatched: the frame is CSS-scaled to iPhone 17 size, which pointer actionability checks dislike.
      await frame.getByRole("link", { name: "Explore the menu" }).dispatchEvent("click")
      await page.waitForTimeout(500)
      await expect(frame.getByRole("heading", { level: 1, name: "E2E Café" })).toBeVisible()
    } else {
      await expect(preview).toBeHidden()
      // Menu is a tab with and without V2 orders (with them on, Orders takes the place of QR & NFC).
      await tabs.getByRole("link", { name: "Menu" }).click()
      await expect(page).toHaveURL(/\/dashboard\/menu$/)
      await expect(tabs.getByRole("link", { name: "Menu" })).toHaveAttribute("aria-current", "page")
    }
    await noHorizontalOverflow(page)
  })

  test("only public guest pages can be framed, and only by Mooko", async ({ request }) => {
    const guest = await request.get("/b/e2e-cafe")
    expect(guest.headers()["x-frame-options"]).toBe("SAMEORIGIN")
    expect(guest.headers()["content-security-policy"]).toContain("frame-ancestors 'self'")
    for (const path of ["/dashboard", "/login", "/super-admin", "/"]) {
      const res = await request.get(path, { maxRedirects: 0 })
      expect(res.headers()["x-frame-options"], path).toBe("DENY")
    }
  })

  test("edits the profile and the change persists", async ({ page }) => {
    const description = `Fresh coffee, test run ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    // Phones open the section list at /dashboard/profile; Details is its own screen.
    await page.goto("/dashboard/profile?tab=details")
    const save = page.getByRole("button", { name: "Save changes" })
    await fillStable(page.getByLabel("Description"), description, save)
    await save.click()
    await expect(page.getByText("Profile saved.")).toBeVisible({ timeout: 15_000 })
    await page.reload()
    await expect(page.getByLabel("Description")).toHaveValue(description)
    await noHorizontalOverflow(page)
  })

  test("rejects an invalid slug with a field error", async ({ page }) => {
    // Phones open the section list at /dashboard/profile; Details is its own screen.
    await page.goto("/dashboard/profile?tab=details")
    const save = page.getByRole("button", { name: "Save changes" })
    await fillStable(page.getByLabel("Web address"), "Not Valid!", save)
    await save.click()
    await expect(page.getByText(/lowercase letters, numbers and single hyphens/i)).toBeVisible()
  })

  test("edits the main branch", async ({ page }) => {
    const city = `Lahore ${Date.now() % 100000}`
    await page.goto("/dashboard/profile?tab=locations")
    await page
      .getByRole("button", { name: /^Edit / })
      .first()
      .click()
    await fillStable(page.getByRole("dialog").getByLabel("City"), city)
    await page.getByRole("button", { name: "Save branch" }).click()
    await expect(page.getByText(city)).toBeVisible({ timeout: 15_000 })
  })

  test("adds and removes a branch", async ({ page }) => {
    const name = `E2E Branch ${test.info().project.name} ${Date.now().toString(36)}`
    await page.goto("/dashboard/profile?tab=locations")
    await page.getByRole("button", { name: "Add branch" }).click()
    const dialog = page.getByRole("dialog")
    await fillStable(dialog.getByLabel("Branch name"), name)
    await dialog.getByRole("button", { name: "Add branch" }).click()
    const card = page.getByRole("main").getByRole("listitem").filter({ hasText: name })
    await expect(card).toBeVisible({ timeout: 15_000 })

    await card.getByRole("button", { name: "Remove" }).click()
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove branch" }).click()
    await expect(page.getByText("Branch removed.")).toBeVisible({ timeout: 15_000 })
    await expect(card).toHaveCount(0)
    // The main branch can never be removed.
    await expect(page.getByText("can't be removed")).toBeVisible()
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
    await expect(page.getByRole("heading", { level: 1, name: "Salam, E2E Other Café." })).toBeVisible()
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
