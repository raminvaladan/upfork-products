import { expect, test } from "@playwright/test"

import { freezeQuotes, pageReady, setAppearance, shellRoutes, type Mode } from "./helpers"

// §1: no horizontal page scroll at 1536 / 1440 / 1280 / 1024 / 768 / 390 px, light and dark, on every route. One page
// load per route and mode; the viewport then steps through the widths. The document never scrolls (the inset panel
// does), so the panel's scroller and #main are checked as well as the document.

const widths = [1536, 1440, 1280, 1024, 768, 390]
const modes: Mode[] = ["light", "dark"]
const routes = [...shellRoutes.map((route) => route.path), "/no-such-page"]

for (const route of routes) {
  for (const mode of modes) {
    test(`responsive: ${route} in ${mode} has no horizontal scroll at any width`, async ({ page, context, baseURL }) => {
      await freezeQuotes(context)
      await setAppearance(context, baseURL!, { mode })
      await page.setViewportSize({ width: widths[0], height: 900 })
      if (route === "/no-such-page") {
        await page.goto(route, { waitUntil: "load" })
        await expect(page.locator("h1")).toBeVisible()
      } else {
        await pageReady(page, route)
      }
      const overflows: string[] = []
      for (const width of widths) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
        // two frames: the sidebar switches to its sheet below 1024px and the charts measure their boxes again
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
        await page.waitForTimeout(150)
        const found = await page.evaluate(() =>
          [document.documentElement, document.querySelector('[data-slot="shell-scroller"]'), document.querySelector("#main")]
            .filter((element): element is Element => Boolean(element))
            .map((element) => ({ name: element.id || element.getAttribute("data-slot") || element.tagName, over: element.scrollWidth - element.clientWidth }))
            .filter((entry) => entry.over > 0),
        )
        for (const entry of found) overflows.push(`${width}px: ${entry.name} scrolls ${entry.over}px sideways`)
      }
      expect(overflows).toEqual([])
    })
  }
}
