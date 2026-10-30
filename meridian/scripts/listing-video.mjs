#!/usr/bin/env node
/**
 * The listing video: a tour of the real app, 1920×1080 H.264, recorded from a running production build. The app plays
 * inside a stage page (an iframe, so the captions, a visible cursor and the title and end cards stay out of the app).
 * The stage is served at the app's own address, so it uses the app's fonts and can reach into it. Chrome's screencast
 * takes every painted frame and ffmpeg (imageio-ffmpeg's build) makes a constant 30 fps MP4. Loading the next screen
 * happens behind a cover with the recording paused, and that time is cut from the video.
 *
 *   MERIDIAN_URL=http://localhost:6500 node scripts/listing-video.mjs [--out=../dist/meridian-media/meridian-tour.mp4]
 *   MERIDIAN_URL=http://localhost:6500 node scripts/listing-video.mjs --cover
 *
 * `--cover` records the listing's cover instead (meridian-cover-light.mp4): light mode and the Meridian preset the whole
 * way, a shorter run through the main sections and the light end card. Without it, the full tour also shows presets and
 * dark mode, and ends on the dark card.
 *
 * Needs Google Chrome and Python's imageio-ffmpeg; Playwright comes from the template's own dev dependencies.
 */
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { chromium } from "@playwright/test"

const base = process.env.MERIDIAN_URL ?? "http://localhost:6500"
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]
const COVER = process.argv.includes("--cover")
const out = resolve(arg("out") ?? join("..", "dist", "meridian-media", COVER ? "meridian-cover-light.mp4" : "meridian-tour.mp4"))
const work = resolve(".review", "video")
const frames = join(work, "frames")
rmSync(work, { recursive: true, force: true })
mkdirSync(frames, { recursive: true })

// The app's stylesheets and font classes, so the cards are set in Geist like the app.
const home = await (await fetch(base + "/dashboard/finance")).text()
const sheets = [...home.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1])
const fontClasses = /<html[^>]*class="([^"]+)"/.exec(home)?.[1]?.replace(/\b(dark|light)\b/g, "") ?? ""

const BLUE = "#355edd"
const LOGO = `<svg width="72" height="72" viewBox="0 0 32 32" fill="none" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse"><stop stop-color="#355edd"/><stop offset="1" stop-color="#7847d0"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#lg)"/><path d="M9 22.5V10l7 8 7-8v12.5" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`

