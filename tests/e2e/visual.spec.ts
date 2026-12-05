import { expect, test } from "@playwright/test"
import { AUTH_FILES, E2E } from "./support/fixtures"

/**
 * Screenshot regression for the key pages at five widths. Opt-in (E2E_VISUAL=1), because
 * baselines are per OS/font stack. First run / after an intended design change:
 *   E2E_VISUAL=1 pnpm test:e2e --project=visual --update-snapshots
 * Numbers and dates that change between runs are masked.
 */
test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

const WIDTHS = [360, 390, 768, 1366, 1920]
const PAGES = [
  { name: "guest", path: `/b/${E2E.restaurantSlug}`, auth: false },
  { name: "pricing", path: "/pricing", auth: false },
  { name: "dashboard-home", path: "/dashboard", auth: true },
  { name: "menu-editor", path: "/dashboard/menu", auth: true },
]

for (const p of PAGES) {
  test.describe(p.name, () => {
    if (p.auth) test.use({ storageState: AUTH_FILES.owner })
    for (const width of WIDTHS) {
      test(`${p.name} @${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto(p.path)
        await page.waitForLoadState("networkidle")
        await page.evaluate(() => document.fonts.ready)
        await expect(page).toHaveScreenshot(`${p.name}-${width}.png`, {
          fullPage: true,
          animations: "disabled",
          maxDiffPixelRatio: 0.01,
          mask: [page.locator("time"), page.locator(".tabular-nums"), page.locator("[aria-live]")],
        })
      })
    }
  })
}
