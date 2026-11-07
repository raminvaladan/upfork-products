#!/usr/bin/env node
/**
 * P6b's proof, in installed Chrome, against a server on :6602 (P6a's account.mts, with P6b's pages). Sheets and frames land in
 * .cache/qa/p6b. Run with tsx: the overlays it hands the browser (an account with nothing in it, an account made here) are made by the
 * app's own code.
 *
 *   npx tsx scripts/qa/account-p6b.mts matrix [state...]   each state at 390/768/1366/1440/1600 x light/dark x en/fa, scrolled by mouse.wheel
 *   npx tsx scripts/qa/account-p6b.mts motion              frames: a card added and made default, a reward redeemed, a message sent
 *   npx tsx scripts/qa/account-p6b.mts axe [state...]      axe at each width, both directions, light and dark, errors and steps showing
 *   npx tsx scripts/qa/account-p6b.mts weight <shell KB>   JS, document, LCP, CLS on next start, both languages, 390 and 1440, warmed
 */
import { existsSync, mkdirSync, statSync } from "node:fs"

import AxeBuilder from "@axe-core/playwright"
import { chromium, type Page } from "@playwright/test"
import sharp from "sharp"

import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { SARA_ID } from "../../src/lib/mock/ids"
import { register } from "../../src/lib/auth/accounts"
import { stepOf, totpAt } from "../../src/lib/auth/totp"

const BASE = process.env.BASE ?? "http://localhost:6602"
const OUT = ".cache/qa/p6b"
mkdirSync(OUT, { recursive: true })
const [mode = "matrix", ...args] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const problems: string[] = []
// Each problem is printed the moment it's found, so a run that dies still leaves what it saw.
const keep = problems.push.bind(problems)
problems.push = (...items: string[]) => {
  for (const item of items) console.log(`problem: ${item}`)
  return keep(...items)
}

