import { expect, test } from "@playwright/test"

import { defaultAppearance, parseAppearance } from "../../src/lib/appearance"
import { foldToOther, heatColor, ordinalColors, seriesColors } from "../../src/lib/colors"
import { contrastRatio, parseColor } from "../../src/lib/contrast"
import {
  applyFormatPreferences,
  defaultFormatPreferences,
  formatDate,
  formatIban,
  formatMoney,
  formatNumber,
  formatPercent,
  formatPrice,
  formatQuantity,
  maskAccount,
  maskCard,
  maskEmail,
} from "../../src/lib/format"
import { deltaTone } from "../../src/lib/intent"

// Pure functions from lib/: no browser needed.

test.describe("money", () => {
  test("standard, negative (true minus), signed", () => {
    expect(formatMoney(1234.5)).toBe("$1,234.50")
    expect(formatMoney(-78)).toBe("−$78.00")
    expect(formatMoney(12, { sign: true })).toBe("+$12.00")
    expect(formatMoney(0, { sign: true })).toBe("$0.00")
    expect(formatMoney(48_210, { currency: "EUR" })).toBe("€48,210.00")
  })
  test("compact: one decimal, .0 trimmed, small values untouched", () => {
    expect(formatMoney(1_100_000, { compact: true })).toBe("$1.1M")
    expect(formatMoney(336_400, { compact: true })).toBe("$336.4K")
    expect(formatMoney(1_000, { compact: true })).toBe("$1K")
    expect(formatMoney(999.5, { compact: true })).toBe("$999.50")
    expect(formatMoney(-1_800, { compact: true, precision: 0 })).toBe("−$1.8K")
  })
  test("adaptive price precision (D18)", () => {
    expect(formatMoney(64_210.55, { precision: "auto" })).toBe("$64,210.55")
    expect(formatMoney(0.4521, { precision: "auto" })).toBe("$0.4521")
    expect(formatMoney(0.0000121, { precision: "auto" })).toBe("$0.0000121")
    expect(formatPrice(0.0000121, { subscript: true })).toBe("$0.0₄121")
    expect(formatPrice(0.00121, { subscript: true })).toBe("$0.00121")
  })
  test("non-finite values show a dash", () => {
    expect(formatMoney(Number.NaN)).toBe("—")
  })
})

test.describe("numbers", () => {
  test("percent in percent units, signs only where asked", () => {
    expect(formatPercent(12.2)).toBe("12.2%")
    expect(formatPercent(-8.4, { sign: true })).toBe("−8.4%")
    expect(formatPercent(12.2, { sign: true })).toBe("+12.2%")
    expect(formatPercent(0.04, { sign: true })).toBe("0.0%")
  })
  test("counts and quantities", () => {
    expect(formatNumber(12_400, { compact: true })).toBe("12.4K")
    expect(formatNumber(-3)).toBe("−3")
    expect(formatNumber(3, { sign: true })).toBe("+3")
    expect(formatQuantity(0.0425)).toBe("0.0425")
    expect(formatQuantity(1.5)).toBe("1.5")
    expect(formatQuantity(0.00001234)).toBe("0.0000123")
  })
})

test.describe("dates (D24, D27)", () => {
  const now = new Date("2026-10-28T12:00:00Z")
  test("one style for every date; a bare date never shifts a day", () => {
    expect(formatDate("2026-10-31")).toBe("Oct 31, 2026")
    expect(formatDate("2026-10-31", "short")).toBe("Oct 31")
    expect(formatDate("2026-10-01", "medium", { timeZone: "Pacific/Honolulu" })).toBe("Oct 1, 2026")
  })
  test("relative near dates, medium beyond the window", () => {
    expect(formatDate("2026-10-28", "relative", { now })).toBe("Today")
    expect(formatDate("2026-10-29", "relative", { now })).toBe("Tomorrow")
    expect(formatDate("2026-10-27", "relative", { now })).toBe("Yesterday")
    expect(formatDate("2026-11-01", "relative", { now })).toBe("In 4 days")
    expect(formatDate("2026-10-25", "relative", { now })).toBe("3 days ago")
    expect(formatDate("2026-10-25", "relative", { now, past: "overdue" })).toBe("3 days overdue")
    expect(formatDate("2026-12-12", "relative", { now })).toBe("Dec 12, 2026")
  })
  test("instants count calendar days in the workspace time zone", () => {
    // 02:00 UTC on the 29th is still the evening of the 28th in New York
    expect(formatDate("2026-10-29T02:00:00Z", "relative", { now })).toBe("Today")
    expect(formatDate("2026-10-29T02:00:00Z", "relative", { now, timeZone: "UTC" })).toBe("Tomorrow")
  })
})

