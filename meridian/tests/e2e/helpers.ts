import { expect, type BrowserContext, type Page } from "@playwright/test"

import { APPEARANCE_KEY, defaultAppearance, type Appearance } from "../../src/lib/appearance"

export type Mode = "light" | "dark"

/** Saves an appearance the way the customizer does, so the server renders it (cookie) and the client agrees. */
export async function setAppearance(context: BrowserContext, baseURL: string, appearance: Partial<Appearance>) {
  const value = encodeURIComponent(JSON.stringify({ ...defaultAppearance, ...appearance }))
  await context.addCookies([{ name: APPEARANCE_KEY, value, url: baseURL }])
}

/** Collects console errors, uncaught exceptions and failed responses while a test runs. */
export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  return errors
}

/** The opening <html …> tag of a server response. */
export function htmlTag(markup: string) {
  return markup.match(/<html[^>]*>/)?.[0] ?? ""
}

/**
 * Waits until the shell is hydrated and its listeners are attached: the sidebar wrapper gets data-motion="ready" one
 * frame after hydration (src/components/shell/app-shell.tsx). Keyboard shortcuts pressed before that go nowhere.
 */
export async function shellReady(page: Page) {
  await page.locator('[data-slot="sidebar-wrapper"][data-motion="ready"]').waitFor()
}

/** Every route of §12 with its page title (the h1 and the breadcrumb's last part) and the nav item it lights up. */
export const shellRoutes: { path: string; title: string; nav: string }[] = [
  { path: "/dashboard/finance", title: "Finance overview", nav: "/dashboard/finance" },
  { path: "/dashboard/cash-flow", title: "Cash flow", nav: "/dashboard/cash-flow" },
  { path: "/dashboard/net-worth", title: "Net worth", nav: "/dashboard/net-worth" },
  { path: "/transactions", title: "Transactions", nav: "/transactions" },
  { path: "/money-management/monthly-analytics", title: "Monthly analytics", nav: "/money-management/monthly-analytics" },
  { path: "/money-management/budget", title: "Budget", nav: "/money-management/budget" },
  { path: "/accounts", title: "Accounts", nav: "/accounts" },
  { path: "/cards", title: "Cards", nav: "/cards" },
  { path: "/investments/equities", title: "Equities", nav: "/investments/equities" },
  { path: "/investments/fno", title: "Futures & options", nav: "/investments/fno" },
  { path: "/investments/crypto", title: "Crypto", nav: "/investments/crypto" },
  { path: "/investments/mutual-funds", title: "Mutual funds", nav: "/investments/mutual-funds" },
  { path: "/investments/bonds-and-treasury-bills", title: "Bonds & T-Bills", nav: "/investments/bonds-and-treasury-bills" },
  { path: "/insurance-premiums", title: "Insurance premiums", nav: "/insurance-premiums" },
  { path: "/emis", title: "Loans & EMIs", nav: "/emis" },
  { path: "/invoices/list", title: "Invoices", nav: "/invoices/list" },
  { path: "/invoices/view/5099", title: "Invoice #5099", nav: "/invoices/list" },
  { path: "/invoices/create", title: "New invoice", nav: "/invoices/create" },
  { path: "/invoices/recurring", title: "Recurring invoices", nav: "/invoices/recurring" },
  { path: "/invoices/reminders", title: "Invoice reminders", nav: "/invoices/reminders" },
  { path: "/settings/general", title: "Settings", nav: "/settings" },
]

/**
 * A full-length screenshot of a shell page. The inset panel scrolls on its own (the document doesn't), so Playwright's
 * `fullPage` would stop at the viewport; for the shot the panel lets the document scroll instead.
 */
export async function screenshotFullPage(page: Page, path: string) {
  const style = await page.addStyleTag({
    content: `[data-slot="sidebar-wrapper"] { height: auto !important; min-height: 100svh !important; overflow: visible !important; }
      [data-slot="sidebar-inset"], [data-slot="shell-scroller"] { overflow: visible !important; }`,
  })
  await page.screenshot({ path, fullPage: true })
  await style.evaluate((node) => (node as Element).remove())
}

/**
 * Opens /dev/kit and waits until the fixtures have resolved (the simulated latency is 250–600ms per query): the
 * transactions table (or its phone cards) has rows, no skeleton is left in it, and the charts have drawn.
 */
export async function kitReady(page: Page) {
  await page.goto("/dev/kit", { waitUntil: "load" })
  const table = page.locator('[data-slot="data-table"]').first()
  // A real row (clickable, or a phone card), not one of the 8 skeleton rows the table shows while loading; on a busy
  // machine the data took over 10 s to arrive, hence the longer wait.
  await expect(table.locator("tbody tr[data-clickable], ul > li").first()).toBeVisible({ timeout: 60_000 })
  await expect(table.locator('[data-slot="skeleton"]')).toHaveCount(0)
  await expect(page.locator(".recharts-surface").first()).toBeVisible({ timeout: 60_000 })
}

/**
 * Opens a page built on the data layer and waits until every query has answered: the shell is hydrated and nothing in
 * <main> is busy or still a skeleton (the simulated latency is 250–600ms per query; a busy machine adds seconds).
 */
export async function pageReady(page: Page, path: string) {
  await page.goto(path, { waitUntil: "load" })
  await shellReady(page)
  const main = page.locator("#main")
  await expect(main.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 })
  await expect(main.locator('[data-slot="skeleton"]')).toHaveCount(0, { timeout: 60_000 })
}

/** Phase 5's pages (§12.4–§12.8) and their file names in qa/. */
export const moneyPages = [
  { path: "/transactions", name: "transactions", title: "Transactions" },
  { path: "/money-management/monthly-analytics", name: "monthly-analytics", title: "Monthly analytics" },
  { path: "/money-management/budget", name: "budget", title: "Budget" },
  { path: "/accounts", name: "accounts", title: "Accounts" },
  { path: "/cards", name: "cards", title: "Cards" },
] as const

/** The three Overview pages (§12.1–§12.3) and their file names in qa/. */
export const overviewPages = [
  { path: "/dashboard/finance", name: "finance", title: "Finance overview" },
  { path: "/dashboard/cash-flow", name: "cash-flow", title: "Cash flow" },
  { path: "/dashboard/net-worth", name: "net-worth", title: "Net worth" },
] as const

/** Phase 6's investment pages (§12.10–§12.14) and their file names in qa/. */
export const investmentPages = [
  { path: "/investments/equities", name: "equities", title: "Equities" },
  { path: "/investments/fno", name: "fno", title: "Futures & options" },
  { path: "/investments/crypto", name: "crypto", title: "Crypto" },
  { path: "/investments/mutual-funds", name: "mutual-funds", title: "Mutual funds" },
  { path: "/investments/bonds-and-treasury-bills", name: "bonds", title: "Bonds & T-Bills" },
] as const

/**
 * Freezes the live quotes (hooks/use-live-quotes.ts) for every page the context opens: no 3-second ticks, so figures
 * and screenshots stay put; `window.__meridianQuotes.tick()` moves them one step when a test wants a tick.
 */
export async function freezeQuotes(context: BrowserContext) {
  await context.addInitScript(() => {
    ;(window as unknown as { __meridianFreezeQuotes: boolean }).__meridianFreezeQuotes = true
  })
}

/** "$119,610.00" / "−$1,090.00" / "€42.1K" → a number (the full value of a compact <Money> is in its title). */
export function parseMoney(text: string) {
  const negative = /[−-]/.test(text)
  const value = Number(text.replace(/[^\d.]/g, ""))
  return negative ? -value : value
}
