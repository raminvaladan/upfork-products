#!/usr/bin/env node
/**
 * Axe on P4c's seven routes at every width, both directions, light and dark, scrolled through, and with each dialog open; and once over /tours and a tour page in dark with their dialogs, which P4b ran only in light at the top of the page.
 * Too long for the suite: `node scripts/qa/discover-axe.mjs [routes|dialogs|tours]` against a fixture server on :6602 (a Demo Navigator isn't needed, but the fixture page is). Tile server blocked, as a failure case and to keep it quick.
 */
import AxeBuilder from "@axe-core/playwright"
import { chromium } from "@playwright/test"

const BASE = process.env.BASE ?? "http://localhost:6602"
const WIDTHS = [390, 768, 1366, 1440, 1600]
const TRIO = "persian-heartland,kyoto-autumn-colours,swiss-alps-family"
const ROUTES = ["/destinations", "/destinations/isfahan", "/destinations/ha-long-bay", "/travel-styles/family", "/deals", "/plan-a-trip", `/compare?tours=${TRIO}`, "/track-booking?samples=1"]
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
  await page.waitForTimeout(350)
}

async function check(page, label) {
  runs += 1
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  for (const item of violations) {
    if (item.impact !== "serious" && item.impact !== "critical") continue
    const key = `${item.id} ${item.nodes[0]?.target}`
    if (!found.has(key)) found.set(key, `${label}: ${item.id} [${item.impact}] ${item.nodes.length} node(s) ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 200)}`)
  }
}

if (mode === "all" || mode === "routes") {
  for (const width of WIDTHS) {
    for (const theme of ["light", "dark"]) {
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
  }
}

if (mode === "all" || mode === "dialogs") {
  // Each dialog on these pages, open, in both modes and directions.
  for (const theme of ["light", "dark"]) {
    for (const prefix of ["", "/fa"]) {
      const label = `${prefix || "/en"} ${theme}`
      {
        const { context, page } = await open({ width: 1440, theme })
        await go(page, `${prefix}/destinations/kyoto`)
        await page.locator("[data-gallery-photo='0']").scrollIntoViewIfNeeded()
        await page.locator("[data-gallery-photo='0']").click()
        await page.locator(".yarl__root").waitFor()
        await page.waitForTimeout(400)
        await check(page, `lightbox ${label}`)
        await page.keyboard.press("Escape")
        await page.locator("[data-quick-facts] [data-mini-select] button").click()
        await check(page, `city list ${label}`)
        await context.close()
      }
      {
        const { context, page } = await open({ width: 390, theme })
        await go(page, `${prefix}/plan-a-trip`)
        await page.locator("[data-plan-summary-open]").click()
        await page.locator("[data-plan-sheet]").waitFor()
        await page.waitForTimeout(400)
        await check(page, `plan summary sheet ${label}`)
        await context.close()
      }
      {
        const { context, page } = await open({ width: 1440, theme })
        await go(page, `${prefix}/plan-a-trip`)
        await page.locator("[data-place='kyoto']").click()
        await page.locator("[data-plan-next]").click()
        await page.locator("[data-plan-step='when'] input[type='radio']").first().check()
        await page.locator("[data-plan-calendar] [role='grid']").waitFor({ timeout: 30_000 })
        await check(page, `plan calendar ${label}`)
        await context.close()
      }
      {
        const { context, page } = await open({ width: 1440, theme })
        await go(page, `${prefix}/compare?tours=persian-heartland`)
        await page.locator("[data-open-add]").first().click()
        await page.locator("[data-add-tour]").first().waitFor()
        await check(page, `compare add ${label}`)
        await page.keyboard.press("Escape")
        await page.locator("[data-add-tour]").first().waitFor({ state: "detached" })
        await context.close()
      }
      {
        const { context, page } = await open({ width: 1440, theme })
        await go(page, `${prefix}/plan-a-trip`)
        await page.locator("#plan-tab-ai").click()
        await page.locator("[data-plan-example]").first().click()
        await page.locator("[data-plan-draft]").click()
        await page.locator("[data-plan-draft-result]").waitFor({ timeout: 30_000 })
        await check(page, `plan draft ${label}`)
        await context.close()
      }
      {
        const { context, page } = await open({ width: 1440, theme })
        for (const sample of ["pending", "cancelled_pending", "completed"]) {
          await go(page, `${prefix}/track-booking?samples=1`)
          await page.locator(`[data-sample="${sample}"]`).click()
          await page.locator("[data-track-status]").waitFor()
          await check(page, `track ${sample} ${label}`)
          await page.locator("[data-track-leave]").click()
        }
        await context.close()
      }
      {
        const { context, page } = await open({ width: 1440, theme })
        await go(page, `${prefix}/plan-a-trip`)
        await page.locator("[data-plan-next]").click()
        await check(page, `plan errors ${label}`)
        await context.close()
      }
    }
  }
}

if (mode === "all" || mode === "tours") {
  // What P4b couldn't: the tours pages in dark, scrolled through, with every dialog open.
  for (const prefix of ["", "/fa"]) {
    for (const width of [1440, 1366, 390]) {
      const { context, page } = await open({ width, theme: "dark" })
      for (const route of ["/tours", "/tours?view=map", "/tours/persian-heartland"]) {
        await go(page, `${prefix}${route}`)
        await scrollThrough(page)
        await check(page, `${prefix}${route} ${width} dark`)
      }
      await context.close()
    }
    // Quick view and the filter sheet.
    {
      const { context, page } = await open({ width: 1440, theme: "dark" })
      await go(page, `${prefix}/tours`)
      await page.locator("[data-quick-view]").first().click()
      await page.getByRole("dialog").first().waitFor()
      await page.waitForTimeout(500)
      await check(page, `quick view ${prefix} dark`)
      await context.close()
    }
    {
      const { context, page } = await open({ width: 390, theme: "dark" })
      await go(page, `${prefix}/tours`)
      await page.locator("[data-open-filters]").click()
      await page.getByRole("dialog").first().waitFor()
      await page.waitForTimeout(500)
      await check(page, `filter sheet ${prefix} dark`)
      await context.close()
    }
    {
      const { context, page } = await open({ width: 1440, theme: "dark" })
      await go(page, `${prefix}/tours/persian-heartland`)
      await page.locator("[data-gallery-photo='0']").click()
      await page.locator(".yarl__root").waitFor()
      await page.waitForTimeout(500)
      await check(page, `tour lightbox ${prefix} dark`)
      await page.keyboard.press("Escape")
      await context.close()
    }
    {
      const { context, page } = await open({ width: 390, theme: "dark" })
      await go(page, `${prefix}/tours/persian-heartland`)
      await page.locator("[data-booking-bar] button, #dock-page-bar button").first().click()
      await page.getByRole("dialog").first().waitFor()
      await page.waitForTimeout(500)
      await check(page, `booking sheet ${prefix} dark`)
      await context.close()
    }
  }
}

await browser.close()
console.log(`${runs} axe runs`)
if (found.size === 0) console.log("no serious or critical")
else for (const line of found.values()) console.log(line)
