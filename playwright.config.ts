import { defineConfig, devices } from "@playwright/test"

// Make .env.local available to fixtures (service role is used only for test setup).
try {
  process.loadEnvFile(".env.local")
} catch {
  // CI provides env vars directly.
}

// Dedicated port: E2E always runs against its own production build (`pnpm build` first)
// and never reuses a developer's `pnpm dev` server on :3000.
const PORT = Number(process.env.E2E_PORT ?? 3100)
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // Staging Supabase is remote; keep concurrency modest to avoid auth rate limits.
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? "github" : "list",
  // Clipboard permissions let tests exercise "Copy Password".
  use: { baseURL, trace: "on-first-retry", permissions: ["clipboard-read", "clipboard-write"] },
  expect: { timeout: 10_000 },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "mobile-small", dependencies: ["setup"], use: { ...devices["iPhone SE"], browserName: "chromium" } },
    { name: "mobile", dependencies: ["setup"], use: { ...devices["Pixel 7"] } },
    { name: "tablet", dependencies: ["setup"], use: { ...devices["iPad (gen 7)"], browserName: "chromium" } },
    {
      name: "desktop",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `pnpm start --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
})
