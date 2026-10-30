import { expect, test, type Locator, type Page } from "@playwright/test"

import { collectErrors, overviewPages, pageReady, setAppearance } from "./helpers"

// Phase 4: the Overview pages (§12.1 Finance, §12.2 Cash flow, §12.3 Net worth) on the data layer — loading → data,
// the global period and entity, privacy, clickable rows and links, chart controls, the create flows, and phones.

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }

test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ context, baseURL, page }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize(desktop)
})

const card = (page: Page, title: string) =>
  page.locator('main section, main [data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: title, exact: true }) }).first()

/** "$1,234.56" / "€857,213" / "+$5.9K" → a number (K and M expanded). */
function amount(text: string) {
  const match = text.replace(/,/g, "").match(/([−-]?)[^\d−-]*([\d.]+)\s*([KM]?)/)
  if (!match) return NaN
  const value = Number(match[2]) * (match[3] === "K" ? 1e3 : match[3] === "M" ? 1e6 : 1)
  return match[1] ? -value : value
}

async function viewAsTable(scope: Locator, title: string) {
  await scope.getByRole("button", { name: `${title}: chart options` }).click()
  await scope.page().getByRole("menuitem", { name: "View as table" }).click()
  return scope.getByRole("region", { name: `${title}: table` })
}

for (const overview of overviewPages) {
  test(`${overview.name}: the first paint is skeletons, then every section has data and no console errors`, async ({ page }) => {
    const errors = collectErrors(page)
    // the server renders the loading state: queries answer on the client after their latency
    const html = await (await page.request.get(overview.path)).text()
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('data-slot="skeleton"')
    await pageReady(page, overview.path)
    await expect(page.locator("h1")).toHaveText(overview.title)
    expect(await page.locator("#main [data-num]").count()).toBeGreaterThan(10)
    await expect(page.locator("#main .surface-hero")).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test("finance: KPIs and copy follow the period and the entity", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  await expect(page.locator("#main")).toContainText("Company-wide performance for this month.")
  const revenue = page.getByRole("link", { name: /Revenue this month/ })
  await expect(revenue).toContainText(/vs \w{3} 1–\d+|vs \w+/)
  await expect(revenue).toHaveAttribute("href", /\/transactions\?group=income/)

  await page.getByRole("button", { name: /Period: This month/ }).first().click()
  await page.getByRole("radio", { name: "Last month" }).click()
  await expect(page).toHaveURL(/[?&]period=last-month/)
  await expect(page.locator("#main")).toContainText("Company-wide performance for last month.")
  const lastMonth = page.getByRole("link", { name: /Revenue last month/ })
  await expect(lastMonth).toBeVisible()
  // a whole month compares with the whole month before it
  await expect(lastMonth).toContainText(/vs (January|February|March|April|May|June|July|August|September|October|November|December)/)

  await page.locator('[data-slot="sidebar"]').first().getByRole("button", { name: /Switch entity/ }).click()
  await page.getByRole("menuitem", { name: /Europe GmbH/ }).click()
  await expect(page).toHaveURL(/[?&]entity=europe/)
  await expect(page.getByRole("link", { name: /Revenue last month/ })).toContainText("€", { timeout: 30_000 })
  // in-page links keep the period and entity
  await expect(page.getByRole("link", { name: /Revenue last month/ })).toHaveAttribute("href", /entity=europe/)
})

test("finance: privacy mode blurs every figure, chart axes included", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  await page.getByTestId("privacy-toggle").click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  const amounts = page.locator("main [data-num]")
  await expect(amounts.locator(".privacy-blur")).toHaveCount(await amounts.count())
  await expect(card(page, "Revenue by stream").locator(".recharts-cartesian-axis-tick-value").filter({ hasText: "•••" }).first()).toBeVisible()
})

test("finance: rows and links open their records; the report and channels open in sheets", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  const firstSource = card(page, "Top revenue sources").getByRole("link").first()
  await expect(firstSource).toHaveAttribute("href", /\/transactions\?category=/)

  await card(page, "Top counterparties by volume").getByRole("button").first().click()
  // the counterparties follow the page period like Payment channels (phase 8): this month vs the same days before
  await expect(page.getByRole("dialog")).toContainText("Same days before")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()

  await card(page, "Report summary").getByRole("button", { name: "Open full report" }).click()
  const report = page.getByRole("dialog", { name: "Profit & loss" })
  await expect(report).toContainText("Net profit")
  await expect(report).toContainText("Total income")
  await page.keyboard.press("Escape")

  await card(page, "Payment channels").getByRole("button", { name: "Details" }).click()
  await expect(page.getByRole("dialog", { name: "Payment channels" })).toContainText("Average ticket")
  await page.keyboard.press("Escape")

  const team = card(page, "Team & access")
  await team.locator("tbody tr[data-clickable]").first().click()
  const member = page.getByRole("dialog")
  await expect(member).toContainText("Approval limit")
  await page.keyboard.press("Escape")

  await firstSource.click()
  await expect(page).toHaveURL(/\/transactions\?.*category=/)
})

test("finance: the revenue chart toggles series and range and reads as a table", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  const chart = card(page, "Revenue by stream")
  const products = chart.getByRole("button", { name: /^Products/ })
  await expect(products).toHaveAttribute("aria-pressed", "true")
  await products.click()
  await expect(products).toHaveAttribute("aria-pressed", "false")

  await chart.getByRole("radio", { name: "12M" }).click()
  await expect(chart).toContainText("Monthly, the last 12 months")
  const table = await viewAsTable(chart, "Revenue by stream")
  await expect(table.locator("tbody tr")).toHaveCount(12)
  // the report summary beside it follows the same range
  await expect(card(page, "Report summary")).toContainText("Last 12 months")
})

