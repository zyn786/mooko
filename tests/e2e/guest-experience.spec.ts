import { expect, test, type Page } from "@playwright/test"
import { adminClient, E2E, openUntilVisible } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test.describe("restaurant page", () => {
  test("menu card, quick tiles, Google review and directions links", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const menu = page.getByRole("region", { name: "Menu", exact: true }).getByRole("link", { name: /Explore the menu/ })
    await expect(menu).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    const actions = page.getByRole("navigation", { name: "Quick actions" })
    await expect(actions.getByRole("button", { name: "Feedback" })).toBeVisible()
    // Wi-Fi, Directions, Feedback, Review at most (Wi-Fi depends on other tests' fixture state).
    expect(await actions.locator(":scope > *").count()).toBeLessThanOrEqual(4)
    await expect(actions.getByRole("link", { name: "Review" })).toHaveAttribute("href", "https://g.page/r/e2e-test/review")
    await expect(actions.getByRole("link", { name: "Directions" })).toHaveAttribute("href", /google\.com\/maps/)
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

  test("Find us and Contact open with the address and phone", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const details = page.getByRole("region", { name: "Details" })
    await details.getByText("Find us").click()
    await expect(details.getByText("12 Test Road, Gulberg, Lahore")).toBeVisible()
    await expect(details.getByRole("link", { name: /^Directions to/ }).first()).toHaveAttribute("href", /google\.com\/maps/)
    await details.getByText("Contact").click()
    await expect(details.getByRole("link", { name: /1234567/ })).toHaveAttribute("href", "tel:+923001234567")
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
  test("starts with one question; the rest appears with the rating", async ({ page }) => {
    await page.goto(`/feedback/${E2E.restaurantSlug}`)
    await expect(page.getByRole("heading", { level: 1, name: "How was your visit?" })).toBeVisible()
    const send = page.getByRole("button", { name: "Send feedback" })
    await expect(send).toHaveCount(0)
    await openUntilVisible(page.getByText("Good", { exact: true }).last(), send)
    await expect(page.getByText(/Your rating counts toward the average/)).toBeVisible()
  })
})

test.describe("feedback sheet", () => {
  test("opens over the restaurant page; a reply needs a phone number", async ({ page }, info) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const sheet = page.getByRole("dialog", { name: "Feedback" })
    // Retries until hydrated: a tap before React attaches handlers does nothing.
    await openUntilVisible(
      page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: "Feedback" }),
      sheet,
    )
    await expect(sheet.getByRole("heading", { level: 2, name: "How was your visit?" })).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/b/${E2E.restaurantSlug}$`))

    // The radios are visually hidden: tap their labels, like a guest. (A dispatched event crashes
    // Playwright's Firefox here.)
    await sheet.getByText("Bad", { exact: true }).last().click()
    await expect(sheet.getByRole("group", { name: "What went wrong?" })).toBeVisible()
    await sheet.getByText("Good", { exact: true }).last().click()
    await expect(sheet.getByRole("group", { name: "What did you like?" })).toBeVisible()
    await noHorizontalOverflow(page)

    await sheet.getByRole("switch", { name: /Reply to me later/ }).check()
    await sheet.getByLabel("Name", { exact: true }).fill("Sheet Guest")
    await sheet.getByRole("button", { name: "Send feedback" }).click()
    await expect(sheet.getByText(/Enter a full mobile number/)).toBeVisible()
    await expect(sheet.getByLabel("Mobile number")).toBeFocused()

    // One real submission is enough (feedback is rate-limited per IP).
    if (info.project.name !== "desktop") return
    await sheet.getByLabel("Mobile number").fill("0300 7654321")
    await sheet.getByRole("button", { name: "Send feedback" }).click()
    await expect(sheet.getByRole("heading", { name: "Thanks, Sheet" })).toBeVisible({ timeout: 15_000 })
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

  test("a reload shows the menu in place, without sliding it in", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    await page.addInitScript(() => {
      const slides: string[] = []
      Object.assign(window, { slides })
      document.addEventListener("animationstart", (e) => e.animationName === "push-in" && slides.push(e.animationName), true)
    })
    await page.reload()
    await expect(page.locator("article.push-in")).toBeVisible()
    await page.waitForTimeout(700) // longer than the slide, which starts as soon as the menu is in
    expect(await page.evaluate(() => (window as unknown as { slides: string[] }).slides)).toEqual([])
  })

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

test.describe("menu bar", () => {
  test("slides in at the bottom once the menu card has scrolled away (phones and tablets)", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 390
    test.skip(width >= 1024, "not shown on desktop")
    // Short viewport so even a small page scrolls past the card.
    await page.setViewportSize({ width, height: 420 })
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const bar = page.locator("[data-menu-bar]")
    await expect(bar).toHaveAttribute("aria-hidden", "true")
    await expect(async () => {
      // Scroll via script: mobile WebKit has no mouse wheel.
      await page.evaluate(() => window.scrollBy({ top: 1500, behavior: "instant" }))
      await expect(bar).toHaveAttribute("aria-hidden", "false", { timeout: 1_000 })
    }).toPass({ timeout: 10_000 })
    await expect(bar.getByRole("link")).toHaveAttribute("href", `/b/${E2E.restaurantSlug}/menu`)
    await noHorizontalOverflow(page)
  })

  test("still slides in when a busy phone reports the scroll late", async ({ page }) => {
    const width = page.viewportSize()?.width ?? 390
    test.skip(width >= 1024, "not shown on desktop")
    // Hold the observer's records back and hand them over together, as a busy browser may.
    await page.addInitScript(() => {
      const Native = window.IntersectionObserver
      window.IntersectionObserver = class extends Native {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          let held: IntersectionObserverEntry[] = []
          let timer: ReturnType<typeof setTimeout> | undefined
          super((entries, observer) => {
            held.push(...entries)
            clearTimeout(timer)
            timer = setTimeout(() => {
              const batch = held
              held = []
              callback(batch, observer)
            }, 800)
          }, options)
        }
      }
    })
    await page.setViewportSize({ width, height: 420 })
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page.waitForTimeout(400) // the first record is waiting now
    await page.evaluate(() => window.scrollBy({ top: 1500, behavior: "instant" }))
    await expect(page.locator("[data-menu-bar]")).toHaveAttribute("aria-hidden", "false")
  })
})
