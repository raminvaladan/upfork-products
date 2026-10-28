import type { BrowserContext, Page } from "@playwright/test"

import { APPEARANCE_KEY, defaultAppearance, type Appearance } from "../../src/lib/appearance"

export type Mode = "light" | "dark"

/** Saves an appearance the way the customizer does, so the server renders it (cookie) and the client agrees. */
export async function setAppearance(context: BrowserContext, baseURL: string, appearance: Partial<Appearance>) {
  const value = encodeURIComponent(JSON.stringify({ ...defaultAppearance, ...appearance }))
  await context.addCookies([{ name: APPEARANCE_KEY, value, url: baseURL }])
}

/** Collects console errors, uncaught exceptions and failed responses while a test runs. */
export function collectErrors(page: Page) {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`)
  })
  return errors
}

/** The opening <html …> tag of a server response. */
export function htmlTag(markup: string) {
  return markup.match(/<html[^>]*>/)?.[0] ?? ""
}
