// Drives the built Vite page: serves it, shuffles, opens a shoe, closes it, reports console problems.
//   node scripts/qa/vite-check/drive.mjs <vite-out> <playwright-core file url> <screenshot>
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import path from "node:path";
const root = process.argv[2];
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x").pathname;
  let file = path.join(root, url === "/" ? "index.html" : url);
  if (!existsSync(file) || statSync(file).isDirectory()) file = path.join(root, "index.html");
  res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });
  res.end(readFileSync(file));
}).listen(6703);
const { chromium } = await import(process.argv[3]);
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const problems = [];
page.on("console", (m) => { if (["error", "warning"].includes(m.type())) problems.push(m.text().slice(0, 160)); });
page.on("pageerror", (e) => problems.push(e.message.slice(0, 160)));
await page.goto("http://localhost:6703/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
const slots = await page.locator(".pw-wall > .pw-slot").count();
await page.getByRole("button", { name: /^shuffle/i }).click();
await page.waitForTimeout(1000);
const slot = page.locator(".pw-wall > .pw-slot").first();
const box = await slot.locator(".pw-stage").boundingBox();
await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
await page.waitForTimeout(1100);
const opened = await page.locator(".pw-detail").count();
const url = new URL(page.url()).search;
await page.screenshot({ path: process.argv[4] });
await page.keyboard.press("Escape");
await page.waitForTimeout(800);
console.log(JSON.stringify({ slots, opened, url, closed: (await page.locator(".pw-detail").count()) === 0, problems }));
await browser.close();
server.close();