test("finance: inviting a member adds them to Team & access as Invited", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  const team = card(page, "Team & access")
  await team.getByRole("button", { name: "Invite member" }).click()
  const sheet = page.getByRole("dialog", { name: "Invite member" })
  await sheet.getByRole("button", { name: "Send invitation" }).click()
  await expect(sheet).toContainText("Enter their name")
  await sheet.getByLabel("Name").fill("Rowan Ellery")
  await sheet.getByLabel("Work e-mail").fill("rowan.ellery@meridian.example")
  await sheet.getByRole("button", { name: "Send invitation" }).click()
  await expect(sheet).toBeHidden()
  await team.getByPlaceholder("Search name or e-mail").fill("Rowan")
  await expect(team.locator("tbody tr").first()).toContainText("Invited")
})

test("cash flow: buckets, legend toggles and the chart as a table", async ({ page }) => {
  await pageReady(page, "/dashboard/cash-flow")
  await expect(page.getByText("At current spend")).toBeVisible()
  const chart = card(page, "Cash flow")
  await chart.getByRole("radio", { name: "Weekly" }).click()
  await expect(chart).toContainText("Last 12 weeks")
  const outflow = chart.getByRole("button", { name: /^Outflow/ })
  await outflow.click()
  await expect(outflow).toHaveAttribute("aria-pressed", "false")
  const table = await viewAsTable(chart, "Cash flow")
  await expect(table.locator("thead")).toContainText("Week")
  await expect(table.locator("tbody tr")).toHaveCount(12)
  await expect(table.locator("tbody tr").first()).toContainText("W1")
  await expect(table.locator("tbody tr").last()).toContainText("W12")
})

test("cash flow: bills are soonest first, and paying or scheduling one changes it", async ({ page }) => {
  await pageReady(page, "/dashboard/cash-flow")
  const bills = card(page, "Upcoming bills")
  // each row carries its due date for screen readers ("Nov 1, 2026 · …")
  const dates = await bills.locator("span.sr-only").filter({ hasText: /\d{4} ·/ }).allTextContents()
  const days = dates.map((text) => Date.parse(text.replace(/ ·\s*$/, "")))
  expect(days.length).toBeGreaterThan(2)
  expect(days).toEqual([...days].sort((a, b) => a - b))

  const action = bills.getByRole("button", { name: /^(Pay|Schedule)$/ }).first()
  const verb = await action.textContent()
  await action.click()
  await expect(page.getByText(verb === "Pay" ? / paid$/ : / is scheduled$/).first()).toBeVisible()
  if (verb === "Schedule") await expect(bills).toContainText("Auto-pay")
})

test("cash flow: recent activity and cash movements open the transaction; the goal takes funds", async ({ page }) => {
  await pageReady(page, "/dashboard/cash-flow")
  await card(page, "Recent activity").getByRole("button").first().click()
  await expect(page.getByRole("dialog")).toContainText("Reference")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toBeHidden()

  await card(page, "Cash movements").locator("tbody tr[data-clickable]").first().click()
  await expect(page.getByRole("dialog")).toContainText("Reference")
  await page.keyboard.press("Escape")

  const goal = card(page, "Savings goal")
  const before = Number(await goal.getByRole("meter").first().getAttribute("aria-valuenow"))
  await goal.getByRole("button", { name: "Add funds" }).click()
  const sheet = page.getByRole("dialog", { name: "Add funds" })
  await sheet.getByLabel("Amount").fill("1000")
  await sheet.getByRole("button", { name: "Add funds" }).click()
  await expect(sheet).toBeHidden()
  await expect.poll(async () => Number(await goal.getByRole("meter").first().getAttribute("aria-valuenow")), { timeout: 15_000 }).toBeGreaterThan(before)
})

