import { expect, test, type Page } from "@playwright/test"
import { adminClient, ensureUser, fillStable, openUntilVisible, signIn } from "./support/fixtures"

test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
}

test("register: validation keeps typed values; terms required; bots get no email", async ({ page }) => {
  await page.goto("/register")
  await expect(page.getByRole("heading", { level: 1, name: "Register your restaurant" })).toBeVisible()
  await noHorizontalOverflow(page)

  await fillStable(page.getByLabel("Your name"), "Ayesha Khan")
  await fillStable(page.getByLabel("Work email"), "not-an-email")
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page.getByText("Enter a valid email address.")).toBeVisible()
  await expect(page.getByText("Please accept the terms to continue.")).toBeVisible()
  // A failed attempt never wipes what was typed.
  await expect(page.getByLabel("Your name")).toHaveValue("Ayesha Khan")

  // Honeypot filled → same "check your email" screen, nothing sent.
  await fillStable(page.getByLabel("Work email"), "bot@example.com")
  await page.getByRole("checkbox").check()
  await page.locator("input[name=mk_trap_7f3]").evaluate((el: HTMLInputElement) => (el.value = "spam"))
  await page.getByRole("button", { name: "Continue" }).click()
  await expect(page).toHaveURL(/\/auth\/verify/)

  // Legal pages exist (linked from the form).
  for (const path of ["/terms", "/privacy"]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    await noHorizontalOverflow(page)
  }
})

test("onboarding: a new owner sets up a café, sees the test scan land and downloads table cards", async ({ page, browser }, info) => {
  test.skip(info.project.name !== "desktop", "creates platform data; run once")
  test.setTimeout(150_000)
  const tag = Date.now().toString(36)
  const email = `e2e-signup-${tag}@test.mooko.app`
  const admin = adminClient()
  const userId = await ensureUser(email, "E2E Signup")
  try {
    await signIn(page, email, "/onboarding")
    const title = (name: string | RegExp) => expect(page.getByRole("heading", { level: 1, name })).toBeVisible({ timeout: 20_000 })
    const press = (name: string) => page.getByRole("button", { name, exact: true }).click()
    await title("Your café, one tap away.")
    await openUntilVisible(page.getByRole("button", { name: "Set up my café" }), page.getByLabel("Café name"))

    // Nothing to skip to before the café exists; a missing name is explained.
    await expect(page.getByRole("button", { name: "Skip" })).toHaveCount(0)
    await press("Continue")
    await expect(page.getByText("Add your café name.")).toBeVisible()
    await fillStable(page.getByLabel("Café name"), `E2E Signup Café ${tag}`)
    await press("Karachi")
    await press("Continue")

    await title("Add your menu.")
    await page.getByRole("button", { name: /^Type it/ }).click()
    await fillStable(page.getByLabel("Dish 1 name"), "Karak Chai")
    await press("Save menu")
    await expect(page.getByText("Add a price for Karak Chai.")).toBeVisible()
    await fillStable(page.getByLabel("Price of Karak Chai in PKR"), "250")
    await press("Save menu")

    await title("Share your Wi-Fi.")
    await fillStable(page.getByLabel("Network name"), "E2E Guest")
    await fillStable(page.getByLabel("Wi-Fi password"), "karakchai22")
    await press("9am – 12am")
    await press("Closed on Friday")
    await press("Continue")

    // The code is real: opening it as a guest is what moves this page on.
    await title("Now scan it.")
    const scanUrl = await page.getByRole("link", { name: "Open it on this phone" }).getAttribute("href", { timeout: 15_000 })
    const guest = await browser.newContext()
    const g = await guest.newPage()
    await g.goto(new URL(scanUrl!).pathname)
    await expect(g).toHaveURL(new RegExp(`/b/e2e-signup-cafe-${tag}$`))
    await expect(g.getByRole("heading", { level: 1, name: `E2E Signup Café ${tag}` })).toBeVisible()
    await guest.close()
    await title("You're live!")

    await press("Print table cards")
    await title("Put it on tables.")
    await fillStable(page.getByLabel("Tables", { exact: true }), "3")
    const [pdf] = await Promise.all([page.waitForEvent("download"), press("Download 3 cards")])
    expect(pdf.suggestedFilename()).toBe(`e2e-signup-cafe-${tag}-table-cards.pdf`)
    await expect(page.getByText("3 cards saved. Print them on A6.")).toBeVisible()
    await press("Go to dashboard")
    await expect(page).toHaveURL(/\/dashboard$/)
    await title(`Salam, E2E Signup Café ${tag}.`)
    await expect(page.getByRole("link", { name: "Add your menu" })).toBeVisible()
    await noHorizontalOverflow(page)

    // D26: registration publishes immediately and starts a 30-day trial.
    const { data } = await admin.from("restaurants").select("id, status, is_published, city, opening_hours").eq("slug", `e2e-signup-cafe-${tag}`).single()
    const restaurantId = data!.id
    expect(data).toMatchObject({ status: "active", is_published: true, city: "Karachi" })
    expect(data!.opening_hours).toMatchObject({ mon: [["09:00", "00:00"]], fri: [] })
    const { data: codes } = await admin.from("access_points").select("label").eq("restaurant_id", restaurantId)
    expect(codes!.map((c) => c.label).sort()).toEqual(["Table 1", "Table 2", "Table 3"])
    const { data: sub } = await admin
      .from("restaurant_subscriptions")
      .select("status, trial_ends_at")
      .eq("restaurant_id", restaurantId)
      .single()
    expect(sub!.status).toBe("trialing")

    // Once guests use it, the café's own card comes first and the rest of the setup moves below it.
    await admin.from("access_points").update({ scan_count: 20 }).eq("restaurant_id", restaurantId).eq("label", "Table 1")
    await page.reload()
    await expect(page.getByRole("heading", { level: 1, name: "Home" })).toBeVisible()
    await expect(page.getByRole("heading", { level: 2, name: new RegExp(`^E2E Signup Café ${tag}`) })).toBeVisible()
    await expect(page.getByRole("link", { name: "Edit profile", exact: true })).toHaveAttribute("href", "/dashboard/profile")
    await expect(page.getByRole("heading", { level: 2, name: /quick things? left/ })).toBeVisible()

    const days = (new Date(sub!.trial_ends_at!).getTime() - Date.now()) / 86_400_000
    expect(days).toBeGreaterThan(29)
    expect(days).toBeLessThanOrEqual(30)
  } finally {
    await admin.from("restaurants").delete().eq("slug", `e2e-signup-cafe-${tag}`)
    await admin.auth.admin.deleteUser(userId)
  }
})
