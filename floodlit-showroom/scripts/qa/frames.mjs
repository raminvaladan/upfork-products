// How the built preview behaves where the site shows it: a sandboxed frame at the catalog card's width, the modal,
// the full page, the tablet frame and a phone. Serves the builder's preview.html beside the pictures, as the site's
// hosted copies are served: another address, with an open CORS header.
//   node scripts/qa/frames.mjs <preview.html> <pictures' public folder> <out-dir>
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const [preview, pictures, out = "frames"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const types = { ".html": "text/html", ".webp": "image/webp", ".png": "image/png" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/preview.html") {
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(readFileSync(preview));
  }
  if (url.pathname === "/host.html") {
    const src = `/preview.html?demo=${url.searchParams.get("demo")}&theme=${url.searchParams.get("theme")}`;
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(`<!doctype html><body style="margin:0"><iframe id="f" sandbox="allow-scripts" src="${src}" style="border:0;width:100vw;height:100vh"></iframe></body>`);
  }
  const file = path.join(pictures, decodeURIComponent(url.pathname));
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "access-control-allow-origin": "*" });
    return res.end(readFileSync(file));
  }
  res.writeHead(404);
  res.end();
}).listen(6702);

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] });
let failed = 0;
for (const [label, width, height, demo, theme] of [
  ["card", 1280, 800, "default", "light"],
  ["card-dark", 960, 700, "default", "dark"],
  ["modal", 1100, 720, "default", "light"],
  ["full", 1440, 900, "default", "dark"],
  ["tablet", 753, 900, "default", "light"],
  ["phone", 390, 844, "default", "dark"],
  ["section", 1280, 800, "in-a-page", "light"],
  ["six", 1280, 800, "six-pairs", "dark"],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const problems = [];
  page.on("console", (m) => {
    // The resource line repeats the response below, which names the address.
    if (["error", "warning"].includes(m.type()) && !m.text().startsWith("Failed to load resource")) problems.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 200)}`));
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  await page.goto(`http://localhost:6702/host.html?demo=${demo}&theme=${theme}`, { waitUntil: "networkidle" });
  const frame = page.frames().find((f) => f !== page.mainFrame());
  await frame.waitForSelector('.fl-body[data-gl="ready"], .fl-body[data-gl="none"]', { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(1200);
  const row = await frame.evaluate(() => ({
    shoes: document.querySelectorAll(".fl-wall > .fl-slot").length,
    gl: document.querySelector(".fl-body")?.dataset.gl,
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    dark: document.documentElement.classList.contains("dark"),
    pictures: [...document.querySelectorAll(".fl-poster")].filter((i) => i.complete && i.naturalWidth > 0).length,
  }));
  await page.screenshot({ path: path.join(out, `frame-${label}.png`) });
  if (label === "card" || label === "phone") {
    await frame.locator(".fl-link").nth(2).locator(".fl-card").click();
    await frame.waitForSelector(".fl-focus[data-show]", { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);
    row.opened = await frame.locator(".fl-focus[data-show]").count();
    await page.screenshot({ path: path.join(out, `frame-${label}-open.png`) });
    await frame.locator('.fl-tile:not([data-out])').first().click();
    await frame.locator(".fl-pill").click();
    row.added = await frame.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 }).then(() => true).catch(() => false);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    row.closed = (await frame.locator(".fl-focus").count()) === 0;
  }
  row.problems = problems;
  const ok = row.shoes > 0 && row.gl === "ready" && row.sideways <= 0 && row.pictures === row.shoes && problems.length === 0 && (row.opened ?? 1) === 1 && (row.added ?? true) && (row.closed ?? true);
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${label} ${JSON.stringify(row)}`);
  await page.close();
}
await browser.close();
server.close();
if (failed) process.exitCode = 1;
