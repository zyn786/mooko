import { expect, test as setup } from "@playwright/test"
import { AUTH_FILES, E2E, signIn } from "./support/fixtures"

/**
 * Signs each fixture role in ONCE (one-time tokens are invalidated by newer ones,
 * so parallel per-test sign-ins race) and saves the session for the other projects.
 */

const roles = [
  ["owner", E2E.ownerEmail],
  ["manager", E2E.managerEmail],
  ["outsider", E2E.outsiderEmail],
] as const

for (const [role, email] of roles) {
  setup(`sign in as ${role}`, async ({ page }) => {
    setup.skip(!process.env.SUPABASE_SERVICE_ROLE_KEY, "needs staging service key")
    await signIn(page, email)
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 20_000 })
    await page.context().storageState({ path: AUTH_FILES[role] })
  })
}
