/**
 * Bakes the no-WebGL posters: every built-in palette, dark and light, rendered by the real shader in headless Chrome
 * at a pinned moment (the lab's ?still), saved as public/lightfall/poster-{palette}-{theme}.webp.
 *
 *   pnpm dev              (or pnpm build && pnpm start) in one terminal, then:
 *   pnpm posters          [--base http://localhost:3000] [--chrome "C:/Program Files/Google/Chrome/Application/chrome.exe"]
 *
 * Runs with Node's own TypeScript support (node --experimental-strip-types). Uses your installed Chrome when it finds
 * one (a real GPU), else Playwright's Chromium.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { PALETTES } from "../components/lightfall-hero/gl/palettes.ts";

const arg = (name: string, fallback: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const base = arg("base", "http://localhost:4501");
const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => fs.existsSync(p));
const chrome = arg("chrome", CHROME ?? "");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "public", "lightfall");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({
  ...(chrome ? { executablePath: chrome } : {}),
  args: ["--enable-gpu", "--ignore-gpu-blocklist"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
let total = 0;
for (const p of PALETTES) {
  for (const theme of ["dark", "light"] as const) {
    await page.goto(`${base}/lab?palette=${p.id}&theme=${theme}&still=41.5&center=0.5&quality=high`, { waitUntil: "networkidle" });
    await page.waitForFunction(() => (window as Window & { lightfallReady?: boolean }).lightfallReady === true, null, { timeout: 20000 });
    await page.waitForTimeout(400);
    const png = await page.screenshot();
    const file = path.join(out, `poster-${p.id}-${theme}.webp`);
    await sharp(png).webp({ quality: 80, smartSubsample: true, effort: 6 }).toFile(file);
    const size = fs.statSync(file).size;
    total += size;
    console.log(`  ${path.relative(root, file)}  ${(size / 1024).toFixed(0)} kB`);
  }
}
await browser.close();
console.log(`  ${PALETTES.length * 2} posters, ${(total / 1024).toFixed(0)} kB in all`);
