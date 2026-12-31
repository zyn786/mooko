import { expect, test, type Locator, type Page } from "@playwright/test"
import { AUTH_FILES, E2E, openUntilVisible } from "./support/fixtures"

/**
 * Phase 9: responsive layout, touch targets, keyboard, zoom and stress content.
 * Width sweeps set their own viewport, so they run once per browser engine (desktop projects).
 */
const WIDTHS = [320, 360, 390, 768, 1024, 1366, 1920]
// Browser zoom 125/150/200% on a 1280px screen = a 1024/853/640 CSS-px wide viewport.
const ZOOM_WIDTHS = [1024, 853, 640]
const ALL_WIDTHS = [...new Set([...WIDTHS, ...ZOOM_WIDTHS])].sort((a, b) => a - b)

const PUBLIC_PAGES = [
  "/",
  "/pricing",
  `/b/${E2E.restaurantSlug}`,
  `/b/${E2E.restaurantSlug}/menu`,
  `/feedback/${E2E.restaurantSlug}`,
  "/login",
  "/register",
  "/install",
  "/privacy",
]
const OWNER_PAGES = [
  "/dashboard",
  "/dashboard/menu",
  "/dashboard/qr",
  "/dashboard/feedback",
  "/dashboard/analytics",
  "/dashboard/profile",
  "/dashboard/profile?tab=locations",
  "/dashboard/staff",
  "/dashboard/settings",
  "/dashboard/settings/billing",
  "/dashboard/settings/account",
]

const desktopOnly = (name: string) => !name.startsWith("desktop")

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
}

async function sweep(page: Page, paths: string[], widths: number[]) {
  const failures: string[] = []
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 })
    for (const path of paths) {
      await page.goto(path)
      await page.waitForLoadState("load")
      await page.waitForTimeout(300)
      const px = await overflow(page)
      if (px > 0) failures.push(`${path} @${width}px: ${px}px horizontal scroll`)
    }
  }
  expect(failures, failures.join("\n")).toEqual([])
}

test.describe("no horizontal scroll", () => {
  test.beforeEach(({}, info) => test.skip(desktopOnly(info.project.name), "sets its own viewports"))

  // One test per width so they run in parallel and a failure names the width.
  for (const width of ALL_WIDTHS) {
    test(`public pages at ${width}px`, async ({ page }) => {
      test.setTimeout(120_000)
      await sweep(page, PUBLIC_PAGES, [width])
    })
  }

  test.describe("owner", () => {
    test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
    test.use({ storageState: AUTH_FILES.owner })
    for (const width of ALL_WIDTHS) {
      test(`dashboard pages at ${width}px`, async ({ page }) => {
        test.setTimeout(120_000)
        await sweep(page, OWNER_PAGES, [width])
      })
    }
  })
})

test.describe("navigation switches at 1024px", () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
  test.use({ storageState: AUTH_FILES.owner })
  test.beforeEach(({}, info) => test.skip(desktopOnly(info.project.name), "sets its own viewports"))

  test("tab bar below 1024px, sidebar from 1024px", async ({ page }) => {
    const tabBar = page.getByRole("navigation", { name: "Quick navigation" })
    const sidebar = page.getByRole("navigation", { name: "Dashboard" })
    for (const [width, mobile] of [
      [390, true],
      [768, true],
      [1023, true],
      [1024, false],
      [1366, false],
    ] as const) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/dashboard")
      await expect(tabBar, `tab bar @${width}`).toBeVisible({ visible: mobile })
      await expect(sidebar, `sidebar @${width}`).toBeVisible({ visible: !mobile })
    }
  })

  test("nothing is hidden behind the sticky tab bar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 })
    for (const path of ["/dashboard", "/dashboard/menu", "/dashboard/settings"]) {
      await page.goto(path)
      await page.waitForLoadState("load")
      // Content can still stream in after load: scroll and measure until it holds.
      await expect(async () => {
        // "instant": the page uses smooth scrolling, which Firefox animates.
        await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
        await page.waitForTimeout(200)
        const covered = await page.evaluate(() => {
          const bar = document.querySelector('nav[aria-label="Quick navigation"]')!.getBoundingClientRect()
          const main = document.querySelector("main")!
          const targets = [...main.querySelectorAll<HTMLElement>("a, button, input, textarea, select, p, h1, h2, h3, li")].filter(
            (el) => el.offsetParent !== null && el.getBoundingClientRect().height > 0,
          )
          const last = targets.at(-1)
          return last ? Math.max(0, last.getBoundingClientRect().bottom - bar.top) : 0
        })
        expect(covered, `${path}: last element overlaps the tab bar by ${covered}px`).toBe(0)
      }).toPass({ timeout: 10_000 })
    }
  })
})

