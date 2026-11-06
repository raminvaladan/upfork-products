#!/usr/bin/env node
/**
 * P5b's proof, in installed Chrome, against a server on :6602. Sheets and frames land in .cache/qa/p5b. Run with tsx: it builds its accounts,
 * tokens and preferences with the app's own code, then hands them to the browser.
 *
 *   npx tsx scripts/qa/auth.mts matrix [state...]   each state at 390/768/1366/1440/1600 x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/auth.mts motion             frames through the quote's turn, an OTP sending itself, an onboarding step changing
 *   npx tsx scripts/qa/auth.mts axe                axe on every state at 390 and 1440, both directions, light and dark, errors showing
 *   npx tsx scripts/qa/auth.mts weight             JS, document, LCP, CLS on next start, both languages, 390 and 1440, warmed
 *   npx tsx scripts/qa/auth.mts og                 the OG image in both languages and the manifest's icons, saved to look at
 *   npx tsx scripts/qa/auth.mts scrim              the photograph's words against the brightest 5% behind them (LESSONS P3.1), crops saved
 */
import { mkdirSync, writeFileSync } from "node:fs"

import AxeBuilder from "@axe-core/playwright"
import { chromium, type Page } from "@playwright/test"
import sharp from "sharp"

import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { register } from "../../src/lib/auth/accounts"
import { issueToken } from "../../src/lib/auth/tokens"
import { safeStorage } from "../../src/lib/safe-storage"
import { SARA_ID } from "../../src/lib/mock/ids"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p5b"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems: string[] = []

// ---- What the browser is handed: an account made here, a reset token for it, the demo traveler's onboarding answers ------------------
resetOverlay()
const made = await register({ name: "Alex Morgan", email: "alex.morgan@example.com", password: "saffron-kite-harbor-lamp", country: "gb", marketing: false, locale: "en", currency: "USD" })
if (!made.ok) throw new Error("register")
const reset = issueToken("reset", made.account.id)
const secondStep = issueToken("two-factor", "stf-daniel-rezaei")
const overlay = readOverlay()
overlay.collections.customers ??= { created: {}, patched: {}, removed: [] }
overlay.collections.customers.patched[SARA_ID] = { preferences: { styles: ["cultural", "wellness"], note: null, budget: "1500-3000", pace: "balanced", homeCity: "tehran" }, currency: "EUR" }
const OVERLAY = JSON.stringify(overlay)
const TOKENS = safeStorage.getItem("karvan-auth-tokens") ?? "{}"
const SOON = Date.now() + 14 * 60_000
const flow = (extra: Record<string, unknown>) => JSON.stringify(extra)
const ROLE = (role: string, account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })

type Setup = { path: string; role?: string; session?: string; act?: (page: Page) => Promise<void>; tall?: boolean }
const STATES: Record<string, Setup> = {
  login: { path: "/login" },
  "login-errors": { path: "/login", act: async (page) => { await page.locator("[data-sign-in]").click(); await page.waitForTimeout(400) } },
  register: { path: "/register", tall: true },
  "register-weak": {
    path: "/register",
    tall: true,
    act: async (page) => {
      await page.locator("#register-name").fill("Nika Farahani")
      await page.locator("#register-email").fill("nika@example")
      await page.locator("#register-password").pressSequentially("Password1!")
      await page.locator("[data-register]").click()
      await page.waitForTimeout(500)
    },
  },
  forgot: { path: "/forgot-password" },
  "forgot-sent": { path: "/forgot-password", act: async (page) => { await page.locator("#forgot-email").fill("alex.morgan@example.com"); await page.locator("[data-send-reset]").click(); await page.locator("[data-demo-inbox]").waitFor() } },
  reset: { path: `/reset-password?token=${encodeURIComponent(reset.value)}`, act: async (page) => { await page.locator("#reset-password").pressSequentially("harbor-lamp"); await page.waitForTimeout(300) } },
  "reset-used": { path: "/reset-password?token=nope" },
  verify: { path: "/verify-email", session: flow({ email: "alex.morgan@example.com", inbox: { verify: { kind: "verify", value: "482913", until: SOON, known: true } } }) },
  "two-factor": { path: "/two-factor", session: flow({ email: "daniel@karvan.example", pending: { role: "admin", account: "stf-daniel-rezaei", remember: true, next: null }, inbox: { "two-factor": { kind: "two-factor", value: secondStep.value, until: SOON, known: true } } }) },
  magic: { path: "/magic-link" },
  "magic-sent": { path: "/magic-link", act: async (page) => { await page.locator("#magic-email").fill("sara.ahmadi@example.com"); await page.locator("[data-send-magic]").click(); await page.locator("[data-demo-inbox]").waitFor() } },
  "onboarding-1": { path: "/onboarding", role: ROLE("traveler", SARA_ID), act: async (page) => { await page.locator('[data-interest="cultural"]').click() } },
  "onboarding-2": { path: "/onboarding?step=2", role: ROLE("traveler", SARA_ID), act: async (page) => { await page.locator('[data-budget="1500-3000"]').click(); await page.locator('[data-pace="slow"]').click() } },
  "onboarding-3": { path: "/onboarding?step=3", role: ROLE("traveler", SARA_ID), tall: true },
  "home-for-you": { path: "/", role: ROLE("traveler", SARA_ID), act: async (page) => { await page.locator("[data-mini-tour]").first().waitFor(); await page.locator("[data-for-you]").evaluate((band) => band.scrollIntoView({ block: "center" })) } },
  forbidden: { path: "/admin", role: ROLE("traveler", SARA_ID) },
  "not-found": { path: "/no-such-road", tall: true },
  error: { path: "/500" },
  maintenance: { path: "/maintenance", tall: true },
  "coming-soon": { path: "/coming-soon", tall: true },
  offline: { path: "/offline", tall: true },
}

