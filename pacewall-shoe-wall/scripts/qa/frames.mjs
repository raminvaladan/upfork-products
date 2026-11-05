// How the built preview behaves where the site shows it: a sandboxed frame at the catalog card's
// width, the modal, the full page and the tablet. Serves the builder's preview.html beside the pictures.
//   node scripts/qa/frames.mjs <preview.html> <out-dir>
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const preview = process.argv[2];
const out = process.argv[3] ?? "qa-output";
mkdirSync(out, { recursive: true });
const types = { ".html": "text/html", ".webp": "image/webp", ".avif": "image/avif" };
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
  const file = path.join("public", url.pathname);
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "access-control-allow-origin": "*" });
    return res.end(readFileSync(file));
  }
  res.writeHead(404);
  res.end();
}).listen(6702);

const browser = await chromium.launch({ channel: "chrome" });
const report = {};
for (const [label, width, height, demo, theme] of [
  ["card", 1280, 800, "default", "light"],
  ["card-dark", 960, 700, "default", "dark"],
  ["modal", 1100, 720, "default", "light"],
  ["full", 1440, 900, "default", "dark"],
  ["tablet", 753, 900, "default", "light"],
  ["phone", 390, 844, "default", "light"],
  ["guest", 1280, 800, "guest", "light"],
  ["guest-tablet", 753, 900, "guest", "dark"],
  ["small", 1280, 800, "small-shop", "light"],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  const problems = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) problems.push(m.text().slice(0, 180));
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 180)}`));
  await page.goto(`http://localhost:6702/host.html?demo=${demo}&theme=${theme}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(900);
  const frame = page.frames().find((f) => f !== page.mainFrame());
  const row = await frame.evaluate(() => ({
    slots: document.querySelectorAll(".pw-wall > .pw-slot").length,
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    dark: document.documentElement.classList.contains("dark"),
    loaded: [...document.querySelectorAll(".pw-wall img")].filter((i) => i.complete && i.naturalWidth > 0).length,
  }));
  await page.screenshot({ path: path.join(out, `frame-${label}.png`) });
  // A sandboxed frame has no origin: the address cannot be rewritten and storage is refused.
  if (label === "card") {
    const slot = frame.locator(".pw-wall > .pw-slot").first();
    const box = await slot.locator(".pw-stage").boundingBox();
    await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
    await page.waitForTimeout(1100);
    row.opened = await frame.locator(".pw-detail").count();
    await page.screenshot({ path: path.join(out, "frame-card-detail.png") });
    await page.keyboard.press("Escape");
    await page.waitForTimeout(800);
    row.closed = (await frame.locator(".pw-detail").count()) === 0;
    await frame.locator('.pw-density input[value="s"]').check({ force: true });
    await page.waitForTimeout(900);
    row.densityWorks = await frame.locator('.pw-density input[value="s"]').isChecked();
  }
  row.problems = problems;
  report[label] = row;
  console.log(label, JSON.stringify(row));
  await page.close();
}
await browser.close();
server.close();
