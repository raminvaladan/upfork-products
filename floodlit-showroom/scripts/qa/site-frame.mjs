// The preview as the site really shows it on a computer: a desktop window, the built preview.html in a sandboxed
// frame at the preview's phone or tablet width, the preview's own Content-Security-Policy, and REAL scrollbars.
// Headless Chrome hides scrollbars by default (--hide-scrollbars), and that hid the bug this script was written for.
//   node scripts/qa/site-frame.mjs <preview.html> <pictures' public folder> <out-dir> [--headed]
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [preview, pictures, out = "site-frame"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const headed = process.argv.includes("--headed");
mkdirSync(out, { recursive: true });

// The site's preview policy (PreviewsController.Policy), with frame-ancestors opened for this host.
const POLICY =
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; frame-ancestors *; default-src 'none'; " +
  "script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline' https:; img-src * data: blob:; " +
  "media-src * data: blob:; font-src * data:; connect-src * data:; form-action 'none'";
const types = { ".html": "text/html", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg" };

// The preview on one port, the "site" on another, as two origins.
const previewServer = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/preview.html") {
    res.writeHead(200, { "content-type": "text/html", "content-security-policy": POLICY });
    return res.end(readFileSync(preview));
  }
  const file = path.join(pictures, decodeURIComponent(url.pathname));
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "access-control-allow-origin": "*" });
    return res.end(readFileSync(file));
  }
  res.writeHead(404);
  res.end();
}).listen(6702);
const siteServer = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  const w = Number(url.searchParams.get("w"));
  const h = Number(url.searchParams.get("h"));
  const src = `http://localhost:6702/preview.html?demo=${url.searchParams.get("demo")}&theme=${url.searchParams.get("theme")}`;
  res.writeHead(200, { "content-type": "text/html" });
  // As preview-frame.tsx draws it: centred at its real width, a border at the sides, the stage's height.
  res.end(`<!doctype html><body style="margin:0;background:#fafafa"><div style="position:relative;height:${h}px;margin-top:120px">
<iframe id="f" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" referrerpolicy="no-referrer" src="${src}"
 style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:${w}px;height:${h}px;border:0;border-left:1px solid #ddd;border-right:1px solid #ddd;box-sizing:border-box"></iframe></div></body>`);
}).listen(6703);

const browser = await chromium.launch({
  channel: "chrome",
  headless: !headed,
  ignoreDefaultArgs: ["--hide-scrollbars"],
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"],
});
let failed = 0;
const rows = [];
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  const line = `${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`;
  rows.push(line);
  console.log(line);
};

// The sizes the site's preview draws at (390 and 768), and the heights a laptop's window gives its stage.
const CASES = [
  ["phone", 390, 765, "dark"],
  ["phone-day", 390, 640, "light"],
  ["tablet", 768, 765, "light"],
  ["tablet-dark", 768, 900, "dark"],
  // The frame resized while the camera walks up (a window dragged, a phone turned): the walk is cut short, and the
  // panel must still come in at once, not after the 1.8 s safety net.
  ["phone-resized", 390, 765, "dark", 420],
];
for (const [label, w, h, theme, resizeTo] of CASES) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const problems = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()) && !m.text().startsWith("Failed to load resource")) problems.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 200)}`));
  await page.goto(`http://localhost:6703/?w=${w}&h=${h}&demo=default&theme=${theme}`);
  const frame = await (await page.waitForSelector("#f")).contentFrame();
  const ready = await frame.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 }).then(() => true).catch(() => false);
  check(`${label}: the room runs`, ready);
  await page.waitForTimeout(1200);
  const before = await frame.evaluate(() => ({ w: Math.round(document.querySelector(".fl-body").getBoundingClientRect().width), bar: innerWidth - document.documentElement.clientWidth }));
  await page.screenshot({ path: path.join(out, `${label}-rest.png`) });

  // Open the third shoe with a real mouse click, as on a computer, and watch it every 100 ms.
  const card = frame.locator(".fl-link").nth(2).locator(".fl-card");
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await page.waitForTimeout(400);
  await card.click();
  const t0 = Date.now();
  let shownAt = -1;
  const samples = [];
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(100);
    const s = await Promise.race([
      frame.evaluate(() => ({ show: !!document.querySelector(".fl-focus[data-show]"), w: Math.round(document.querySelector(".fl-body").getBoundingClientRect().width) })),
      new Promise((r) => setTimeout(() => r({ stuck: true }), 2000)),
    ]);
    samples.push(s);
    if (resizeTo && i === 2) await page.evaluate((width) => (document.getElementById("f").style.width = `${width}px`), resizeTo);
    if (s.show && shownAt < 0) shownAt = Date.now() - t0;
    if (i === 5 || i === 9) await page.screenshot({ path: path.join(out, `${label}-open-${(i + 1) * 100}ms.png`) });
  }
  const widths = [...new Set(samples.map((s) => s.w))];
  check(`${label}: the panel shows`, shownAt >= 0 && shownAt < (resizeTo ? 1500 : 2000), shownAt < 0 ? "never in 3 s" : `at ${shownAt} ms`);
  if (!resizeTo) check(`${label}: the width holds while it opens`, widths.length === 1 && widths[0] === before.w, `before ${before.w} (scrollbar ${before.bar}), during ${widths.join(", ")}`);
  check(`${label}: the frame answers`, !samples.some((s) => s.stuck));
  await page.screenshot({ path: path.join(out, `${label}-open.png`) });

  // Buy, then close: the wall is back and answers.
  const tile = frame.locator(".fl-tile:not([data-out])").first();
  const canBuy = (await tile.count()) > 0 && (await tile.isVisible());
  if (canBuy) {
    await tile.click();
    await frame.locator(".fl-pill").click();
  }
  const added = canBuy && (await frame.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 }).then(() => true).catch(() => false));
  check(`${label}: a pair goes in the bag`, added);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1500);
  const after = await frame.evaluate(() => ({ open: !!document.querySelector(".fl-focus"), w: Math.round(document.querySelector(".fl-body").getBoundingClientRect().width) }));
  check(`${label}: Esc closes${resizeTo ? "" : ", the width is as before"}`, !after.open && (resizeTo || after.w === before.w), `open ${after.open}, width ${after.w}`);
  check(`${label}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
  await page.close();
}
await browser.close();
previewServer.close();
siteServer.close();
writeFileSync(path.join(out, "result.txt"), rows.join("\n") + "\n");
if (failed) process.exitCode = 1;