resetOverlay()
const OVERLAY = JSON.stringify(readOverlay())
const ROLE = (role: string, account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const SARA = ROLE("traveler", SARA_ID)
/** A traveler made in this browser with nothing booked: the overlay holds only their customer row. */
const NEWCOMER_ID = "cus-vqa0001"
const NEWCOMER_OVERLAY = JSON.stringify({ v: 1, collections: { customers: { created: { [NEWCOMER_ID]: { id: NEWCOMER_ID, name: { en: "Alex Morgan", fa: "Alex Morgan" }, email: "alex.morgan@example.com", phone: "+44 20 7946 0000", countryCode: "gb", city: { en: "", fa: "" }, locale: "en", currency: "USD", avatarSeed: NEWCOMER_ID, tags: [], preferences: { styles: [], note: null }, referredBy: null, source: "direct", createdAt: "2026-11-01T10:00:00.000Z", deactivated: false } }, patched: {}, removed: [] } } })

type Setup = { path: string; role?: string; overlay?: string; act?: (page: Page) => Promise<void>; tall?: boolean; rail?: boolean; wait?: string }
const NEWCOMER = ROLE("traveler", NEWCOMER_ID)
// An account made here, for the password form: the app's own register, verified.
resetOverlay()
const made = await register({ name: "Alex Morgan", email: "alex.morgan@example.com", password: "saffron-kite-harbor-lamp", country: "gb", marketing: false, locale: "en", currency: "USD" })
if (!made.ok) throw new Error("register")
const NEWCOMER_ACCOUNT_OVERLAY = JSON.stringify(readOverlay())
// Signed in as the account register made: its customer id is fresh, not NEWCOMER_ID.
const MADE = ROLE("traveler", made.account.customer)
resetOverlay()
const AVATAR_FILE = { name: "me.png", mimeType: "image/png", buffer: await sharp({ create: { width: 900, height: 600, channels: 3, background: { r: 196, g: 120, b: 76 } } }).composite([{ input: Buffer.from('<svg width="900" height="600"><circle cx="450" cy="260" r="150" fill="#2f5d62"/><rect x="250" y="400" width="400" height="200" rx="80" fill="#2f5d62"/></svg>'), top: 0, left: 0 }]).png().toBuffer() }
const tick = async (page: Page, ms = 250) => page.waitForTimeout(ms)
const STATES: Record<string, Setup> = {
  wishlist: { path: "/account/wishlist", role: SARA, tall: true, wait: "[data-wishlist-page]", act: async (page) => { await page.evaluate(() => localStorage.setItem("karvan-wishlist", JSON.stringify({ state: { ids: ["tr-kerala-backwaters-and-tea-hills", "tr-patagonia-w-trek"], places: ["kyoto", "petra"] }, version: 0 }))); await page.reload(); await page.locator("[data-loose]").waitFor() } },
  "wishlist-new": { path: "/account/wishlist", role: SARA, wait: "[data-wishlist-page]", act: async (page) => { await page.locator("[data-collection-new]").click(); await page.locator("[data-collection-name]").fill("Honeymoon ideas") } },
  "wishlist-empty": { path: "/account/wishlist", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, wait: '[data-empty="wishlist"]' },
  collection: { path: "/account/wishlist/col-s7k3wq", role: SARA, tall: true, wait: '[data-collection-page="col-s7k3wq"] [data-saved]' },
  "collection-note": { path: "/account/wishlist/col-s7k3wq", role: SARA, tall: true, wait: '[data-collection-page="col-s7k3wq"] [data-saved]', act: async (page) => { await page.locator("[data-note-add]").first().click(); await page.locator("[data-rename-open]").click() } },
  "collection-missing": { path: "/account/wishlist/col-zzzz99", role: SARA, wait: '[data-empty="collection-missing"]' },
  payments: { path: "/account/payments", role: SARA, tall: true, wait: "[data-history]" },
  "payments-add": { path: "/account/payments", role: SARA, wait: "[data-wallet]", act: async (page) => { await page.locator("[data-add-card]").click(); const d = page.locator("[data-add-card-dialog]"); await d.waitFor(); await d.locator('[data-card-field="number"]').pressSequentially("4242 4242 4242 4242"); await d.locator('[data-card-field="name"]').fill("ALEX MORGAN"); await d.locator('[data-card-field="expiry"]').pressSequentially("0931"); await tick(page, 500) } },
  "payments-add-errors": { path: "/account/payments", role: SARA, wait: "[data-wallet]", act: async (page) => { await page.locator("[data-add-card]").click(); await page.locator("[data-add-card-save]").click(); await tick(page) } },
  "payments-filters": { path: "/account/payments?status=succeeded&method=bank_transfer", role: SARA, tall: true, wait: "[data-filters]" },
  "payments-empty": { path: "/account/payments", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, tall: true, wait: '[data-empty="cards"]' },
  rewards: { path: "/account/rewards", role: SARA, tall: true, wait: "[data-rewards-page]" },
  "rewards-ask": { path: "/account/rewards", role: SARA, wait: "[data-catalog]", act: async (page) => { await page.locator('[data-redeem-open="credit-50"]').click(); await page.locator('[data-redeem="credit-50"]').scrollIntoViewIfNeeded() } },
  "rewards-done": { path: "/account/rewards", role: SARA, wait: "[data-catalog]", act: async (page) => { await page.locator('[data-redeem-open="credit-50"]').click(); await page.locator("[data-redeem-yes]").click(); await page.locator("[data-voucher-code]").waitFor(); await page.locator('[data-redeem="credit-50"]').scrollIntoViewIfNeeded() } },
  "rewards-empty": { path: "/account/rewards", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, tall: true, wait: "[data-rewards-page]" },
  reviews: { path: "/account/reviews", role: SARA, tall: true, wait: "[data-reviews-page]" },
  "reviews-compose": { path: "/account/reviews", role: SARA, tall: true, wait: "[data-review-todo]", act: async (page) => { await page.locator("[data-review-write]").first().click(); await page.locator('[data-review-anonymous] input').check() } },
  "reviews-edit": { path: "/account/reviews", role: SARA, tall: true, wait: "[data-review-edit]", act: async (page) => { await page.locator("[data-review-edit]").first().click() } },
  "reviews-empty": { path: "/account/reviews", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, wait: '[data-empty="reviews"]' },
  travelers: { path: "/account/travelers", role: SARA, tall: true, wait: "[data-travelers-page]" },
  "travelers-add": { path: "/account/travelers", role: SARA, tall: true, wait: "[data-profile-add]", act: async (page) => { await page.locator("[data-profile-add]").click(); await page.locator("[data-profile-save]").click(); await tick(page) } },
  "vault-add": { path: "/account/travelers", role: SARA, tall: true, wait: "[data-doc-add]", act: async (page) => { await page.locator("[data-doc-add]").click(); await page.locator("[data-doc-file]").setInputFiles({ name: "scan.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(6 * 1024 * 1024, 1) }); await page.locator("[data-doc-form]").scrollIntoViewIfNeeded() } },
  "travelers-empty": { path: "/account/travelers", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, wait: '[data-empty="travelers"]' },
  messages: { path: "/account/messages", role: SARA, wait: "[data-threads]" },
  "messages-new": { path: "/account/messages", role: SARA, wait: "[data-threads]", act: async (page) => { await page.locator("[data-thread-new]").click(); await page.locator("[data-thread-send]").click(); await tick(page) } },
  "messages-empty": { path: "/account/messages", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, wait: '[data-empty="inbox"]' },
  thread: { path: "/account/messages/TCK-1003", role: SARA, tall: true, wait: "[data-thread-page] [data-message]" },
  "thread-resolved": { path: "/account/messages/TCK-1002", role: SARA, tall: true, wait: "[data-resolved]" },
  "thread-missing": { path: "/account/messages/TCK-9998", role: SARA, wait: '[data-empty="thread-missing"]' },
  notifications: { path: "/account/notifications", role: SARA, tall: true, wait: "[data-day]" },
  "notifications-empty": { path: "/account/notifications", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, tall: true, wait: '[data-empty="notifications"]' },
  profile: { path: "/account/settings/profile", role: SARA, tall: true, wait: '[data-settings-page="profile"]' },
  "profile-crop": { path: "/account/settings/profile", role: SARA, wait: "[data-avatar-input]", act: async (page) => { await page.locator("[data-avatar-input]").setInputFiles(AVATAR_FILE); await page.locator("[data-avatar-crop] img").waitFor(); await page.locator("[data-avatar-zoom]").fill("1.6"); await tick(page, 500) } },
  security: { path: "/account/settings/security", role: SARA, tall: true, wait: '[data-settings-page="security"]' },
  "security-scan": { path: "/account/settings/security", role: SARA, tall: true, wait: "[data-two-step-on]", act: async (page) => { await page.locator("[data-two-step-on]").click(); await page.locator("[data-totp-secret]").waitFor(); await tick(page, 600) } },
  "security-code": { path: "/account/settings/security", role: SARA, tall: true, wait: "[data-two-step-on]", act: async (page) => { await page.locator("[data-two-step-on]").click(); await page.locator("[data-setup-next]").click(); await page.locator("[data-demo-totp]").waitFor() } },
  "security-codes": { path: "/account/settings/security", role: SARA, tall: true, wait: "[data-two-step-on]", act: async (page) => { await page.locator("[data-two-step-on]").click(); const secret = ((await page.locator("[data-totp-secret]").textContent()) ?? "").replace(/\s/g, ""); await page.locator("[data-setup-next]").click(); await page.locator("#setup-code").pressSequentially(totpAt(secret, stepOf(Date.now()))); await page.locator("[data-recovery-codes]").waitFor() } },
  "security-on": { path: "/account/settings/security", role: SARA, tall: true, wait: "[data-two-step-on]", act: async (page) => { await page.locator("[data-two-step-on]").click(); const secret = ((await page.locator("[data-totp-secret]").textContent()) ?? "").replace(/\s/g, ""); await page.locator("[data-setup-next]").click(); await page.locator("#setup-code").pressSequentially(totpAt(secret, stepOf(Date.now()))); await page.locator("[data-codes-kept]").check(); await page.locator("[data-setup-finish]").click(); await page.locator('[data-two-step="on"]').waitFor(); await page.locator("[data-two-step-off]").click(); await page.locator("[data-two-step-off-confirm]").click() } },
  "security-own": { path: "/account/settings/security", role: MADE, overlay: NEWCOMER_ACCOUNT_OVERLAY, tall: true, wait: '[data-password-card="own"]', act: async (page) => { await page.locator("#password-new").fill("Password1!"); await page.locator("[data-password-save]").click(); await tick(page) } },
  preferences: { path: "/account/settings/preferences", role: SARA, tall: true, wait: '[data-settings-page="preferences"]' },
  privacy: { path: "/account/settings/privacy", role: SARA, wait: '[data-settings-page="privacy"]' },
  "privacy-what": { path: "/account/settings/privacy", role: NEWCOMER, overlay: NEWCOMER_OVERLAY, tall: true, wait: "[data-delete-start]", act: async (page) => { await page.locator("[data-delete-start]").click() } },
  "privacy-type": { path: "/account/settings/privacy", role: SARA, tall: true, wait: "[data-delete-start]", act: async (page) => { await page.locator("[data-delete-start]").click(); await page.locator("[data-delete-next]").click(); await page.locator("[data-delete-word]").fill("DEL") } },
  staff: { path: "/account/rewards", role: ROLE("admin", "stf-daniel-rezaei"), wait: '[data-account-state="staff"]' },
}

async function open({ width, theme = "light", reduced = false, state }: { width: number; theme?: string; reduced?: boolean; state: Setup }) {
  const height = width < 768 ? 844 : 900
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: reduced ? "reduce" : "no-preference", hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme, overlay, role, rail }) => {
      if (sessionStorage.getItem("qa-seeded")) return
      sessionStorage.setItem("qa-seeded", "1")
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
      localStorage.setItem("karvan:demo-data", overlay)
      if (role) localStorage.setItem("karvan-role", role)
      if (rail) localStorage.setItem("karvan-account-rail", "1")
    },
    { theme, overlay: state.overlay ?? OVERLAY, role: state.role ?? null, rail: Boolean(state.rail) },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|ERR_|Failed to load resource/.test(message.text())) problems.push(`${state.path} ${width}: ${message.text().slice(0, 240)}`)
  })
  page.on("pageerror", (error) => problems.push(`${state.path} ${width}: ${error.message.slice(0, 240)}`))
  return { context, page }
}

