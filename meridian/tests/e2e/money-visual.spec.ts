import { expect, test, type Page } from "@playwright/test"

import { collectErrors, moneyPages, pageReady, screenshotFullPage, setAppearance, type Mode } from "./helpers"

// Phase 5's review shots (§14.2): each page with its data loaded, and the Transactions add and detail sheets, light
// and dark, desktop and phone, full length — qa/page-{name}-{mode}-{width}.png and qa/sheet-{name}-{mode}-{width}.png.

const modes: Mode[] = ["light", "dark"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

const sheets: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "add-transaction",
    open: async (page) => {
      await pageReady(page, "/transactions?sheet=new")
      const sheet = page.getByRole("dialog", { name: "Add transaction" })
      await expect(sheet).toBeVisible()
      // the validation state is the one worth reviewing
      await sheet.getByRole("button", { name: "Add transaction" }).click()
      await expect(sheet).toContainText("Enter an amount above zero")
    },
  },
  {
    name: "transaction-detail",
    open: async (page) => {
      await pageReady(page, "/transactions")
      await page.locator("#main tbody tr[data-clickable], #main ul[aria-label='Transactions'] button").first().click()
      const sheet = page.locator('[data-slot="transaction-sheet"]')
      await expect(sheet.getByRole("heading", { name: /Similar transactions/ })).toBeVisible()
      await expect(sheet.locator('[data-slot="skeleton"]')).toHaveCount(0)
    },
  },
]

for (const mode of modes) {
  for (const viewport of widths) {
    for (const money of moneyPages) {
      test(`${money.name} in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await pageReady(page, money.path)
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(viewport.width - 2, viewport.height - 2) // no stray hover state in the picture
        await screenshotFullPage(page, `qa/page-${money.name}-${mode}-${viewport.width}.png`)
        expect(errors).toEqual([])
      })
    }
    for (const sheet of sheets) {
      test(`${sheet.name} sheet in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await sheet.open(page)
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(400) // the sheet's slide has settled
        await page.screenshot({ path: `qa/sheet-${sheet.name}-${mode}-${viewport.width}.png` })
        expect(errors).toEqual([])
      })
    }
  }
}
