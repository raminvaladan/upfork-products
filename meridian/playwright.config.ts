import { defineConfig, devices } from "@playwright/test"

// Tests run against a production build on its own port, in the Chrome installed on this machine.
// `channel: "chrome"` uses that Chrome, so Playwright never downloads a browser of its own.
const PORT = 6502

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Every route renders on demand (the root layout reads the appearance cookie) and each page view prefetches the
  // visible sidebar links, so four workers can queue a page load behind dozens of renders on a busy machine (14 s seen).
  timeout: 60_000,
  // and a sheet's 200ms exit can take seconds to finish when the CPU is saturated (12/12 passes on a quiet run)
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    // Serves the dev-only pages (/dev/tokens) from the production build, so they can be screenshot; a normal
    // `next start` answers 404 there (src/app/dev/layout.tsx).
    env: { MERIDIAN_DEV_PAGES: "1" },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
