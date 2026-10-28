import { expect, test, type Page } from "@playwright/test"

import { collectErrors, kitReady, setAppearance, type Mode } from "./helpers"

// Focused shots of /dev/kit for the §14.2 review (qa/kit-*.png), light and dark: the overlays and states the full-page
// smoke shot can't show. Reduced motion makes every sheet and menu land fully open.

const modes: Mode[] = ["light", "dark"]

type Shot = { name: string; width: number; height: number; act: (page: Page) => Promise<string | void> }

const section = (page: Page, id: string) => page.locator(`#${id}`)

const shots: Shot[] = [
  { name: "kpis", width: 1440, height: 900, act: async () => "#kpis" },
  { name: "lists-meters", width: 1440, height: 900, act: async () => "#lists" },
  {
    name: "charts",
    width: 1440,
    height: 900,
    act: async (page) => {
      await expect(section(page, "charts").locator(".recharts-surface").nth(7)).toBeVisible()
      return "#charts"
    },
  },
  {
    name: "chart-tooltip",
    width: 1440,
    height: 900,
    act: async (page) => {
      const card = page.locator('[data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: "Cash flow", exact: true }) })
      await card.scrollIntoViewIfNeeded()
      const box = (await card.locator(".recharts-surface").boundingBox())!
      await page.mouse.move(box.x + box.width * 0.72, box.y + box.height * 0.5)
      await expect(card.locator(".recharts-tooltip-wrapper").getByText("Inflow")).toBeVisible()
      return '[data-slot="chart-card"]:has(h2:text-is("Cash flow"))'
    },
  },
  {
    name: "table-bulk",
    width: 1440,
    height: 900,
    act: async (page) => {
      const region = page.getByRole("region", { name: "Transactions", exact: true })
      await region.locator("tbody tr").nth(1).getByRole("checkbox").click()
      await region.locator("tbody tr").nth(3).getByRole("checkbox").click()
      await region.scrollIntoViewIfNeeded()
      await expect(page.getByRole("toolbar", { name: "Bulk actions" })).toBeVisible()
    },
  },
  {
    name: "table-facet",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("region", { name: "Transactions", exact: true }).scrollIntoViewIfNeeded()
      await page.getByRole("button", { name: "Category" }).first().click()
      await expect(page.getByRole("option", { name: /Payroll/ })).toBeVisible()
    },
  },
  {
    name: "detail-sheet",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("region", { name: "Transactions", exact: true }).locator("tbody tr").first().locator("td").nth(4).click()
      await expect(page.getByRole("dialog")).toBeVisible()
    },
  },
  {
    name: "form-sheet",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("button", { name: "Add transaction" }).click()
      const sheet = page.getByRole("dialog", { name: "Add transaction" })
      await sheet.getByRole("button", { name: "Add transaction" }).click()
      await expect(sheet).toContainText("Enter an amount above zero")
    },
  },
  {
    name: "privacy",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("radiogroup", { name: "Privacy" }).getByRole("radio", { name: /Hidden/ }).click()
      await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
      return "#charts"
    },
  },
  {
    name: "phone-table",
    width: 390,
    height: 844,
    act: async (page) => {
      const tables = section(page, "tables")
      await expect(tables.getByRole("list", { name: "Transactions" })).toBeVisible()
      return "#tables"
    },
  },
]

for (const shot of shots) {
  for (const mode of modes) {
    test(`kit ${shot.name} in ${mode}`, async ({ page, context, baseURL }) => {
      test.slow()
      const errors = collectErrors(page)
      await setAppearance(context, baseURL!, { mode })
      await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
      await page.setViewportSize({ width: shot.width, height: shot.height })
      await kitReady(page)
      const target = await shot.act(page)
      await page.evaluate(() => document.fonts.ready)
      const path = `qa/kit-${shot.name}-${mode}-${shot.width}.png`
      if (target) await page.locator(target).first().screenshot({ path })
      else await page.screenshot({ path })
      expect(errors).toEqual([])
    })
  }
}
