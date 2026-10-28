import { expect, test, type Page } from "@playwright/test"
import { readFile } from "node:fs/promises"

import { collectErrors, kitReady, setAppearance } from "./helpers"

// /dev/kit (phase 3): the DataTable (sorting, filtering, selection, export, clickable rows), the chart kit (menu,
// table view, privacy) and the kit's links into the shell (InsightCard → Ask Meridian). The page is dev-only; the test
// server serves it because playwright.config.ts sets MERIDIAN_DEV_PAGES=1.

const desktop = { width: 1440, height: 900 }

// The kit page is the heaviest page (13 charts, two tables, the whole ledger on the client): alone each test takes
// 15–30 s, but with four workers on a busy machine some passed 60 s in the full run. Same budget as kit-visual.
test.describe.configure({ timeout: 180_000 })

const transactions = (page: Page) => page.getByRole("region", { name: "Transactions", exact: true })

/** The numeric values of the Amount column on the current page. */
async function amounts(page: Page) {
  const texts = await transactions(page).locator("tbody tr td:nth-last-child(3)").allInnerTexts()
  return texts.map((text) => Number(text.replace(/[^\d.−-]/g, "").replace("−", "-")))
}

test.beforeEach(async ({ context, baseURL, page }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.setViewportSize(desktop)
})

test("the kit renders every section without console errors", async ({ page }) => {
  const errors = collectErrors(page)
  await kitReady(page)
  for (const name of ["Page anatomy", "KPIs", "Insights", "Lists", "Meters & rings", "States", "Forms & overlays", "Charts", "Chart states", "Tables"]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible()
  }
  await expect(page.locator(".recharts-surface").nth(7)).toBeVisible()
  expect(errors).toEqual([])
})

test("table: sorts by a column, newest first by default, shift-click adds a second sort", async ({ page }) => {
  await kitReady(page)
  const table = transactions(page)
  await expect(table.getByRole("columnheader", { name: "Date" })).toHaveAttribute("aria-sort", "descending")

  // TanStack sorts numeric columns largest first on the first click, then ascending
  const amountHeader = table.getByRole("columnheader", { name: "Amount" })
  await amountHeader.getByRole("button").click()
  await expect(amountHeader).toHaveAttribute("aria-sort", "descending")
  const descending = await amounts(page)
  expect(descending).toEqual([...descending].sort((a, b) => b - a))
  expect(descending[0]).toBeGreaterThan(0)

  await amountHeader.getByRole("button").click()
  await expect(amountHeader).toHaveAttribute("aria-sort", "ascending")
  const ascending = await amounts(page)
  expect(ascending).toEqual([...ascending].sort((a, b) => a - b))
  expect(ascending[0]).toBeLessThan(0)

  // shift-click keeps the amount sort and adds the status one
  await table.getByRole("columnheader", { name: "Status" }).getByRole("button").click({ modifiers: ["Shift"] })
  await expect(amountHeader).toHaveAttribute("aria-sort", "ascending")
  await expect(table.getByRole("columnheader", { name: "Status" })).toHaveAttribute("aria-sort", "ascending")
})

test("table: saved views, faceted filter with counts, debounced search, clear", async ({ page }) => {
  await kitReady(page)
  const table = transactions(page)

  await page.getByRole("tab", { name: /Pending/ }).click()
  await expect(table.locator("tbody tr")).toHaveCount(3)
  await expect(page.getByText(/Showing 1–3 of 3/)).toBeVisible()
  await page.getByRole("tab", { name: /^All/ }).click()

  const toolbar = page.locator('[data-slot="data-table"]').first()
  await toolbar.locator('[data-slot="popover-trigger"]', { hasText: "Status" }).click()
  const pending = page.getByRole("option", { name: /Pending/ })
  await expect(pending).toContainText("3")
  await pending.click()
  await page.keyboard.press("Escape")
  await expect(table.locator("tbody tr")).toHaveCount(3)
  for (const row of await table.locator("tbody tr").all()) await expect(row).toContainText("Pending")

  await toolbar.getByRole("button", { name: "Clear", exact: true }).click()
  await expect(table.locator("tbody tr")).toHaveCount(10)

  await page.getByRole("searchbox", { name: "Search transactions" }).fill("Juniper")
  await expect(table.locator("tbody tr").first()).toContainText("Juniper")
  const rows = await table.locator("tbody tr").allInnerTexts()
  for (const text of rows) expect(text).toContain("Juniper")
})

