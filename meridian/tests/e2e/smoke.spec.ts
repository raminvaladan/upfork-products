import { expect, test } from "@playwright/test"

import { collectErrors, screenshotFullPage, setAppearance, shellRoutes, type Mode } from "./helpers"

// Every route (§14.1), in light and dark, at desktop and phone width. Phase 2 gave each §12 route a placeholder inside
// the shell; phases 4–7 replace them.
const routes = [...shellRoutes.map((route) => route.path), "/dev/tokens", "/dev/kit"]
const modes: Mode[] = ["light", "dark"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

test("/ redirects to the finance overview", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/dashboard\/finance$/)
})

for (const route of routes) {
  for (const mode of modes) {
    for (const viewport of widths) {
      test(`${route} renders in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        // the kit is the heaviest page by far (13 charts, two tables, the whole ledger on the client)
        if (route === "/dev/kit") test.slow()
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode })
        await page.setViewportSize(viewport)

        await page.goto(route, { waitUntil: "networkidle" })
        await expect(page.locator("h1")).toBeVisible()
        const shellRoute = shellRoutes.find((candidate) => candidate.path === route)
        if (shellRoute) {
          // inside the shell: its h1, the breadcrumb ending in the same page, the header and the footer
          await expect(page.locator("h1")).toHaveText(shellRoute.title)
          await expect(page.getByRole("navigation", { name: "breadcrumb" }).locator('[aria-current="page"]')).toHaveText(
            shellRoute.title === "Settings" ? "General" : shellRoute.title.replace(/^Invoice (?=#)/, ""),
          )
          await expect(page.locator("footer")).toContainText("All systems normal")
        }
        await expect(page.locator("html")).toHaveClass(mode === "dark" ? /\bdark\b/ : /^(?!.*\bdark\b)/)
        await page.evaluate(() => document.fonts.ready)

        // Live measurements on the token page fill in after hydration; the kit's queries resolve after their latency.
        if (route === "/dev/tokens") await expect(page.locator("table tbody tr").first()).toContainText(":1")
        // the Overview pages (phase 4) are shot with their data in
        if (route.startsWith("/dashboard/")) {
          const main = page.locator("#main")
          await expect(main.locator('[aria-busy="true"]')).toHaveCount(0, { timeout: 60_000 })
          await expect(main.locator('[data-slot="skeleton"]')).toHaveCount(0, { timeout: 60_000 })
        }
        if (route === "/dev/kit") {
          const table = page.locator('[data-slot="data-table"]').first()
          await expect(table.locator("tbody tr, ul > li").first()).toBeVisible()
          await expect(page.locator(".recharts-surface").nth(7)).toBeVisible()
        }

        // No horizontal page scroll (§1).
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        expect(overflow).toBeLessThanOrEqual(0)

        await screenshotFullPage(page, `qa/${route.slice(1).replaceAll("/", "-")}-${mode}-${viewport.width}.png`)
        expect(errors).toEqual([])
      })
    }
  }
}
