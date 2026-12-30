import { expect, test, type Page } from "@playwright/test"
import { adminClient, E2E, openUntilVisible } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe("restaurant page", () => {
  test("View menu bar, quick tiles, Google button, no featured list", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "View menu" })).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    const actions = page.getByRole("navigation", { name: "Quick actions" })
    await expect(actions.getByRole("button", { name: /^Feedback/ })).toBeVisible()
    // Wi-Fi, Feedback, Google review, Directions at most (Wi-Fi depends on other tests' fixture state).
    expect(await actions.locator(":scope > *").count()).toBeLessThanOrEqual(4)
    // Featured items live on the menu page only.
    await expect(page.getByRole("region", { name: "Featured" })).toHaveCount(0)
    await expect(actions.getByRole("link", { name: /^Google review/ })).toHaveAttribute(
      "href",
      "https://g.page/r/e2e-test/review",
    )
    await expect(actions.getByRole("button", { name: /^Directions/ })).toBeVisible()
    // Share sits on the cover photo.
    await expect(page.getByRole("button", { name: /^Share / })).toBeVisible()
    await noHorizontalOverflow(page)
  })

  test("featured item on the menu opens the details sheet", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    const sheet = page.getByRole("dialog")
    await openUntilVisible(
      page.getByRole("region", { name: "Featured" }).getByRole("button", { name: /Fixture Espresso/ }),
      sheet,
    )
    await expect(sheet.getByRole("heading", { name: "Fixture Espresso" })).toBeVisible()
    await expect(sheet).toContainText(/PKR\s?450/)
    await sheet.getByRole("button", { name: "Close" }).click()
    await expect(sheet).toBeHidden()
  })

  test("directions sheet shows address, phone and Open in Maps", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const sheet = page.getByRole("dialog", { name: "Directions & contact" })
    await openUntilVisible(
      page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: /^Directions/ }),
      sheet,
    )
    await expect(sheet.getByText("12 Test Road, Gulberg, Lahore")).toBeVisible()
    await expect(sheet.getByRole("link", { name: /1234567/ })).toHaveAttribute("href", "tel:+923001234567")
    await expect(sheet.getByRole("link", { name: "Open in Maps" })).toHaveAttribute("href", /google\.com\/maps/)
    await expect(sheet.getByRole("button", { name: "Copy address" })).toBeVisible()
    await noHorizontalOverflow(page)
  })
})

test.describe("menu", () => {
  test("search, results, no results, favourites and item details", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    await expect(page.getByRole("region", { name: "Featured" })).toContainText("Fixture Espresso")
    // A category without dishes shows neither a section nor a chip.
    await expect(page.getByRole("region", { name: "E2E Empty" })).toHaveCount(0)

    const search = page.getByRole("searchbox", { name: "Search the menu" })
    await search.fill("kashmiri")
    const dishes = page.locator('main section[id^="menu-"] li:not([hidden])')
    await expect(dishes).toHaveCount(1)
    await expect(dishes).toContainText("Fixture Kashmiri Chai")
    await expect(page.getByRole("region", { name: "Featured" })).toHaveCount(0)

    await search.fill("zzzz-not-on-menu")
    await expect(page.getByText("No dishes match")).toBeVisible()

    await page.getByRole("button", { name: "Clear search" }).click()
    await expect(search).toHaveValue("")

    // Favourites: saved on this device, and the chip filters the menu.
    await page.getByRole("button", { name: "Favourites", exact: true }).click()
    await expect(page.getByText("No favourites yet")).toBeVisible()
    await page.getByRole("button", { name: "Show full menu" }).click()
    await page.getByRole("button", { name: "Favourite: Fixture Kashmiri Chai" }).click()
    await page.getByRole("button", { name: "Favourites", exact: true }).click()
    await expect(dishes).toHaveCount(1)
    await page.getByRole("button", { name: "Clear all" }).click()
    const sheet = page.getByRole("dialog")
    await openUntilVisible(page.getByRole("button", { name: /Fixture Kashmiri Chai/ }).first(), sheet)
    await expect(sheet.getByRole("heading", { name: "Fixture Kashmiri Chai" })).toBeVisible()
    await expect(sheet).toContainText(/PKR\s?380\.50/)
    await expect(sheet).toContainText("Pink tea with pistachio")
    await noHorizontalOverflow(page)
  })
})

