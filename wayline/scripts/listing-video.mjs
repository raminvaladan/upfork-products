#!/usr/bin/env node
/**
 * The listing video: a tour of the real app, 1920×1080 H.264, recorded from a running production build. The app plays
 * inside a stage page (an iframe, so the captions, a visible cursor and the title and end cards stay out of the app).
 * The stage is served at the app's own address, so it uses the app's fonts and can reach into it. Chrome's screencast
 * takes every painted frame and ffmpeg (imageio-ffmpeg's build) makes a constant 30 fps MP4. Loading the next screen
 * happens behind a cover with the recording paused, and that time is cut from the video.
 *
 *   WAYLINE_URL=http://localhost:6400 node scripts/listing-video.mjs [--out=../dist/wayline-media/wayline-tour.mp4]
 *
 * Needs playwright-core and Google Chrome; playwright-core is taken from a sibling product (not a template dependency).
 */
import { createRequire } from "node:module"
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const base = process.env.WAYLINE_URL ?? "http://localhost:6400"
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]
const out = resolve(arg("out") ?? join("..", "dist", "wayline-media", "wayline-tour.mp4"))
const work = resolve(".review", "video")
const frames = join(work, "frames")
rmSync(work, { recursive: true, force: true })
mkdirSync(frames, { recursive: true })

const from = [process.env.PLAYWRIGHT_FROM, resolve("../sofreh"), resolve(".")].filter(Boolean).find((d) => existsSync(join(d, "node_modules", "playwright-core")))
const { chromium } = createRequire(join(from, "package.json"))("playwright-core")

// The app's stylesheets and font classes, so the cards are set in Geist like the app.
const home = await (await fetch(base + "/operations")).text()
const sheets = [...home.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1])
const fontClasses = /<html[^>]*class="([^"]+)"/.exec(home)?.[1] ?? ""

const BLUE = "#076be3"
const LOGO = `<svg width="72" height="72" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="${BLUE}"/><path d="M6.5 10.5 11 21.5l5-8 5 8 4.5-11" fill="none" stroke="#fcfcfc" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6.5" cy="10.5" r="2" fill="#fcfcfc"/><circle cx="16" cy="13.5" r="2" fill="${BLUE}" stroke="#fcfcfc" stroke-width="1.6"/><circle cx="25.5" cy="10.5" r="2" fill="#fcfcfc"/></svg>`

const stage = `<!doctype html><html class="${fontClasses}"><head><meta charset="utf-8">${sheets.map((h) => `<link rel="stylesheet" href="${h}">`).join("")}<style>
* { box-sizing: border-box; margin: 0; }
html, body { width: 1440px; height: 810px; overflow: hidden; background: #0d0f13 !important; font-family: var(--font-geist-sans), sans-serif; }
#desk { position: absolute; inset: 0; width: 1440px; height: 810px; border: 0; background: #f8f9fb; }
#caption { position: absolute; left: 28px; bottom: 26px; padding: 13px 22px 13px 16px; border-radius: 999px; background: rgba(13,15,19,.9); color: #f8f9fb; font-size: 19px; font-weight: 500; display: flex; gap: 12px; align-items: center; box-shadow: 0 12px 30px -12px rgba(0,0,0,.5); opacity: 0; transform: translateY(8px); transition: opacity .35s ease, transform .35s ease; z-index: 5; }
#caption.on { opacity: 1; transform: none; }
#caption i { width: 10px; height: 10px; border-radius: 50%; background: ${BLUE}; box-shadow: 0 0 0 4px rgba(7,107,227,.3); display: block; }
#cover { position: absolute; inset: 0; background: #f8f9fb; opacity: 0; pointer-events: none; transition: opacity .3s ease; z-index: 4; }
#cover.on { opacity: 1; }
.card { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #1b1e24; z-index: 6; transition: opacity .5s ease;
  background: radial-gradient(42% 50% at 50% 40%, rgba(7,107,227,.16), transparent 70%), radial-gradient(30% 40% at 64% 58%, rgba(0,147,235,.12), transparent 70%), #f8f9fb; }
.card.off { opacity: 0; pointer-events: none; }
.card h1 { margin-top: 22px; font: 650 96px/1 var(--font-geist-sans), sans-serif; letter-spacing: -0.045em; }
.card .sub { margin-top: 16px; font-size: 30px; color: #5a606c; letter-spacing: -0.01em; }
.card .list { margin-top: 26px; font: 500 16px/1 var(--font-geist-mono), monospace; color: #6b7280; letter-spacing: .06em; text-transform: uppercase; }
.card .url { margin-top: 34px; display: inline-flex; gap: 10px; align-items: center; padding: 12px 24px; border-radius: 999px; background: ${BLUE}; color: #fff; font-weight: 600; font-size: 20px; }
.card .small { margin-top: 18px; font-size: 17px; color: #6b7280; }
#cursor { position: absolute; left: 0; top: 0; width: 26px; height: 26px; pointer-events: none; z-index: 10; transform: translate(720px, 860px); transition: transform .62s cubic-bezier(.3,.7,.2,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
#ripple { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid ${BLUE}; opacity: 0; pointer-events: none; z-index: 9; }
#ripple.go { animation: ripple .5s ease-out; }
@keyframes ripple { from { opacity: .9; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
</style></head><body>
<iframe id="desk"></iframe>
<div id="caption"><i></i><span></span></div>
<div id="cover"></div>
<div id="title" class="card"><div>${LOGO}<h1>Wayline</h1><p class="sub">The logistics command center template</p><p class="list">Live map · Exceptions · Routes · Dispatch · Orders · Fleet · Inventory · Reports</p></div></div>
<div id="end" class="card off"><div>${LOGO}<h1>Wayline</h1><p class="sub">Next.js 16 · React 19 · Tailwind CSS 4 · shadcn/ui · MapLibre</p><p class="url">Live demo · wayline.upfork.dev</p><p class="small">Light &amp; dark · 8 presets · keyboard-first · on upfork.dev</p></div></div>
<svg id="cursor" viewBox="0 0 24 24"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.6 21.6 L14.5 20.3 L11.6 14.1 L17.8 14.1 Z" fill="#1b1e24" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
<div id="ripple"></div>
</body></html>`

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => existsSync(p))
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"] })
const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3, colorScheme: "light" })
context.setDefaultTimeout(10_000)
const page = await context.newPage()
await page.route(`${base}/__stage`, (route) => route.fulfill({ contentType: "text/html", body: stage }))
await page.goto(`${base}/__stage`)
await page.evaluate(() => document.fonts.ready)