async function open({ width, theme = "light", reduced = false, state }: { width: number; theme?: string; reduced?: boolean; state: Setup }) {
  const height = width < 768 ? 844 : 900
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme, overlay, tokens, role, session }) => {
      if (sessionStorage.getItem("qa-seeded")) return
      sessionStorage.setItem("qa-seeded", "1")
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
      localStorage.setItem("karvan:demo-data", overlay)
      localStorage.setItem("karvan-auth-tokens", tokens)
      if (role) localStorage.setItem("karvan-role", role)
      if (session) sessionStorage.setItem("karvan-auth-flow", session)
    },
    { theme, overlay: OVERLAY, tokens: TOKENS, role: state.role ?? null, session: state.session ?? null },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_|Failed to load resource/.test(message.text())) problems.push(`${state.path} ${width}: ${message.text().slice(0, 200)}`)
  })
  page.on("pageerror", (error) => problems.push(`${state.path} ${width}: ${error.message.slice(0, 200)}`))
  return { context, page }
}

const settle = async (page: Page, ms = 600) => {
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(ms)
}

/** Every animation and transition that ends has ended (three seconds at most): axe reads words caught mid-fade as their blend with the page. */
const stillness = (page: Page) =>
  page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
          .map((animation) => animation.finished.catch(() => undefined)),
      ),
      new Promise((done) => setTimeout(done, 3000)),
    ]),
  )

async function visit(page: Page, state: Setup, lang: string) {
  await page.goto(`${BASE}${lang === "fa" ? "/fa" : ""}${state.path}`)
  await settle(page)
  if (state.act) await state.act(page)
  await settle(page, 400)
}

async function sheet(frames: Buffer[], name: string, columns: number, cell: number) {
  const metas = await Promise.all(frames.map(async (frame) => {
    const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 82 }).toBuffer()
    const meta = await sharp(buffer).metadata()
    return { buffer, height: meta.height ?? 0 }
  }))
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: (cell + 6) * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * (cell + 6) + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 82 })
    .toFile(`${OUT}/${name}.jpg`)
}

/** The page's frames, top to bottom, by the wheel. */
async function frames(page: Page, tall: boolean) {
  const shots = [await page.screenshot()]
  if (!tall) return shots
  const height = page.viewportSize()?.height ?? 900
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(20, height / 2)
    await page.mouse.wheel(0, height * 0.8)
    await page.waitForTimeout(700)
    if ((await page.evaluate(() => window.scrollY)) === before) break
    shots.push(await page.screenshot())
  }
  return shots
}

