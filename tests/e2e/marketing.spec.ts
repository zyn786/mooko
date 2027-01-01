import { expect, test, type Page } from "@playwright/test"
import { adminClient, AUTH_FILES, fillStable } from "./support/fixtures"

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
}

test("one-page site: all sections on the home page, one h1, no horizontal overflow", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
  for (const id of ["founder", "how-it-works", "features", "pricing", "faq"]) {
    await expect(page.locator(`section#${id}`), id).toHaveCount(1)
  }
  await noHorizontalOverflow(page)
  for (const path of ["/privacy", "/terms"]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 }), path).toHaveCount(1)
    await noHorizontalOverflow(page)
  }
})

test("old page URLs redirect to their section", async ({ page }) => {
  // /pricing is a real page since step 3; the rest are sections or panels of the home page.
  for (const [path, id] of [
    ["features", "features"],
    ["how-it-works", "how-it-works"],
    ["about", "founder"],
    ["contact", "contact"],
  ] as const) {
    const res = await page.request.get(`/${path}`, { maxRedirects: 0 })
    expect(res.status(), path).toBe(308)
    expect(res.headers().location, path).toMatch(new RegExp(`/#${id}$`))
  }
  // One followed in the browser (more would be same-page hash jumps, which Firefox doesn't
  // report as navigations).
  await page.goto("/about")
  await expect(page).toHaveURL(/\/#founder$/)
})

test("navigation reaches every page (menu sheet on phones)", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("link", { name: "Register your restaurant" }).first()).toHaveAttribute("href", "/register")
  const open = page.getByRole("button", { name: "Open menu" })
  const isPhone = await open.isVisible()
  if (isPhone) await open.click()
  const nav = page.getByRole("navigation", { name: isPhone ? "Mobile" : "Main" })
  await nav.getByRole("link", { name: "Pricing" }).click()
  await expect(page).toHaveURL(/\/#pricing$/)
  await expect(page.locator("section#pricing")).toBeInViewport()
  await page.goto("/pricing")
  await expect(page.getByRole("heading", { level: 1, name: "Simple plans. No surprises." })).toBeVisible()
  await expect(page.getByRole("heading", { level: 2, name: "How billing works" })).toBeVisible()
})

test("pricing shows the active plans from the database", async ({ page }) => {
  test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")
  const { data } = await adminClient().from("plans").select("name").eq("is_active", true)
  await page.goto("/#pricing")
  const pricing = page.locator("section#pricing")
  for (const p of data ?? []) {
    await expect(pricing.getByRole("heading", { level: 3, name: p.name, exact: true })).toBeVisible()
  }
  await expect(pricing.getByText(/PKR\s?[\d,]+/).first()).toBeVisible()
})

test("contact: WhatsApp link and form validation", async ({ page }) => {
  await page.goto("/#contact")
  // The contact panel opens by itself.
  await expect(page.getByRole("dialog").getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/923249294234/,
  )
  await page.getByRole("button", { name: "Send message" }).click()
  await expect(page.getByText("Enter your name.")).toBeVisible()
  await fillStable(page.getByLabel("Your name"), "Bilal")
  await fillStable(page.getByLabel("How can we help?"), "short")
  await page.getByRole("button", { name: "Send message" }).click()
  await expect(page.getByText(/at least 10 characters/)).toBeVisible()
  await expect(page.getByLabel("Your name")).toHaveValue("Bilal")
})

test("contact message reaches the Super Admin inbox", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop" || !process.env.SUPABASE_SERVICE_ROLE_KEY, "writes platform data; run once")
  const tag = `E2E contact ${Date.now().toString(36)}`
  try {
    await page.goto("/#contact")
    await fillStable(page.getByLabel("Your name"), "E2E Visitor")
    await fillStable(page.getByLabel("Email"), "visitor@example.com")
    await fillStable(page.getByLabel("How can we help?"), `${tag}: do you support NFC stands?`)
    await page.getByRole("button", { name: "Send message" }).click()
    await expect(page.getByText("Thanks, we got your message.")).toBeVisible({ timeout: 15_000 })

    const admin = await browser.newContext({ storageState: AUTH_FILES.admin })
    const a = await admin.newPage()
    await a.goto("/super-admin/inbox")
    const card = a.getByRole("listitem").filter({ hasText: tag })
    await expect(card).toBeVisible()
    await card.getByRole("button", { name: "Mark handled" }).click()
    await expect(a.getByText("Marked as handled.")).toBeVisible({ timeout: 15_000 })
    await expect(a.getByRole("listitem").filter({ hasText: tag })).toHaveCount(0)
    await admin.close()
  } finally {
    await adminClient().from("contact_requests").delete().like("message", `${tag}%`)
  }
})

test("a reload keeps its place and nothing moves sideways", async ({ page }) => {
  await page.goto("/privacy")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  // No scrollbar takes width, so the page is as wide while loading as after.
  expect(await page.evaluate(() => document.documentElement.clientWidth === window.innerWidth)).toBe(true)
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }))
  await page.reload()
  await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(600)
})
