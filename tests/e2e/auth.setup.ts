import { expect, test as setup } from "@playwright/test"
import { ADMIN_EMAIL, AUTH_FILES, E2E, signIn } from "./support/fixtures"
import { totp } from "./support/totp"

/**
 * Signs each fixture role in ONCE (one-time tokens are invalidated by newer ones,
 * so parallel per-test sign-ins race) and saves the session for the other projects.
 */

const roles = [
  ["owner", E2E.ownerEmail],
  ["manager", E2E.managerEmail],
  ["staff", E2E.staffEmail],
  ["outsider", E2E.outsiderEmail],
  ["big", E2E.bigOwnerEmail],
] as const

for (const [role, email] of roles) {
  setup(`sign in as ${role}`, async ({ page }) => {
    setup.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")
    await signIn(page, email)
    // Staff have no overview: /dashboard sends them to the availability board.
    await expect(page).toHaveURL(role === "staff" ? /\/dashboard\/menu$/ : /\/dashboard$/, { timeout: 20_000 })
    await page.context().storageState({ path: AUTH_FILES[role] })
  })
}

/**
 * Super Admin: real MFA through the UI. Global setup removed old factors, so the
 * gate shows a fresh enrolment; we read the displayed secret, compute the TOTP code
 * like an authenticator app would, and save the resulting AAL2 session.
 */
setup("sign in as super admin with MFA", async ({ page }) => {
  setup.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")
  await signIn(page, ADMIN_EMAIL, "/super-admin")
  await expect(page.getByRole("heading", { name: "Two-factor verification" })).toBeVisible({ timeout: 20_000 })
  const keyText = await page
    .getByText(/Enter this key:/)
    .locator("span.font-mono")
    .textContent({ timeout: 20_000 })
  const secret = keyText!.trim()

  // Avoid submitting in the last seconds of a 30 s window.
  const remaining = 30 - (Math.floor(Date.now() / 1000) % 30)
  if (remaining < 5) await page.waitForTimeout(remaining * 1000 + 500)
  await page.getByLabel("Authenticator code").fill(totp(secret))
  await page.getByRole("button", { name: "Verify" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "Overview", exact: true })).toBeVisible({ timeout: 20_000 })
  await page.context().storageState({ path: AUTH_FILES.admin })
})
