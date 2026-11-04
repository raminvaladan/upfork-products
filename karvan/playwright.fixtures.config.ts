import { defineConfig, devices } from "@playwright/test"
import { existsSync, readFileSync } from "node:fs"

// The hooks and the overlay in the installed Chrome, against the fixture build (scripts/run-fixtures.mjs, DECISIONS P2a.8).
const PORT = 6602

// The day scripts/run-fixtures.mjs froze the fixture build to. The tests' own copy of the book has to read the same one, however they were started.
const FROZEN_DAY = ".next-fixtures/karvan-frozen-day"
if (existsSync(FROZEN_DAY)) process.env.NEXT_PUBLIC_DEMO_TODAY = readFileSync(FROZEN_DAY, "utf8").trim()

export default defineConfig({
  testDir: "./tests/fixtures",
  outputDir: "./test-results/fixtures",
  fullyParallel: false,
  workers: 1,
  timeout: 120_000,
  expect: { timeout: 30_000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: `pnpm exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}/fixtures/blank`,
    // While working on a phase: `KARVAN_REUSE_SERVER=1` runs against a fixture server that's already up.
    reuseExistingServer: Boolean(process.env.KARVAN_REUSE_SERVER),
    timeout: 120_000,
    env: { KARVAN_FIXTURES: "1" },
  },
})