test("net worth: the hero spans, W1–W12 complete, and the growth chart around zero", async ({ page }) => {
  await pageReady(page, "/dashboard/net-worth")
  const hero = page.locator('main [data-slot="chart-card"].surface-hero')
  await expect(hero).toContainText("12-week high")
  const table = await viewAsTable(hero, "Total net worth")
  await expect(table.locator("tbody tr")).toHaveCount(12)
  await expect(table.locator("tbody tr").first()).toContainText("W1")
  await expect(table.locator("tbody tr").last()).toContainText("W12")
  await hero.getByRole("button", { name: "Total net worth: chart options" }).click()
  await page.getByRole("menuitem", { name: "View as chart" }).click()
  await hero.getByRole("radio", { name: "1 year" }).click()
  await expect(hero).toContainText("1-year high")
  await expect(hero).toContainText("over the last year")

  const growth = await viewAsTable(card(page, "Net worth growth rate"), "Net worth growth rate")
  await expect(growth.locator("tbody tr")).toHaveCount(12)

  // top holdings are largest first (D10)
  const values = (await card(page, "Top holdings").getByRole("link").locator("[data-num]").allTextContents()).map(amount)
  expect(values.length).toBe(5)
  expect(values).toEqual([...values].sort((a, b) => b - a))
})

test("net worth: adding an asset raises net worth; Breakdown opens the register on liabilities", async ({ page }) => {
  await pageReady(page, "/dashboard/net-worth")
  const hero = page.locator('main [data-slot="chart-card"].surface-hero')
  const value = () => hero.locator("[data-num]").first().textContent().then((text) => amount(text ?? ""))
  const before = await value()

  await page.getByRole("button", { name: "Add asset" }).click()
  const sheet = page.getByRole("dialog", { name: "Add asset" })
  await sheet.getByLabel("Value today").fill("100000")
  await sheet.getByLabel("Name").fill("Studio lease deposit")
  await sheet.getByRole("button", { name: "Add asset" }).click()
  await expect(sheet).toBeHidden()
  await expect.poll(value, { timeout: 15_000 }).toBeCloseTo(before + 100_000, 0)
  const register = card(page, "Assets & liabilities register")
  await register.getByPlaceholder("Search name or institution").fill("Studio")
  await expect(register.locator("tbody tr").first()).toContainText("Studio lease deposit")
  await register.getByPlaceholder("Search name or institution").fill("")

  await card(page, "Breakdown").getByRole("button", { name: /Total liabilities/ }).click()
  await expect(register.getByRole("tab", { name: /Liabilities/ })).toHaveAttribute("aria-selected", "true")
  const types = await register.locator("tbody tr").allTextContents()
  expect(types.length).toBeGreaterThan(3)
  expect(types.every((row) => row.includes("Liability"))).toBe(true)
  await register.locator("tbody tr[data-clickable]").first().click()
  await expect(page).toHaveURL(/\/(emis|cards)/)
})

for (const overview of overviewPages) {
  test(`${overview.name} on a phone: no sideways scroll, KPIs in pairs, tables as cards`, async ({ page }) => {
    await page.setViewportSize(phone)
    await pageReady(page, overview.path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
    if (overview.name !== "net-worth") {
      // the KPI strip pairs its tiles: the first two share a row
      const tiles = page.locator("main .grid.grid-cols-2").first().locator(":scope > *")
      const [first, second] = [await tiles.nth(0).boundingBox(), await tiles.nth(1).boundingBox()]
      expect(Math.abs(first!.y - second!.y)).toBeLessThan(2)
      expect(second!.x).toBeGreaterThan(first!.x + 100)
    }
    if (overview.name === "finance") {
      // three insights in a rail that scrolls inside itself, not the page
      const rail = page.locator("main div.snap-x").first()
      expect(await rail.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true)
    }
    // the page's table turns into cards
    await expect(page.locator('main [data-slot="data-table"] ul > li').first()).toBeVisible()
  })
}