const settle = async (page: Page, ms = 600) => {
  await page.waitForLoadState("load", { timeout: 30_000 }).catch(() => undefined)
  await page.evaluate(() => document.fonts.ready)
  // Pictures in view have arrived and faded in, so a sheet shows the page, not its blur-up.
  await page.waitForFunction(() => [...document.images].filter((image) => image.getBoundingClientRect().top < window.innerHeight * 2 && image.loading !== "lazy").every((image) => image.complete), undefined, { timeout: 15_000 }).catch(() => undefined)
  await page.waitForTimeout(ms)
}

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
  if (state.wait) await page.locator(state.wait).first().waitFor({ timeout: 30_000 }).catch(() => problems.push(`${state.path} ${lang}: never showed ${state.wait}`))
  if (state.act) await state.act(page).catch((error: Error) => problems.push(`${state.path} ${lang}: act failed: ${error.message.slice(0, 160)}`))
  await settle(page, 700)
}

async function sheet(frames: Buffer[], name: string, columns: number, cell: number) {
  const metas = await Promise.all(
    frames.map(async (frame) => {
      const buffer = await sharp(frame).resize({ width: cell }).jpeg({ quality: 82 }).toBuffer()
      const meta = await sharp(buffer).metadata()
      return { buffer, height: meta.height ?? 0 }
    }),
  )
  const cellH = Math.max(...metas.map((item) => item.height)) + 6
  const rows = Math.ceil(metas.length / columns)
  await sharp({ create: { width: (cell + 6) * columns, height: cellH * rows, channels: 3, background: { r: 120, g: 120, b: 120 } } })
    .composite(metas.map((item, index) => ({ input: item.buffer, left: (index % columns) * (cell + 6) + 3, top: Math.floor(index / columns) * cellH + 3 })))
    .jpeg({ quality: 82 })
    .toFile(`${OUT}/${name}.jpg`)
}

