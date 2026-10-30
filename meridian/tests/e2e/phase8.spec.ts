import { expect, test, type Page } from "@playwright/test"

import { freezeQuotes, pageReady, shellReady, shellRoutes } from "./helpers"

// Phase 8's polish, checked: one main landmark, counterparties that add up to the payments, the palette opening a
// transaction's sheet, Settings' formats applied app-wide, today's coupons, the past-month insights note, reduced
// motion and intent-only prefetching.

const card = (page: Page, title: string) =>
  page.locator('#main section, #main [data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: title, exact: true }) }).first()

test("every page has exactly one main landmark", async ({ page }) => {
  test.setTimeout(180_000)
  for (const route of [...shellRoutes.map((entry) => entry.path), "/no-such-page"]) {
    await page.goto(route, { waitUntil: "load" })
    await expect(page.locator("h1")).toBeVisible()
    await expect(page.getByRole("main"), route).toHaveCount(1)
  }
})

test("finance: the counterparties split the same payments as Payment channels", async ({ page }) => {
  await pageReady(page, "/dashboard/finance")
  const channels = card(page, "Payment channels")
  const total = (await channels.locator("span.text-kpi").first().textContent())!.trim()
  const footer = card(page, "Top counterparties by volume")
  await expect(footer).toContainText(`${total} payments through 5 counterparties`)
  await expect(footer).toContainText("Payments, this month")
  // the strip of days fills the card between the legend and the figures
  await expect(channels.getByRole("list", { name: "Payments per day" }).locator("li").first()).toBeVisible()
})

test("the palette's transaction results open that row's detail sheet", async ({ page }) => {
  await page.goto("/dashboard/finance", { waitUntil: "load" })
  await shellReady(page)
  await page.keyboard.press("Control+k")
  const palette = page.getByRole("dialog", { name: "Command palette" })
  await expect(palette).toBeVisible()
  await page.keyboard.type("food")
  const result = palette.getByRole("option").filter({ hasText: "Transaction" }).first()
  await expect(result).toBeVisible()
  await result.click()
  await expect(page).toHaveURL(/\/transactions\?(.*&)?tx=/)
  const sheet = page.locator('[data-slot="transaction-sheet"]')
  await expect(sheet).toBeVisible({ timeout: 30_000 })
  await expect(sheet).toContainText("Food")
  // closing it drops ?tx= from the URL
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(page).not.toHaveURL(/tx=/)
})

test("settings: date and number formats apply app-wide once saved", async ({ page }) => {
  await pageReady(page, "/settings/general")
  await page.locator("#date-format").click()
  await page.getByRole("option", { name: /Day first/ }).click()
  await page.locator("#number-format").click()
  await page.getByRole("option", { name: "1.234,56" }).click()
  await page.getByRole("button", { name: "Save" }).click()
  await expect(page.getByText("General settings saved")).toBeVisible()

  await pageReady(page, "/dashboard/finance")
  // a full amount: grouping with points, decimals after a comma, the symbol after the figure
  await expect(card(page, "Report summary")).toContainText(/\d{1,3}(\.\d{3})+,\d{2}\s\$/)
  // a medium date, day first
  await expect(page.locator("#main")).toContainText(/since \d{1,2} [A-Z][a-z]{2} \d{4}/)
  // and the time zone and language say they are saved, not applied
  await pageReady(page, "/settings/general")
  await expect(page.locator("#main")).toContainText("stay on New York time")
  await expect(page.locator("#main")).toContainText("the interface stays in English")
})

test("bonds: today's coupons read as due today, not as nothing received", async ({ page, context }) => {
  await freezeQuotes(context)
  await pageReady(page, "/investments/bonds-and-treasury-bills")
  const payouts = card(page, "Upcoming payouts")
  const todayChips = await payouts.getByText("Today", { exact: true }).count()
  const yieldTile = page.locator('#main [data-slot="stat-card"]').filter({ hasText: "Weighted avg. yield" })
  await expect(yieldTile).not.toContainText("No coupons received")
  if (todayChips > 0) {
    await expect(yieldTile).toContainText(`${todayChips} due today`)
    await expect(payouts).toContainText("due today")
  }
  // investment weight names every security (ranked bars, no "Other" slice)
  await expect(card(page, "Investment weight").locator("li")).toHaveCount(10)
  await expect(card(page, "Investment weight")).not.toContainText("Other")
})

test("monthly analytics: a past month says insights cover the month in progress", async ({ page }) => {
  await pageReady(page, "/money-management/monthly-analytics")
  await page.getByRole("button", { name: /previous month/i }).click()
  const note = page.locator('[data-slot="insights-note"]')
  await expect(note).toContainText("Insights cover the month in progress only")
  await note.getByRole("button", { name: /^Back to / }).click()
  await expect(note).toBeHidden()
  // the KPI and the list share one rounding rule
  const kpi = (await page.locator('#main [data-slot="stat-card"]').filter({ hasText: "Top category" }).textContent()) ?? ""
  const share = kpi.match(/(\d+\.\d)% of spend/)?.[1]
  expect(share, kpi).toBeTruthy()
  await expect(card(page, "Top categories")).toContainText(`${share}%`)
})

test("reduced motion: sheets, meters and skeletons don't animate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await pageReady(page, "/emis")
  const fill = page.locator('#main [role="meter"] span span').first()
  expect(await fill.evaluate((element) => getComputedStyle(element).transitionDuration)).toMatch(/^(0s|1e-05s)$/)
  await page.getByRole("button", { name: "Prepayment simulator" }).click()
  const sheet = page.getByRole("dialog", { name: "Prepayment simulator" })
  await expect(sheet).toBeVisible()
  expect(await sheet.evaluate((element) => getComputedStyle(element).animationDuration)).toMatch(/^(0s|1e-05s)$/)
})

test("links prefetch on intent, not on sight", async ({ page }) => {
  const rsc: string[] = []
  page.on("request", (request) => {
    if (request.headers()["rsc"] === "1" || request.url().includes("_rsc=")) rsc.push(request.url())
  })
  await pageReady(page, "/dashboard/finance")
  await page.waitForTimeout(1500)
  // the 20-odd visible sidebar and card links no longer fetch their routes on load
  expect(rsc.length, rsc.join("\n")).toBeLessThanOrEqual(2)
  const before = rsc.length
  await page.locator('[data-slot="sidebar"] a[href^="/dashboard/cash-flow"]').hover()
  await expect.poll(() => rsc.length).toBeGreaterThan(before)
  await page.locator('[data-slot="sidebar"] a[href^="/dashboard/cash-flow"]').click()
  await expect(page.locator("h1")).toHaveText("Cash flow")
})