test("table: selecting rows shows the bulk bar; clearing hides it", async ({ page }) => {
  await kitReady(page)
  const table = transactions(page)
  await table.locator("tbody tr").nth(0).getByRole("checkbox", { name: "Select row" }).click()
  await table.locator("tbody tr").nth(2).getByRole("checkbox", { name: "Select row" }).click()
  const bar = page.getByRole("toolbar", { name: "Bulk actions" })
  await expect(bar).toContainText("2 selected")
  await expect(table.locator('tbody tr[data-state="selected"]')).toHaveCount(2)

  await table.getByRole("checkbox", { name: "Select all rows on this page" }).click()
  await expect(bar).toContainText("10 selected")
  await bar.getByRole("button", { name: "Clear selection" }).click()
  await expect(bar).toBeHidden()
})

test("table: a row click or Enter opens its detail sheet; the … menu doesn't", async ({ page }) => {
  await kitReady(page)
  const table = transactions(page)
  const first = table.locator("tbody tr").first()
  const merchant = (await first.locator("td").nth(2).locator(".text-body-strong").innerText()).trim()

  await first.locator("td").nth(4).click()
  const sheet = page.getByRole("dialog", { name: merchant })
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()

  await first.focus()
  await page.keyboard.press("Enter")
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")

  await first.getByRole("button", { name: new RegExp(`Actions for`) }).click()
  await expect(page.getByRole("menuitem", { name: "View details" })).toBeVisible()
  await expect(sheet).toBeHidden()
  await page.keyboard.press("Escape")
})

test("table: the palette's export event downloads the filtered rows as CSV and is marked handled", async ({ page }) => {
  await kitReady(page)
  await page.getByRole("tab", { name: /Income/ }).click()
  const download = page.waitForEvent("download")
  const handled = await page.evaluate(() => {
    const detail = { handled: false }
    window.dispatchEvent(new CustomEvent("meridian:export-table", { detail }))
    return detail.handled
  })
  expect(handled).toBe(true)
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^transactions-\d{4}-\d{2}-\d{2}\.csv$/)
  const csv = (await readFile(await file.path())).toString("utf8").replace(/^﻿/, "")
  const [header, ...lines] = csv.trim().split("\r\n")
  expect(header).toBe("Date,Merchant,Group,Category,Account,Amount,Status")
  expect(lines.length).toBeGreaterThan(10)
  // only income rows, amounts as plain positive numbers
  for (const line of lines) expect(line).toMatch(/,Income,.*,\d+(\.\d+)?,(Completed|Pending|Failed|completed|pending|failed)$/i)
})

