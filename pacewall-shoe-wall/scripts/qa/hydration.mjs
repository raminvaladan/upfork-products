// On the dev server, where React runs in StrictMode and reports hydration trouble: every page, a shoe
// opened from the wall, a deep link, and a shuffle, with every console line kept.
//   node scripts/qa/hydration.mjs [base-url]
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:6701";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const lines = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) lines.push(`${m.type()}: ${m.text().slice(0, 300)}`);
});
page.on("pageerror", (e) => lines.push(`pageerror: ${e.message.slice(0, 300)}`));

for (const path of ["/", "/guest", "/small", "/?shoe=telso-racer", "/qa?count=48&density=s", "/qa?rtl=1"]) {
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(1200);
  console.log(path, "slots", await page.locator(".pw-wall > .pw-slot").count(), "dialog", await page.locator(".pw-detail").count());
}
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
await page.getByRole("button", { name: /^shuffle/i }).click();
await page.waitForTimeout(1100);
const slot = page.locator(".pw-wall > .pw-slot").first();
const box = await slot.locator(".pw-stage").boundingBox();
await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
await page.waitForTimeout(1300);
console.log("opened in StrictMode", await page.locator(".pw-detail").count(), "away", await page.locator('.pw-slot[data-away="true"]').count());
await page.keyboard.press("Escape");
await page.waitForTimeout(1000);
console.log("closed", (await page.locator(".pw-detail").count()) === 0, "away", await page.locator('.pw-slot[data-away="true"]').count());
console.log("console lines:", lines.length);
for (const line of [...new Set(lines)]) console.log(" ", line);
await browser.close();
