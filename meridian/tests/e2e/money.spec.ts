import { expect, test, type Page } from "@playwright/test"

import { collectErrors, moneyPages, pageReady, setAppearance } from "./helpers"

// Phase 5: Transactions (+ add and detail sheets), Monthly analytics, Budget, Accounts and Cards on the data layer —
// loading → data, the add form, URL links (?group, ?category, ?sheet=new), facets and bulk actions, the month pages,
// budget and card controls, the global period / entity / privacy, the sidebar badges, and phones.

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
/** A sidebar nav item: its link and the badge beside it (SidebarMenuBadge is the link's sibling). */
const sidebarLink = (page: Page, name: string) =>
  page.locator('[data-slot="sidebar"]').first().locator('[data-slot="sidebar-menu-item"]').filter({ has: page.getByRole("link", { name: new RegExp(`^${name}`) }) })
const article = (page: Page, title: string) => main(page).locator("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) })

for (const money of moneyPages) {
  test(`${money.name}: the first paint is skeletons, then every section has data, one hero and no console errors`, async ({ page }) => {
    const errors = collectErrors(page)
    const html = await (await page.request.get(money.path)).text()
    expect(html).toContain('aria-busy="true"')
    await pageReady(page, money.path)
    await expect(page.locator("h1")).toHaveText(money.title)
    expect(await main(page).locator("[data-num]").count()).toBeGreaterThan(8)
    await expect(main(page).locator(".surface-hero")).toHaveCount(1)
    expect(errors).toEqual([])
  })
}

test("transactions: the add form validates, saves, highlights the new row and undoes", async ({ page }) => {
  await pageReady(page, "/transactions")
  await main(page).getByRole("button", { name: "Add transaction", exact: true }).click()
  const sheet = page.getByRole("dialog", { name: "Add transaction" })
  await expect(page).toHaveURL(/[?&]sheet=new/)
  await sheet.getByRole("button", { name: "Add transaction" }).click()
  for (const message of ["Enter an amount above zero", "Choose a category", "Say who it was with", "Choose an account"]) await expect(sheet).toContainText(message)

  await sheet.getByLabel("Amount").fill("1234.5")
  await sheet.getByRole("combobox", { name: "Category" }).click()
  await page.getByRole("option", { name: /Office rent/ }).click()
  await sheet.getByRole("combobox", { name: "Counterparty" }).click()
  await page.keyboard.type("Larkhaven Studio")
  await page.getByRole("option", { name: /Create “Larkhaven Studio”/ }).click()
  await sheet.getByRole("combobox", { name: "Account" }).click()
  await page.getByRole("option", { name: /Business Checking/ }).click()
  await sheet.getByRole("button", { name: "Add transaction" }).click()

  await expect(sheet).toBeHidden()
  await expect(page).not.toHaveURL(/sheet=new/)
  const toast = page.locator("[data-sonner-toast]").filter({ hasText: "Transaction added" })
  await expect(toast).toBeVisible()
  const added = rows(page).filter({ hasText: "Larkhaven Studio" })
  await expect(added).toHaveAttribute("data-highlight", "true")
  await expect(added).toContainText("−$1,234.50")
  await toast.getByRole("button", { name: "Undo" }).click()
  await expect(rows(page).filter({ hasText: "Larkhaven Studio" })).toHaveCount(0)
})

test("transactions: ?sheet=new (the palette's action) and the N key open the add sheet", async ({ page }) => {
  await pageReady(page, "/transactions?sheet=new")
  const sheet = page.getByRole("dialog", { name: "Add transaction" })
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(page).not.toHaveURL(/sheet=new/)
  await main(page).getByRole("heading", { level: 1 }).click()
  await page.keyboard.press("n")
  await expect(sheet).toBeVisible()
})

test("transactions: a row opens the detail sheet — timeline, counterparty, similar rows in place, editable category", async ({ page }) => {
  await pageReady(page, "/transactions")
  const first = rows(page).first()
  const merchant = (await first.locator(".text-body-strong").first().innerText()).trim()
  await first.click()
  const sheet = page.locator('[data-slot="transaction-sheet"]')
  await expect(sheet.getByRole("heading", { name: merchant, exact: true })).toBeVisible()
  for (const step of ["Created", "Authorized", "Settled"]) await expect(sheet.getByRole("list", { name: "Status" })).toContainText(step)
  await expect(sheet.getByRole("heading", { name: /Similar transactions/ })).toBeVisible()
  await expect(sheet.getByText(/transactions? in 90 days/)).toBeVisible()

  const similar = sheet.getByRole("heading", { name: /Similar transactions/ }).locator("..").getByRole("button").first()
  if (await similar.count()) {
    await similar.click()
    await expect(sheet.getByRole("heading", { level: 2 })).toBeVisible()
  }
  const category = sheet.getByRole("combobox", { name: "Category" })
  const current = (await category.innerText()).trim()
  await category.click()
  const option = page.getByRole("option").filter({ hasNotText: current }).first()
  const name = (await option.innerText()).split("\n")[0].trim()
  await option.click()
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: `Moved to ${name}` })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
})

