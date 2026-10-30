import { expect, test, type Page } from "@playwright/test"

import { collectErrors, pageReady, parseMoney, setAppearance } from "./helpers"

// Phase 7 (§12.15–§12.23): Insurance, Loans & EMIs, the five Invoices screens, Settings and the system pages — the
// create-invoice form, payments that move cash, the D24–D28 fixes, the simulator, settings with Undo, appearance =
// customizer, 404 and the error page, period / entity / privacy, and phones.

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }

test.describe.configure({ timeout: 120_000 })

test.beforeEach(async ({ context, baseURL, page }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize(desktop)
})

const main = (page: Page) => page.locator("#main")
const rows = (page: Page) => main(page).locator("tbody tr[data-clickable]")
const sidebarLink = (page: Page, name: string) =>
  page.locator('[data-slot="sidebar"]').first().locator('[data-slot="sidebar-menu-item"]').filter({ has: page.getByRole("link", { name: new RegExp(`^${name}`) }) })
const tile = (page: Page, label: string) => main(page).locator('[data-slot="stat-card"]').filter({ has: page.getByText(new RegExp(`^${label}$`)) })

const phase7Pages = [
  { path: "/insurance-premiums", title: "Insurance premiums" },
  { path: "/emis", title: "Loans & EMIs" },
  { path: "/invoices/list", title: "Invoices" },
  { path: "/invoices/view/5099", title: "Invoice #5099" },
  { path: "/invoices/create", title: "New invoice" },
  { path: "/invoices/recurring", title: "Recurring invoices" },
  { path: "/invoices/reminders", title: "Invoice reminders" },
  { path: "/settings/general", title: "Settings" },
]

