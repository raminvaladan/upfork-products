import { defineConfig } from "@playwright/test"

// The data layer's tests run in Node: no browser and no server (DECISIONS P2a.7). STACK.md has no other runner, and this one
// is already installed, so nothing was added for them.
export default defineConfig({
  testDir: "./tests/unit",
  outputDir: "./test-results/unit",
  fullyParallel: true,
  timeout: 60_000,
  reporter: [["list"]],
})
