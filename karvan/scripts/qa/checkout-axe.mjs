#!/usr/bin/env node
/**
 * Axe on every state of P5a's three routes at every width, both directions, light and dark, with each dialog open and with errors showing. Too long for the suite: `node scripts/qa/checkout-axe.mjs [width...]` against a server on :6602. Prints a line per finding and the number of runs.
 */
import AxeBuilder from "@axe-core/playwright"
import { chromium } from "@playwright/test"

const BASE = process.env.BASE ?? "http://localhost:6602"
const WIDTHS = process.argv.slice(2).map(Number).filter(Boolean)
const TOUR = "persian-heartland"
const browser = await chromium.launch({ channel: "chrome" })
const found = new Map()
let runs = 0

const person = (key, given, patch = {}) => ({ key, kind: "adult", savedId: null, title: "ms", givenName: given, familyName: "Morgan", gender: "female", dateOfBirth: "1988-05-01", nationality: "gb", passportNumber: "X1234567", passportExpiry: "2036-01-01", dietary: [], accessibility: false, save: false, ...patch })
const DRAFT = { v: 1, id: "dqa", contact: { email: "alex@example.com", phone: "+44 7700 900123", phoneCountry: "gb" }, travelers: [person("a0", "Alex"), person("a1", "Sam", { passportNumber: "Y7654321" })], plan: "deposit", method: null, walletApproved: null, billing: { address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb", name: "", email: "" }, gift: null, terms: true, returnQuery: "" }
const EMPTY = { ...DRAFT, travelers: [person("a0", "", { familyName: "", title: null, gender: null, dateOfBirth: null, nationality: null, passportNumber: "", passportExpiry: null }), person("a1", "", { familyName: "", title: null, gender: null, dateOfBirth: null, nationality: null, passportNumber: "", passportExpiry: null })], contact: { email: "", phone: "", phoneCountry: "gb" }, terms: false }
const GIFT = { design: "route", amount: 250, currency: "USD", cents: 25000, to: "Sam Rivera", toEmail: "sam@example.com", from: "Alex Morgan", message: "For the trip you keep promising", deliverOn: "2026-12-24" }

const html = await (await fetch(`${BASE}/tours/${TOUR}`)).text()
const dates = [...new Set([...html.matchAll(/dep_\d{2}_(\d{8})/g)].map((match) => match[0]))]
const today = Date.now() + 3 * 3_600_000
const farId = dates.find((id) => {
  const day = id.slice(-8)
  return (Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8))) - today) / 86_400_000 > 130
})
const LINK = `tour=${TOUR}&departure=${farId}&adults=2&rooms=1&extras=ext-insurance-plus`

async function check(page, label) {
  runs += 1
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  for (const item of violations) {
    if (item.impact !== "serious" && item.impact !== "critical") continue
    const key = `${item.id} ${item.nodes[0]?.target}`
    if (!found.has(key)) {
      found.set(key, label)
      console.log(`${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.replace(/\s+/g, " ").slice(0, 220)}`)
    }
  }
}

const sideways = (page, label) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).then((extra) => {
    if (extra > 0) console.log(`${label}: ${extra} px sideways`)
  })

const seed = ([draft, gift]) => {
  const store = (key, value) => (value ? sessionStorage.setItem(key, JSON.stringify(value)) : sessionStorage.removeItem(key))
  store("karvan-booking-draft", draft)
  store("karvan-gift-draft", gift)
}

