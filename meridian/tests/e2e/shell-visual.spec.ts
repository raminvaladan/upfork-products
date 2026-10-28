import { expect, test, type Page } from "@playwright/test"

import { collectErrors, setAppearance, shellReady, type Mode } from "./helpers"

// Screenshots of the shell with each overlay open, light and dark, for the §14.2 review (qa/shell-*.png).
// Reduced motion makes every animation instant, so the shots never catch a half-open sheet.

const modes: Mode[] = ["light", "dark"]

type Shot = { name: string; width: number; height: number; act: (page: Page) => Promise<void> }

const shots: Shot[] = [
  { name: "shell", width: 1440, height: 900, act: async () => {} },
  {
    name: "rail",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.keyboard.press("Control+b")
      await expect(page.locator('[data-slot="sidebar"]').first()).toHaveAttribute("data-state", "collapsed")
    },
  },
  {
    name: "palette",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.keyboard.press("Control+k")
      await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible()
    },
  },
  {
    name: "palette-search",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.keyboard.press("Control+k")
      await page.keyboard.type("50")
      await expect(page.getByRole("option", { name: /Open invoice #5099/ })).toBeVisible()
    },
  },
  {
    name: "notifications",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByTestId("notifications-trigger").click()
      await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible()
    },
  },
  {
    name: "customizer",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByTestId("customizer-trigger").click()
      await expect(page.getByTestId("theme-customizer")).toBeVisible()
    },
  },
  {
    name: "assistant",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByTestId("ask-trigger").click()
      await page.getByTestId("assistant-sheet").getByRole("button", { name: "Show invoices at risk" }).click()
      await expect(page.getByTestId("assistant-sheet").getByRole("table")).toBeVisible()
    },
  },
  {
    name: "avatar-menu",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByTestId("avatar-trigger").click()
      await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible()
    },
  },
  {
    name: "entity-switcher",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("button", { name: /Switch entity/ }).click()
      await expect(page.getByRole("menuitem", { name: /Add entity/ })).toBeVisible()
    },
  },
  {
    name: "period",
    width: 1440,
    height: 900,
    act: async (page) => {
      await page.getByRole("button", { name: /Period:/ }).first().click()
      await page.getByRole("radio", { name: "Custom…" }).click()
      await expect(page.getByRole("button", { name: "Apply" })).toBeVisible()
    },
  },
  { name: "phone", width: 390, height: 844, act: async () => {} },
  {
    name: "phone-drawer",
    width: 390,
    height: 844,
    act: async (page) => {
      await page.getByTestId("sidebar-trigger").click()
      await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible()
    },
  },
  {
    name: "phone-notifications",
    width: 390,
    height: 844,
    act: async (page) => {
      await page.getByTestId("notifications-trigger").click()
      await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible()
    },
  },
  {
    name: "phone-menu",
    width: 390,
    height: 844,
    act: async (page) => {
      await page.getByTestId("header-overflow").click()
      await expect(page.getByRole("menuitem", { name: "Hide amounts" })).toBeVisible()
    },
  },
]

for (const mode of modes) {
  for (const shot of shots) {
    test(`shell ${shot.name} in ${mode}`, async ({ page, context, baseURL }) => {
      const errors = collectErrors(page)
      await setAppearance(context, baseURL!, { mode })
      await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" })
      await page.setViewportSize({ width: shot.width, height: shot.height })
      await page.goto("/dashboard/finance", { waitUntil: "networkidle" })
      await shellReady(page)
      await page.evaluate(() => document.fonts.ready)
      await shot.act(page)
      await page.mouse.move(shot.width - 2, shot.height - 2) // no stray hover state in the picture
      await page.screenshot({ path: `qa/shell-${shot.name}-${mode}-${shot.width}.png` })
      expect(errors).toEqual([])
    })
  }
}