const WIDTHS = [390, 768, 1366, 1440, 1600]
if (mode === "matrix") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      const shots: Buffer[] = []
      let perCell = 1
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          const list = await frames(page, Boolean(state.tall) && width < 1366)
          perCell = Math.max(perCell, list.length)
          shots.push(...list)
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
          if (overflow > 0) problems.push(`${name} ${width} ${theme} ${lang}: scrolls sideways by ${overflow}px`)
          await context.close()
        }
      }
      const columns = Math.min(shots.length, width < 768 ? 8 : 4)
      await sheet(shots, `${name}-${width}`, columns, width < 768 ? 300 : 600)
      console.log(`${OUT}/${name}-${width}.jpg`)
    }
  }
} else if (mode === "motion") {
  // The quote turning: a frame every 150 ms from 7.8 s, around the eight-second turn.
  {
    const { context, page } = await open({ width: 1440, state: STATES.login as Setup })
    await visit(page, STATES.login as Setup, "en")
    await page.mouse.move(1400, 880)
    await page.waitForTimeout(7_400)
    const shots: Buffer[] = []
    for (let i = 0; i < 12; i++) {
      shots.push(await page.screenshot({ clip: { x: 0, y: 420, width: 792, height: 480 } }))
      await page.waitForTimeout(150)
    }
    await sheet(shots, "motion-quote", 4, 600)
    await context.close()
  }
  // An OTP sending itself: frames while typing the six digits and as the page leaves.
  {
    const state = STATES["two-factor"] as Setup
    const { context, page } = await open({ width: 1440, state })
    await visit(page, state, "fa")
    const shots: Buffer[] = []
    const box = page.locator("[data-auth-form='two-factor']")
    await page.locator("#two-factor-code").focus()
    const persian = [...secondStep.value].map((digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string)
    for (const [index, digit] of persian.entries()) {
      await page.keyboard.type(digit)
      // The sixth digit sends the code and the form leaves, so its frame is the page's.
      shots.push(index < 5 ? await box.screenshot() : await page.screenshot({ clip: { x: 0, y: 0, width: 800, height: 900 } }))
    }
    // Sent by itself on the sixth digit: the page as it leaves, the form's half (in Persian, the left).
    for (let i = 0; i < 4; i++) {
      await page.waitForTimeout(150)
      shots.push(await page.screenshot({ clip: { x: 0, y: 0, width: 800, height: 900 } }))
    }
    await sheet(shots, "motion-otp", 5, 600)
    await context.close()
  }
  // An onboarding step changing.
  {
    const state = STATES["onboarding-1"] as Setup
    const { context, page } = await open({ width: 1440, state })
    await visit(page, state, "en")
    await page.locator("[data-onboarding-next]").click()
    const shots: Buffer[] = []
    for (let i = 0; i < 8; i++) {
      shots.push(await page.screenshot({ clip: { x: 640, y: 0, width: 800, height: 900 } }))
      await page.waitForTimeout(70)
    }
    await sheet(shots, "motion-onboarding", 4, 600)
    await context.close()
  }
  console.log(`${OUT}/motion-*.jpg`)
} else if (mode === "axe") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  let serious = 0
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of [390, 1440]) {
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          await stillness(page)
          const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
          const bad = result.violations.filter((item) => item.impact === "serious" || item.impact === "critical")
          serious += bad.length
          for (const item of bad) {
            console.log(`${name} ${width} ${lang} ${theme}: ${item.id} ${item.nodes.slice(0, 3).map((node) => node.target.join(" ")).join(" | ")}`)
            const first = item.nodes[0]
            const related = [...(first?.any ?? []), ...(first?.all ?? [])].flatMap((check) => check.relatedNodes ?? []).map((node) => node.target.join(" "))
            console.log(`    why: ${(first?.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240)}${related.length > 0 ? ` | beside: ${related.slice(0, 3).join(" , ")}` : ""}`)
          }
          await context.close()
        }
      }
    }
    console.log(`${name}: done`)
  }
  console.log(`serious or critical: ${serious}`)
} else if (mode === "weight") {
  const shell = Number(args[0] ?? 0)
  const pages = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/two-factor", "/magic-link", "/onboarding", "/no-such-road", "/500", "/maintenance", "/coming-soon", "/offline"]
  for (const base of pages) {
    for (const path of [base, `/fa${base}`]) {
      for (const width of [1440, 390]) {
        const state = { path: base, role: base === "/onboarding" ? ROLE("traveler", SARA_ID) : undefined }
        const { context, page } = await open({ width, state })
        await context.addInitScript(() => {
          const w = window as unknown as { __lcp: number; __cls: number }
          w.__lcp = 0
          w.__cls = 0
          new PerformanceObserver((list) => { for (const entry of list.getEntries()) w.__lcp = entry.startTime }).observe({ type: "largest-contentful-paint", buffered: true })
          new PerformanceObserver((list) => { for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!entry.hadRecentInput) w.__cls += entry.value }).observe({ type: "layout-shift", buffered: true })
        })
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.waitForTimeout(800)
        const cdp = await context.newCDPSession(page)
        await cdp.send("Network.enable")
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
        const sizes = new Map<string, number>()
        const types = new Map<string, string>()
        cdp.on("Network.responseReceived", (event) => types.set(event.requestId, event.type))
        cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.waitForTimeout(1800)
        const result = await page.evaluate(() => ({ lcp: Math.round((window as unknown as { __lcp: number }).__lcp), cls: (window as unknown as { __cls: number }).__cls }))
        let js = 0
        let doc = 0
        for (const [id, size] of sizes) {
          if (types.get(id) === "Script") js += size
          if (types.get(id) === "Document") doc += size
        }
        console.log(`${path.padEnd(22)} ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - shell).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(5)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}`)
        await context.close()
      }
    }
  }
} else if (mode === "scrim") {
  // Light words on photographs (LESSONS P3.1): hide the words, read the brightest 5% of what's behind each block, and its contrast with the words' colour.
  const blocks: Record<string, string[]> = {
    login: [".auth-quote[data-shown] blockquote", ".auth-quote[data-shown] figcaption", ".auth-place", ".auth-logo"],
    register: [".auth-quote[data-shown] blockquote", ".auth-place"],
    "two-factor": [".auth-quote[data-shown] blockquote", ".auth-place"],
    "magic": [".auth-quote[data-shown] blockquote", ".auth-place"],
    forgot: [".auth-quote[data-shown] blockquote", ".auth-place"],
    verify: [".auth-quote[data-shown] blockquote", ".auth-place"],
    "reset-used": [".auth-quote[data-shown] blockquote", ".auth-place"],
    "onboarding-1": [".auth-quote[data-shown] blockquote", ".auth-place"],
    "not-found": [".system-code", ".system-hero-title", ".system-hero-lead", "[data-popular]"],
    "coming-soon": [".system-hero-title", ".system-hero-lead", ".system-countdown"],
  }
  const lum = (r: number, g: number, b: number) => {
    const c = [r, g, b].map((v) => {
      const s = v / 255
      return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * (c[0] as number) + 0.7152 * (c[1] as number) + 0.0722 * (c[2] as number)
  }
  const TEXT = lum(0xfb, 0xf8, 0xf3)
  for (const [name, selectors] of Object.entries(blocks)) {
    for (const width of [1440, 390]) {
      for (const lang of ["en", "fa"]) {
        const state = STATES[name] as Setup
        const { context, page } = await open({ width, state })
        await visit(page, state, lang)
        for (const selector of selectors) {
          const target = page.locator(selector).first()
          if (!(await target.isVisible().catch(() => false))) continue
          const box = await target.boundingBox()
          if (!box || box.width < 2) continue
          await page.addStyleTag({ content: `${selector}, ${selector} * { color: transparent !important; border-color: transparent !important; } ${selector} svg { opacity: 0 !important; }` })
          await page.waitForTimeout(150)
          const shot = await page.screenshot({ clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, width - box.x), height: box.height } })
          const { data, info } = await sharp(shot).raw().toBuffer({ resolveWithObject: true })
          const values: number[] = []
          for (let i = 0; i < data.length; i += info.channels) values.push(lum(data[i] as number, data[i + 1] as number, data[i + 2] as number))
          values.sort((a, b) => a - b)
          const bright = values[Math.floor(values.length * 0.95)] ?? 0
          const ratio = (TEXT + 0.05) / (bright + 0.05)
          console.log(`${name.padEnd(14)} ${width} ${lang} ${selector.padEnd(44)} ${ratio.toFixed(2)}${ratio < 4.5 ? "  LOW" : ""}`)
        }
        await context.close()
      }
    }
  }
} else if (mode === "og") {
  for (const [lang, title] of [["en", "Autumn in Kyoto: twelve slow days"], ["fa", "پاییز در کیوتو؛ دوازده روز آرام"]]) {
    const response = await fetch(`${BASE}/api/og?title=${encodeURIComponent(title as string)}&locale=${lang}`)
    writeFileSync(`${OUT}/og-${lang}.png`, Buffer.from(await response.arrayBuffer()))
    console.log(`${OUT}/og-${lang}.png ${response.status} ${response.headers.get("content-type")}`)
  }
  const manifest = await (await fetch(`${BASE}/manifest.webmanifest`)).json()
  const icons: Buffer[] = []
  for (const icon of manifest.icons as { src: string; type: string }[]) {
    if (icon.type !== "image/png") continue
    icons.push(Buffer.from(await (await fetch(`${BASE}${icon.src}`)).arrayBuffer()))
  }
  await sheet(icons, "manifest-icons", icons.length, 256)
  console.log(JSON.stringify(manifest, null, 1).slice(0, 900))
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
