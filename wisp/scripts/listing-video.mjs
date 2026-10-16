#!/usr/bin/env node
/**
 * The listing video: a one-minute tour of the real app, 1920×1080 H.264, recorded from a running production build.
 * The app plays inside a stage page (an iframe, so the captions, a visible cursor and the title and end cards stay
 * out of the app). The stage is served at the app's own address, so it uses Wisp's own fonts and can reach into the
 * app. Chrome's screencast takes every painted frame and ffmpeg (imageio-ffmpeg's build) makes a constant 30 fps MP4.
 *
 *   WISP_URL=http://localhost:5800 node scripts/listing-video.mjs [--out=../dist/wisp-media/wisp-tour.mp4]
 */
import { chromium } from "playwright-core"
import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"

const base = process.env.WISP_URL ?? "http://localhost:5800"
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]
const out = resolve(arg("out") ?? join("..", "dist", "wisp-media", "wisp-tour.mp4"))
const work = resolve(".review", "video")
const frames = join(work, "frames")
rmSync(work, { recursive: true, force: true })
mkdirSync(frames, { recursive: true })

// The app's stylesheets and font classes, so the cards are set in Geist and Instrument Serif like the app.
const home = await (await fetch(base + "/")).text()
const sheets = [...home.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)].map((m) => m[1])
const fontClasses = /<html[^>]*class="([^"]+)"/.exec(home)?.[1] ?? ""

const LOGO = `<svg width="64" height="64" viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5CFF"/><stop offset=".5" stop-color="#4F8CFF"/><stop offset="1" stop-color="#22D3EE"/></linearGradient></defs><rect width="32" height="32" rx="9" fill="url(#m)"/><path d="M16 6.5c.9 4.6 2.9 6.6 7.5 7.5-4.6.9-6.6 2.9-7.5 7.5-.9-4.6-2.9-6.6-7.5-7.5 4.6-.9 6.6-2.9 7.5-7.5Z" fill="#FAFAFC" opacity=".96"/><circle cx="23.2" cy="22.6" r="2.1" fill="#FAFAFC" opacity=".8"/></svg>`

const stage = `<!doctype html><html class="${fontClasses}"><head><meta charset="utf-8">${sheets.map((h) => `<link rel="stylesheet" href="${h}">`).join("")}<style>
* { box-sizing: border-box; margin: 0; }
html, body { width: 1440px; height: 810px; overflow: hidden; background: #0B0B10 !important; font-family: var(--font-geist-sans), sans-serif; }
#desk { position: absolute; inset: 0; width: 1440px; height: 810px; border: 0; background: #FAFAFC; }
#caption { position: absolute; left: 28px; bottom: 26px; padding: 13px 22px 13px 16px; border-radius: 999px; background: rgba(14,14,22,.9); color: #FAFAFC; font-size: 19px; font-weight: 500; display: flex; gap: 12px; align-items: center; box-shadow: 0 12px 30px -12px rgba(0,0,0,.5); opacity: 0; transform: translateY(8px); transition: opacity .35s ease, transform .35s ease; z-index: 5; }
#caption.on { opacity: 1; transform: none; }
#caption i { width: 10px; height: 10px; border-radius: 50%; background: linear-gradient(135deg, #7C5CFF, #22D3EE); display: block; }
#cover { position: absolute; inset: 0; background: #FAFAFC; opacity: 0; pointer-events: none; transition: opacity .3s ease; z-index: 4; }
#cover.on { opacity: 1; }
.card { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; color: #0E0E16; z-index: 6; transition: opacity .5s ease;
  background: radial-gradient(38% 46% at 50% 40%, rgba(124,92,255,.20), transparent 70%), radial-gradient(30% 40% at 62% 56%, rgba(34,211,238,.16), transparent 70%), #FAFAFC; }
.card.off { opacity: 0; pointer-events: none; }
.card h1 { margin-top: 22px; font: 400 104px/1 var(--font-instrument-serif), serif; letter-spacing: -0.01em; }
.card .sub { margin-top: 14px; font: 400 34px/1.3 var(--font-instrument-serif), serif; color: #5B5B70; }
.card .list { margin-top: 28px; font-size: 19px; color: #5B5B70; letter-spacing: .01em; }
.card .url { margin-top: 34px; display: inline-flex; gap: 10px; align-items: center; padding: 12px 24px; border-radius: 999px; background: linear-gradient(135deg, #7C5CFF, #4F8CFF); color: #fff; font-weight: 600; font-size: 20px; }
.card .small { margin-top: 18px; font-size: 17px; color: #75758A; }
#cursor { position: absolute; left: 0; top: 0; width: 26px; height: 26px; pointer-events: none; z-index: 10; transform: translate(720px, 860px); transition: transform .62s cubic-bezier(.3,.7,.2,1); filter: drop-shadow(0 2px 3px rgba(0,0,0,.35)); }
#ripple { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; border: 3px solid #7C5CFF; opacity: 0; pointer-events: none; z-index: 9; }
#ripple.go { animation: ripple .5s ease-out; }
@keyframes ripple { from { opacity: .9; transform: scale(.3); } to { opacity: 0; transform: scale(1.4); } }
</style></head><body>
<iframe id="desk"></iframe>
<div id="caption"><i></i><span></span></div>
<div id="cover"></div>
<div id="title" class="card"><div>${LOGO}<h1>Wisp</h1><p class="sub">The AI chat app template</p><p class="list">Streaming · Reasoning · Deep research · Images · Canvas · Projects</p></div></div>
<div id="end" class="card off"><div>${LOGO}<h1>Wisp</h1><p class="sub">Next.js 16 · React 19 · Tailwind CSS 4 · shadcn/ui</p><p class="url">Live demo · wisp.upfork.dev</p><p class="small">13 themes · 6 languages · light &amp; dark · on upfork.dev</p></div></div>
<svg id="cursor" viewBox="0 0 24 24"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.6 21.6 L14.5 20.3 L11.6 14.1 L17.8 14.1 Z" fill="#0E0E16" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>
<div id="ripple"></div>
</body></html>`

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => existsSync(p))
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] })
const context = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 4 / 3, colorScheme: "light" })
context.setDefaultTimeout(10_000)
const setLooks = (preset, mode, locale = "en") =>
  context.addCookies([
    { name: "wisp-locale", value: locale, url: base },
    { name: "wisp-appearance", value: encodeURIComponent(JSON.stringify({ preset, mode })), url: base },
  ])