test("charts: View as table, Download CSV, Download PNG and Full screen from a chart's menu", async ({ page }) => {
  await kitReady(page)
  const card = page.locator('[data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: "Revenue by stream" }) })
  await card.getByRole("button", { name: "Revenue by stream: chart options" }).click()
  await page.getByRole("menuitem", { name: "View as table" }).click()
  const table = card.getByRole("table", { name: "Revenue by stream" })
  await expect(table).toBeVisible()
  await expect(table.getByRole("columnheader", { name: "Products" })).toBeVisible()

  await card.getByRole("button", { name: "Revenue by stream: chart options" }).click()
  const download = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Download CSV" }).click()
  expect((await download).suggestedFilename()).toMatch(/^revenue-by-stream-\d{4}-\d{2}-\d{2}\.csv$/)

  // back to the chart, then a PNG of it (the SVG with its token colours resolved, drawn at 2×)
  await card.getByRole("button", { name: "Revenue by stream: chart options" }).click()
  await page.getByRole("menuitem", { name: "View as chart" }).click()
  await expect(card.locator(".recharts-surface")).toBeVisible()
  await card.getByRole("button", { name: "Revenue by stream: chart options" }).click()
  const png = page.waitForEvent("download")
  await page.getByRole("menuitem", { name: "Download PNG" }).click()
  const file = await png
  expect(file.suggestedFilename()).toMatch(/^revenue-by-stream-\d{4}-\d{2}-\d{2}\.png$/)
  const bytes = await readFile(await file.path())
  expect(bytes.subarray(1, 4).toString("ascii")).toBe("PNG")
  expect(bytes.length).toBeGreaterThan(10_000)

  // full screen shows the same chart in a dialog
  await card.getByRole("button", { name: "Revenue by stream: chart options" }).click()
  await page.getByRole("menuitem", { name: "Full screen" }).click()
  const dialog = page.getByRole("dialog", { name: "Revenue by stream" })
  await expect(dialog.locator(".recharts-surface")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("charts: privacy mode masks axis amounts and blurs legend and tooltip figures", async ({ page }) => {
  await kitReady(page)
  const card = page.locator('[data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: "Revenue by stream" }) })
  const ticks = card.locator(".recharts-cartesian-axis-tick-value")
  await expect(ticks.filter({ hasText: /^\$\d/ }).first()).toBeVisible()

  await page.getByRole("radiogroup", { name: "Privacy" }).getByRole("radio", { name: /Hidden/ }).click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  await expect(ticks.filter({ hasText: "•••" }).first()).toBeVisible()
  await expect(ticks.filter({ hasText: /\$/ })).toHaveCount(0)
  const legendAmounts = card.getByRole("list", { name: "Legend" }).locator("[data-num]")
  await expect(legendAmounts.first()).toBeVisible()
  await expect(legendAmounts.locator(".privacy-blur")).toHaveCount(await legendAmounts.count())

  const plot = card.locator(".recharts-surface")
  await plot.scrollIntoViewIfNeeded()
  const box = (await plot.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6, { steps: 4 })
  const tooltip = card.locator(".recharts-tooltip-wrapper [data-num]").first()
  await expect(tooltip).toBeVisible()
  await expect(tooltip.locator(".privacy-blur")).toHaveCount(1)
})

test("an InsightCard's Why? opens Ask Meridian with its question answered", async ({ page }) => {
  await kitReady(page)
  const insight = page.locator("#insights article").filter({ hasText: "runway" })
  await insight.getByRole("button", { name: /Why\?/ }).click()
  const sheet = page.getByTestId("assistant-sheet")
  await expect(sheet).toBeVisible()
  await expect(sheet).toContainText("Summarise my cash runway")
  await expect(sheet.getByRole("table")).toContainText("Runway", { timeout: 15_000 })
})

test("form sheet: zod errors inline, then a valid transaction is added with Undo", async ({ page }) => {
  test.slow()
  await kitReady(page)
  await page.getByRole("button", { name: "Add transaction" }).click()
  const sheet = page.getByRole("dialog", { name: "Add transaction" })
  await expect(sheet).toBeVisible()
  await sheet.getByRole("button", { name: "Add transaction" }).click()
  await expect(sheet).toContainText("Enter an amount above zero")
  await expect(sheet).toContainText("Choose a category")

  await sheet.getByLabel("Amount").fill("1250.5")
  await expect(sheet.getByLabel("Amount")).toHaveValue("1,250.5")
  await sheet.getByRole("combobox", { name: "Category" }).click()
  await page.getByRole("option", { name: /Office rent/ }).click()
  await sheet.getByRole("combobox", { name: "Counterparty" }).click()
  await page.getByPlaceholder("Search or type a new name").fill("Larkhaven Studio")
  await page.getByRole("option", { name: /Create “Larkhaven Studio”/ }).click()
  await sheet.getByRole("combobox", { name: "Account" }).click()
  await page.getByRole("option", { name: /Business Checking/ }).click()
  await sheet.getByRole("button", { name: "Add transaction" }).click()
  await expect(sheet).toBeHidden()
  await expect(page.getByText("Transaction added")).toBeVisible()
  await page.getByRole("searchbox", { name: "Search transactions" }).fill("Larkhaven")
  await expect(transactions(page).locator("tbody tr")).toHaveCount(1)
  await expect(transactions(page).locator("tbody tr").first()).toContainText("1,250.50")
})
