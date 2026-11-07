import type { Locator, Page } from "@playwright/test"

import { formatDay, formatNumber } from "../../src/lib/format"

import { stoppedMoving } from "./settle"

/**
 * The checkout's themed lists and date picker, driven as a person does: P5a wrote these in checkout.spec and P6a copied them into
 * account.spec (P6a's Known gaps). P6b's spec uses them from here; P8 can point the other two at this file.
 */
export async function openList(page: Page, opener: Locator) {
  await stoppedMoving(page)
  await opener.click()
  await stoppedMoving(page)
}

const CALENDARS = { en: "en-GB-u-ca-gregory-nu-latn", fa: "fa-IR-u-ca-persian-nu-latn" }

/** Year, month, day through the field's own lists and calendar. */
export async function pickDate(page: Page, field: Locator, iso: string, lang: "en" | "fa") {
  await openList(page, field.locator("button").first())
  const parts = new Intl.DateTimeFormat(CALENDARS[lang], { year: "numeric", month: "numeric", timeZone: "UTC" }).formatToParts(Date.parse(`${iso}T00:00:00Z`))
  const year = Number(parts.find((part) => part.type === "year")?.value)
  const month = Number(parts.find((part) => part.type === "month")?.value)
  const nav = page.locator("[data-date-nav]")
  await openList(page, nav.locator("[data-mini-select]").nth(1).locator("button"))
  await page.getByRole("option", { name: formatNumber(lang, year, { useGrouping: false }), exact: true }).click()
  await openList(page, nav.locator("[data-mini-select]").nth(0).locator("button"))
  await nav.locator("[data-mini-select]").nth(0).locator('[role="option"]').nth(month - 1).click()
  await page.getByRole("button", { name: formatDay(lang, iso, "long"), exact: true }).click()
}

/** A country through the picker's search. */
export async function pickCountry(page: Page, field: Locator, search: string) {
  await openList(page, field.locator("button").first())
  await page.locator("[data-country-search]").fill(search)
  await page.locator('[data-country-list] [role="option"]').first().click()
}
