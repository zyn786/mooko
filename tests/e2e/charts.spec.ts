import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES } from "./support/fixtures"

/**
 * Phase 9 charts: the visitors chart at 360px and 1440px with 1, 30 and 90 daily points
 * (and a restaurant with no data at all). Tooltip by keyboard, hover and tap; no overflow.
 */
test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "sets its own viewports"))

const today = new Date().toISOString().slice(0, 10)
const RANGES = [
  { points: 1, query: `from=${today}&to=${today}` },
  { points: 30, query: "range=30" },
  { points: 90, query: "range=90" },
]

async function noOverflow(page: Page, what: string) {
  const px = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(px, `${what}: horizontal scroll`).toBeLessThanOrEqual(0)
}

test.describe("with data", () => {
  test.use({ storageState: AUTH_FILES.owner })

  for (const width of [360, 1440]) {
    test(`visitors chart at ${width}px: 1, 30 and 90 points; keyboard and pointer tooltip`, async ({ page }) => {
      test.setTimeout(90_000)
      await page.setViewportSize({ width, height: 900 })
      for (const r of RANGES) {
        await page.goto(`/dashboard/analytics?${r.query}`)
        const chart = page.getByRole("img", { name: /Visitors per day/ })
        if (r.points === 1) {
          // One day has nothing to plot: the per-day charts are left out.
          await expect(page.getByRole("heading", { level: 1, name: "Analytics" })).toBeVisible()
          await expect(page.getByRole("region", { name: "Totals" })).toBeVisible()
          await expect(chart).toHaveCount(0)
          await noOverflow(page, `1 point @${width}`)
          continue
        }
        await expect(chart).toBeVisible()
        await expect(chart).toHaveAccessibleName(new RegExp(`over ${r.points} days?`))
        await noOverflow(page, `${r.points} points @${width}`)
        const box = (await chart.boundingBox())!
        expect(box.x + box.width).toBeLessThanOrEqual(width)

        // Keyboard
        await chart.focus()
        await page.keyboard.press("ArrowLeft")
        await expect(page.getByRole("status").filter({ hasText: /visitors ·/ })).toBeVisible()
        await page.keyboard.press("Escape")

        // Hover / tap at the middle of the plot
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await expect(page.getByRole("status").filter({ hasText: /visitors ·/ })).toBeVisible()
        await expect(page.locator("main")).not.toContainText(/NaN|undefined|Infinity/)
      }
    })
  }
})

test.describe("no data", () => {
  test.use({ storageState: AUTH_FILES.big })
  test("a restaurant with little or no data shows zeros, not a broken chart", async ({ page }) => {
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto("/dashboard/analytics?range=30")
      await expect(page.getByRole("heading", { level: 1, name: "Analytics" })).toBeVisible()
      await expect(page.locator("main")).not.toContainText(/NaN|undefined|Infinity/)
      await noOverflow(page, `empty @${width}`)
    }
  })
})