const wait = (ms) => page.waitForTimeout(ms)
const appFrame = () => page.locator("#desk").elementHandle().then((h) => h.contentFrame())

/** Loads a path into the app's frame and waits until its data and map tiles are in. */
async function load(path, settle = 1200) {
  await page.evaluate((src) => new Promise((done) => { const f = document.getElementById("desk"); f.onload = () => done(); f.src = src }), `${base}${path}`)
  const f = await appFrame()
  await f.waitForLoadState("networkidle").catch(() => {})
  await f.waitForFunction(() => document.fonts.status === "loaded" && !!document.querySelector("main") && !document.querySelector("[data-slot=skeleton], .skeleton-shimmer"), null, { timeout: 30_000 }).catch(() => {})
  await f.evaluate(() => { const s = document.createElement("style"); s.textContent = "[data-sonner-toaster]{display:none!important}"; document.head.append(s) })
  await page.waitForTimeout(settle)
  return f
}
const cover = async (on) => { await page.evaluate((v) => document.getElementById("cover").classList.toggle("on", v), on); await wait(320) }
const caption = async (text) => {
  await page.evaluate((t) => { const c = document.getElementById("caption"); c.classList.remove("on"); setTimeout(() => { c.querySelector("span").textContent = t; c.classList.toggle("on", !!t) }, t ? 180 : 0) }, text)
  await wait(250)
}
async function cursorTo(locator) {
  const box = await locator.boundingBox().catch(() => null)
  if (!box) return null
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.evaluate(([cx, cy]) => { document.getElementById("cursor").style.transform = `translate(${cx - 4}px, ${cy - 3}px)` }, [x, y])
  await wait(680)
  return { x, y }
}
async function tap(locator, after = 450) {
  const at = await cursorTo(locator)
  if (!at) return false
  await page.evaluate(([cx, cy]) => { const r = document.getElementById("ripple"); r.style.left = `${cx}px`; r.style.top = `${cy}px`; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go") }, [at.x, at.y])
  await locator.click().catch(() => {})
  await wait(after)
  return true
}
/** Scrolls the app's page smoothly to put `locator` near the top. */
async function scrollTo(f, locator, ms = 1400) {
  const y = await locator.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 90).catch(() => null)
  if (y == null) return
  await f.evaluate(([to, dur]) => new Promise((done) => {
    const from = window.scrollY, t0 = performance.now()
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; window.scrollTo(0, from + (to - from) * e); k < 1 ? requestAnimationFrame(step) : done() }
    requestAnimationFrame(step)
  }), [y, ms])
  await wait(300)
}

// What's on screen before recording: the live map (trucks at 20×) behind the title card.
let desk = await load("/live-map?speed=20", 6000)