const stage = `<!doctype html><html class="${fontClasses}"><head><meta charset="utf-8">${sheets.map((h) => `<link rel="stylesheet" href="${h}">`).join("")}<style>
* { box-sizing: border-box; margin: 0; }
html, body { width: 1440px; height: 810px; overflow: hidden; background: #0d0f13 !important; font-family: var(--font-geist-sans), sans-serif; }
#desk { position: absolute; inset: 0; width: 1440px; height: 810px; border: 0; background: #f7f8fb; }
#caption { position: absolute; left: 28px; bottom: 26px; padding: 13px 22px 13px 16px; border-radius: 999px; background: rgba(13,15,19,.9); color: #f8f9fb; font-size: 19px; font-weight: 500; display: flex; gap: 12px; align-items: center; box-shadow: 0 12px 30px -12px rgba(0,0,0,.5); opacity: 0; transform: translateY(8px); transition: opacity .35s ease, transform .35s ease; z-index: 5; }
#caption.on { opacity: 1; transform: none; }
#caption i { width: 10px; height: 10px; border-radius: 50%; background: ${BLUE}; box-shadow: 0 0 0 4px rgba(53,94,221,.35); display: block; }
#cover { position: absolute; inset: 0; background: #f7f8fb; opacity: 0; pointer-events: none; transition: opacity .3s ease; z-index: 4; }
#cover.on { opacity: 1; }
.card { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #161a22; z-index: 6; transition: opacity .5s ease;
  background: radial-gradient(42% 50% at 50% 40%, rgba(53,94,221,.16), transparent 70%), radial-gradient(30% 40% at 64% 58%, rgba(120,71,208,.12), transparent 70%), #f7f8fb; }
.card.off { opacity: 0; pointer-events: none; }
.card.dark { color: #f3f4f7; background: radial-gradient(42% 50% at 50% 40%, rgba(53,94,221,.26), transparent 70%), radial-gradient(30% 40% at 64% 58%, rgba(120,71,208,.2), transparent 70%), #0c0e13; }
.card.dark .sub { color: #b4bac6; }
.card.dark .small { color: #8d94a3; }
.card h1 { margin-top: 22px; font: 650 96px/1 var(--font-geist-sans), sans-serif; letter-spacing: -0.045em; }
.card .sub { margin-top: 16px; font-size: 30px; color: #575e6b; letter-spacing: -0.01em; }
.card .list { margin-top: 26px; font: 500 16px/1 var(--font-geist-mono), monospace; color: #687080; letter-spacing: .06em; text-transform: uppercase; }
.card .url { margin-top: 34px; display: inline-flex; gap: 10px; align-items: center; padding: 12px 24px; border-radius: 999px; background: ${BLUE}; color: #fff; font-weight: 600; font-size: 20px; }
.card .small { margin-top: 18px; font-size: 17px; color: #687080; }
#cursor { position: absolute; left: 0; top: 0; width: 26px; height: 26px; pointer-events: none; z-index: 10; transform: translate(720px, 860px); transition: transform .62s cubic-bezier(.3,.7,.2,1), opacity .3s ease; filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
#ripple { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid ${BLUE}; opacity: 0; pointer-events: none; z-index: 9; }
#ripple.go { animation: ripple .5s ease-out; }
@keyframes ripple { from { opacity: .9; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
</style></head><body>
<iframe id="desk"></iframe>
<div id="caption"><i></i><span></span></div>
<div id="cover"></div>
<div id="title" class="card"><div>${LOGO}<h1>Meridian</h1><p class="sub">The enterprise finance dashboard template</p><p class="list">Cash flow · Net worth · Investments · Loans · Invoicing · Budgets</p></div></div>
<div id="end" class="card ${COVER ? "" : "dark "}off"><div>${LOGO}<h1>Meridian</h1><p class="sub">Next.js 16 · React 19 · Tailwind CSS 4 · shadcn/ui · Recharts</p><p class="url">Free and MIT-licensed on upfork.dev</p><p class="small">22 screens · light &amp; dark · 4 presets · live prices · keyboard-first</p></div></div>
<svg id="cursor" viewBox="0 0 24 24"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.6 21.6 L14.5 20.3 L11.6 14.1 L17.8 14.1 Z" fill="#161a22" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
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
// Toasts come and go, and the scroll-to-top button sits over the footer at a page's end.
const HIDE = '[data-sonner-toaster],[aria-label="Scroll to top"]{display:none!important}'

/** Waits until the shell is hydrated and nothing in <main> is busy or a skeleton (tests/e2e/helpers.ts pageReady). */
async function settle(f, ms = 1000, url) {
  // After a click or Enter, the old page is still "ready" until the route changes: wait for the new address first.
  if (url) await f.waitForURL((u) => u.pathname.startsWith(url), { timeout: 30_000 })
  await f.locator('[data-slot="sidebar-wrapper"][data-motion="ready"]').waitFor({ timeout: 60_000 })
  await f.waitForFunction(() => {
    const main = document.querySelector("#main")
    // A skeleton is a load; "Refreshing…" (UpdatedMeta) is a query refetching behind data already shown.
    return !!main && !main.querySelector('[aria-busy="true"], [data-slot="skeleton"]') && !main.innerText.includes("Refreshing…") && document.fonts.status === "loaded"
  }, null, { timeout: 60_000 })
  await page.waitForTimeout(ms)
}
/**
 * Clicks each of a page's toggles once off the record, then the first again: the queries behind them are cached for
 * good (staleTime Infinity), so the switches on the record show their data at once instead of "Refreshing…".
 */
async function warm(f, names) {
  for (const name of names) {
    // Clicked in the DOM: under the title card a pointer click never lands (it timed out, unnoticed, before Finance).
    await f.locator("#main").getByRole("radio", { name }).first().evaluate((el) => el.click())
    // The fetch starts a render later and answers after 250–600 ms: checking at once passed before it had begun.
    await page.waitForTimeout(800)
    await settle(f, 150)
  }
}
/** Loads a path into the app's frame and waits until its data is in. */
async function load(path, ms = 1000) {
  await page.evaluate((src) => new Promise((done) => { const f = document.getElementById("desk"); f.onload = () => done(); f.src = src }), `${base}${path}`)
  const f = await appFrame()
  await f.waitForLoadState("networkidle").catch(() => {})
  await f.evaluate((css) => { const s = document.createElement("style"); s.textContent = css; document.head.append(s) }, HIDE)
  await settle(f, ms)
  return f
}
const cover = async (on) => {
  // The cover takes the app's own background, so a cut in dark mode doesn't flash white.
  const bg = await appFrame().then((f) => f?.evaluate(() => getComputedStyle(document.body).backgroundColor)).catch(() => null)
  await page.evaluate(([v, c]) => { const el = document.getElementById("cover"); if (c) el.style.background = c; el.classList.toggle("on", v) }, [on, bg])
  await wait(320)
}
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
async function tap(locator, after = 450, click = true) {
  const at = await cursorTo(locator)
  if (!at) return false
  await page.evaluate(([cx, cy]) => { const r = document.getElementById("ripple"); r.style.left = `${cx}px`; r.style.top = `${cy}px`; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go") }, [at.x, at.y])
  if (click) await locator.click().catch(() => {})
  await wait(after)
  return true
}
/** Scrolls the shell's panel smoothly so the card holding `heading` sits just under the sticky header. */
async function scrollToCard(f, heading, ms = 1400) {
  // The real mouse stays where the last tap left it: park it on the header's empty middle, or a chart scrolling under
  // it shows its tooltip.
  await page.mouse.move(900, 28)
  await f.evaluate(([title, dur]) => new Promise((done) => {
    const scroller = document.querySelector('[data-slot="shell-scroller"]')
    const h = [...scroller.querySelectorAll("main h2, main h3, main [data-slot=card-title]")].find((n) => n.textContent.trim() === title)
    const card = h?.closest('[data-slot="card"]') ?? h
    if (!card) return done()
    const header = scroller.querySelector("header")?.offsetHeight ?? 56
    const to = Math.min(scroller.scrollHeight - scroller.clientHeight, card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - header - 12)
    const from = scroller.scrollTop, t0 = performance.now()
    if (dur === 0) { scroller.scrollTop = to; return done() }
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; scroller.scrollTop = from + (to - from) * e; if (k < 1) requestAnimationFrame(step); else done() }
    requestAnimationFrame(step)
  }), [heading, ms])
  await wait(300)
}
const main = (f) => f.locator("#main")

// What's on screen before recording: Finance overview behind the title card.
let desk = await load("/dashboard/finance", 1500)
await warm(desk, ["12M", "YTD"])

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
// On camera (no cover, no card), note any skeleton or "Refreshing…" in the app: printed at the end, it should be empty.
await page.evaluate(() => {
  window.__seen = []
  const on = (id) => !document.getElementById(id).classList.contains("off")
  setInterval(() => {
    const doc = document.getElementById("desk").contentDocument
    const main = doc?.querySelector("#main")
    if (!main || document.getElementById("cover").classList.contains("on") || on("title") || on("end")) return
    const what = main.querySelector('[data-slot="skeleton"]') ? "skeleton" : main.innerText.includes("Refreshing…") ? "Refreshing…" : null
    if (what) window.__seen.push(`${what} on ${doc.location.pathname}`)
  }, 100)
})
// A heartbeat keeps frames coming while nothing moves (the screencast only sends painted frames).
await page.evaluate(() => { const d = document.createElement("div"); d.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;opacity:.01;z-index:20"; document.body.append(d); let k = 0; setInterval(() => { d.style.background = (k++ % 2) ? "#000" : "#111" }, 33) })

// 1. Title, then Finance overview.
await wait(3400)
await page.evaluate(() => document.getElementById("title").classList.add("off"))
await wait(600)
await caption("Finance overview: every figure derived from one ledger")
await wait(3600)
await tap(main(desk).getByRole("radio", { name: "12M" }).first(), 1800)
await tap(main(desk).getByRole("radio", { name: "YTD" }).first(), 1200)

/** The full tour after Finance overview: also invoices from the list, Ctrl K, the presets and dark mode. */
async function tour() {
  // 2. Cash flow.
  await caption("")
  desk = await cut(async () => {
    const f = await load("/dashboard/cash-flow")
    await warm(f, ["Weekly", "Monthly"])
    return f
  })
  await caption("Cash flow by week or month, with runway and upcoming bills")
  await wait(1600)
  await tap(main(desk).getByRole("radio", { name: "Weekly" }).first(), 2200)
  await tap(main(desk).getByRole("radio", { name: "Monthly" }).first(), 1600)

  // 3. Live prices on Equities' holdings.
  await caption("")
  desk = await cut(async () => {
    const f = await load("/investments/equities", 1200)
    await scrollToCard(f, "Holdings", 0)
    return f
  })
  await caption("Live prices: equities, F&O and crypto tick every three seconds")
  await wait(7800)

  // 4. Invoices, then invoice #5099.
  await caption("")
  desk = await cut(() => load("/invoices/list"))
  await caption("Invoicing: a list with balances, recurring runs and reminders")
  await wait(2200)
  await scrollToCard(desk, "All invoices", 1300)
  await wait(900)
  // The tap shows on the link; the click itself happens under the cover, so the route's loading skeleton stays off camera.
  const invoice = main(desk).getByRole("link", { name: /5099/ }).first()
  await tap(invoice, 250, false)
  await caption("")
  await cut(async () => {
    await invoice.click()
    await settle(desk, 600, "/invoices/view/5099")
  })
  await caption("Each invoice with its payments, activity and client")
  await wait(3400)

  // 5. Loans and the prepayment simulator.
  await caption("")
  desk = await cut(() => load("/emis"))
  await caption("Loans & EMIs, with a prepayment simulator")
  await wait(1400)
  await tap(main(desk).getByRole("button", { name: "Prepayment simulator" }).first(), 1400)
  const slider = desk.getByRole("slider", { name: "Extra per month" }).first()
  await tap(slider, 300)
  for (let i = 0; i < 12; i++) { await slider.press("ArrowRight").catch(() => {}); await wait(140) }
  await wait(2600)
  await page.keyboard.press("Escape")
  await wait(500)

  // 6. The command palette.
  await caption("Ctrl K finds any page, action, invoice or holding")
  await desk.locator("body").press("Control+k")
  await wait(700)
  await page.keyboard.type("budget", { delay: 140 })
  await wait(900)
  await cut(async () => {
    await page.keyboard.press("Enter")
    await settle(desk, 600, "/money-management/budget")
  })
  await wait(2600)

  // 7. The customizer: presets, then back to Meridian.
  await caption("Four theme presets, three fonts, scale, density and layout")
  await tap(desk.getByTestId("customizer-trigger").first(), 700)
  const customizer = desk.getByTestId("theme-customizer")
  for (const preset of ["Midnight", "Aurum", "Graphite", "Meridian"]) await tap(customizer.getByRole("radio", { name: new RegExp(`^${preset}`) }).first(), 1100)
  await page.keyboard.press("Escape")
  await wait(500)

  // 8. Dark mode.
  await caption("Dark mode, designed rather than inverted")
  await tap(desk.getByTestId("theme-toggle").first(), 2600)
  await caption("")
  desk = await cut(async () => {
    const f = await load("/dashboard/net-worth")
    await warm(f, ["1 year", "12 weeks"])
    return f
  })
  await caption("Net worth across every entity, in light or dark")
  await wait(1800)
  await tap(main(desk).getByRole("radio", { name: "1 year" }).first(), 2200)
  await caption("")
  desk = await cut(() => load("/cards"))
  await caption("Cards with limits, statements and freeze")
  await wait(3600)
}

/** The cover after Finance overview: light and the Meridian preset throughout. */
async function coverTour() {
  // 2. Cash flow by week, then month again.
  await caption("")
  desk = await cut(async () => {
    const f = await load("/dashboard/cash-flow")
    await warm(f, ["Weekly", "Monthly"])
    return f
  })
  await caption("Cash flow by week or month, with runway and upcoming bills")
  await wait(1600)
  await tap(main(desk).getByRole("radio", { name: "Weekly" }).first(), 2200)
  await tap(main(desk).getByRole("radio", { name: "Monthly" }).first(), 1600)

  // 3. Equities: the KPIs ticking, then down to the holdings.
  await caption("")
  desk = await cut(() => load("/investments/equities", 1200))
  await caption("Live prices: equities, F&O and crypto tick every three seconds")
  await wait(3600)
  await scrollToCard(desk, "Holdings", 1600)
  await wait(4200)

  // 4. Net worth over a year.
  await caption("")
  desk = await cut(async () => {
    const f = await load("/dashboard/net-worth")
    await warm(f, ["1 year", "12 weeks"])
    return f
  })
  await caption("Net worth across every entity")
  await wait(1800)
  await tap(main(desk).getByRole("radio", { name: "1 year" }).first(), 2600)

  // 5. Budget.
  await caption("")
  desk = await cut(() => load("/money-management/budget"))
  await caption("Budgets by category against their monthly limits")
  await wait(3200)

  // 6. Invoice #5099.
  await caption("")
  desk = await cut(() => load("/invoices/view/5099"))
  await caption("Invoicing: each invoice with its payments, activity and client")
  await wait(3600)

  // 7. Loans and the prepayment simulator.
  await caption("")
  desk = await cut(() => load("/emis"))
  await caption("Loans & EMIs, with a prepayment simulator")
  await wait(1400)
  await tap(main(desk).getByRole("button", { name: "Prepayment simulator" }).first(), 1400)
  const extra = desk.getByRole("slider", { name: "Extra per month" }).first()
  await tap(extra, 300)
  for (let i = 0; i < 12; i++) { await extra.press("ArrowRight").catch(() => {}); await wait(140) }
  await wait(2600)
  await page.keyboard.press("Escape")
  await wait(500)

  // 8. Ctrl K to Transactions.
  await caption("Ctrl K finds any page, action, invoice or holding")
  await desk.locator("body").press("Control+k")
  await wait(700)
  await page.keyboard.type("transactions", { delay: 110 })
  await wait(900)
  await cut(async () => {
    await page.keyboard.press("Enter")
    await settle(desk, 600, "/transactions")
  })
  await wait(3000)
}

await (COVER ? coverTour() : tour())

// 9. End card.
await caption("")
await page.evaluate(() => { document.getElementById("end").classList.remove("off"); document.getElementById("cursor").style.opacity = "0" })
await wait(4400)

await cdp.send("Page.stopScreencast")
const seen = await page.evaluate(() => [...new Set(window.__seen)])
console.log(seen.length ? `On camera: ${seen.join("; ")}` : "On camera: no skeleton, no Refreshing…")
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
