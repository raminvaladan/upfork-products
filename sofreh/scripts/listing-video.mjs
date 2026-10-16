#!/usr/bin/env node
/**
 * The listing video: a one-minute tour of the real app, 1920×1080 H.264, recorded from a running production build.
 * The app plays inside a stage page (an iframe, so captions, a visible cursor, a phone frame and the title and end
 * cards stay out of the app), Chrome's screencast takes every painted frame, and ffmpeg (imageio-ffmpeg's build)
 * turns them into a constant 30 fps MP4.
 *
 *   SOFREH_URL=http://localhost:5700 node scripts/listing-video.mjs [--out=../dist/sofreh-media/sofreh-tour.mp4]
 */
import { chromium } from "playwright-core";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const base = process.env.SOFREH_URL ?? "http://localhost:5700";
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const out = resolve(arg("out") ?? join("..", "dist", "sofreh-media", "sofreh-tour.mp4"));
const work = resolve(".review", "video");
const frames = join(work, "frames");
rmSync(work, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });

const font = (pkg, file) => pathToFileURL(resolve("node_modules", "@fontsource-variable", pkg, "files", file)).href;
const LOGO = `<svg width="56" height="56" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#1C1713"/><g fill="#F0A53A"><rect x="9" y="9" width="14" height="14" rx="2.6"/><rect x="9" y="9" width="14" height="14" rx="2.6" transform="rotate(45 16 16)"/></g><circle cx="16" cy="16" r="3.1" fill="#1C1713"/><circle cx="16" cy="16" r="1.25" fill="#F0A53A"/></svg>`;

