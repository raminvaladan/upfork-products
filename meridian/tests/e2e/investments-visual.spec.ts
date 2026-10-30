import { expect, test, type Page } from "@playwright/test"

import { collectErrors, freezeQuotes, investmentPages, pageReady, screenshotFullPage, setAppearance, type Mode } from "./helpers"

// Phase 6's review shots (§14.2): each investment page with its data loaded and the quotes frozen, the Equities add
// sheet (validation shown) and the Crypto holding sheet, light and dark, desktop and phone, full length —
// qa/page-{name}-{mode}-{width}.png and qa/sheet-{name}-{mode}-{width}.png.

const modes: Mode[] = ["light", "dark"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

const sheets: { name: string; open: (page: Page) => Promise<void> }[] = [
  {
    name: "add-investment",
    open: async (page) => {
      await pageReady(page, "/investments/equities?sheet=new")
      const sheet = page.getByRole("dialog", { name: "Add investment" })
      await expect(sheet).toBeVisible()
      // the validation state is the one worth reviewing
      await sheet.getByRole("button", { name: "Buy" }).click()
      await expect(sheet).toContainText("Enter a quantity above zero")
    },
  },
  {
    name: "holding-detail",
    open: async (page) => {
      await pageReady(page, "/investments/crypto")
      await page.locator('#main [data-slot="holdings"] tbody tr[data-clickable]').first().click()
      const sheet = page.locator('[data-slot="holding-sheet"]')
      await expect(sheet.locator(".recharts-surface")).toBeVisible()
      await expect(sheet.locator('[data-slot="skeleton"]')).toHaveCount(0)
    },
  },
]

for (const mode of modes) {
  for (const viewport of widths) {
    for (const investment of investmentPages) {
      test(`${investment.name} in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        await freezeQuotes(context)
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await pageReady(page, investment.path)
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(viewport.width - 2, viewport.height - 2) // no stray hover state in the picture
        await screenshotFullPage(page, `qa/page-${investment.name}-${mode}-${viewport.width}.png`)
        expect(errors).toEqual([])
      })
    }
    for (const sheet of sheets) {
      test(`${sheet.name} sheet in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        await freezeQuotes(context)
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
