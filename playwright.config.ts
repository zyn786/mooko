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

// Clipboard permissions let tests exercise "Copy Password" (Chromium only: WebKit and
// Firefox reject these permission names).
const CLIPBOARD = ["clipboard-read", "clipboard-write"]

const CROSS_BROWSER = [
  /guest-experience\.spec\.ts/,
  /public-page\.spec\.ts/,
  /marketing\.spec\.ts/,
  /foundation\.spec\.ts/,
  /responsive\.spec\.ts/,
]

export default defineConfig({
  testDir: "tests/e2e",
  testIgnore: /visual\.spec\.ts/,
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // Staging Supabase is remote; keep concurrency modest to avoid auth rate limits.
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "on-first-retry" },
  expect: { timeout: 10_000 },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "mobile-small",
      dependencies: ["setup"],
      use: { ...devices["iPhone SE"], browserName: "chromium", permissions: CLIPBOARD },
    },
    { name: "mobile", dependencies: ["setup"], use: { ...devices["Pixel 7"], permissions: CLIPBOARD } },
    {
      name: "tablet",
      dependencies: ["setup"],
      use: { ...devices["iPad (gen 7)"], browserName: "chromium", permissions: CLIPBOARD },
    },
    {
      name: "desktop",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 }, permissions: CLIPBOARD },
    },
    // Other engines run the guest, public and layout specs (data-changing suites stay on
    // Chromium so staging isn't written to five times per run).
    {
      name: "mobile-safari",
      dependencies: ["setup"],
      testMatch: CROSS_BROWSER,
      use: { ...devices["iPhone 13"] },
    },
    {
      name: "desktop-webkit",
      dependencies: ["setup"],
      testMatch: [...CROSS_BROWSER, /dashboard\.spec\.ts/],
      use: { ...devices["Desktop Safari"], viewport: { width: 1366, height: 900 } },
    },
    {
      name: "desktop-firefox",
      dependencies: ["setup"],
      // Headless Firefox occasionally crashes its content process under parallel load.
      retries: 1,
      testMatch: [...CROSS_BROWSER, /dashboard\.spec\.ts/],
      use: { ...devices["Desktop Firefox"], viewport: { width: 1366, height: 900 } },
    },
    // Screenshot regression (opt-in: E2E_VISUAL=1; update baselines with --update-snapshots).
    ...(process.env.E2E_VISUAL
      ? [
          {
            name: "visual",
            dependencies: ["setup"],
            testMatch: /visual\.spec\.ts/,
            testIgnore: [],
            use: { ...devices["Desktop Chrome"] },
          },
        ]
      : []),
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
