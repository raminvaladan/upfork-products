import { expect, test, type Page } from "@playwright/test"

import { collectErrors, freezeQuotes, investmentPages, pageReady, parseMoney, setAppearance } from "./helpers"

// Phase 6: Equities, F&O, Crypto, Mutual funds, Bonds & T-Bills and the live quotes — the KPIs are the holdings × their
// prices and the chart shows the same figures (D19), a tick moves them together, the quotes pause while the tab is
// hidden, the add sheet validates and pays from an account (Accounts follows), detail sheets and ?sheet=new, F&O expiry
// colouring (D21) and the bond rating order (D22), the global period / entity / privacy, and phones.

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }

test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ context, baseURL, page }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize(desktop)
})

const main = (page: Page) => page.locator("#main")
/** A KPI tile by its label (anchored: "Invested" must not match "… on invested" in another tile; labels have no regex characters). */
const tile = (page: Page, label: string) => main(page).locator('[data-slot="stat-card"]').filter({ hasText: new RegExp(`^${label}`) })
const kpi = (page: Page, label: string) => tile(page, label).locator("[data-num]").first()
/** A compact <Money>'s full value (its title), or its text. */
const figure = async (page: Page, label: string) => {
  const money = kpi(page, label)
  return parseMoney((await money.getAttribute("title")) ?? (await money.innerText()))
}
const stat = async (page: Page, name: "invested" | "value") => {
  const money = main(page).locator(`[data-stat="${name}"] [data-num]`)
  return parseMoney((await money.getAttribute("title")) ?? (await money.innerText()))
}

/** Shows every row and adds up a money column of the holdings table. */
async function columnTotal(page: Page, header: string) {
  const table = main(page).locator('[data-slot="holdings"] table')
  const select = main(page).locator('[data-slot="holdings"]').getByRole("combobox", { name: "Rows per page" })
  await select.click()
  await page.getByRole("option", { name: "25" }).click()
  const headers = await table.locator("thead th").allInnerTexts()
  const index = headers.findIndex((text) => text.trim() === header)
  expect(index, `no "${header}" column in ${headers.join(" | ")}`).toBeGreaterThan(-1)
  const cells = await table.locator(`tbody tr[data-clickable] td:nth-child(${index + 1})`).allInnerTexts()
  return { count: cells.length, total: Math.round(cells.reduce((sum, text) => sum + parseMoney(text), 0) * 100) / 100 }
}

for (const investment of investmentPages) {
  test(`${investment.name}: data arrives, one hero, no console errors`, async ({ page, context }) => {
    await freezeQuotes(context)
    const errors = collectErrors(page)
    await pageReady(page, investment.path)
    await expect(page.locator("h1")).toHaveText(investment.title)
    expect(await main(page).locator("[data-num]").count()).toBeGreaterThan(20)
    await expect(main(page).locator(".surface-hero")).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test("D19: the KPIs are the holdings × prices, and the chart shows the same invested and current value", async ({ page, context }) => {
  await freezeQuotes(context)
  for (const path of ["/investments/equities", "/investments/crypto"]) {
    await pageReady(page, path)
    const value = await figure(page, "Current value")
    const invested = await figure(page, "Invested")
    expect(await stat(page, "value")).toBe(value)
    expect(await stat(page, "invested")).toBe(invested)
    const rows = await columnTotal(page, "Current value")
    expect(rows.count).toBe(path.endsWith("crypto") ? 18 : 19)
    expect(Math.abs(rows.total - value), `${path}: table ${rows.total} vs KPI ${value}`).toBeLessThan(0.05)
    const cost = await columnTotal(page, "Invested")
    expect(Math.abs(cost.total - invested)).toBeLessThan(0.05)
  }
})

test("a quote tick moves the KPIs, the chart header and the table together, with a flash", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/equities")
  await expect(main(page).locator('[data-slot="live-indicator"]')).toHaveAttribute("data-state", "frozen")
  const before = await figure(page, "Current value")
  const dayBefore = await figure(page, "Day's P&L")
  // a few ticks: each moves about 60% of the symbols by up to 0.4%
  await page.evaluate(() => {
    const feed = (window as unknown as { __meridianQuotes: { tick: () => void } }).__meridianQuotes
    for (let tick = 0; tick < 3; tick++) feed.tick()
  })
  await expect.poll(() => figure(page, "Current value")).not.toBe(before)
  const after = await figure(page, "Current value")
  expect(await stat(page, "value")).toBe(after)
  await expect(main(page).locator('[data-slot="live-indicator"]')).toHaveAttribute("data-ticks", "3")
  await expect(main(page).locator("[data-flash]").first()).toBeAttached()
  const rows = await columnTotal(page, "Current value")
  expect(Math.abs(rows.total - after)).toBeLessThan(0.05)
  // the day's P&L moved by as much as the value (yesterday's close stays put)
  expect(Math.abs((await figure(page, "Day's P&L")) - dayBefore - (after - before))).toBeLessThan(0.05)
})

test("the quotes tick every 3 s and pause while the tab is hidden", async ({ page }) => {
  await pageReady(page, "/investments/crypto")
  const indicator = main(page).locator('[data-slot="live-indicator"]')
  await expect(indicator).toHaveAttribute("data-state", "live")
  const ticks = async () => Number(await indicator.getAttribute("data-ticks"))
  const start = await ticks()
  await expect.poll(ticks, { timeout: 10_000 }).toBeGreaterThan(start)

  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (value ? "hidden" : "visible") })
      document.dispatchEvent(new Event("visibilitychange"))
    }, hidden)
  await hide(true)
  await expect(indicator).toHaveAttribute("data-state", "paused")
  await expect(indicator).toContainText("Paused")
  const paused = await ticks()
  await page.waitForTimeout(4_000)
  expect(await ticks()).toBe(paused)

  await hide(false)
  await expect(indicator).toHaveAttribute("data-state", "live")
  await expect.poll(ticks, { timeout: 10_000 }).toBeGreaterThan(paused)
})

