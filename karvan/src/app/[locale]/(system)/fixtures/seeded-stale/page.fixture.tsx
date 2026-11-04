import { setRequestLocale } from "next-intl/server"

import { departuresApi, toursApi } from "@/lib/api/catalog"
import { formatDay, formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { localize } from "@/lib/i18n/localize"
import { formatMoney } from "@/lib/currency"

import { SeededClient } from "../fixture-seeded"

const LONG_AGO = "2020-01-01"

/**
 * `useSeededQuery` given a seed from long ago, with a departure in it that has left. The fixture build's day is frozen (scripts/run-fixtures.mjs), so a browser clock can't make this happen here: tests/e2e/earlier-day.spec.ts does that to real pages on the plain build.
 */
export default async function SeededStaleFixture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const lang = locale as Locale
  setRequestLocale(lang)
  const tour = await toursApi.bySlug("istanbul-cappadocia")
  if (!tour) throw new Error("The fixture's tour is missing")
  const departures = await departuresApi.forTour(tour.id)
  const first = departures[0]
  if (!first) throw new Error("The fixture's tour has no dates")
  const samples = {
    day: formatDay(lang, LONG_AGO, "long"),
    range: formatDayRange(lang, LONG_AGO, LONG_AGO),
    money: formatMoney(lang, 248000, { currency: lang === "fa" ? "IRT" : "USD" }),
  }
  return <SeededClient locale={lang} tourId={tour.id} title={localize(tour.title, lang)} samples={samples} seed={{ data: [{ ...first, id: "dep-left-long-ago", startDate: LONG_AGO, endDate: LONG_AGO }, ...departures], day: LONG_AGO }} />
}
