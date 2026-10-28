import { expect, test } from "@playwright/test"

// Every route built so far. Later phases add theirs, plus dark mode once the theme provider exists (§14.1).
const routes = ["/dashboard/finance"]
const widths = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
]

test("/ redirects to the finance overview", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveURL(/\/dashboard\/finance$/)
})

for (const route of routes) {
  for (const viewport of widths) {
    test(`${route} renders at ${viewport.width}px`, async ({ page }) => {
      const errors: string[] = []
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text())
      })
      page.on("pageerror", (error) => errors.push(error.message))
      page.on("response", (response) => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
      })

      await page.setViewportSize(viewport)
      await page.goto(route, { waitUntil: "networkidle" })
      await expect(page.locator("h1")).toBeVisible()
      await page.screenshot({
        path: `qa/${route.slice(1).replaceAll("/", "-")}-light-${viewport.width}.png`,
        fullPage: true,
      })
      expect(errors).toEqual([])
    })
  }
}