test.describe("feedback copy", () => {
  test("headline, privacy message and separate Google action", async ({ page }) => {
    await page.goto(`/feedback/${E2E.restaurantSlug}`)
    await expect(page.getByRole("heading", { level: 1, name: "How was your visit?" })).toBeVisible()
    await expect(page.getByText(/sees your note, name, phone and photo/).first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Send Private Feedback" })).toBeVisible()
    await expect(page.getByRole("link", { name: /Leave a Google review/ })).toBeVisible()
    // Google Reviews is reachable from the restaurant page without sending feedback.
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: /^Google review/ })).toBeVisible()
  })
})

test.describe("feedback sheet", () => {
  test("opens over the restaurant page; name and phone are required", async ({ page }, info) => {
    // Open item (docs/audit/testing.md): headless Firefox's content process crashes when a star
    // is selected in this sheet; not reproduced outside the runner. Other engines cover the flow.
    test.fixme(info.project.name === "desktop-firefox", "headless Firefox crashes selecting a star in the sheet")
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const sheet = page.getByRole("dialog", { name: "Private feedback" })
    // Retries until hydrated: a tap before React attaches handlers does nothing.
    await openUntilVisible(
      page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: /^Feedback/ }),
      sheet,
    )
    await expect(sheet.getByRole("heading", { level: 2, name: "How was your visit?" })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
    await noHorizontalOverflow(page)

    // Let the opening animation finish before tapping.
    await sheet.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => null))))
    // Radios are visually hidden inside a scrolling sheet: dispatch the click directly.
    await sheet.getByRole("radio", { name: /^4 stars/ }).dispatchEvent("click")
    await expect(sheet.getByRole("radio", { name: /^4 stars/ })).toBeChecked()
    await expect(sheet.getByText("4 / 5 · Really good")).toBeVisible()
    await sheet.getByRole("button", { name: "Send Private Feedback" }).click()
    await expect(sheet.getByText("Please enter your name and phone number.")).toBeVisible()
    await expect(sheet.getByLabel(/Your name/)).toBeFocused()

    // One real submission is enough (feedback is rate-limited per IP).
    if (info.project.name !== "desktop") return
    await sheet.getByLabel(/Your name/).fill("Sheet Guest")
    await sheet.getByLabel(/Phone number/).fill("0300 7654321")
    await sheet.getByRole("button", { name: "Send Private Feedback" }).click()
    await expect(sheet.getByRole("heading", { name: "Thanks, Sheet Guest!" })).toBeVisible({ timeout: 15_000 })
    await sheet.getByRole("button", { name: "Done" }).click()
    await expect(sheet).toBeHidden()
  })
})

