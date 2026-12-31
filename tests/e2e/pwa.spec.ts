import { expect, test, type Page } from "@playwright/test"
import { AUTH_FILES, E2E, openUntilVisible } from "./support/fixtures"

async function waitForServiceWorker(page: Page) {
  await page.goto("/")
  const active = await page.evaluate(async () => Boolean((await navigator.serviceWorker.ready).active))
  expect(active).toBe(true)
  // clients.claim() hands this page to the worker without a reload.
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15_000 }).toBe(true)
  // First install must not reload the page under the visitor.
  expect(await page.evaluate(() => performance.getEntriesByType("navigation").length)).toBe(1)
}

function pngSize(buf: Buffer) {
  expect([...buf.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47])
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) }
}

test("manifest is installable and every icon has the declared size", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest")
  expect(res.status()).toBe(200)
  const m = await res.json()
  expect(m).toMatchObject({
    name: "Mooko",
    short_name: "Mooko",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    theme_color: "#111111",
    background_color: "#FFFFFF",
  })
  const purposes = new Set(m.icons.map((i: { purpose: string }) => i.purpose))
  expect(purposes).toEqual(new Set(["any", "maskable"]))
  for (const icon of [...m.icons, { src: "/icons/apple-touch-icon.png", sizes: "180x180" }]) {
    const img = await request.get(icon.src)
    expect(img.status(), icon.src).toBe(200)
    const { width, height } = pngSize(await img.body())
    expect(`${width}x${height}`, icon.src).toBe(icon.sizes)
  }
})

test("pages link the manifest and the Apple touch icon", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest")
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", /apple-touch-icon\.png/)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#111111")
})

test("service worker is served uncached and activates", async ({ page, request }) => {
  const sw = await request.get("/sw.js")
  expect(sw.headers()["cache-control"]).toContain("no-cache")
  await waitForServiceWorker(page)
})

test("photos still load once the service worker controls the page", async ({ page }) => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging fixtures with menu photos")
  // Regression: the worker fetches Cloudinary photos itself, and CSP connect-src blocked them.
  await waitForServiceWorker(page)
  await page.goto(`/b/${E2E.restaurantSlug}/menu`)
  const photos = page.locator('img[src^="https://res.cloudinary.com"]')
  test.skip((await photos.count()) === 0, "fixture menu has no photos")
  await photos.first().scrollIntoViewIfNeeded()
  await expect.poll(() => photos.first().evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)
})

test("offline: pages fall back to the offline screen", async ({ page, context }) => {
  await waitForServiceWorker(page)
  await context.setOffline(true)
  await page.goto("/contact").catch(() => undefined)
  await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible()
  await context.setOffline(false)
})

test("install page explains iPhone and Android installation", async ({ page }) => {
  await page.goto("/install")
  await expect(page.getByRole("heading", { level: 1, name: "Mooko on your home screen." })).toBeVisible()
  for (const [tab, step] of [
    ["iPhone", /Add to Home Screen/],
    ["Android", /Install app/],
  ] as const) {
    await openUntilVisible(page.getByRole("tab", { name: tab }), page.getByRole("tabpanel").getByText(step))
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})

test.describe("cache isolation", () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
  test.use({ storageState: AUTH_FILES.owner })

  test("private pages and API responses are never stored by the service worker", async ({ page, context }) => {
    await waitForServiceWorker(page)
    for (const path of [
      "/dashboard",
      "/dashboard/menu",
      "/dashboard/feedback",
      "/dashboard/settings",
      `/b/${E2E.restaurantSlug}`,
    ]) {
      await page.goto(path)
      await page.waitForLoadState("networkidle")
    }
    const cached = await page.evaluate(async () => {
      const out: { cache: string; url: string; type: string | null }[] = []
      for (const name of await caches.keys()) {
        const cache = await caches.open(name)
        for (const req of await cache.keys()) {
          const res = await cache.match(req)
          out.push({ cache: name, url: new URL(req.url).pathname, type: res?.headers.get("content-type") ?? null })
        }
      }
      return out
    })
    expect(cached.length).toBeGreaterThan(0)
    for (const entry of cached) {
      expect(entry.url, JSON.stringify(entry)).not.toMatch(/^\/(dashboard|super-admin|api|auth|login)/)
      // HTML allowed in cache: the offline page and public guest pages (no personal data).
      if (entry.type?.includes("text/html")) expect(entry.url).toMatch(/^\/(offline|b\/[a-z0-9-]+(\/menu)?)$/)
    }

    // Offline, a private page must show the offline screen — never stale private content.
    await context.setOffline(true)
    await page.goto("/dashboard/feedback").catch(() => undefined)
    await expect(page.getByRole("heading", { name: "You're offline" })).toBeVisible()
    await expect(page.getByRole("heading", { name: "Feedback", level: 1 })).toHaveCount(0)
    await context.setOffline(false)
  })
})

test.describe("guest pages offline", () => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

  test("a guest page and menu seen once still open without a network", async ({ page, context }) => {
    await waitForServiceWorker(page)
    for (const path of [`/b/${E2E.restaurantSlug}`, `/b/${E2E.restaurantSlug}/menu`]) {
      await page.goto(path)
      await page.waitForLoadState("networkidle")
    }
    await context.setOffline(true)
    await page.goto(`/b/${E2E.restaurantSlug}/menu`).catch(() => undefined)
    await expect(page.getByRole("heading", { name: "You're offline" })).toHaveCount(0)
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible()
    await context.setOffline(false)
  })
})
