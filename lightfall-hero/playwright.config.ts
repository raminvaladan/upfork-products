import { defineConfig } from "@playwright/test";

/**
 * The GPU tests (components/lightfall-hero/__tests__/shader.spec.ts) run in your installed Chrome, which has a real
 * GPU; Playwright's own headless shell may fall back to software WebGL and miss the frame-rate bar.
 *
 *   pnpm test:gl                         (starts `next dev` on :4510 unless one is already running there)
 *   pnpm test:gl --update-snapshots      after a deliberate change to the look
 */
const port = Number(process.env.LIGHTFALL_PORT ?? 4510);

export default defineConfig({
  testDir: "components/lightfall-hero/__tests__",
  testMatch: /.*\.spec\.ts$/,
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.03, threshold: 0.25 } },
  use: {
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist"] },
  },
  webServer: {
    command: `pnpm exec next dev -p ${port}`,
    url: `http://localhost:${port}/lab`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
