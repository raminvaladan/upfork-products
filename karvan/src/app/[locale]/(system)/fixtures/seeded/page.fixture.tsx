import { setRequestLocale } from "next-intl/server"

import { departuresApi, toursApi } from "@/lib/api/catalog"
import { demoToday } from "@/lib/clock"
import { formatDay, formatDayRange } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { localize } from "@/lib/i18n/localize"
import { formatMoney } from "@/lib/currency"

import { SeededClient } from "../fixture-seeded"

// The rule every public page follows (DECISIONS P2a.1): rendered from the seed, once a day at most.
export const revalidate = 86_400

/** A public page in small: the server reads the seed; the client shows it, and overlays the visitor's changes. */
export default async function SeededFixture({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params
  const lang = locale as Locale
  setRequestLocale(lang)
  const today = demoToday()
  const tour = await toursApi.bySlug("istanbul-cappadocia")
  if (!tour) throw new Error("The fixture's tour is missing")
  const departures = await departuresApi.forTour(tour.id)
  const samples = {
    day: formatDay(lang, today, "long"),
    range: formatDayRange(lang, today, today),
    money: formatMoney(lang, 248000, { currency: lang === "fa" ? "IRT" : "USD" }),
  }
  return <SeededClient locale={lang} tourId={tour.id} title={localize(tour.title, lang)} samples={samples} seed={{ data: departures, day: today }} />
}