async function run({ width, theme, lang }) {
  const prefix = lang === "fa" ? "/fa" : ""
  const label = `${width}-${theme}-${lang}`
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
  const step = async (name) => {
    await page.goto(`${BASE}${prefix}/checkout?${LINK}&step=${name}`)
    await page.locator(`[data-step-body="${name}"]`).waitFor()
    await page.evaluate(() => document.fonts.ready)
  }
  const state = async (name) => {
    await check(page, `${label} ${name}`)
    await sideways(page, `${label} ${name}`)
  }
  await page.goto(`${BASE}${prefix}/checkout/failed`)
  await page.evaluate(seed, [DRAFT, null])

  // Steps, as they are.
  await step("travelers")
  await state("travelers")
  await page.locator("[data-party-fold] summary").click()
  await state("travelers party open")
  await step("extras")
  await state("extras")
  await step("payment")
  await state("payment")
  for (const method of ["bank_transfer", "usdt", "paypal", "card"]) {
    await page.locator(`[data-method="${method}"]`).click()
    await page.waitForTimeout(350)
    await state(`payment ${method}`)
  }
  // Errors showing, and focus where it should be.
  await page.locator('[data-card-field="number"]').fill("4242424242424241")
  await page.locator("[data-step-continue]").click()
  await page.locator("[data-field-error]").first().waitFor()
  await state("payment errors")
  await page.locator('[data-method="paypal"]').click()
  await page.locator('[data-wallet-open="paypal"]').click()
  await page.locator("[data-wallet-step]").waitFor()
  await page.waitForTimeout(300)
  await state("wallet dialog")
  await page.keyboard.press("Escape")
  // A themed country list, and the calendar, open.
  await page.locator("#billing-country").click()
  await page.locator("[data-country-search]").waitFor()
  await state("country list")
  await page.keyboard.press("Escape")
  await page.evaluate(seed, [EMPTY, null])
  await step("travelers")
  await page.locator("[data-step-continue]").click()
  await page.locator("[data-field-error]").first().waitFor()
  await state("travelers errors")
  await page.locator('[data-date-field$="-dateOfBirth"] button').first().click()
  await page.locator("[data-date-nav]").waitFor()
  await page.waitForTimeout(500)
  await state("date popover")
  await page.keyboard.press("Escape")
  await page.evaluate(seed, [DRAFT, null])
  if (width < 1024) {
    await step("extras")
    await page.locator("[data-summary-open]").click()
    await page.locator("[data-summary-sheet]").waitFor()
    await page.waitForTimeout(350)
    await state("summary sheet")
  }
  // The review, each part open, and on to each success.
  for (const method of ["card", "bank_transfer", "usdt"]) {
    await page.evaluate(seed, [{ ...DRAFT, id: `dqa-${method}-${Math.floor(Math.random() * 1e6)}` }, null])
    await step("payment")
    await page.locator(`[data-method="${method}"]`).click()
    if (method === "card") {
      await page.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
      await page.locator('[data-card-field="name"]').fill("ALEX MORGAN")
      await page.locator('[data-card-field="expiry"]').fill("08/29")
      await page.locator('[data-card-field="cvc"]').fill("123")
    }
    await page.locator("[data-step-continue]").click()
    await page.locator('[data-step-body="review"]').waitFor()
    // The step fades in for 280 ms, and a colour read halfway fails for a reason nobody sees.
    await page.waitForTimeout(350)
    await state(`review ${method}`)
    if (method === "card") {
      for (const part of ["travelers", "extras", "payment"]) {
        await page.locator(`[data-review-edit="${part}"]`).click()
        await page.waitForTimeout(500)
        await state(`review editing ${part}`)
        await page.locator(`[data-review-edit="${part}"]`).click()
      }
    }
    await page.locator("[data-confirm]").click()
    await page.waitForURL(/checkout\/success\//, { timeout: 60_000 })
    await page.locator("[data-success-page]").waitFor()
    await page.waitForTimeout(1500)
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        window.scrollTo({ top: y, behavior: "instant" })
        await new Promise((done) => setTimeout(done, 40))
      }
    })
    await page.waitForTimeout(400)
    await state(`success ${method}`)
    await page.evaluate(() => {
      sessionStorage.removeItem("karvan-checkout-done")
      localStorage.removeItem("karvan-checkout-hold")
    })
  }
  // A seeded booking, tracking with documents.
  await page.goto(`${BASE}${prefix}/checkout/success/TRV-W4CA9N`)
  await page.locator("[data-success-page]").waitFor()
  await page.waitForTimeout(500)
  await state("success seeded")
  // The gift path.
  await page.goto(`${BASE}${prefix}/checkout/failed`)
  await page.evaluate(seed, [null, GIFT])
  await page.goto(`${BASE}${prefix}/checkout?gift=draft`)
  await page.locator("[data-gift-flow]").waitFor()
  await page.waitForTimeout(400)
  await state("gift payment")
  await page.locator('[data-method="card"]').click()
  await page.locator('[data-card-field="number"]').fill("4242 4242 4242 4242")
  await page.locator('[data-card-field="name"]').fill("ALEX MORGAN")
  await page.locator('[data-card-field="expiry"]').fill("08/29")
  await page.locator('[data-card-field="cvc"]').fill("123")
  await page.locator("#billing-name").fill("Alex Morgan")
  await page.locator("#billing-email").fill("alex@example.com")
  await page.locator("#billing-country").click()
  await page.locator("[data-country-search]").fill("united kingdom")
  await page.locator('[data-country-list] [role="option"]').first().click()
  await page.locator("#billing-city").fill("London")
  await page.locator("#billing-address").fill("1 Road")
  await page.locator("[data-terms-box]").click()
  await page.locator("[data-step-continue]").click()
  await page.locator('[data-step-body="review"]').waitFor()
  await state("gift review")
  await page.locator("[data-confirm]").click()
  await page.waitForURL(/checkout\/success\//, { timeout: 60_000 })
  await page.locator("[data-gift-success]").waitFor()
  await page.waitForTimeout(600)
  await state("gift success")
  // Answers to bad links, and failure.
  for (const [name, path] of [
    ["nothing", "/checkout"],
    ["unknown tour", "/checkout?tour=nope"],
    ["no date", `/checkout?tour=${TOUR}`],
    ["too big", `/checkout?tour=${TOUR}&departure=${farId}&adults=99`],
    ["not here", "/checkout/success/TRV-ZZZZZZ"],
    ["bad ref", "/checkout/success/NOPE"],
    ["failed none", "/checkout/failed"],
    ["failed declined", "/checkout/failed?reason=declined"],
    ["failed wallet", "/checkout/failed?reason=wallet&method=paypal"],
  ]) {
    await page.goto(`${BASE}${prefix}${path}`)
    await page.locator("main:not([data-checkout-skeleton])").first().waitFor()
    await page.waitForTimeout(250)
    await state(name)
  }
  await context.close()
}

// Three at a time: each is about forty pages, and they share nothing but the server.
const jobs = (WIDTHS.length > 0 ? WIDTHS : [390, 768, 1366, 1440, 1600]).flatMap((width) => ["light", "dark"].flatMap((theme) => ["en", "fa"].map((lang) => ({ width, theme, lang }))))
let next = 0
let stopped = 0
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (next < jobs.length) {
      const job = jobs[next++]
      await run(job).catch((error) => {
        stopped += 1
        console.log(`${job.width}-${job.theme}-${job.lang}: stopped: ${String(error).slice(0, 1400)}`)
      })
    }
  }),
)
if (stopped > 0) console.log(`${stopped} of ${jobs.length} stopped early`)
await browser.close()
console.log(`${runs} runs, ${found.size} distinct serious or critical`)
