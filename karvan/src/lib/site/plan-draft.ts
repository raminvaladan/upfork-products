import { interpret, isEmptyAsk } from "@/lib/ai/interpret"
import { destinationsApi, toursApi } from "@/lib/api/catalog"
import type { Locale } from "@/lib/i18n/locales"

/**
 * "Plan with AI" without pretending. There's no model in this demo, so this doesn't stream or claim to think: it reads the sentence with the concierge's own parser, scores the real tours against what it understood, and hands back the best one's real days with the wishes it couldn't meet named. The page calls it a draft and says how it was made.
 */
export type PlanDraft = {
  understood: { places: string[]; styles: string[]; months: number[]; monthWord: string | null; minDays?: number; maxDays?: number; budgetCents?: number }
  missed: ("place" | "style" | "month" | "length" | "budget")[]
  tour: { slug: string; title: string; place: string; days: number; from: number; photoId: string; destinationId: string }
  plan: { day: number; title: string; place: string }[]
  also: { slug: string; title: string; days: number; from: number }[]
}

export async function draftFromPrompt(prompt: string, locale: Locale): Promise<PlanDraft | null> {
  const [cards, destinations] = await Promise.all([toursApi.cards(), destinationsApi.cards()])
  const words = destinations.map((item) => ({ slug: item.slug, words: [item.name.en, item.name.fa, item.country.en, item.country.fa, item.slug.replace(/-/g, " ")] }))
  const ask = interpret(prompt, words)
  if (isEmptyAsk(ask)) return null
  const placeIds = ask.places.flatMap((slug) => destinations.find((item) => item.slug === slug)?.id ?? [])
  const scored = cards
    .filter((card) => card.nextDeparture !== null)
    .map((card) => {
      const place = placeIds.length === 0 || card.destinationIds.some((id) => placeIds.includes(id))
      const styleHits = card.styles.filter((item) => ask.styles.includes(item)).length
      const style = ask.styles.length === 0 || styleHits > 0
      const month = ask.months.length === 0 || card.seasonMonths.some((item) => ask.months.includes(item))
      const length = (ask.minDays === undefined || card.durationDays >= ask.minDays) && (ask.maxDays === undefined || card.durationDays <= ask.maxDays)
      const budget = ask.budgetCents === undefined || card.fromPriceCents <= ask.budgetCents
      // A place outranks everything: nobody asking for Kyoto wants the best-matching trip to Peru.
      return { card, place, style, month, length, budget, score: (place ? 20 : 0) + styleHits * 4 + (month ? 2 : 0) + (length ? 2 : 0) + (budget ? 2 : 0) }
    })
    .sort((a, b) => b.score - a.score || b.card.rating - a.card.rating || b.card.reviewCount - a.card.reviewCount)
  const best = scored[0]
  if (!best) return null
  const body = await toursApi.body(best.card.id)
  const missed: PlanDraft["missed"] = []
  if (!best.place) missed.push("place")
  if (!best.style) missed.push("style")
  if (!best.month) missed.push("month")
  if (!best.length) missed.push("length")
  if (!best.budget) missed.push("budget")
  return {
    understood: {
      places: ask.places.flatMap((slug) => {
        const name = destinations.find((item) => item.slug === slug)?.name[locale]
        return name ? [name] : []
      }),
      styles: ask.styles,
      months: ask.months,
      monthWord: ask.monthWord,
      minDays: ask.minDays,
      maxDays: ask.maxDays,
      budgetCents: ask.budgetCents,
    },
    missed,
    tour: { slug: best.card.slug, title: best.card.title[locale], place: (best.card.destinationNames[0] as { en: string; fa: string })[locale], days: best.card.durationDays, from: best.card.fromPriceCents, photoId: best.card.photoIds[0] as string, destinationId: best.card.destinationIds[0] as string },
    plan: (body?.itinerary ?? []).map((day) => ({ day: day.day, title: day.title[locale], place: day.stops[0]?.name[locale] ?? "" })),
    also: scored.slice(1, 3).map(({ card }) => ({ slug: card.slug, title: card.title[locale], days: card.durationDays, from: card.fromPriceCents })),
  }
}
