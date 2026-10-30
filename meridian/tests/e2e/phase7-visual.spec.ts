import { expect, test, type Page } from "@playwright/test"

import { collectErrors, pageReady, screenshotFullPage, setAppearance, shellReady, type Mode } from "./helpers"

// Phase 7's review shots (§14.2): each new page with its data, the create-invoice form with its validation showing and
// the prepayment simulator sheet, light and dark, desktop and phone — qa/page-{name}-{mode}-{width}.png and
// qa/sheet-{name}-{mode}-{width}.png.

const modes: Mode[] = ["light", "dark"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

const pages = [
  { name: "insurance", path: "/insurance-premiums" },
  { name: "emis", path: "/emis" },
  { name: "invoices", path: "/invoices/list" },
  { name: "invoice-5099", path: "/invoices/view/5099" },
  { name: "invoice-create", path: "/invoices/create" },
  { name: "recurring", path: "/invoices/recurring" },
  { name: "reminders", path: "/invoices/reminders" },
  { name: "settings-general", path: "/settings/general" },
  { name: "settings-security", path: "/settings/security" },
  { name: "settings-notifications", path: "/settings/notifications" },
  { name: "settings-appearance", path: "/settings/appearance" },
]

const extras: { name: string; kind: "page" | "sheet"; open: (page: Page) => Promise<void> }[] = [
  {
    name: "invoice-create-errors",
    kind: "page",
    open: async (page) => {
      await pageReady(page, "/invoices/create")
      await page.locator("#main").getByRole("button", { name: "Save draft" }).first().click()
      await expect(page.locator("#main")).toContainText("Name the item")
    },
  },
  {
    name: "not-found",
    kind: "page",
    open: async (page) => {
      await page.goto("/no-such-page", { waitUntil: "load" })
      await shellReady(page)
    },
  },
  {
    name: "simulator",
    kind: "sheet",
    open: async (page) => {
      await pageReady(page, "/emis?sheet=simulator")
      const sheet = page.getByRole("dialog", { name: "Prepayment simulator" })
      await expect(sheet.locator(".recharts-surface")).toBeVisible()
    },
  },
]

for (const mode of modes) {
  for (const viewport of widths) {
    for (const target of pages) {
      test(`${target.name} in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await pageReady(page, target.path)
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(viewport.width - 2, viewport.height - 2)
        await screenshotFullPage(page, `qa/page-${target.name}-${mode}-${viewport.width}.png`)
        expect(errors).toEqual([])
      })
    }
    for (const extra of extras) {
      test(`${extra.name} ${extra.kind} in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        const errors = collectErrors(page).filter((error) => !error.includes("/no-such-page"))
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await extra.open(page)
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(400)
        if (extra.kind === "sheet") await page.screenshot({ path: `qa/sheet-${extra.name}-${mode}-${viewport.width}.png` })
        else await screenshotFullPage(page, `qa/page-${extra.name}-${mode}-${viewport.width}.png`)
        expect(errors.filter((error) => !error.includes("404"))).toEqual([])
      })
    }
  }
}
