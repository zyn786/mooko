import { expect, test, type Page } from "@playwright/test"
import { adminClient, E2E } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe("restaurant page", () => {
  test("View menu bar, quick tiles, featured, Google button", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "View menu" })).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    const actions = page.getByRole("navigation", { name: "Quick actions" })
    await expect(actions.getByRole("button", { name: /^Feedback/ })).toBeVisible()
    // Wi-Fi + Feedback at most (Wi-Fi depends on other tests' fixture state).
    expect(await actions.locator(":scope > *").count()).toBeLessThanOrEqual(2)
    await expect(page.getByRole("region", { name: "Featured" }).getByText("Fixture Espresso")).toBeVisible()
    await expect(page.getByRole("link", { name: "Review us on Google" })).toHaveAttribute(
      "href",
      "https://g.page/r/e2e-test/review",
    )
    await noHorizontalOverflow(page)
  })

  test("featured item opens the details sheet", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page.getByRole("button", { name: /Fixture Espresso/ }).click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByRole("heading", { name: "Fixture Espresso" })).toBeVisible()
    await expect(sheet).toContainText(/PKR\s?450/)
    await sheet.getByRole("button", { name: "Done" }).click()
    await expect(sheet).toBeHidden()
  })

  test("bottom sheet has no X and closes by dragging the handle down", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page.getByRole("button", { name: /Fixture Espresso/ }).click()
    const sheet = page.getByRole("dialog")
    await expect(sheet.getByRole("heading", { name: "Fixture Espresso" })).toBeVisible()
    // The only Close control is the visually hidden one for keyboard and screen-reader users.
    await expect(sheet.getByRole("button", { name: "Close" })).toHaveClass(/sr-only/)
    // Measure once the slide-in animation has finished.
    await sheet.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)))
    const box = await sheet.locator(":scope > div[aria-hidden]").first().boundingBox()
    if (!box) throw new Error("grab handle not laid out")
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + 80, { steps: 4 })
    await page.mouse.move(x, y + 220, { steps: 4 })
    await page.mouse.up()
    await expect(sheet).toBeHidden()
  })

  test("location & contact accordion shows address, phone and directions", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const directions = page.getByRole("link", { name: "Get directions" })
    await expect(directions).toBeHidden()
    await page.getByRole("heading", { name: "Location & contact" }).click()
    await expect(page.getByText("12 Test Road, Gulberg, Lahore")).toBeVisible()
    await expect(page.getByRole("link", { name: /1234567/ })).toHaveAttribute("href", "tel:+923001234567")
    await expect(directions).toHaveAttribute("href", /google\.com\/maps/)
    await noHorizontalOverflow(page)
  })
})

test.describe("menu", () => {
  test("search, results, no results, item details and empty category", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    await expect(page.getByRole("region", { name: "Featured" })).toContainText("Fixture Espresso")
    await expect(page.getByRole("region", { name: "E2E Empty" })).toContainText("Nothing in this category yet")

    await page.getByRole("button", { name: "Search the menu" }).click()
    const search = page.getByRole("searchbox", { name: "Search the menu" })
    await search.fill("kashmiri")
    const results = page.getByRole("region", { name: "Search results" })
    await expect(results).toContainText("1 result")
    await expect(results).toContainText("Fixture Kashmiri Chai")

    await search.fill("zzzz-not-on-menu")
    await expect(results).toContainText("No matches")

    await page.getByRole("button", { name: "Close search" }).click()
    await page
      .getByRole("button", { name: /Fixture Kashmiri Chai/ })
      .first()
      .click()
    const sheet = page.getByRole("dialog")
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
    await expect(page.getByText("Your feedback is private and goes directly to the restaurant.").first()).toBeVisible()
    await expect(page.getByRole("button", { name: "Send Feedback" })).toBeVisible()
    // Google Reviews is reachable from the restaurant page without sending feedback.
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await expect(page.getByRole("link", { name: "Review us on Google" })).toBeVisible()
  })
})

test.describe("feedback sheet", () => {
  test("opens over the restaurant page; contact consent needs a phone or email", async ({ page }, info) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page
      .getByRole("navigation", { name: "Quick actions" })
      .getByRole("button", { name: /^Feedback/ })
      .click()
    const sheet = page.getByRole("dialog", { name: /Feedback for/ })
    await expect(sheet.getByRole("heading", { level: 2, name: "How was your visit?" })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))
    await noHorizontalOverflow(page)

    // Radios are visually hidden inside a scrolling sheet: dispatch the click directly.
    await sheet.getByRole("radio", { name: /^4 stars/ }).dispatchEvent("click")
    await expect(sheet.getByRole("radio", { name: /^4 stars/ })).toBeChecked()
    // Wait out the sheet/entrance animation: tick until it sticks.
    const consent = sheet.getByRole("checkbox", { name: /may contact me/ })
    await expect(async () => {
      if (!(await consent.isChecked())) await consent.click()
      await expect(consent).toBeChecked({ timeout: 500 })
    }).toPass({ timeout: 10_000 })
    await sheet.getByRole("button", { name: "Send Feedback" }).click()
    await expect(sheet.getByText("Add a phone number or email so they can reach you.").first()).toBeVisible()

    // One real submission is enough (feedback is rate-limited per IP).
    if (info.project.name !== "desktop") return
    await sheet.getByLabel("Email").fill("sheet-guest@example.com")
    await sheet.getByRole("button", { name: "Send Feedback" }).click()
    await expect(sheet.getByRole("heading", { name: "Thank you!" })).toBeVisible({ timeout: 15_000 })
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
      await page.mouse.wheel(0, 1500)
      await expect(bar).toHaveAttribute("aria-hidden", "false", { timeout: 1_000 })
    }).toPass({ timeout: 10_000 })
    await expect(bar).toHaveAttribute("aria-hidden", "false")
    await expect(bar.getByRole("link", { name: "Menu" })).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    await noHorizontalOverflow(page)
  })
})