/** The page's frames, top to bottom, by the wheel (BUILD-RULES: never an instant scrollTo). */
async function frames(page: Page, tall: boolean) {
  const shots = [await page.screenshot()]
  if (!tall) return shots
  const height = page.viewportSize()?.height ?? 900
  for (let i = 0; i < 4; i++) {
    const before = await page.evaluate(() => window.scrollY)
    await page.mouse.move(Math.min(700, (page.viewportSize()?.width ?? 400) / 2), height / 2)
    await page.mouse.wheel(0, height * 0.8)
    await page.waitForTimeout(700)
    if ((await page.evaluate(() => window.scrollY)) === before) break
    shots.push(await page.screenshot())
  }
  return shots
}

const WIDTHS = (process.env.QA_WIDTHS ?? "390,768,1366,1440,1600").split(",").map(Number)
if (mode === "matrix") {
  // QA_SINCE (epoch ms) skips a sheet already drawn after it, and QA_REVERSE walks the states from the end: two runs can share the work.
  const since = Number(process.env.QA_SINCE ?? 0)
  const listed = args.length > 0 ? args : Object.keys(STATES)
  const names = process.env.QA_REVERSE ? [...listed].reverse() : listed
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      const file = `${OUT}/${name}-${width}.jpg`
      if (since > 0 && existsSync(file) && statSync(file).mtimeMs > since) continue
      const shots: Buffer[] = []
      for (const lang of ["en", "fa"]) {
        for (const theme of ["light", "dark"]) {
          const { context, page } = await open({ width, theme, state })
          await visit(page, state, lang)
          shots.push(...(await frames(page, Boolean(state.tall))))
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
  // A card added and made the default, a reward redeemed, a thread's message sent: frames from the press, at 1440 and 390.
  const run = async (name: string, state: Setup, width: number, lang: string, steps: (page: Page, shot: () => Promise<void>) => Promise<void>, clip?: (page: Page) => Promise<{ x: number; y: number; width: number; height: number } | undefined>) => {
    const { context, page } = await open({ width, state })
    await visit(page, state, lang)
    const shots: Buffer[] = []
    const shot = async () => {
      const box = clip ? await clip(page) : undefined
      shots.push(await page.screenshot(box ? { clip: box } : {}))
    }
    await steps(page, shot)
    await sheet(shots, `motion-${name}-${width}-${lang}`, Math.min(4, shots.length), width < 768 ? 300 : 600)
    console.log(`${OUT}/motion-${name}-${width}-${lang}.jpg (${shots.length} frames)`)
    await context.close()
  }
  const burst = async (shot: () => Promise<void>, count: number, ms: number, page: Page) => {
    for (let i = 0; i < count; i++) {
      await shot()
      await page.waitForTimeout(ms)
    }
  }
  for (const [width, lang] of [[1440, "en"], [390, "fa"]] as const) {
    await run("card", STATES.payments as Setup, width, lang, async (page, shot) => {
      await page.locator("[data-wallet]").scrollIntoViewIfNeeded()
      await shot()
      await page.locator("[data-add-card]").click()
      const dialog = page.locator("[data-add-card-dialog]")
      await dialog.waitFor()
      await shot()
      await dialog.locator('[data-card-field="number"]').pressSequentially("4242 4242 4242 4242", { delay: 25 })
      await shot()
      await dialog.locator('[data-card-field="name"]').fill("ALEX MORGAN")
      await dialog.locator('[data-card-field="expiry"]').pressSequentially("0931")
      await dialog.locator('[data-card-field="cvc"]').focus()
      await page.waitForTimeout(450)
      await shot()
      await dialog.locator('[data-card-field="cvc"]').pressSequentially("123")
      await dialog.locator("[data-add-card-save]").click()
      await burst(shot, 3, 120, page)
      const id = await page.locator("[data-card]:not([data-default])").last().getAttribute("data-card")
      const added = page.locator(`[data-card="${id}"]`)
      await added.scrollIntoViewIfNeeded()
      await added.locator("[data-make-default]").click()
      await burst(shot, 3, 120, page)
      await added.locator("[data-default-chip]").waitFor()
      await shot()
    })
    await run("redeem", STATES.rewards as Setup, width, lang, async (page, shot) => {
      const card = page.locator('[data-redeem="credit-50"]')
      await card.scrollIntoViewIfNeeded()
      await shot()
      await card.locator("[data-redeem-open]").click()
      await shot()
      await card.locator("[data-redeem-yes]").click()
      await burst(shot, 5, 90, page)
      await page.locator("[data-tier-hero], .tier-hero").first().scrollIntoViewIfNeeded()
      await shot()
    }, async (page) => {
      const box = await page.locator('[data-redeem="credit-50"]').boundingBox()
      return box ? { x: 0, y: Math.max(0, box.y - 60), width: page.viewportSize()?.width ?? 1440, height: Math.min(560, box.height + 120) } : undefined
    })
    await run("message", STATES.thread as Setup, width, lang, async (page, shot) => {
      await page.locator("[data-message-input]").scrollIntoViewIfNeeded()
      await shot()
      await page.locator("[data-quick-reply]").first().click()
      await shot()
      await page.locator("[data-message-send]").click()
      await burst(shot, 6, 400, page)
    })
  }
} else if (mode === "axe") {
  const names = args.length > 0 ? args : Object.keys(STATES)
  let serious = 0
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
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
            console.log(`    why: ${(first?.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 240)}`)
          }
          await context.close()
        }
      }
    }
    console.log(`${name}: done`)
  }
  console.log(`serious or critical: ${serious}`)
} else if (mode === "scan") {
  // Sideways scroll and console errors only, no pictures: light theme, both languages, every width.
  const names = args.length > 0 ? args : Object.keys(STATES)
  for (const name of names) {
    const state = STATES[name] as Setup
    for (const width of WIDTHS) {
      for (const lang of ["en", "fa"]) {
        const { context, page } = await open({ width, state })
        await visit(page, state, lang)
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (overflow > 0) problems.push(`${name} ${width} ${lang}: scrolls sideways by ${overflow}px`)
        await context.close()
      }
    }
    console.log(`${name}: scanned`)
  }
} else if (mode === "weight") {
  const shell = Number(args[0] ?? 0)
  const pages: [string, string][] = [
    ["/account/wishlist", "[data-boards]"],
    ["/account/wishlist/col-s7k3wq", "[data-saved]"],
    ["/account/payments", "[data-history]"],
    ["/account/rewards", "[data-catalog]"],
    ["/account/reviews", "[data-published]"],
    ["/account/travelers", "[data-people]"],
    ["/account/messages", "[data-threads]"],
    ["/account/messages/TCK-1003", "[data-thread-page] [data-message]"],
    ["/account/notifications", "[data-day]"],
    ["/account/settings/profile", '[data-settings-page="profile"]'],
    ["/account/settings/security", '[data-settings-page="security"]'],
    ["/account/settings/preferences", '[data-settings-page="preferences"]'],
    ["/account/settings/privacy", '[data-settings-page="privacy"]'],
  ]
  for (const [base, wait] of pages) {
    for (const path of [base, `/fa${base}`]) {
      for (const width of [1440, 390]) {
        const state = { path: base, role: SARA }
        const { context, page } = await open({ width, state })
        await context.addInitScript(() => {
          const w = window as unknown as { __lcp: number; __cls: number; __shifts: string[] }
          w.__lcp = 0
          w.__cls = 0
          w.__shifts = []
          new PerformanceObserver((list) => { for (const entry of list.getEntries()) w.__lcp = entry.startTime }).observe({ type: "largest-contentful-paint", buffered: true })
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node?: Node }[] })[]) {
              if (entry.hadRecentInput) continue
              w.__cls += entry.value
              w.__shifts.push(`${entry.value.toFixed(5)} ${(entry.sources ?? []).map((source) => (source.node as Element | undefined)?.className?.toString().slice(0, 40) ?? "?").join(",")}`)
            }
          }).observe({ type: "layout-shift", buffered: true })
        })
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.locator(wait).first().waitFor({ timeout: 30_000 })
        await page.waitForTimeout(800)
        const cdp = await context.newCDPSession(page)
        await cdp.send("Network.enable")
        await cdp.send("Network.setCacheDisabled", { cacheDisabled: true })
        const sizes = new Map<string, number>()
        const types = new Map<string, string>()
        cdp.on("Network.responseReceived", (event) => types.set(event.requestId, event.type))
        cdp.on("Network.loadingFinished", (event) => sizes.set(event.requestId, event.encodedDataLength))
        await page.goto(`${BASE}${path}`, { waitUntil: "load" })
        await page.locator(wait).first().waitFor({ timeout: 30_000 })
        await page.waitForTimeout(2000)
        const result = await page.evaluate(() => ({ lcp: Math.round((window as unknown as { __lcp: number }).__lcp), cls: (window as unknown as { __cls: number }).__cls, shifts: (window as unknown as { __shifts: string[] }).__shifts }))
        let js = 0
        let doc = 0
        let data = 0
        for (const [id, size] of sizes) {
          if (types.get(id) === "Script") js += size
          if (types.get(id) === "Document") doc += size
          if (types.get(id) === "Fetch" || types.get(id) === "XHR") data += size
        }
        console.log(`${path.padEnd(34)} ${String(width).padEnd(4)}  js ${(js / 1024).toFixed(1).padStart(6)}  over shell ${(js / 1024 - shell).toFixed(1).padStart(6)}  doc ${(doc / 1024).toFixed(1).padStart(5)}  data ${(data / 1024).toFixed(1).padStart(5)}  LCP ${String(result.lcp).padStart(5)}  CLS ${result.cls.toFixed(5)}  ${result.shifts.join(" | ").slice(0, 160)}`)
        await context.close()
      }
    }
  }
}

await browser.close()
console.log(problems.length > 0 ? problems.join("\n") : "no console errors, no sideways scroll")
process.exit(0)