// Record every painted frame.
const cdp = await context.newCDPSession(page)
const shots = []
let n = 0
let paused = false, resumed = false, offset = 0, lastT = 0
cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
  cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {})
  if (paused) return
  const t = metadata.timestamp
  if (resumed && lastT) offset += t - lastT - 1 / 30
  resumed = false
  lastT = t
  const file = join(frames, `${String(++n).padStart(5, "0")}.jpg`)
  writeFileSync(file, Buffer.from(data, "base64"))
  shots.push({ file, t: t - offset })
})
/** Fades to the cover, does `job` off the record, and fades back. */
async function cut(job) {
  await cover(true)
  paused = true
  const result = await job()
  await wait(150)
  paused = false
  resumed = true
  await cover(false)
  return result
}
await cdp.send("Page.startScreencast", { format: "jpeg", quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
// A heartbeat keeps frames coming while nothing moves (the screencast only sends painted frames).
await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;z-index:20"; document.body.append(d); let k = 0; setInterval(() => { d.style.background = (k++ % 2) ? "#000" : "#111" }, 33) })

// 1. Title, then the live map.
await wait(3200)
await page.evaluate(() => document.getElementById("title").classList.add("off"))
await wait(600)
await caption("Every vehicle, live on real roads")
await wait(3400)
await caption("Select a truck: its stops, ETAs and what's at risk")
await tap(desk.getByRole("option", { name: /^TRK-208/ }).first(), 3600)
await caption("Replay the last four hours")
await tap(desk.getByRole("button", { name: /Replay last 4 h/ }).first(), 3400)

// 2. Operations.
await caption("")
desk = await cut(() => load("/operations"))
await caption("Operations: what needs attention, and how the day is going")
await wait(2600)
await scrollTo(desk, desk.getByText("Network pulse").first(), 1600)
await wait(1800)

// 3. Exceptions with a one-click fix.
await caption("")
desk = await cut(() => load("/exceptions"))
await caption("Exceptions ranked by severity, each with a suggested fix")
await tap(desk.getByRole("option", { name: /deliveries at risk on TRK-208/ }).first(), 1600)
await tap(desk.getByRole("button", { name: /^Reassign to/ }).first(), 2200)

// 4. Route planner.
await caption("")
desk = await cut(() => load("/routes/new", 2500))
await caption("Plan a route: pick orders on the map, optimise, dispatch")
for (const box of (await desk.getByRole("checkbox", { name: /^Add ORD-/ }).all()).slice(0, 4)) await tap(box, 350)
await wait(600)
await tap(desk.getByRole("button", { name: /^Optimi[sz]e/ }).first(), 2600)

// 5. Dispatch board.
await caption("")
desk = await cut(() => load("/dispatch"))
await caption("The dispatch board: the whole day at a glance")
await wait(3600)

// 6. Orders board.
await caption("")
desk = await cut(() => load("/orders?mode=kanban"))
await caption("Orders on a board that only allows valid moves")
await wait(3400)

// 7. Inventory.
await caption("")
desk = await cut(() => load("/inventory-overview"))
await caption("Inventory with reorder intelligence and a ledger that reconciles")
await wait(2400)
await scrollTo(desk, desk.getByText("Reorder intelligence").first(), 1500)
await wait(1600)

// 8. A warehouse's floor plan.
await caption("")
desk = await cut(() => load("/warehouses/WH-NY-Q"))
await caption("Warehouses with floor plans and a dock timeline")
await wait(1400)
await scrollTo(desk, desk.getByText("Floor plan").first(), 1600)
await wait(2200)

// 9. Looks: presets and dark mode.
await caption("")
desk = await cut(() => load("/reports"))
await caption("Light and dark, 8 presets, density and right to left")
await tap(desk.getByRole("button", { name: "Theme customizer" }).first(), 600)
for (const preset of ["Signal", "Orchid", "Harbor"]) await tap(desk.getByRole("radio", { name: new RegExp(`^${preset}`) }).first(), 1000)
await page.keyboard.press("Escape")
await wait(300)
await tap(desk.getByRole("button", { name: /Switch to dark mode/ }).first(), 2600)

// 10. The customer's tracking page.
await caption("")
const code = await desk.evaluate(() => document.body.innerText.match(/WYL-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0]).catch(() => null)
desk = await cut(async () => {
  const f = await load("/shipments", 600)
  const c = code ?? (await f.evaluate(() => document.body.innerText.match(/WYL-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0]))
  return load(`/track/${c}`, 4000)
})
await caption("A branded tracking page for your customers")
await wait(3400)

// 11. End card.
await caption("")
await page.evaluate(() => { document.getElementById("end").classList.remove("off"); document.getElementById("cursor").style.opacity = "0" })
await wait(4200)

await cdp.send("Page.stopScreencast")
await browser.close()

// Constant 30 fps from the painted frames' own timestamps.
const lines = []
for (let i = 0; i < shots.length; i++) {
  const d = i + 1 < shots.length ? Math.max(0.001, shots[i + 1].t - shots[i].t) : 0.5
  lines.push(`file '${shots[i].file.replace(/\\/g, "/")}'`, `duration ${d.toFixed(4)}`)
}
lines.push(`file '${shots.at(-1).file.replace(/\\/g, "/")}'`)
writeFileSync(join(work, "frames.txt"), lines.join("\n"))
const ffmpeg = execFileSync("python", ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim()
mkdirSync(resolve(out, ".."), { recursive: true })
execFileSync(ffmpeg, ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(work, "frames.txt"), "-vf", "fps=30,scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-movflags", "+faststart", out], { stdio: "inherit" })
console.log(`${shots.length} frames, ${(shots.at(-1).t - shots[0].t).toFixed(1)} s → ${out}`)