test("transactions: ?group= picks the saved view, ?category= the facet; KPI cards toggle views", async ({ page }) => {
  await pageReady(page, "/transactions?group=income")
  await expect(page.getByRole("tab", { name: /^Income/ })).toHaveAttribute("aria-selected", "true")
  for (const row of await rows(page).all()) await expect(row).toContainText("Income")

  await pageReady(page, "/transactions?category=payroll")
  await expect(main(page).locator('[data-slot="popover-trigger"]', { hasText: "Category" })).toContainText("Payroll")
  await expect(rows(page).first()).toBeVisible()
  for (const row of await rows(page).all()) await expect(row).toContainText("Payroll")

  await pageReady(page, "/transactions")
  await main(page).getByRole("button", { name: /^Money out/ }).click()
  await expect(page.getByRole("tab", { name: /^Expenses/ })).toHaveAttribute("aria-selected", "true")
  await expect(page).toHaveURL(/[?&]view=expenses/)
  await expect(main(page).getByRole("button", { name: /^Money out/ })).toHaveAttribute("aria-pressed", "true")
})

test("transactions: day headers with the day's net; facets, bulk flag and delete with undo", async ({ page }) => {
  await pageReady(page, "/transactions")
  const header = main(page).locator('tbody tr[data-slot="group-header"]').first()
  await expect(header).toContainText(/Today|Yesterday|\w{3}, \w{3} \d+/i)
  await expect(header).toContainText("Net")
  // the day headers go away when another column leads the sort
  await main(page).getByRole("columnheader", { name: "Amount" }).getByRole("button").click()
  await expect(main(page).locator('tbody tr[data-slot="group-header"]')).toHaveCount(0)
  await main(page).getByRole("columnheader", { name: "Date" }).getByRole("button").click()

  const flaggedTab = page.getByRole("tab", { name: /^Flagged/ })
  const flaggedBefore = Number((await flaggedTab.innerText()).replace(/\D/g, ""))
  await main(page).locator('[data-slot="popover-trigger"]', { hasText: "Status" }).click()
  await page.getByRole("option", { name: /Completed/ }).click()
  await page.keyboard.press("Escape")
  for (const row of (await rows(page).all()).slice(0, 5)) await expect(row).toContainText("Completed")

  await rows(page).nth(0).getByRole("checkbox", { name: "Select row" }).click()
  await rows(page).nth(1).getByRole("checkbox", { name: "Select row" }).click()
  const bar = page.getByRole("toolbar", { name: "Bulk actions" })
  await expect(bar).toContainText("2 selected")
  await expect(bar.getByRole("button", { name: "Categorize" })).toBeVisible()
  await bar.getByRole("button", { name: "Flag" }).click()
  await expect(flaggedTab).toContainText(String(flaggedBefore + 2))

  await rows(page).nth(0).getByRole("checkbox", { name: "Select row" }).click()
  const merchant = (await rows(page).nth(0).locator(".text-body-strong").first().innerText()).trim()
  const count = await rows(page).filter({ hasText: merchant }).count()
  await bar.getByRole("button", { name: "Delete" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  const toast = page.locator("[data-sonner-toast]").filter({ hasText: "deleted" })
  await expect(toast).toBeVisible()
  await toast.getByRole("button", { name: "Undo" }).click()
  await expect(rows(page).filter({ hasText: merchant })).toHaveCount(count)
})

test("monthly analytics: the month picker moves to September and back; subscriptions have menus and a sheet", async ({ page }) => {
  await pageReady(page, "/money-management/monthly-analytics")
  await expect(main(page).getByText(/Spending, income and subscriptions for October 2026 so far/)).toBeVisible()
  await main(page).getByRole("button", { name: "Previous month" }).click()
  await expect(page).toHaveURL(/[?&]month=2026-09/)
  await expect(main(page).getByText(/for September 2026\./)).toBeVisible()
  await expect(main(page).getByRole("button", { name: /Why\?/ })).toHaveCount(0)
  await expect(main(page).getByRole("button", { name: "Next month" })).toBeEnabled()
  await main(page).getByRole("button", { name: "Next month" }).click()
  await expect(page).not.toHaveURL(/month=/)
  await expect(main(page).getByRole("button", { name: "Next month" })).toBeDisabled()

  const subscriptions = main(page).locator("section").filter({ has: page.getByRole("heading", { name: "Subscriptions", exact: true }) })
  await subscriptions.getByRole("button", { name: /^Options for/ }).first().click()
  await page.getByRole("menuitem", { name: /Mark as (business|personal)/ }).click()
  await expect(page.locator("[data-sonner-toast]").filter({ hasText: /marked as/ })).toBeVisible()
  await subscriptions.getByRole("listitem").first().getByRole("button").first().click()
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Recent charges" })).toBeVisible()
})

test("budget: an inline limit below the spend turns the category over budget and lights the sidebar badge", async ({ page }) => {
  await pageReady(page, "/money-management/budget")
  await expect(sidebarLink(page, "Budget")).not.toContainText("over")
  await main(page).getByRole("button", { name: "Edit the Food limit" }).click()
  await page.getByLabel("Food limit", { exact: true }).fill("200")
  await page.getByRole("button", { name: "Save" }).click()
  const attention = main(page).locator("section").filter({ has: page.getByRole("heading", { name: "Needs attention" }) })
  await expect(attention.getByRole("link").first()).toContainText("Over budget")
  await expect(sidebarLink(page, "Budget")).toContainText("1 over")
  await page.locator("[data-sonner-toast]").filter({ hasText: "Food limit" }).getByRole("button", { name: "Undo" }).click()
  await expect(sidebarLink(page, "Budget")).not.toContainText("over")

  await main(page).getByRole("button", { name: "Add spend" }).click()
  const sheet = page.getByRole("dialog", { name: "Add spend" })
  await sheet.getByRole("combobox", { name: "Category" }).click()
  await expect(page.getByRole("option")).toHaveCount(6)
  await page.keyboard.press("Escape")
  await page.keyboard.press("Escape")
  await main(page).getByRole("button", { name: "Edit budgets" }).click()
  await expect(page.getByRole("dialog", { name: "Edit budgets" }).getByLabel(/Food/)).toBeVisible()
})

test("accounts: a card opens its sheet; Add account connects one; Transfer checks the balance", async ({ page }) => {
  await pageReady(page, "/accounts")
  await main(page).getByRole("button", { name: "Open Business Checking" }).click()
  const sheet = page.locator('[data-slot="account-sheet"]')
  await expect(sheet.getByRole("heading", { name: "Account details" })).toBeVisible()
  await expect(sheet.getByRole("button", { name: "Copy IBAN" })).toBeVisible()
  await page.keyboard.press("Escape")

  await main(page).getByRole("button", { name: "Add account" }).click()
  const dialog = page.getByRole("dialog", { name: "Add account" })
  await dialog.getByRole("textbox", { name: "Search institutions" }).fill("Iron")
  await dialog.getByRole("button", { name: /Ironleaf Credit Union/ }).click()
  await dialog.getByRole("button", { name: "Connect account" }).click()
  await expect(dialog).toContainText("at least 2 characters")
  await dialog.getByLabel("Nickname").fill("Operations reserve")
  await dialog.getByRole("button", { name: "Connect account" }).click()
  await expect(page.getByText("Operations reserve is connected", { exact: true })).toBeVisible()
  await page.getByRole("button", { name: "Done" }).click()
  await expect(main(page).getByRole("heading", { name: "Operations reserve" })).toBeVisible()

  await main(page).getByRole("button", { name: "Transfer" }).click()
  const transfer = page.getByRole("dialog", { name: "Transfer" })
  await transfer.getByLabel("Amount").fill("99999999")
  await transfer.getByRole("button", { name: "Transfer" }).click()
  await expect(transfer).toContainText("Choose where it goes")
  await expect(transfer).toContainText(/holds/)
})

test("cards: freezing a card due soon updates its chip and the sidebar's 2 due; Reveal shows the number for 30 s", async ({ page }) => {
  await pageReady(page, "/cards")
  await expect(sidebarLink(page, "Cards")).toContainText("2 due")
  const corporate = article(page, "Corporate card")
  await corporate.getByRole("switch", { name: "Freeze" }).click()
  await expect(corporate).toContainText("Frozen")
  await expect(sidebarLink(page, "Cards")).toContainText("1 due")
  await corporate.getByRole("switch", { name: "Freeze" }).click()
  await expect(sidebarLink(page, "Cards")).toContainText("2 due")

  await corporate.getByRole("button", { name: "Reveal Corporate card details" }).click()
  await page.getByRole("alertdialog").getByRole("button", { name: "Reveal" }).click()
  await expect(corporate).toContainText(/7031 \d{4} \d{4} 4418/)
  await expect(corporate).toContainText(/Hidden again in \d+ s/)
  await corporate.getByRole("button", { name: "Hide Corporate card details" }).click()
  await expect(corporate).not.toContainText(/7031 \d{4}/)

  await main(page).getByRole("button", { name: "Add card" }).click()
  const sheet = page.getByRole("dialog", { name: "Add card" })
  await sheet.getByRole("button", { name: "Add card" }).click()
  for (const message of ["at least 2 characters", "last 4 digits", "MM/YY", "limit above zero"]) await expect(sheet).toContainText(message)
})

test("the global period and entity drive the pages; privacy blurs every figure", async ({ page }) => {
  await pageReady(page, "/transactions?period=last-month")
  await expect(main(page).getByRole("button", { name: /^Money in/ })).toContainText("vs August")
  await pageReady(page, "/transactions?entity=europe")
  await expect(main(page).getByRole("button", { name: /^Money in/ })).toContainText("€")
  await expect(sidebarLink(page, "Transactions")).toContainText("pending")

  await pageReady(page, "/money-management/budget?entity=capital")
  await page.getByTestId("privacy-toggle").click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  const amounts = main(page).locator("[data-num]")
  await expect(amounts.locator(".privacy-blur")).toHaveCount(await amounts.count())
})

test("phones: every page fits 390px; transactions become cards under day headers", async ({ page }) => {
  await page.setViewportSize(phone)
  for (const money of moneyPages) {
    await pageReady(page, money.path)
    const overflow = await page.evaluate(() => {
      const scroller = document.querySelector('[data-slot="shell-scroller"]')!
      return Math.max(scroller.scrollWidth - scroller.clientWidth, document.documentElement.scrollWidth - window.innerWidth)
    })
    expect(overflow, `${money.path} scrolls sideways`).toBeLessThanOrEqual(0)
  }
  await pageReady(page, "/transactions")
  await expect(main(page).getByRole("list", { name: "Transactions" }).locator('[data-slot="group-header"]').first()).toBeVisible()
  await expect(main(page).locator("table")).toHaveCount(0)
})