writeFileSync(
  join(work, "stage.html"),
  `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Fraunces; src: url("${font("fraunces", "fraunces-latin-wght-normal.woff2")}") format("woff2"); font-weight: 100 900; }
@font-face { font-family: Inter; src: url("${font("inter", "inter-latin-wght-normal.woff2")}") format("woff2"); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 1440px; height: 810px; overflow: hidden; background: #1C1713; font-family: Inter, sans-serif; }
#desk { position: absolute; inset: 0; width: 1440px; height: 810px; border: 0; background: #FAF7F2; }
#phoneStage { position: absolute; inset: 0; display: none; background: radial-gradient(60% 70% at 70% 50%, rgba(240,165,58,.28), transparent 70%), linear-gradient(#F8F1E7, #EBDCC6); }
#phoneStage .copy { position: absolute; left: 120px; top: 50%; transform: translateY(-50%); width: 560px; color: #1F1A16; }
#phoneStage .copy h2 { font: 600 58px/1.08 Fraunces, serif; letter-spacing: -0.01em; }
#phoneStage .copy p { margin-top: 22px; font-size: 22px; line-height: 1.5; color: #6B5E52; }
#phoneFrame { position: absolute; right: 230px; top: 19px; width: 388px; height: 772px; padding: 14px; border-radius: 58px; background: #1C1713; box-shadow: 0 40px 90px -30px rgba(40,20,0,.55); }
#phone { width: 360px; height: 744px; border: 0; border-radius: 44px; background: #FAF7F2; display: block; }
#caption { position: absolute; left: 28px; bottom: 26px; padding: 13px 22px 13px 18px; border-radius: 999px; background: rgba(28,23,19,.88); color: #FAF7F2; font-size: 19px; font-weight: 500; display: flex; gap: 12px; align-items: center; box-shadow: 0 12px 30px -12px rgba(0,0,0,.5); opacity: 0; transform: translateY(8px); transition: opacity .35s ease, transform .35s ease; }
#caption.on { opacity: 1; transform: none; }
#caption i { width: 10px; height: 10px; border-radius: 50%; background: #F0A53A; display: block; }
#cover { position: absolute; inset: 0; background: #FAF7F2; opacity: 0; pointer-events: none; transition: opacity .3s ease; }
#cover.on { opacity: 1; }
.card { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; background: radial-gradient(55% 60% at 50% 42%, rgba(240,165,58,.22), transparent 70%), #FAF7F2; color: #1F1A16; transition: opacity .5s ease; }
.card.off { opacity: 0; pointer-events: none; }
.card h1 { margin-top: 22px; font: 600 92px/1 Fraunces, serif; letter-spacing: -0.02em; }
.card .sub { margin-top: 18px; font: 500 30px/1.3 Fraunces, serif; color: #6B5E52; }
.card .list { margin-top: 30px; font-size: 19px; color: #6B5E52; letter-spacing: .01em; }
.card .url { margin-top: 34px; display: inline-flex; gap: 10px; align-items: center; padding: 12px 22px; border-radius: 999px; background: #F0A53A; color: #1F1A16; font-weight: 600; font-size: 20px; }
.card .small { margin-top: 18px; font-size: 17px; color: #8A7B6D; }
#cursor { position: absolute; left: 0; top: 0; width: 26px; height: 26px; pointer-events: none; z-index: 10; transform: translate(720px, 860px); transition: transform .62s cubic-bezier(.3,.7,.2,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
#ripple { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid #F0A53A; opacity: 0; pointer-events: none; z-index: 9; }
#ripple.go { animation: ripple .5s ease-out; }
@keyframes ripple { from { opacity: .9; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
</style></head><body>
<iframe id="desk"></iframe>
<div id="phoneStage"><div class="copy"><h2>Guests order and pay from their table</h2><p>Scan the QR code, pick dishes with real photos, follow the order as the kitchen cooks it, call the waiter and pay at the table.</p></div><div id="phoneFrame"><iframe id="phone"></iframe></div></div>
<div id="caption"><i></i><span></span></div>
<div id="cover"></div>
<div id="title" class="card"><div>${LOGO}<h1>Sofreh</h1><p class="sub">The restaurant operating system</p><p class="list">POS · Kitchen display · Floor plan · Reservations · QR menu · Back office</p></div></div>
<div id="end" class="card off"><div>${LOGO}<h1>Sofreh</h1><p class="sub">Next.js 16 · React 19 · Tailwind CSS 4 · shadcn/ui</p><p class="url">Live demo · sofreh.upfork.dev</p><p class="small">English &amp; فارسی · light &amp; dark · on upfork.dev</p></div></div>
<svg id="cursor" viewBox="0 0 24 24"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.6 21.6 L14.5 20.3 L11.6 14.1 L17.8 14.1 Z" fill="#1F1A16" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
<div id="ripple"></div>
</body></html>`,
);

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars", "--allow-file-access-from-files"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3, colorScheme: "light" });
context.setDefaultTimeout(8_000);
const page = await context.newPage();
await page.goto(pathToFileURL(join(work, "stage.html")).href);
await page.evaluate(() => document.fonts.ready);

const wait = (ms) => page.waitForTimeout(ms);
const appFrame = (id) => page.locator(`#${id}`).elementHandle().then((h) => h.contentFrame());