test.describe("menu navigation", () => {
  async function swipe(page: Page, fromX: number, toX: number) {
    await page.evaluate(
      ([a, b]) => {
        const fire = (type: string, x: number) => {
          const touch = new Touch({ identifier: 1, target: document.body, clientX: x, clientY: 400 })
          document.body.dispatchEvent(
            new TouchEvent(type, { bubbles: true, touches: type === "touchend" ? [] : [touch], changedTouches: [touch] }),
          )
        }
        fire("touchstart", a!)
        fire("touchend", b!)
      },
      [fromX, toX],
    )
  }

  test("swipe left opens the menu; old game link lands on the guest page", async ({ page }, info) => {
    test.skip(!info.project.use.hasTouch, "touch gesture")
    test.skip(info.project.name.includes("safari"), "WebKit has no Touch constructor for synthetic swipes (covered on Chromium)")
    const menuUrl = new RegExp(`/b/${E2E.restaurantSlug}/menu$`)
    await page.goto(`/b/${E2E.restaurantSlug}`)
    // Retry until hydration has attached the listeners.
    await expect(async () => {
      await swipe(page, 280, 60)
      await expect(page).toHaveURL(menuUrl, { timeout: 1_000 })
    }).toPass({ timeout: 15_000 })
    await expect(page.locator("article.push-in")).toBeVisible()
    await noHorizontalOverflow(page)

    // The mini-game was removed from V1: shared /play links must still land somewhere useful.
    const old = await page.request.get(`/b/${E2E.restaurantSlug}/play`, { maxRedirects: 0 })
    expect(old.status()).toBe(308)
    expect(old.headers().location).toMatch(new RegExp(`/b/${E2E.restaurantSlug}$`))
  })
})
test.describe("public guest rating", () => {
  test("aggregate only, from 5 ratings, and owners can hide it", async ({}, info) => {
    test.skip(info.project.name !== "desktop", "shared fixture rows")
    const { createClient } = await import("@supabase/supabase-js")
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!)
    const admin = adminClient()
    const { data: cafe } = await admin
      .from("restaurants")
      .select("id, section_visibility")
      .eq("slug", E2E.restaurantSlug)
      .single()
    const id = cafe!.id as string

    // Guests can never read individual feedback…
    const direct = await anon.from("feedback").select("id").eq("restaurant_id", id)
    expect(direct.data ?? []).toHaveLength(0)

    const seed = Array.from({ length: 5 }, (_, i) => ({
      restaurant_id: id,
      overall_rating: i < 4 ? 5 : 3,
      message: "E2E feedback rating-seed",
    }))
    const { error: seedError } = await admin.from("feedback").insert(seed)
    expect(seedError).toBeNull()
    try {
      const shown = await anon.rpc("restaurant_public_rating", { p_restaurant: id })
      expect(shown.error).toBeNull()
      expect(shown.data?.[0]?.total).toBeGreaterThanOrEqual(5)
      expect(Number(shown.data?.[0]?.average)).toBeGreaterThan(0)
      expect(Object.keys(shown.data?.[0] ?? {}).sort()).toEqual(["average", "total"])

      await admin
        .from("restaurants")
        .update({ section_visibility: { ...(cafe!.section_visibility as object), rating: false } })
        .eq("id", id)
      const hidden = await anon.rpc("restaurant_public_rating", { p_restaurant: id })
      expect(hidden.data ?? []).toHaveLength(0)
    } finally {
      await admin.from("restaurants").update({ section_visibility: cafe!.section_visibility }).eq("id", id)
      await admin.from("feedback").delete().eq("restaurant_id", id).eq("message", "E2E feedback rating-seed")
    }
  })
})

test.describe("compact title bar", () => {
  test("appears after scrolling past the header, hidden from assistive tech before", async ({ page }) => {
    // Short viewport so even a small page scrolls past its header.
    const width = page.viewportSize()?.width ?? 390
    await page.setViewportSize({ width, height: 420 })
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const bar = page.locator("[data-compact-bar]")
    await expect(bar).toHaveAttribute("aria-hidden", "true")
    await expect(bar).toContainText("E2E Café")
    await expect(async () => {
      // Scroll via script: mobile WebKit has no mouse wheel.
      await page.evaluate(() => window.scrollBy({ top: 1500, behavior: "instant" }))
      await expect(bar).toHaveAttribute("aria-hidden", "false", { timeout: 1_000 })
    }).toPass({ timeout: 10_000 })
    await expect(bar).toHaveAttribute("aria-hidden", "false")
    // Phones and tablets: the menu link slides in at the bottom once its card has scrolled away.
    if (width < 1024) {
      const menuBar = page.locator("[data-menu-bar]")
      await expect(menuBar).toHaveAttribute("aria-hidden", "false")
      await expect(menuBar.getByRole("link")).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    }
    await noHorizontalOverflow(page)
  })
})