/** Interactive elements smaller than 44×44 px, or closer than 8 px to a neighbour. */
async function touchTargetProblems(page: Page) {
  return page.evaluate(() => {
    const sel = "a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=switch], [role=tab]"
    const els = [...document.querySelectorAll<HTMLElement>(sel)].filter((el) => {
      const r = el.getBoundingClientRect()
      const s = getComputedStyle(el)
      if (!r.width || !r.height || s.visibility === "hidden" || el.closest("[aria-hidden=true], .sr-only, [inert]")) return false
      // Clipped away (e.g. inside a collapsed accordion): an ancestor with overflow clipping
      // that doesn't actually show the element.
      for (let a = el.parentElement; a; a = a.parentElement) {
        const as = getComputedStyle(a)
        if (as.overflow === "visible" && as.overflowY === "visible") continue
        const ar = a.getBoundingClientRect()
        if (ar.height < 1 || r.top >= ar.bottom || r.bottom <= ar.top) return false
      }
      // Inline links inside running text are exempt (WCAG 2.5.8 "inline" exception).
      if (el.tagName === "A" && s.display === "inline" && el.parentElement?.closest("p, li")) return false
      return true
    })
    const describe = (el: HTMLElement) =>
      `${el.tagName.toLowerCase()} "${(el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 30)}"`
    /** A link or button stretched over its card (`after:absolute after:inset-0`): the card is the target. */
    const cardOf = (el: HTMLElement) => {
      const a = getComputedStyle(el, "::after")
      const stretched = a.content !== "none" && a.position === "absolute" && [a.top, a.right, a.bottom, a.left].every((v) => v === "0px")
      return stretched && getComputedStyle(el).position === "static" ? el.offsetParent : null
    }
    const problems: string[] = []
    const rects = els.map((el) => [el, (cardOf(el) ?? el).getBoundingClientRect()] as const)
    for (const [el, r] of rects) {
      // `hit-target` draws an invisible 44×44 tap area around a smaller control.
      if (el.classList.contains("hit-target")) continue
      if (Math.round(r.height) < 44 || Math.round(r.width) < 44)
        problems.push(`${describe(el)} ${Math.round(r.width)}×${Math.round(r.height)}`)
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const [a, ra] = rects[i]!
        const [b, rb] = rects[j]!
        // A button on top of a stretched card (its heart) is inside that target on purpose.
        if ((cardOf(a) ?? a).contains(b) || (cardOf(b) ?? b).contains(a)) continue
        const gapX = Math.max(rb.left - ra.right, ra.left - rb.right)
        const gapY = Math.max(rb.top - ra.bottom, ra.top - rb.bottom)
        const gap = Math.max(gapX, gapY)
        // Full-size targets (both ≥44×44) may touch, as rows in an inset grouped list do
        // (WCAG 2.5.8 asks spacing only for undersized targets); they must never overlap.
        const fullSize = (r: DOMRect) => Math.round(r.width) >= 44 && Math.round(r.height) >= 44
        if (fullSize(ra) && fullSize(rb) ? gap < -0.5 : gap < 8 - 0.5) problems.push(`${describe(a)} ↔ ${describe(b)}: ${Math.round(gap)}px apart`)
      }
    }
    return problems
  })
}

test.describe("touch targets on phones", () => {
  test.beforeEach(({}, info) => test.skip(info.project.name !== "mobile", "phone layout, once"))

  for (const path of [`/b/${E2E.restaurantSlug}`, `/b/${E2E.restaurantSlug}/menu`, `/feedback/${E2E.restaurantSlug}`]) {
    test(`guest ${path} targets are ≥44px and ≥8px apart`, async ({ page }) => {
      await page.goto(path)
      await page.waitForLoadState("load")
      const problems = await touchTargetProblems(page)
      expect(problems, problems.join("\n")).toEqual([])
    })
  }
})

/** Focus a control and press Enter until `target` shows (a press before hydration does nothing). */
async function openByKeyboard(page: Page, trigger: Locator, target: Locator) {
  await expect(async () => {
    if (!(await target.isVisible())) await trigger.press("Enter")
    await expect(target).toBeVisible({ timeout: 1_000 })
  }).toPass({ timeout: 15_000 })
}