/** Loads a path into an iframe and waits until the app has drawn it (data and history loaded, no skeletons). */
async function load(id, path, { history = false } = {}) {
  await page.evaluate(([i, src]) => new Promise((done) => { const f = document.getElementById(i); f.onload = () => done(); f.src = src; }), [id, `${base}${path}`]);
  const f = await appFrame(id);
  await f.waitForLoadState("networkidle").catch(() => {});
  if (history) await f.waitForFunction(() => document.documentElement.dataset.history === "ready", null, { timeout: 60_000 }).catch(() => {});
  await f.waitForFunction(() => !document.querySelector("[data-slot=skeleton]"), null, { timeout: 30_000 }).catch(() => {});
  await f.evaluate(() => { const s = document.createElement("style"); s.textContent = "[data-sonner-toaster]{display:none!important}"; document.head.append(s); });
  return f;
}
const cover = async (on) => { await page.evaluate((v) => document.getElementById("cover").classList.toggle("on", v), on); await wait(320); };
const caption = async (text) => {
  await page.evaluate((t) => { const c = document.getElementById("caption"); c.classList.remove("on"); setTimeout(() => { c.querySelector("span").textContent = t; c.classList.toggle("on", !!t); }, t ? 180 : 0); }, text);
  await wait(250);
};
async function cursorTo(locator) {
  const box = await locator.boundingBox();
  if (!box) return null;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.evaluate(([cx, cy]) => { document.getElementById("cursor").style.transform = `translate(${cx - 4}px, ${cy - 3}px)`; }, [x, y]);
  await wait(680);
  return { x, y };
}
async function tap(locator, after = 450) {
  const at = await cursorTo(locator);
  if (at) await page.evaluate(([cx, cy]) => { const r = document.getElementById("ripple"); r.style.left = `${cx}px`; r.style.top = `${cy}px`; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go"); }, [at.x, at.y]);
  await locator.click();
  await wait(after);
}

// What's on screen before recording: the dashboard behind the title card.
let desk = await load("desk", "/en/dashboard", { history: true });

// Record every painted frame.
const cdp = await context.newCDPSession(page);
const shots = [];
let n = 0;
// Loading the next screen happens behind the cover with the recording paused, and that time is cut from the video.
let paused = false, resumed = false, offset = 0, lastT = 0;
cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  if (paused) return;
  const t = metadata.timestamp;
  if (resumed && lastT) offset += t - lastT - 1 / 30;
  resumed = false;
  lastT = t;
  const file = join(frames, `${String(++n).padStart(5, "0")}.jpg`);
  writeFileSync(file, Buffer.from(data, "base64"));
  shots.push({ file, t: t - offset });
});
/** Fades to the cover, does `work` off the record, and fades back. */
async function cut(work) {
  await cover(true);
  paused = true;
  const result = await work();
  await wait(150);
  paused = false;
  resumed = true;
  await cover(false);
  return result;
}
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
// A heartbeat keeps frames coming while nothing moves (the screencast only sends painted frames).
await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01"; document.body.append(d); let k = 0; setInterval(() => { d.style.background = (k++ % 2) ? "#000" : "#111"; }, 33); });

// 1. Title, then the dashboard.
await wait(3200);
await page.evaluate(() => document.getElementById("title").classList.add("off"));
await wait(500);
await caption("A live dashboard: today's sales, the floor and the kitchen at a glance");
await cursorTo(desk.getByText("Sales pulse").first());
await desk.locator(".recharts-surface").first().hover({ position: { x: 520, y: 120 } }).catch(() => {});
await page.evaluate(() => { document.getElementById("cursor").style.transform = "translate(860px, 470px)"; });
await wait(2600);

// 2. POS: dishes to the ticket, then payment.
await caption("");
desk = await cut(() => load("desk", "/en/pos"));
await caption("Ring up an order: real photos, options, courses");
for (const name of ["Saffron Joojeh Kebab", "Shirazi Salad", "Mint Doogh"]) {
  await tap(desk.getByText(name, { exact: true }).first(), 550);
  const add = desk.getByRole("button", { name: /^Add to ticket/ }).first();
  if (await add.isVisible().catch(() => false)) await tap(add, 600);
}
await wait(500);
await caption("Charge and get paid: cash, card, wallet or QR, split any way");
await tap(desk.getByRole("button", { name: /Charge/ }).last(), 900);
await tap(desk.getByRole("button", { name: "Exact", exact: true }).first(), 500).catch(() => {});
await tap(desk.getByRole("button", { name: /^Take / }).first(), 400).catch(() => {});
await desk.getByText("Paid in full").first().waitFor({ timeout: 8_000 }).catch(() => {});
await wait(2200);

// 3. Kitchen display.
await caption("");
desk = await cut(() => load("desk", "/en/kds"));
await caption("The kitchen display, station by station");
await wait(900);
await tap(desk.getByRole("button", { name: /^Ready$/ }).first(), 1800);