await setLooks("aurora", "light")
const page = await context.newPage()
await page.route(`${base}/__stage`, (route) => route.fulfill({ contentType: "text/html", body: stage }))
await page.goto(`${base}/__stage`)
await page.evaluate(() => document.fonts.ready)

const wait = (ms) => page.waitForTimeout(ms)
const appFrame = () => page.locator("#desk").elementHandle().then((h) => h.contentFrame())

/** Loads a path into the app's frame and waits until it has drawn (store hydrated, fonts in). */
async function load(path) {
  await page.evaluate((src) => new Promise((done) => { const f = document.getElementById("desk"); f.onload = () => done(); f.src = src }), `${base}${path}`)
  const f = await appFrame()
  await f.waitForLoadState("networkidle").catch(() => {})
  await f.waitForFunction(() => document.fonts.status === "loaded" && !!document.querySelector("main"), null, { timeout: 30_000 }).catch(() => {})
  await f.evaluate(() => { const s = document.createElement("style"); s.textContent = "[data-sonner-toaster]{display:none!important}"; document.head.append(s) })
  await page.waitForTimeout(900)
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
  if (at) await page.evaluate(([cx, cy]) => { const r = document.getElementById("ripple"); r.style.left = `${cx}px`; r.style.top = `${cy}px`; r.classList.remove("go"); void r.offsetWidth; r.classList.add("go") }, [at.x, at.y])
  await locator.click()
  await wait(after)
}
async function ask(f, text) {
  const box = f.getByRole("textbox", { name: "Message Wisp" })
  await tap(box, 200)
  await box.pressSequentially(text, { delay: 38 })
  await wait(350)
  await tap(f.getByRole("button", { name: "Send" }), 300)
}
const answerDone = (f, timeout = 30_000) => f.getByRole("button", { name: "Regenerate" }).last().waitFor({ timeout }).catch(() => {})

// What's on screen before recording: the home page behind the title card.
let desk = await load("/")

// Record every painted frame.
const cdp = await context.newCDPSession(page)
const shots = []
let n = 0
// Loading the next screen happens behind the cover with the recording paused, and that time is cut from the video.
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

