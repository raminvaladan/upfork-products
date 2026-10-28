import { expect, test } from "@playwright/test"

import { collectErrors, overviewPages, pageReady, screenshotFullPage, setAppearance, type Mode } from "./helpers"

// Phase 4's review shots (§14.2): each Overview page with its data loaded, light and dark, desktop and phone, full
// length — qa/page-{name}-{mode}-{width}.png.

const modes: Mode[] = ["light", "dark"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

for (const overview of overviewPages) {
  for (const mode of modes) {
    for (const viewport of widths) {
      test(`${overview.name} in ${mode} at ${viewport.width}px`, async ({ page, context, baseURL }) => {
        test.setTimeout(120_000)
        const errors = collectErrors(page)
        await setAppearance(context, baseURL!, { mode })
        await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
        await page.setViewportSize(viewport)
        await pageReady(page, overview.path)
        await page.evaluate(() => document.fonts.ready)
        await page.mouse.move(viewport.width - 2, viewport.height - 2) // no stray hover state in the picture
        await screenshotFullPage(page, `qa/page-${overview.name}-${mode}-${viewport.width}.png`)
        expect(errors).toEqual([])
      })
    }
  }
}