// 4. Floor plan.
await caption("");
desk = await cut(() => load("desk", "/en/floor"));
await caption("A live floor plan with table timers and tonight's arrivals");
await cursorTo(desk.getByText("T-04", { exact: true }).first());
await wait(900);
await cursorTo(desk.getByRole("button", { name: /Seat at/ }).first());
await wait(1500);

// 5. Reservations.
await caption("");
desk = await cut(() => load("desk", "/en/reservations"));
await caption("Reservations on a drag-and-drop timeline");
await cursorTo(desk.getByText("Fatima Kowalski").first());
await wait(2300);

// 6. The guest's phone.
await caption("");
const phone = await cut(async () => {
  const f = await load("phone", "/en/m/t-04");
  await page.evaluate(() => { document.getElementById("phoneStage").style.display = "block"; });
  return f;
});
await wait(800);
await tap(phone.getByText("Saffron Joojeh Kebab", { exact: true }).first(), 1300);
await tap(phone.getByRole("button", { name: /Add to order/ }).first(), 700);
await tap(phone.getByRole("button", { name: /View order/ }).first(), 1600);
await tap(phone.getByRole("button", { name: /Place order/ }).first(), 1000);
const pill = phone.getByText(/Order #\d+/).first();
await pill.waitFor({ timeout: 15_000 }).catch(() => {});
await wait(600);
await tap(pill, 3000);

// 7. English and Persian.
desk = await cut(async () => {
  await page.evaluate(() => { document.getElementById("phoneStage").style.display = "none"; });
  return load("desk", "/en/dashboard", { history: true });
});
await caption("English and Persian, truly right to left");
await wait(600);
await tap(desk.getByRole("radio", { name: "فا" }).first(), 0);
// The switch reloads the page in Persian: that wait is cut, so it flips at once.
paused = true;
desk = await appFrame("desk");
await desk.waitForURL(/\/fa\//, { timeout: 15_000 }).catch(() => {});
await desk.waitForFunction(() => document.documentElement.dir === "rtl" && document.documentElement.dataset.history === "ready" && !document.querySelector("[data-slot=skeleton]"), null, { timeout: 40_000 }).catch(() => {});
await desk.evaluate(() => { const s = document.createElement("style"); s.textContent = "[data-sonner-toaster]{display:none!important}"; document.head.append(s); });
await wait(300);
paused = false;
resumed = true;
await wait(2800);

// 8. Looks: a preset, then dark.
await caption("");
desk = await cut(async () => {
  const f = await load("desk", "/en");
  await f.evaluate(() => window.scrollTo({ top: 90 }));
  return f;
});
await caption("Light, dark and five colour presets");
await tap(desk.getByRole("button", { name: /Pomegranate/ }).first(), 1200);
await tap(desk.getByRole("button", { name: "Dark", exact: true }).first(), 1300);
await tap(desk.getByRole("button", { name: /Pistachio/ }).first(), 1400);

// 9. End card.
await caption("");
await page.evaluate(() => { document.getElementById("end").classList.remove("off"); document.getElementById("cursor").style.opacity = "0"; });
await wait(4200);

await cdp.send("Page.stopScreencast");
await browser.close();

// Constant 30 fps from the painted frames' own timestamps.
const lines = [];
for (let i = 0; i < shots.length; i++) {
  const d = i + 1 < shots.length ? Math.max(0.001, shots[i + 1].t - shots[i].t) : 0.5;
  lines.push(`file '${shots[i].file.replace(/\\/g, "/")}'`, `duration ${d.toFixed(4)}`);
}
lines.push(`file '${shots.at(-1).file.replace(/\\/g, "/")}'`);
writeFileSync(join(work, "frames.txt"), lines.join("\n"));
const ffmpeg = execFileSync("python", ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim();
mkdirSync(resolve(out, ".."), { recursive: true });
execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(work, "frames.txt"), "-vf", "fps=30,scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", out], { stdio: "inherit" });
console.log(`${shots.length} frames, ${(shots.at(-1).t - shots[0].t).toFixed(1)} s → ${out}`);
