// P1 checks in installed Chrome: soles on shelves, no page scroll, the end of the wall, and the black shoe on the dark wall.
//   node scripts/qa/wall.mjs [base-url] [out-dir]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.argv[2] ?? "http://localhost:6701";
const out = process.argv[3] ?? "qa-output";
mkdirSync(out, { recursive: true });

const darkOnly = process.argv.includes("--dark-only");
const SIZES = darkOnly ? [] : ["320x700", "360x740", "390x844", "753x900", "1024x768", "1280x630", "1440x900", "1920x1080", "2560x1440"];
const COUNTS = [7, 17, 18, 48];
const DENSITIES = ["l", "m", "s"];
const browser = await chromium.launch({ channel: "chrome", headless: true });

let failures = 0;
const rows = [];
for (const size of SIZES) {
  const [width, height] = size.split("x").map(Number);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  for (const count of COUNTS) {
    for (const density of DENSITIES) {
      await page.goto(`${base}/qa?count=${count}&density=${density}&more=48`, { waitUntil: "load", timeout: 90000 });
      await page.waitForSelector(".pw-slot");
      const report = await page.evaluate(() => {
        const slots = [...document.querySelectorAll(".pw-slot")];
        let worst = 0;
        for (const slot of slots) {
          const img = slot.querySelector("img");
          const shelf = slot.querySelector(".pw-shelf").getBoundingClientRect();
          const box = img.getBoundingClientRect();
          const ratio = img.getAttribute("height") / img.getAttribute("width");
          const drop = slot.querySelector(".pw-fly").style.getPropertyValue("--pw-drop");
          const below = (parseFloat(drop) / 100) * box.width;
          const expected = box.top + box.width * ratio - below;
          worst = Math.max(worst, Math.abs(expected - shelf.top));
        }
        const wall = document.querySelector(".pw-wall");
        const columns = getComputedStyle(wall).gridTemplateColumns.split(" ").length;
        const ghosts = [...wall.querySelectorAll(".pw-ghost")].filter((g) => getComputedStyle(g).display !== "none").length;
        const free = (columns - (slots.length % columns)) % columns;
        const line = document.querySelector(".pw-more-line");
        const pitch = slots.length > columns ? slots[columns].getBoundingClientRect().top - slots[0].getBoundingClientRect().top : 0;
        return {
          worst,
          columns,
          ghosts,
          free,
          placard: !!wall.querySelector(".pw-placard") && getComputedStyle(wall.querySelector(".pw-placard").parentElement).display !== "none",
          line: !!line && getComputedStyle(line).display !== "none",
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          pitch,
        };
      });
      const problems = [];
      if (report.worst > 0.75) problems.push(`sole off shelf by ${report.worst.toFixed(2)}px`);
      if (report.overflow > 0) problems.push(`page scrolls sideways by ${report.overflow}px`);
      if (report.ghosts !== report.free) problems.push(`${report.free} free slots but ${report.ghosts} shelves`);
      if (!report.placard && !report.line) problems.push("no way to the rest of the shoes");
      if (problems.length) failures += problems.length;
      rows.push({ size, count, density, ...report, problems });
      if (problems.length) console.log(size, count, density, problems.join("; "));
    }
  }
  await context.close();
}

// The black shoe on the dark wall, for the separation measure.
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: "dark" });
const page = await context.newPage();
await page.goto(`${base}/qa?count=7&density=m&theme=dark`, { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(1500);
const slot = page.locator('.pw-slot[data-id="tarnel-studio-trainer"]');
const box = await slot.locator("img").boundingBox();
await page.screenshot({ path: join(out, "dark-black-shoe.png") });
writeFileSync(join(out, "dark-black-shoe.json"), JSON.stringify(box));
await context.close();
await browser.close();

writeFileSync(join(out, "wall-report.json"), JSON.stringify(rows, null, 1));
if (darkOnly) process.exit(0);
const worst = Math.max(...rows.map((r) => r.worst));
console.log(`${rows.length} layouts checked, worst sole offset ${worst.toFixed(2)} px, ${failures} problems`);
const large = rows.find((r) => r.size === "1440x900" && r.count === 18 && r.density === "s");
console.log("1440x900 small, 18 shoes: columns", large.columns, "row pitch", large.pitch);
process.exit(failures ? 1 : 0);
