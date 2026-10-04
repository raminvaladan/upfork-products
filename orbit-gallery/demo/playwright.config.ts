import { defineConfig } from "@playwright/test";

// The smoke test runs the production build (prerendered) in the installed Chrome, which has a real GPU; Playwright's
// bundled Chromium would fall back to software WebGL.
export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 8_000 },
  reporter: [["list"]],
  use: {
    baseURL: "http://localhost:4173",
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    launchOptions: { args: ["--ignore-gpu-blocklist"] },
  },
  webServer: {
    command: "pnpm build && pnpm exec vite preview --port 4173 --strictPort",
    port: 4173,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
