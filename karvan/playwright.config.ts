import { defineConfig, devices } from "@playwright/test"

// Tests run against a production build on the test port, in the Chrome installed on this machine (BUILD-RULES).
// `channel: "chrome"` uses that Chrome, so Playwright never downloads a browser of its own.
const PORT = 6602

export default defineConfig({
  testDir: "./tests/e2e",
  outputDir: "./test-results",
  fullyParallel: false,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}/design-system`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
