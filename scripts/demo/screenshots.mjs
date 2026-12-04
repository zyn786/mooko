// Real product screenshots of "Mooko Demo Café" for the marketing pages.
// Run after scripts/demo/seed-demo.mjs, against a local production build on staging data:
//
//   pnpm build && pnpm start --port 3100
//   node --env-file=.env.local scripts/demo/screenshots.mjs [baseUrl]
//
// Writes public/screenshots/*.png. Re-run whenever the guest page or dashboard changes.
import { mkdirSync } from "node:fs"
import { createClient } from "@supabase/supabase-js"
import { chromium } from "@playwright/test"

const BASE = process.argv[2] ?? "http://localhost:3100"
const OUT = "public/screenshots"
const OWNER = "demo-owner@test.mooko.app"
const SLUG = "demo-cafe"
mkdirSync(OUT, { recursive: true })

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
})

async function signIn(page) {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: OWNER })
  if (error) throw error
  const hash = encodeURIComponent(data.properties.hashed_token)
  await page.goto(`${BASE}/auth/callback?token_hash=${hash}&type=magiclink&next=%2Fdashboard`)
  await page.waitForURL(/\/dashboard/)
}

/** Screenshots must look settled: fonts loaded, no skeletons, no hover state. */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready)
  await page.waitForLoadState("networkidle")
  await page.mouse.move(0, 0)
  await page.waitForTimeout(400)
}

const browser = await chromium.launch()
try {
  // Guest pages on a phone (2x, like a real device).
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  })
  const g = await phone.newPage()
  await g.goto(`${BASE}/b/${SLUG}`)
  await settle(g)
  await g.screenshot({ path: `${OUT}/guest-page.png` })
  await g.goto(`${BASE}/b/${SLUG}/menu`)
  await settle(g)
  await g.screenshot({ path: `${OUT}/guest-menu.png` })
  await g.goto(`${BASE}/feedback/${SLUG}`)
  await settle(g)
  await g.screenshot({ path: `${OUT}/guest-feedback.png` })

  // Owner dashboard: Wi-Fi set through the real form first, then the screens.
  const desk = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 })
  const o = await desk.newPage()
  await signIn(o)
  await o.goto(`${BASE}/dashboard/profile?tab=wifi`)
  const ssid = o.getByLabel("Network name (SSID)")
  if ((await ssid.inputValue()) !== "DemoCafe-Guest") {
    await ssid.fill("DemoCafe-Guest")
    await o.getByLabel("Password", { exact: true }).fill("chai-and-paratha")
    await o.getByRole("button", { name: /Save/ }).first().click()
    await o.getByText(/saved/i).first().waitFor({ timeout: 15_000 })
  }
  await o.goto(`${BASE}/dashboard`)
  await settle(o)
  await o.screenshot({ path: `${OUT}/dashboard-home.png` })
  await o.goto(`${BASE}/dashboard/menu`)
  await settle(o)
  await o.screenshot({ path: `${OUT}/dashboard-menu.png` })
  await o.goto(`${BASE}/dashboard/analytics`)
  await settle(o)
  await o.screenshot({ path: `${OUT}/dashboard-analytics.png` })

  // The same dashboard on the owner's phone.
  const ownerPhone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    storageState: await desk.storageState(),
  })
  const m = await ownerPhone.newPage()
  await m.goto(`${BASE}/dashboard/menu`)
  await settle(m)
  await m.screenshot({ path: `${OUT}/dashboard-menu-phone.png` })

  console.log(`Screenshots written to ${OUT}/`)
} finally {
  await browser.close()
}