// 1. Title, then a question from the home page that streams into a new chat.
await wait(3200)
await page.evaluate(() => document.getElementById("title").classList.add("off"))
await wait(700)
await caption("One composer for every question")
await ask(desk, "Write a React button component")
desk = await appFrame()
await caption("Answers stream in, with code highlighted as it lands")
await answerDone(desk)
await wait(900)

// 2. Canvas.
await caption("Open any code block in Canvas: edit it, preview it, keep versions")
await tap(desk.getByRole("button", { name: "Open in Canvas" }).first(), 1200)
await tap(desk.getByRole("tab", { name: "Preview" }).first(), 2600)

// 3. Reasoning.
await caption("")
desk = await cut(() => load("/"))
await caption("Reasoning streams into its own panel")
await tap(desk.getByRole("button", { name: "Reasoning" }), 300)
await ask(desk, "Should I pick Postgres or MongoDB for a small SaaS?")
desk = await appFrame()
await desk.getByText(/Thought for/).first().waitFor({ timeout: 30_000 }).catch(() => {})
await wait(2200)

// 4. Deep research.
await caption("")
desk = await cut(() => load("/chat/c_research"))
await caption("Deep research: a report with sources and citations")
await cursorTo(desk.getByRole("link", { name: /^Source \d/ }).nth(2))
await desk.getByRole("link", { name: /^Source \d/ }).nth(2).hover().catch(() => {})
await wait(2600)

// 5. Images.
await caption("")
desk = await cut(() => load("/"))
await caption("Image generation that sharpens as it renders")
await tap(desk.getByRole("button", { name: "Image generation" }), 300)
await ask(desk, "A lighthouse on a cliff at dusk")
desk = await appFrame()
await desk.getByRole("button", { name: "Open image 1" }).waitFor({ timeout: 30_000 }).catch(() => {})
await wait(1400)
await tap(desk.getByRole("button", { name: "Open image 1" }), 1200)
await page.keyboard.press("ArrowRight")
await wait(1300)
await page.keyboard.press("Escape")
await wait(500)

// 6. Command palette.
await caption("⌘K finds any chat, with a preview")
await page.keyboard.press("Control+K")
await wait(600)
await page.keyboard.type("code", { delay: 90 })
await wait(500)
await page.keyboard.press("ArrowDown")
await wait(2000)
await page.keyboard.press("Escape")
await wait(400)

// 7. Looks.
await caption("")
desk = await cut(() => load("/"))
await caption("13 themes, light and dark, 20 fonts, radius, layout and scale")
await tap(desk.getByRole("button", { name: "Theme Customizer" }).first(), 500)
// Into the panel, so the button's tooltip closes instead of covering the first presets.
await desk.getByRole("dialog", { name: "Theme Customizer" }).hover({ position: { x: 60, y: 30 } }).catch(() => {})
await wait(400)
for (const preset of ["Terracotta", "Lagoon", "Nature"]) await tap(desk.getByRole("radio", { name: preset }).first(), 1000)
await tap(desk.getByRole("radio", { name: "Dark" }).first(), 1300)
await tap(desk.getByRole("radio", { name: "Aurora" }).first(), 1400)
await page.keyboard.press("Escape")
await wait(300)

// 8. Persian, right to left.
await caption("Six languages, with Persian and Arabic right to left")
await tap(desk.getByRole("button", { name: "Language" }).first(), 400)
await desk.getByRole("menu").first().hover({ position: { x: 40, y: 12 } }).catch(() => {})
await wait(300)
await tap(desk.getByRole("menuitemradio", { name: "فارسی" }).or(desk.getByRole("menuitem", { name: "فارسی" })).first(), 0)
// The switch re-renders the page in Persian: that wait is cut, so it flips at once.
paused = true
await desk.waitForFunction(() => document.documentElement.dir === "rtl", null, { timeout: 15_000 }).catch(() => {})
await wait(900)
paused = false
resumed = true
await wait(2800)

// 9. Pricing.
await caption("")
desk = await cut(async () => {
  await setLooks("aurora", "light")
  return load("/upgrade")
})
await caption("Upgrade and Code pages included")
await tap(desk.getByRole("radio", { name: /Yearly/ }).or(desk.getByRole("tab", { name: /Yearly/ })).or(desk.getByRole("button", { name: /Yearly/ })).first(), 1600)
await tap(desk.getByText("Team & Enterprise", { exact: true }).first(), 1800)

// 10. End card.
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
