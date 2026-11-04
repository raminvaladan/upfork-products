#!/usr/bin/env node
/**
 * Axe on P4d's routes at every width, both directions, light and dark, scrolled through, and with each dialog and drawer open. Too long for the suite:
 *
 *   node scripts/qa/editorial-axe.mjs [routes|dialogs]     against a server on :6602. Tile server blocked, so a map's own failure line is what's checked.
 */
import AxeBuilder from "@axe-core/playwright"
import { chromium } from "@playwright/test"

const BASE = process.env.BASE ?? "http://localhost:6602"
const WIDTHS = [390, 768, 1366, 1440, 1600]
const ROUTES = ["/journal", "/journal/three-days-in-isfahan", "/journal/how-to-read-a-cancellation-policy", "/about", "/contact", "/help", "/help/changes/cancellation-and-refunds", "/gift-cards", "/partners", "/careers", "/legal/terms", "/legal/privacy", "/legal/cookies", "/legal/booking-conditions", "/credits", "/sitemap"]
const [mode = "all"] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const found = new Map()
let runs = 0

async function open({ width, theme }) {
  const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, hasTouch: width < 768, isMobile: width < 768, serviceWorkers: "block" })
  await context.addInitScript(
    ({ theme }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme, preset: "firouzeh" }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    },
    { theme },
  )
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
  return { context, page }
}

const go = async (page, url) => {
  await page.goto(`${BASE}${url}`)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
}

async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((done) => setTimeout(done, 30))
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  })
  await page.waitForTimeout(150)
  // The header slides back in after a jump to the top, and halfway through it axe reads the logo as obscured (target-size, 2 px left). That's a moment, not the page: wait until it's on screen and still. On a loaded machine it can sit hidden for longer than a fixed wait before it starts.
  await page.waitForFunction(
    () =>
      new Promise((done) => {
        const y = () => document.querySelector(".site-header__logo")?.getBoundingClientRect().y
        const first = y()
        setTimeout(() => done(first === y() && (first ?? 0) >= 0), 200)
      }),
  )
}

async function check(page, label) {
  runs += 1
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  for (const item of violations) {
    if (item.impact !== "serious" && item.impact !== "critical") continue
    const key = `${item.id} ${item.nodes[0]?.target}`
    if (!found.has(key)) {
      found.set(key, `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 220)}`)
      console.log(found.get(key))
    }
  }
}

if (mode === "all" || mode === "routes") {
  const jobs = WIDTHS.flatMap((width) => ["light", "dark"].map((theme) => ({ width, theme })))
  let next = 0
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (next < jobs.length) {
        const { width, theme } = jobs[next++]
        const { context, page } = await open({ width, theme })
        for (const prefix of ["", "/fa"]) {
          for (const route of ROUTES) {
            await go(page, `${prefix}${route}`)
            await scrollThrough(page)
            await check(page, `${prefix}${route} ${width} ${theme}`)
          }
        }
        await context.close()
      }
    }),
  )
}
if (mode === "all" || mode === "dialogs") {
  for (const width of [390, 1440]) {
    for (const theme of ["light", "dark"]) {
      for (const prefix of ["", "/fa"]) {
        const { context, page } = await open({ width, theme })
        const label = (name) => `${name} ${prefix || "/en"} ${width} ${theme}`
        await go(page, `${prefix}/contact`)
        await page.locator("[data-open-slots]").click()
        await page.locator("[data-video-slots]").waitFor({ state: "visible" })
        await page.waitForTimeout(350)
        await check(page, label("video slots"))
        await page.keyboard.press("Escape")
        await page.locator("[data-open-concierge]").click()
        await page.locator('[role="dialog"]').first().waitFor({ state: "visible" })
        await page.waitForTimeout(350)
        await check(page, label("concierge"))
        await go(page, `${prefix}/careers`)
        await page.locator("[data-role-row]").first().click()
        await page.locator("[data-role-drawer]").waitFor({ state: "visible" })
        await page.waitForTimeout(350)
        await check(page, label("role drawer"))
        await go(page, `${prefix}/gift-cards`)
        await page.locator("[data-gift-when]").click()
        await page.locator('[data-slot="popover-content"] button[data-day]').first().waitFor({ state: "visible" })
        await page.waitForTimeout(250)
        await check(page, label("gift calendar"))
        await go(page, `${prefix}/journal/three-days-in-isfahan`)
        const photo = page.locator("[data-gallery-photo]").first()
        await photo.scrollIntoViewIfNeeded()
        await photo.click()
        await page.locator(".yarl__root").first().waitFor({ state: "visible" })
        await page.waitForTimeout(350)
        await check(page, label("gallery"))
        await context.close()
      }
    }
  }
}
await browser.close()
console.log(`${runs} runs, ${found.size} serious or critical`)
process.exit(found.size > 0 ? 1 : 0)