test("add investment: validates, buys, highlights the holding, and the cash leaves the account on Accounts", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/equities")
  await page.getByRole("button", { name: "Add investment" }).first().click()
  await expect(page).toHaveURL(/[?&]sheet=new/)
  const sheet = page.getByRole("dialog", { name: "Add investment" })
  await sheet.getByRole("button", { name: "Buy" }).click()
  for (const message of ["Choose what to buy, or type a new name", "Enter a quantity above zero", "Enter a price above zero"]) await expect(sheet).toContainText(message)

  await sheet.getByRole("combobox", { name: "Company or ETF" }).click()
  await page.keyboard.type("Skyhaven")
  await page.getByRole("option", { name: /Skyhaven Air/ }).click()
  await sheet.getByLabel("Quantity").fill("10")
  // the price comes from the watchlist quote; the account defaults to the primary one
  const total = sheet.locator('[data-slot="trade-total"]')
  await expect(total).toContainText("10 shares")
  const line = await total.locator("p").innerText()
  const [, account, balance] = line.match(/· (.+?) falls to (.+)$/) ?? []
  expect(account, line).toBeTruthy()
  await sheet.getByRole("button", { name: "Buy" }).click()
  await expect(sheet).toBeHidden()
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: "Bought Skyhaven Air" })).toBeVisible()
  await expect(main(page).locator('[data-slot="holdings"]')).toContainText("Skyhaven Air")
  await expect(tile(page, "Invested")).toContainText("20 holdings")

  // client-side to Accounts (a reload would rebuild the demo book): the account shows the balance after the purchase
  await page.locator('[data-slot="sidebar"]').first().getByRole("link", { name: /^Accounts/ }).click()
  await expect(page.locator("h1")).toHaveText("Accounts")
  const card = main(page).locator("li").filter({ hasText: account })
  await expect(card.first()).toContainText(balance.trim())
})

test("rows open the holding detail sheet; ?sheet=new opens each page's add sheet", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/crypto")
  const row = main(page).locator('[data-slot="holdings"] tbody tr[data-clickable]').first()
  const name = (await row.locator("td span[title]").first().getAttribute("title"))!
  await row.click()
  const sheet = page.locator('[data-slot="holding-sheet"]')
  await expect(sheet.getByRole("heading", { name, exact: true })).toBeVisible()
  await expect(sheet).toContainText("Price · 1 year")
  await expect(sheet).toContainText("Transactions")
  await expect(sheet.locator(".recharts-surface")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()

  for (const [path, title] of [
    ["/investments/fno", "Add position"],
    ["/investments/crypto", "Add investment"],
    ["/investments/mutual-funds", "Add new fund"],
    ["/investments/bonds-and-treasury-bills", "Add investment"],
  ] as const) {
    await pageReady(page, `${path}?sheet=new`)
    await expect(page.getByRole("dialog", { name: title })).toBeVisible()
  }
  await page.keyboard.press("Escape")
  await expect(page).not.toHaveURL(/sheet=new/)

  // F&O and bonds rows open their own sheets
  await pageReady(page, "/investments/fno")
  await main(page).locator('[data-slot="positions"] tbody tr[data-clickable]').first().click()
  await expect(page.locator('[data-slot="position-sheet"]')).toContainText("Last traded price")
  await page.keyboard.press("Escape")
  await pageReady(page, "/investments/bonds-and-treasury-bills")
  await main(page).locator('[data-slot="bond-holdings"] tbody tr[data-clickable]').first().click()
  await expect(page.locator('[data-slot="bond-sheet"]')).toContainText("Coupons received")
})

