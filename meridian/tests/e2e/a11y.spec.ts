import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { freezeQuotes, kitReady, pageReady, setAppearance, shellReady, type Mode } from "./helpers"

// §14.1: axe on the kit and the shell, light and dark — no serious or critical violations (WCAG 2.2 A/AA rules).

const modes: Mode[] = ["light", "dark"]

type Target = { name: string; path: string; act?: (page: Page) => Promise<void> }

const openShell = (path: string) => async (page: Page) => {
  await page.goto(path, { waitUntil: "load" })
  await shellReady(page)
}

const targets: Target[] = [
  { name: "kit", path: "/dev/kit", act: kitReady },
  {
    name: "kit with the add-transaction sheet",
    path: "/dev/kit",
    act: async (page) => {
      await kitReady(page)
      await page.getByRole("button", { name: "Add transaction" }).click()
      await page.getByRole("dialog", { name: "Add transaction" }).getByRole("button", { name: "Add transaction" }).click()
      await expect(page.getByRole("dialog", { name: "Add transaction" })).toContainText("Enter an amount above zero")
    },
  },
  {
    name: "kit with rows selected and a chart as a table",
    path: "/dev/kit",
    act: async (page) => {
      await kitReady(page)
      await page.getByRole("checkbox", { name: "Select all rows on this page" }).first().click()
      const card = page.locator('[data-slot="chart-card"]').filter({ has: page.getByRole("heading", { name: "Cash flow", exact: true }) })
      await card.getByRole("button", { name: "Cash flow: chart options" }).click()
      await page.getByRole("menuitem", { name: "View as table" }).click()
      await expect(card.getByRole("table")).toBeVisible()
    },
  },
  {
    name: "tokens",
    path: "/dev/tokens",
    act: async (page) => {
      await page.goto("/dev/tokens", { waitUntil: "load" })
      await expect(page.locator("table tbody tr").first()).toContainText(":1")
    },
  },
  // the Overview pages with their data (phase 4), and Net worth with its create sheet open
  { name: "finance", path: "/dashboard/finance", act: (page) => pageReady(page, "/dashboard/finance") },
  { name: "cash flow", path: "/dashboard/cash-flow", act: (page) => pageReady(page, "/dashboard/cash-flow") },
  { name: "net worth", path: "/dashboard/net-worth", act: (page) => pageReady(page, "/dashboard/net-worth") },
  {
    name: "net worth with the add-asset sheet",
    path: "/dashboard/net-worth",
    act: async (page) => {
      await pageReady(page, "/dashboard/net-worth")
      await page.getByRole("button", { name: "Add asset" }).click()
      const sheet = page.getByRole("dialog", { name: "Add asset" })
      await sheet.getByRole("button", { name: "Add asset" }).click()
      await expect(sheet).toContainText("Enter an amount above zero")
    },
  },
  // phase 5's pages with their data, and Transactions with each of its sheets open
  { name: "transactions", path: "/transactions", act: (page) => pageReady(page, "/transactions") },
  {
    name: "transactions with the add sheet",
    path: "/transactions",
    act: async (page) => {
      await pageReady(page, "/transactions?sheet=new")
      const sheet = page.getByRole("dialog", { name: "Add transaction" })
      await sheet.getByRole("button", { name: "Add transaction" }).click()
      await expect(sheet).toContainText("Enter an amount above zero")
    },
  },
  {
    name: "transactions with the detail sheet",
    path: "/transactions",
    act: async (page) => {
      await pageReady(page, "/transactions")
      await page.locator("#main tbody tr[data-clickable]").first().click()
      await expect(page.locator('[data-slot="transaction-sheet"]').getByRole("heading", { name: /Similar transactions/ })).toBeVisible()
      await expect(page.locator('[data-slot="transaction-sheet"] [data-slot="skeleton"]')).toHaveCount(0)
    },
  },
  { name: "monthly analytics", path: "/money-management/monthly-analytics", act: (page) => pageReady(page, "/money-management/monthly-analytics") },
  { name: "budget", path: "/money-management/budget", act: (page) => pageReady(page, "/money-management/budget") },
  { name: "accounts", path: "/accounts", act: (page) => pageReady(page, "/accounts") },
  { name: "cards", path: "/cards", act: (page) => pageReady(page, "/cards") },
  // phase 6: the investment pages with their quotes frozen (a tick during the scan would remount the flashing cells)
  ...[
    ["equities", "/investments/equities"],
    ["f&o", "/investments/fno"],
    ["crypto", "/investments/crypto"],
    ["mutual funds", "/investments/mutual-funds"],
    ["bonds", "/investments/bonds-and-treasury-bills"],
  ].map(([name, path]) => ({
    name,
    path,
    act: async (page: Page) => {
      await freezeQuotes(page.context())
      await pageReady(page, path)
    },
  })),
  {
    name: "equities with the add-investment sheet",
    path: "/investments/equities",
    act: async (page) => {
      await freezeQuotes(page.context())
      await pageReady(page, "/investments/equities?sheet=new")
      const sheet = page.getByRole("dialog", { name: "Add investment" })
      await sheet.getByRole("button", { name: "Buy" }).click()
      await expect(sheet).toContainText("Enter a quantity above zero")
    },
  },
  {
    name: "crypto with the holding sheet",
    path: "/investments/crypto",
    act: async (page) => {
      await freezeQuotes(page.context())
      await pageReady(page, "/investments/crypto")
      await page.locator('#main [data-slot="holdings"] tbody tr[data-clickable]').first().click()
      await expect(page.locator('[data-slot="holding-sheet"] .recharts-surface')).toBeVisible()
    },
  },
  // phase 7: insurance, loans, the five invoicing screens, settings and the 404 (names start "p7" to run them alone)
  ...[
    ["p7 insurance", "/insurance-premiums"],
    ["p7 loans", "/emis"],
    ["p7 invoices", "/invoices/list"],
    ["p7 invoice 5099", "/invoices/view/5099"],
    ["p7 recurring", "/invoices/recurring"],
    ["p7 reminders", "/invoices/reminders"],
    ["p7 settings general", "/settings/general"],
    ["p7 settings security", "/settings/security"],
    ["p7 settings notifications", "/settings/notifications"],
    ["p7 settings appearance", "/settings/appearance"],
    // phase 8: the three Settings tabs phase 7 left out, so all 7 are checked
    ["p8 settings profile", "/settings/profile"],
    ["p8 settings connected accounts", "/settings/connected-accounts"],
    ["p8 settings privacy", "/settings/privacy"],
  ].map(([name, path]) => ({ name, path, act: (page: Page) => pageReady(page, path) })),
  {
    name: "p8 error page",
    path: "/settings/general",
    act: async (page) => {
      // the FaultProbe on Settings throws after mount (window.__meridianFailRender): the in-shell error page
      await page.addInitScript(() => {
        ;(window as unknown as { __meridianFailRender: number }).__meridianFailRender = 1
      })
      await page.goto("/settings/general", { waitUntil: "load" })
      await expect(page.locator('#main [data-slot="error-page"]')).toBeVisible({ timeout: 30_000 })
    },
  },
  {
    name: "p7 create invoice with its errors",
    path: "/invoices/create",
    act: async (page) => {
      await pageReady(page, "/invoices/create")
      await page.locator("#main").getByRole("button", { name: "Save draft" }).first().click()
      await expect(page.locator("#main")).toContainText("Name the item")
    },
  },
  {
    name: "p7 loans with the simulator",
    path: "/emis",
    act: async (page) => {
      await pageReady(page, "/emis?sheet=simulator")
      await expect(page.getByRole("dialog", { name: "Prepayment simulator" }).locator(".recharts-surface")).toBeVisible()
    },
  },
  {
    name: "p7 invoice with the send dialog",
    path: "/invoices/view/5099",
    act: async (page) => {
      await pageReady(page, "/invoices/view/5099")
      await page.locator("#main").getByRole("button", { name: "Send again" }).click()
      await expect(page.getByRole("dialog", { name: "Send invoice #5099" })).toBeVisible()
    },
  },
  {
    name: "p7 insurance with a policy sheet",
    path: "/insurance-premiums",
    act: async (page) => {
      await pageReady(page, "/insurance-premiums")
      await page.locator('#main [data-slot="policies"] li button').first().click()
      await expect(page.locator('[data-slot="policy-sheet"]')).toContainText("Payment history")
      await expect(page.locator('[data-slot="policy-sheet"] [data-slot="skeleton"]')).toHaveCount(0)
    },
  },
  {
    name: "p7 not found",
    path: "/no-such-page",
    act: async (page) => {
      await page.goto("/no-such-page", { waitUntil: "load" })
      await shellReady(page)
    },
  },
  {
    name: "shell with notifications",
    path: "/dashboard/finance",
    act: async (page) => {
      await openShell("/dashboard/finance")(page)
      await page.getByTestId("notifications-trigger").click()
      await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible()
    },
  },
  {
    name: "shell with the palette",
    path: "/dashboard/finance",
    act: async (page) => {
      await openShell("/dashboard/finance")(page)
      await page.keyboard.press("Control+k")
      await page.keyboard.type("50")
      await expect(page.getByRole("option", { name: /Open invoice #5099/ })).toBeVisible()
    },
  },
  {
    name: "shell with Ask Meridian",
    path: "/dashboard/finance",
    act: async (page) => {
      await openShell("/dashboard/finance")(page)
      await page.getByTestId("ask-trigger").click()
      const sheet = page.getByTestId("assistant-sheet")
      await sheet.getByRole("button", { name: "Show invoices at risk" }).click()
      await expect(sheet.getByRole("table")).toBeVisible()
    },
  },
  {
    name: "shell with the customizer",
    path: "/dashboard/finance",
    act: async (page) => {
      await openShell("/dashboard/finance")(page)
      await page.getByTestId("customizer-trigger").click()
      await expect(page.getByTestId("theme-customizer")).toBeVisible()
    },
  },
]

for (const target of targets) {
  for (const mode of modes) {
    test(`axe: ${target.name} in ${mode} has no serious or critical violations`, async ({ page, context, baseURL }) => {
      // axe needs 27–53 s on the kit page alone (measured, 2 workers). At the start of a full run, when four workers
      // open the kit page together, one kit check took 5.1 min: the kit targets get 10 min, the others 5.
      test.setTimeout(target.path === "/dev/kit" ? 600_000 : 300_000)
      await setAppearance(context, baseURL!, { mode })
      await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
      await page.setViewportSize({ width: 1440, height: 900 })
      await target.act!(page)
      await page.evaluate(() => document.fonts.ready)

      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze()
      const blocking = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")
      const report = blocking.map(
        (violation) =>
          `${violation.id} (${violation.impact}): ${violation.help}\n  ${violation.nodes
            .slice(0, 5)
            .map((node) => `${node.target.join(" ")} — ${node.failureSummary?.split("\n")[1]?.trim() ?? ""}\n    ${node.html.slice(0, 240)}`)
            .join("\n  ")}`,
      )
      expect(report, report.join("\n")).toEqual([])
    })
  }
}