test("identifiers are masked and grouped (§9.2)", () => {
  expect(maskAccount("00418827415")).toBe("•• 7415")
  expect(maskCard("5100 0000 0000 7310")).toBe("•••• 7310")
  expect(maskEmail("finance@meridian.example")).toBe("f•••@meridian.example")
  expect(formatIban("gb47mrdn40217713558062")).toBe("GB47 MRDN 4021 7713 5580 62")
})

test("delta tone follows intent, not sign (D6)", () => {
  expect(deltaTone(-8.4, "lower-is-better")).toBe("positive")
  expect(deltaTone(5.1, "lower-is-better")).toBe("negative")
  expect(deltaTone(12.2, "higher-is-better")).toBe("positive")
  expect(deltaTone(-2.3, "higher-is-better")).toBe("negative")
  expect(deltaTone(0, "higher-is-better")).toBe("neutral")
  expect(deltaTone(3, "neutral")).toBe("neutral")
})

test.describe("chart colours", () => {
  test("series keep fixed slots; a seventh folds into Other", () => {
    const colors = seriesColors(["a", "b", "c", "d", "e", "f", "g"])
    expect(colors.a).toBe("var(--chart-1)")
    expect(colors.f).toBe("var(--chart-6)")
    expect(colors.g).toBe("var(--chart-other)")
  })
  test("ordinal tiers: best first, strongest, never seq-1", () => {
    expect(ordinalColors(5)).toEqual(["var(--seq-7)", "var(--seq-6)", "var(--seq-5)", "var(--seq-3)", "var(--seq-2)"])
    expect(ordinalColors(6)).toEqual(["var(--seq-7)", "var(--seq-6)", "var(--seq-5)", "var(--seq-4)", "var(--seq-3)", "var(--seq-2)"])
  })
  test("heatmap: zero is muted, the busiest cell the strongest step", () => {
    expect(heatColor(0)).toBe("var(--muted)")
    expect(heatColor(0.01)).toBe("var(--seq-1)")
    expect(heatColor(1)).toBe("var(--seq-7)")
  })
  test("more than six parts: top five plus Other", () => {
    const parts = [9, 1, 8, 2, 7, 3, 6, 4].map((value, i) => ({ label: `p${i}`, value }))
    const folded = foldToOther(parts, {
      value: (p) => p.value,
      other: (rest, total) => ({ label: "Other", value: total }),
    })
    expect(folded.map((p) => p.label)).toEqual(["p0", "p2", "p4", "p6", "p7", "Other"])
    expect(folded.at(-1)?.value).toBe(6)
  })
})

test("appearance cookie: invalid fields fall back one by one", () => {
  expect(parseAppearance(undefined)).toEqual(defaultAppearance)
  expect(parseAppearance("not json")).toEqual(defaultAppearance)
  const parsed = parseAppearance(encodeURIComponent('{"preset":"aurum","mode":"neon"}'))
  expect(parsed.preset).toBe("aurum")
  expect(parsed.mode).toBe(defaultAppearance.mode)
})

test("contrast maths matches WCAG reference values", () => {
  expect(contrastRatio(parseColor("#000000")!, parseColor("#ffffff")!)).toBeCloseTo(21, 5)
  expect(contrastRatio(parseColor("#767676")!, parseColor("#ffffff")!)).toBeCloseTo(4.54, 2)
  // the same colour written three ways
  const viaLab = contrastRatio(parseColor("lab(98.248% -.0918508 -1.13485)")!, parseColor("#ffffff")!)
  const viaOklch = contrastRatio(parseColor("oklch(0.985 0.003 264)")!, parseColor("#ffffff")!)
  expect(viaLab).toBeCloseTo(viaOklch, 3)
})

test("Settings formats apply through the one formatter: date orders and a number locale (phase 8)", () => {
  const day = "2026-10-31"
  try {
    applyFormatPreferences({ locale: "en-US", dateFormat: "day-first" })
    expect([formatDate(day, "short"), formatDate(day, "medium"), formatDate("2026-10-30", "weekday")]).toEqual(["31 Oct", "31 Oct 2026", "Fri 30 Oct"])
    applyFormatPreferences({ locale: "en-US", dateFormat: "iso" })
    expect([formatDate(day, "short"), formatDate(day, "medium"), formatDate("2026-10-30", "weekday")]).toEqual(["10-31", "2026-10-31", "Fri 10-30"])
    applyFormatPreferences({ locale: "de-DE", dateFormat: "medium" })
    expect(formatMoney(1234.5)).toBe("1.234,50 $")
    expect(formatMoney(-8.4)).toBe("−8,40 $")
    expect(formatPercent(12.25, { sign: true })).toBe("+12,3 %")
    // dates stay English whatever the number format
    expect(formatDate(day, "medium")).toBe("Oct 31, 2026")
  } finally {
    applyFormatPreferences(defaultFormatPreferences)
  }
  expect([formatDate(day, "medium"), formatMoney(1234.5)]).toEqual(["Oct 31, 2026", "$1,234.50"])
})