for (const target of phase7Pages) {
  test(`${target.path}: skeletons first, then data, one hero and no console errors`, async ({ page }) => {
    const errors = collectErrors(page)
    const html = await (await page.request.get(target.path)).text()
    expect(html).toContain('aria-busy="true"')
    await pageReady(page, target.path)
    await expect(page.locator("h1")).toHaveText(target.title)
    await expect(main(page).locator(".surface-hero")).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test("create invoice: validation, line totals, save as a draft, and the new invoice in the list", async ({ page }) => {
  await pageReady(page, "/invoices/create")
  await main(page).getByRole("button", { name: "Save draft" }).first().click()
  for (const message of ["Choose a client, or create one", "Enter the client's e-mail address", "Name the item", "Enter a rate above zero", "Enter hours above zero"]) {
    await expect(main(page)).toContainText(message)
  }

  await main(page).getByRole("combobox", { name: "Customer" }).click()
  await page.getByPlaceholder("Search customers or type a new name").fill("Kestrel")
  await page.getByRole("option", { name: /Kestrel Robotics/ }).click()
  await expect(main(page).getByLabel("E-mail")).toHaveValue("dana@kestrelrobotics.example")

  await main(page).getByLabel("Item 1", { exact: true }).fill("Treasury workshop")
  await main(page).getByLabel("Cost (rate) 1", { exact: true }).fill("150")
  await main(page).getByLabel("Hours 1", { exact: true }).fill("8")
  await expect(main(page).locator('[data-slot="line-price"]').first()).toHaveText("$1,200.00")
  // Enter adds a second row
  await main(page).getByLabel("Hours 1", { exact: true }).press("Enter")
  await main(page).getByLabel("Item 2", { exact: true }).fill("Follow-up")
  await main(page).getByLabel("Cost (rate) 2", { exact: true }).fill("120.50")
  await main(page).getByLabel("Hours 2", { exact: true }).fill("2")
  await expect(main(page).locator('[data-slot="line-price"]').nth(1)).toHaveText("$241.00")

  const summary = main(page).locator('[data-slot="invoice-summary"]')
  await expect(summary.locator('[data-slot="summary-subtotal"]')).toHaveText("$1,441.00")
  await expect(summary).toContainText("Tax (15%)")
  await expect(summary.locator('[data-slot="summary-tax"]')).toHaveText("$216.15")
  await expect(summary.locator('[data-slot="summary-total"]')).toHaveText("$1,657.15")
  // the live preview carries the same figures
  await main(page).getByRole("radio", { name: "Preview" }).click()
  await expect(main(page).locator('[data-slot="invoice-document"] [data-slot="invoice-total"]')).toHaveText("$1,657.15")

  await main(page).getByRole("button", { name: "Save draft" }).first().click()
  await expect(page).toHaveURL(/\/invoices\/list\?.*new=5100/)
  await expect(page.locator("[data-sonner-toast]").first()).toContainText("Draft #5100 saved")
  const first = rows(page).first()
  await expect(first).toContainText("#5100")
  await expect(first).toContainText("Draft")
  await expect(first).toContainText("$1,657.15")
})

test("mark as paid books the income: the invoice settles and the account's balance rises by it", async ({ page }) => {
  await pageReady(page, "/invoices/view/5097")
  const due = parseMoney((await main(page).locator('[data-slot="amount-due"] [data-num]').first().getAttribute("title")) ?? (await main(page).locator('[data-slot="amount-due"] [data-num]').first().innerText()))
  expect(due).toBeGreaterThan(0)
  await main(page).getByRole("button", { name: "Mark as paid" }).click()
  const sheet = page.getByRole("dialog", { name: "Mark as paid · #5097" })
  const total = await sheet.locator('[data-slot="pay-total"] p').innerText()
  const [, account, rises] = total.match(/^(.+) rises to (.+?)( ·|$)/) ?? []
  expect(account).toBeTruthy()
  await sheet.getByRole("button", { name: "Mark as paid" }).click()
  await expect(sheet).toBeHidden()
  await expect(main(page).locator("header")).toContainText("Paid")
  await expect(main(page).locator('[data-slot="amount-due"]')).toContainText("$0.00")
  await expect(main(page).locator('[data-slot="invoice-activity"]')).toContainText("Payment received")

  // client-side navigation keeps the in-memory book: the account shows the new balance
  await sidebarLink(page, "Accounts").getByRole("link").click()
  await expect(page.locator("h1")).toHaveText("Accounts")
  const card = main(page).locator("article").filter({ has: page.getByRole("heading", { name: account.trim(), exact: true }) })
  await expect(card).toContainText(rises.trim())
})

test("D24, D25, D26, D28: one date format, a credit chip, the labelled tax amount, labelled status chips", async ({ page }) => {
  await pageReady(page, "/invoices/list")
  // D24: every issued date reads "Oct 31, 2026"
  const issued = await rows(page).locator("td:nth-child(6)").allInnerTexts()
  expect(issued.length).toBeGreaterThan(5)
  for (const text of issued) expect(text.trim()).toMatch(/^[A-Z][a-z]{2} \d{1,2}, \d{4}$/)
  // D28: each status has its icon and its word
  const status = rows(page).first().locator("td:nth-child(3) [data-status]")
  await expect(status.locator("svg")).toHaveCount(1)
  await expect(status).toHaveText(/\w+/)
  // D25: the overpaid invoice shows a credit, not a negative balance
  await main(page).getByPlaceholder("Search ID or client").fill("Arbor")
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first().locator('[data-status="credit"]')).toHaveText("Credit $78.00")
  await expect(rows(page).first()).not.toContainText("−$78")
  // D26: the detail shows "Tax (15%)" as a label and the amount in the money column
  await pageReady(page, "/invoices/view/5099")
  const totals = main(page).locator('[data-slot="invoice-totals"]')
  await expect(totals.locator('[data-slot="invoice-tax-label"]')).toHaveText("Tax (15%)")
  await expect(totals.locator('[data-slot="invoice-tax"]')).toHaveText("$468.00")
  await expect(totals.locator('[data-slot="invoice-total"]')).toHaveText("$3,588.00")
})

test("D27: next runs relative to today, the passed one an 'Overdue run', and Run now clears it", async ({ page }) => {
  await pageReady(page, "/invoices/recurring")
  const row = (id: string) => rows(page).filter({ hasText: id })
  await expect(row("RINV-1003")).toContainText("Overdue run")
  await expect(row("RINV-1001")).toContainText(/In \d+ days|Tomorrow|Today/)
  await expect(row("RINV-1005")).toContainText("—")
  await expect(row("RINV-1004").locator('[data-status="paused"]')).toHaveText("Paused")
  await main(page).getByRole("alert").or(main(page).getByRole("status")).filter({ hasText: "RINV-1003" }).getByRole("button", { name: "Run now" }).click()
  await expect(page.locator("[data-sonner-toast]").first()).toContainText("RINV-1003 ran · invoice #5100 sent")
  await expect(row("RINV-1003")).not.toContainText("Overdue run")
  await expect(row("RINV-1003")).toContainText(/In \d+ days/)
})

test("the prepayment simulator: more extra saves more; a one-time prepayment books and lowers the balance", async ({ page }) => {
  await pageReady(page, "/emis")
  const outstanding = parseMoney((await tile(page, "Total outstanding balance").locator("[data-num]").first().getAttribute("title")) ?? "")
  await main(page).getByRole("button", { name: "Prepayment simulator" }).click()
  const sheet = page.getByRole("dialog", { name: "Prepayment simulator" })
  const saved = () => sheet.locator('[data-slot="simulator-results"] > div').first().locator("[data-num]")
  await expect(saved()).toBeVisible()
  const at200 = parseMoney(await saved().innerText())
  expect(at200).toBeGreaterThan(0)
  await sheet.getByRole("slider", { name: "Extra per month" }).focus()
  await page.keyboard.press("End")
  await expect(sheet).toContainText("$1,000.00")
  await expect.poll(async () => parseMoney(await saved().innerText())).toBeGreaterThan(at200)
  await expect(sheet.locator('[data-slot="simulator-chart"] .recharts-surface')).toBeVisible()

  await sheet.getByRole("radio", { name: "One payment now" }).click()
  await sheet.getByLabel("One-time amount").fill("5000")
  await expect(sheet.getByRole("button", { name: "Prepay $5,000.00" })).toBeVisible()
  await sheet.getByRole("button", { name: "Prepay $5,000.00" }).click()
  const pay = page.getByRole("dialog", { name: /^Prepay · / })
  await expect(pay.getByLabel("Prepayment")).toHaveValue(/^5,000(\.00)?$/)
  await expect(pay.locator('[data-slot="pay-total"]')).toContainText("saves")
  await pay.getByRole("button", { name: "Prepay $5,000.00" }).click()
  await expect(pay).toBeHidden()
  await expect.poll(async () => parseMoney((await tile(page, "Total outstanding balance").locator("[data-num]").first().getAttribute("title")) ?? "")).toBeLessThan(outstanding - 4000)
})

test("pay the overdue EMI and premium: the banners go, the badge clears, Undo brings them back", async ({ page }) => {
  await pageReady(page, "/emis")
  await expect(sidebarLink(page, "Loans & EMIs")).toContainText("1 overdue")
  const banner = main(page).getByRole("alert").filter({ hasText: "overdue" })
  await banner.getByRole("button", { name: "Pay now" }).click()
  const sheet = page.getByRole("dialog", { name: /^Pay EMI · / })
  await expect(sheet.getByLabel("Instalment")).toHaveValue(/^610(\.00)?$/)
  await sheet.getByRole("button", { name: "Pay $610.00" }).click()
  await expect(banner).toBeHidden()
  await expect(sidebarLink(page, "Loans & EMIs")).not.toContainText("overdue")
  await expect(tile(page, "Next payment due")).not.toContainText("overdue")
  await page.locator("[data-sonner-toast]").first().getByRole("button", { name: "Undo" }).click()
  await expect(sidebarLink(page, "Loans & EMIs")).toContainText("1 overdue")

  await sidebarLink(page, "Insurance Premiums").getByRole("link").click()
  await expect(page.locator("h1")).toHaveText("Insurance premiums")
  const premium = main(page).getByRole("alert").filter({ hasText: "overdue" })
  await premium.getByRole("button", { name: "Pay now" }).click()
  const pay = page.getByRole("dialog", { name: /^Pay premium · / })
  await pay.getByRole("button", { name: "Pay $145.00" }).click()
  await expect(premium).toBeHidden()
  await expect(tile(page, "Next payment due")).not.toContainText("overdue")
})

test("settings: save with the unsaved bar, Undo puts it back; the profile name reaches the sidebar", async ({ page }) => {
  await pageReady(page, "/settings/general")
  const fiscal = main(page).getByRole("combobox", { name: "Fiscal year starts" })
  await expect(fiscal).toHaveText("January")
  await fiscal.click()
  await page.getByRole("option", { name: "April" }).click()
  const bar = main(page).getByRole("region", { name: "Unsaved changes" })
  await expect(bar).toBeVisible()
  await bar.getByRole("button", { name: "Save" }).click()
  await expect(bar).toBeHidden()
  const toast = page.locator("[data-sonner-toast]").filter({ hasText: "General settings saved" })
  await expect(toast).toBeVisible()
  await expect(fiscal).toHaveText("April")
  await toast.getByRole("button", { name: "Undo" }).click()
  await expect(fiscal).toHaveText("January")

  await main(page).getByRole("link", { name: "Profile" }).click()
  await expect(main(page).getByRole("heading", { name: "Profile", level: 2 })).toBeVisible()
  await main(page).getByLabel("Full name").fill("Robin Vale")
  await main(page).getByRole("region", { name: "Unsaved changes" }).getByRole("button", { name: "Save" }).click()
  await expect(page.locator('[data-slot="sidebar"]').first()).toContainText("Robin Vale")
})

test("appearance in settings and the customizer are one: a change in either shows in the other", async ({ page }) => {
  await pageReady(page, "/settings/appearance")
  const card = main(page).locator('[data-slot="settings-appearance"]')
  await card.getByRole("radiogroup", { name: "Theme preset" }).getByRole("radio", { name: /Midnight/ }).click()
  await expect(page.locator("html")).toHaveAttribute("data-preset", "midnight")
  await page.getByTestId("customizer-trigger").click()
  const sheet = page.getByTestId("theme-customizer")
  await expect(sheet.getByRole("radiogroup", { name: "Theme preset" }).getByRole("radio", { name: /Midnight/ })).toHaveAttribute("aria-checked", "true")
  await sheet.getByRole("radiogroup", { name: "Density" }).getByRole("radio", { name: "Compact" }).click()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(page.locator("html")).toHaveAttribute("data-density", "compact")
  await expect(card.getByRole("radiogroup", { name: "Density" }).getByRole("radio", { name: "Compact" })).toHaveAttribute("aria-checked", "true")
})

test("system pages: a designed 404 inside the shell, and the error page's Try again recovers", async ({ page }) => {
  const response = await page.goto("/no-such-page", { waitUntil: "load" })
  expect(response?.status()).toBe(404)
  await expect(page.locator("h1")).toHaveText("This page doesn't exist")
  await expect(main(page).getByRole("link", { name: "Go to overview" })).toBeVisible()
  await expect(page.locator('[data-slot="sidebar"]').first()).toBeVisible()
  const unknownTab = await page.goto("/settings/nope", { waitUntil: "load" })
  expect(unknownTab?.status()).toBe(404)
  await expect(page.locator("h1")).toHaveText("This page doesn't exist")
  const notAnInvoice = await page.goto("/invoices/view/abc", { waitUntil: "load" })
  expect(notAnInvoice?.status()).toBe(404)

  await page.addInitScript(() => {
    ;(window as unknown as { __meridianFailRender: number }).__meridianFailRender = 1
  })
  await page.goto("/settings/general", { waitUntil: "load" })
  const card = main(page).locator('[data-slot="error-page"]')
  await expect(card).toBeVisible({ timeout: 30_000 })
  await expect(card.getByRole("heading", { name: "Something went wrong" })).toBeVisible()
  await expect(card.locator('[data-slot="error-digest"]')).toHaveText(/\S{6,}/)
  await card.getByRole("button", { name: "Try again" }).click()
  await expect(page.locator("h1")).toHaveText("Settings")
  await expect(card).toBeHidden()
})

test("period, entity and privacy: the period's collections, the entity's own numbers and currency, blurred figures", async ({ page }) => {
  await pageReady(page, "/invoices/list?period=last-month")
  await expect(tile(page, "Paid")).toContainText("collected last month")
  await pageReady(page, "/invoices/list?entity=europe")
  await expect(rows(page).first()).toContainText("#3099")
  await expect(tile(page, "Unpaid")).toContainText("€")
  await pageReady(page, "/emis?entity=europe")
  await expect(tile(page, "Total monthly EMI")).toContainText("€")
  await page.getByTestId("privacy-toggle").click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  await expect(tile(page, "Total monthly EMI").locator(".privacy-blur").first()).toBeVisible()
})

test("phones: invoices as cards, no sideways scroll on any new page, the form stacks", async ({ page }) => {
  await page.setViewportSize(phone)
  for (const target of phase7Pages) {
    await pageReady(page, target.path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, target.path).toBeLessThanOrEqual(0)
  }
  await pageReady(page, "/invoices/list")
  await expect(main(page).locator('[data-slot="invoices"] table')).toHaveCount(0)
  await expect(main(page).locator('[data-slot="invoices"] ul > li').first()).toContainText("#5099")
  await pageReady(page, "/invoices/create")
  await expect(main(page).getByRole("radio", { name: "Split" })).toHaveCount(0)
})
