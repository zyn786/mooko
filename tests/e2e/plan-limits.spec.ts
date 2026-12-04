import { expect, test } from "@playwright/test"
import { adminClient, AUTH_FILES, E2E } from "./support/fixtures"

/**
 * Plan limits are enforced server-side (DB trigger) and surfaced to the owner:
 * near the limit → prompt; at the limit → creating fails with a friendly message,
 * existing codes keep working. Mutates e2e-other-cafe's limits, so desktop only, serial.
 */
test.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key for fixtures")
test.describe.configure({ mode: "serial" })
test.use({ storageState: AUTH_FILES.outsider }) // owner of e2e-other-cafe

// Same alphabet as the app (no 0/1/i/l/o): ^[a-hj-km-np-z2-9]{10}$
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"
const randomCode = () => Array.from({ length: 10 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("")

const BIG = { branches: 1000, menu_items: 10000, team_members: 1000, access_points: 10000 }

async function restaurantAndSub() {
  const admin = adminClient()
  const { data: r } = await admin.from("restaurants").select("id").eq("slug", E2E.otherRestaurantSlug).single()
  const { data: sub } = await admin
    .from("restaurant_subscriptions")
    .select("id")
    .eq("restaurant_id", r!.id)
    .neq("status", "cancelled")
    .order("created_at", { ascending: false })
    .limit(1)
    .single()
  return { admin, restaurantId: r!.id as string, subId: sub!.id as string }
}

test.afterAll(async () => {
  const { admin, restaurantId, subId } = await restaurantAndSub()
  await admin.from("access_points").delete().eq("restaurant_id", restaurantId).like("label", "Limit %")
  await admin.from("restaurant_subscriptions").update({ custom_limits: BIG }).eq("id", subId)
})

test("blocks new codes at the plan limit, keeps existing ones", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "mutates shared fixture limits")
  const { admin, restaurantId, subId } = await restaurantAndSub()
  await admin.from("access_points").delete().eq("restaurant_id", restaurantId).like("label", "Limit %")
  const { count } = await admin
    .from("access_points")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
  const existing = count ?? 0
  // Room for exactly 5 more → after 4 we're at 80%+ ("near"), after 5 we're full.
  const limit = existing + 5
  await admin
    .from("restaurant_subscriptions")
    .update({ custom_limits: { ...BIG, access_points: limit } })
    .eq("id", subId)
  for (let i = 1; i <= 4; i++) {
    const { error } = await admin.from("access_points").insert({
      restaurant_id: restaurantId,
      code: randomCode(),
      label: `Limit ${i}`,
      kind: "qr",
    })
    expect(error).toBeNull()
  }

  await page.goto("/dashboard/qr")
  const notice = page.getByRole("region", { name: "Plan limit" })
  await expect(notice).toContainText(/1 QR \/ NFC code left/)
  await expect(notice.getByRole("link", { name: "Upgrade plan" })).toHaveAttribute("href", "/dashboard/settings/billing")

  // Last free slot through the real UI.
  await page
    .getByRole("button", { name: /New QR \/ NFC|Create QR code|Add another code/ })
    .first()
    .click()
  await page.getByRole("dialog").getByLabel("Name").fill("Limit 5")
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click()
  await expect(page.getByRole("heading", { name: "Limit 5" })).toBeVisible({ timeout: 15_000 })
  await expect(notice).toContainText(/used all/)

  // One more is refused by the server with a friendly message; nothing is created.
  await page
    .getByRole("button", { name: /New QR \/ NFC|Add another code/ })
    .first()
    .click()
  await page.getByRole("dialog").getByLabel("Name").fill("Limit 6")
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click()
  await expect(page.getByText(/Your plan includes .* QR \/ NFC codes/).first()).toBeVisible({ timeout: 15_000 })
  const { count: after } = await admin
    .from("access_points")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
  expect(after).toBe(limit)

  // Downgrade below usage: nothing is hidden or switched off.
  await admin
    .from("restaurant_subscriptions")
    .update({ custom_limits: { ...BIG, access_points: 1 } })
    .eq("id", subId)
  await page.reload()
  await expect(page.getByRole("list", { name: "Your codes" }).getByRole("article")).toHaveCount(limit)
  const { count: active } = await admin
    .from("access_points")
    .select("id", { count: "exact", head: true })
    .eq("restaurant_id", restaurantId)
    .eq("is_active", true)
  expect(active).toBeGreaterThanOrEqual(5)
})