test.describe("keyboard", () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

  test("guest page: every control is reachable by Tab and shows focus", async ({ page }, info) => {
    test.skip(info.project.name === "mobile-safari", "iOS Safari has no Tab navigation")
    await page.goto(`/b/${E2E.restaurantSlug}`)
    await page.waitForLoadState("load")
    const expected = await page.locator("main a[href]:visible, main button:visible").count()
    const seen = new Set<string>()
    for (let i = 0; i < expected + 15; i++) {
      await page.keyboard.press(info.project.name.includes("webkit") ? "Alt+Tab" : "Tab")
      await page.waitForTimeout(50)
      const focus = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null
        if (!el || el === document.body) return null
        const s = getComputedStyle(el)
        // Stretched links draw their ring on ::after, around the whole card.
        const after = getComputedStyle(el, "::after")
        const ring = [s, ...(after.content === "none" ? [] : [after])].some((x) => x.outlineStyle !== "none" && parseFloat(x.outlineWidth) > 0)
        const shadow = s.boxShadow !== "none"
        return {
          key: `${el.outerHTML.slice(0, 120)} [outline: ${s.outlineStyle} ${s.outlineWidth}; shadow: ${s.boxShadow}]`,
          visible: ring || shadow,
          inMain: !!el.closest("main"),
        }
      })
      if (!focus) continue
      if (focus.inMain) {
        expect(focus.visible, `no visible focus on ${focus.key}`).toBe(true)
        seen.add(focus.key)
      }
    }
    // WebKit (Safari) keeps some controls out of the Tab order even with Option+Tab.
    expect(seen.size).toBeGreaterThanOrEqual(Math.min(expected, info.project.name.includes("webkit") ? 3 : 4))
  })

  test("Esc closes the feedback sheet and focus returns to its button", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}`)
    const trigger = page.getByRole("navigation", { name: "Quick actions" }).getByRole("button", { name: "Feedback" })
    const sheet = page.getByRole("dialog", { name: "Feedback" })
    await openByKeyboard(page, trigger, sheet)
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test("Esc closes the menu item sheet", async ({ page }) => {
    await page.goto(`/b/${E2E.restaurantSlug}/menu`)
    const sheet = page.getByRole("dialog")
    await openUntilVisible(page.getByRole("button", { name: /Fixture Kashmiri Chai/ }).first(), sheet)
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
  })

  test.describe("owner", () => {
    test.use({ storageState: AUTH_FILES.owner })
    test("Esc closes dashboard dialogs and focus returns to the trigger", async ({ page }) => {
      await page.goto("/dashboard/menu")
      const trigger = page.getByRole("button", { name: "Add category" }).first()
      const dialog = page.getByRole("dialog")
      await openByKeyboard(page, trigger, dialog)
      await page.keyboard.press("Escape")
      await expect(dialog).toBeHidden()
      await expect(trigger).toBeFocused()
    })

    test("cancelling a confirm box opened from a menu returns focus to the menu button", async ({ page }) => {
      await page.goto("/dashboard/menu")
      const trigger = page.getByRole("button", { name: "More actions for E2E Fixture" })
      await openByKeyboard(page, trigger, page.getByRole("menu"))
      await page.getByRole("menuitem", { name: "Delete category" }).press("Enter")
      const box = page.getByRole("alertdialog")
      await expect(box).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(box).toBeHidden()
      await expect(trigger).toBeFocused()
    })
  })
})

test.describe("stress content: Urdu, long names, 150 items with photos", () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

  test("guest page and menu stay readable at 320px and 1366px", async ({ page }) => {
    test.setTimeout(120_000)
    for (const width of [320, 1366]) {
      await page.setViewportSize({ width, height: 800 })
      await page.goto(`/b/${E2E.bigRestaurantSlug}`)
      await expect(page.getByRole("heading", { level: 1 })).toContainText("کیفے لاہور")
      expect(await overflow(page), `guest @${width}`).toBeLessThanOrEqual(0)

      await page.goto(`/b/${E2E.bigRestaurantSlug}/menu`)
      // 150 items in the category lists (featured items also appear in the Featured strip).
      await expect(page.locator('main section[id^="menu-"] li h3 button')).toHaveCount(150)
      await expect(page.getByText("Extraordinarily long item name", { exact: false }).first()).toBeVisible()
      expect(await overflow(page), `menu @${width}`).toBeLessThanOrEqual(0)
      // Below-the-fold photos are lazy; the first rows load eagerly.
      const lazy = await page.locator("main li img[loading=lazy]").count()
      expect(lazy).toBeGreaterThan(90)
    }
    // Urdu search works (Arabic script, no case folding issues).
    await page.getByRole("searchbox", { name: "Search the menu" }).fill("کشمیری")
    await expect(page.locator('main section[id^="menu-"] li:not([hidden])')).toHaveCount(30)
  })

  test.describe("owner of the big restaurant", () => {
    test.use({ storageState: AUTH_FILES.big })
    test("dashboard copes with 150 items, 3 branches and 10 team members", async ({ page }) => {
      test.setTimeout(120_000)
      for (const width of [360, 1366]) {
        await page.setViewportSize({ width, height: 900 })
        for (const path of ["/dashboard", "/dashboard/menu", "/dashboard/profile?tab=locations", "/dashboard/staff"]) {
          await page.goto(path)
          await page.waitForLoadState("load")
          expect(await overflow(page), `${path} @${width}`).toBeLessThanOrEqual(0)
        }
      }
      await page.goto("/dashboard/profile?tab=locations")
      await expect(page.getByText("ماڈل ٹاؤن")).toBeVisible()
      await page.goto("/dashboard/staff")
      await expect(page.getByText("e2e-big-team-9@test.mooko.app")).toBeVisible()
    })
  })
})