test("D21: F&O expiry is a warning only within two days; D20: no scrollbars in the half-width lists; D22: ratings AAA → BB", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/fno")
  const expiring = main(page).locator('[data-slot="fno-expiring"] li')
  const count = await expiring.count()
  expect(count).toBe(6)
  for (let index = 0; index < count; index++) {
    const text = await expiring.nth(index).innerText()
    const soon = /Today|Tomorrow|In 2 days/.test(text)
    await expect(expiring.nth(index).locator('[data-status="due-soon"]')).toHaveCount(soon ? 1 : 0)
  }
  await expect(main(page).locator('[data-slot="next-expiry"]')).toContainText("Next expiry")
  // compact rows: nothing in the call / put / commodity / expiry cards scrolls sideways
  for (const slot of ["fno-calls", "fno-puts", "fno-commodities", "fno-expiring"]) {
    // a scroll container that actually scrolls (truncated text is clipped, not scrolled)
    const overflow = await main(page).locator(`[data-slot="${slot}"]`).evaluate((card) => [card, ...card.querySelectorAll("*")].some((node) => node.scrollWidth > node.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(node).overflowX)))
    expect(overflow, slot).toBe(false)
  }
  // P&L in semantic tokens: every list figure is positive-text or negative-text
  const pnl = main(page).locator('[data-slot="fno-calls"] li').first().locator("[data-num]").first()
  expect(await pnl.evaluate((node) => node.className)).toMatch(/text-(positive|negative)-text/)

  await pageReady(page, "/investments/bonds-and-treasury-bills")
  const ratings = main(page).locator('[data-slot="ratings"] li[data-rating]')
  expect(await ratings.evaluateAll((items) => items.map((item) => item.getAttribute("data-rating")))).toEqual(["AAA", "AA", "A", "BBB", "BB"])
  // an ordinal ramp: one hue, each rating darker (light mode) than the one below it
  const colours = await ratings.evaluateAll((items) => items.map((item) => getComputedStyle(item.querySelector("span")!).backgroundColor))
  expect(new Set(colours).size).toBe(5)
})

test("the global period, the entity and privacy reach the investment pages", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/equities?period=ytd")
  await expect(main(page).locator('[data-slot="performance-stats"]')).toContainText("Gain · this year so far")
  await pageReady(page, "/investments/fno?period=last-month")
  await expect(tile(page, "Open positions")).toContainText("last month")
  await pageReady(page, "/investments/crypto?entity=europe")
  await expect(kpi(page, "Current value")).toContainText("€")
  await pageReady(page, "/investments/mutual-funds?entity=capital")
  await page.getByTestId("privacy-toggle").click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  const money = main(page).locator("[data-num]").filter({ has: page.locator(".privacy-blur") })
  expect(await money.count()).toBeGreaterThan(40)
  await expect(kpi(page, "Current value").locator(".privacy-blur")).toHaveCount(1)
})

test("phones: the five pages fit 390px, KPIs in pairs, secondary actions in the … menu", async ({ page, context }) => {
  await freezeQuotes(context)
  await page.setViewportSize(phone)
  for (const investment of investmentPages) {
    await pageReady(page, investment.path)
    const overflow = await page.evaluate(() => {
      const scroller = document.querySelector('[data-slot="shell-scroller"]')!
      return Math.max(scroller.scrollWidth - scroller.clientWidth, document.documentElement.scrollWidth - window.innerWidth)
    })
    expect(overflow, `${investment.path} scrolls sideways`).toBeLessThanOrEqual(0)
    const cards = main(page).locator('[data-slot="stat-card"]')
    const [first, second] = [await cards.nth(0).boundingBox(), await cards.nth(1).boundingBox()]
    expect(Math.abs(first!.y - second!.y), `${investment.path}: KPIs in pairs`).toBeLessThan(2)
  }
  await pageReady(page, "/investments/equities")
  await expect(main(page).getByRole("button", { name: "Set alert" })).toBeHidden()
  await main(page).getByRole("button", { name: "More actions" }).click()
  await expect(page.getByRole("menuitem", { name: "Set alert" })).toBeVisible()
})

test("four KPIs across at 1280 and 1440px: Current value's comparison stays clear of its sparkline, and every chart card keeps its … menu on the title's row", async ({ page, context }) => {
  await freezeQuotes(context)
  for (const path of ["/investments/equities", "/investments/crypto"]) {
    await pageReady(page, path)
    for (const width of [1280, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      const faults = await main(page).evaluate((root) => {
        const found: string[] = []
        const spark = root.querySelector('[data-slot="stat-card"] svg[aria-label="Value over the last 30 days"]')!
        const chart = spark.parentElement!.getBoundingClientRect()
        const range = document.createRange()
        range.selectNodeContents(spark.parentElement!.previousElementSibling!)
        for (const box of range.getClientRects()) if (box.width && box.right > chart.left) found.push(`Current value: text ends ${Math.round(box.right - chart.left)}px into the sparkline`)
        for (const card of root.querySelectorAll('[data-slot="chart-card"]')) {
          const title = card.querySelector("h2")!.getBoundingClientRect()
          const menu = card.querySelector('button[aria-label$="chart options"]')!.getBoundingClientRect()
          if (menu.top >= title.bottom) found.push(`${card.querySelector("h2")!.textContent}: … menu under the title`)
        }
        return found
      })
      expect(faults, `${path} at ${width}px`).toEqual([])
    }
    await page.setViewportSize(desktop)
  }
})
