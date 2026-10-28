import { defineConfig } from "@playwright/test"

// Unit tests (formatting, the data layer's invariants) run in Node: no browser and no server needed.
export default defineConfig({
  testDir: "./tests/unit",
  outputDir: "./test-results/unit",
  fullyParallel: true,
  reporter: [["list"]],
})
