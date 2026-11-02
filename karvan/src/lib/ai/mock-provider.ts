import { destinationsApi, toursApi } from "@/lib/api/catalog"
import { formatMoney } from "@/lib/currency"
import { formatDays, formatNumber, formatRating, monthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { DisplayCurrency } from "@/lib/schemas/common"
import { matchesTour, type TourCard, type TourQuery } from "@/lib/tour-cards"

import { interpret, isEmptyAsk, type TripAsk } from "./interpret"
import type { AiBlock, AiEvent, AiProvider, AiRequest, AiTour } from "./types"

/** Reads a sentence with ICU values, so the words stay in `messages/*.json` with everything else. */
type Say = (key: string, values?: Record<string, string | number>) => string

type Options = {
  locale: Locale
  currency: DisplayCurrency
  say: Say
  /** Under reduced motion the whole sentence arrives at once. */
  typewriter: boolean
}

const TOKEN_DELAY = 16

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) return resolve()
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer)
        resolve()
      },
      { once: true },
    )
  })

const toAiTour = (card: TourCard, locale: Locale): AiTour => ({
  id: card.id,
  slug: card.slug,
  title: card.title[locale],
  place: (card.destinationNames[0] as { en: string; fa: string })[locale],
  days: card.durationDays,
  fromCents: card.fromPriceCents,
  rating: card.rating,
  reviews: card.reviewCount,
  photoId: card.photoIds[0] as string,
})

/**
 * The mock brain: no model, no network. It reads the sentence (`interpret`), asks the same services the pages use, and says only what
 * the book says. When nothing fits, it says which wish it had to let go of, rather than inventing a tour. The first question is when
 * the book downloads; opening the panel costs nothing.
 */
export class MockAIProvider implements AiProvider {
  private last: TourCard[] = []

  constructor(private options: Options) {}

  async *stream({ question, signal }: AiRequest): AsyncIterable<AiEvent> {
    const { locale, say } = this.options
    const [cards, destinations] = await Promise.all([toursApi.cards(), destinationsApi.cards()])
    const places = destinations.map((item) => ({ slug: item.slug, words: [item.name.en, item.name.fa, item.country.en, item.country.fa, item.slug.replace(/-/g, " ")] }))
    const ask = interpret(question, places)

    if (isEmptyAsk(ask) && this.last.length === 0) {
      yield* this.text(say("brain.noIdea"), signal)
      yield { type: "block", block: { kind: "chips", chips: [say("suggestions.japan"), say("suggestions.honeymoon"), say("suggestions.weekend")] } }
      yield { type: "done" }
      return
    }

    // A follow-up about the tours just shown ("compare these", "plan the first one") needs no new search.
    const followUp = (ask.wantsPlan || ask.wantsCompare) && ask.places.length === 0 && ask.styles.length === 0 && this.last.length > 0
    const found = followUp ? { tours: this.last, dropped: [] as string[] } : this.search(cards, destinations.map((item) => ({ id: item.id, slug: item.slug })), ask)

    if (found.tours.length === 0) {
      yield* this.text(say("brain.nothing"), signal)
      yield { type: "block", block: { kind: "chips", chips: [say("suggestions.japan"), say("suggestions.honeymoon")] } }
      yield { type: "done" }
      return
    }
    this.last = found.tours.slice(0, 3)
    const top = found.tours.slice(0, 5)

    if (ask.wantsPlan) {
      const tour = top[0] as TourCard
      const body = await toursApi.body(tour.id)
      yield* this.text(say("brain.planIntro", { title: tour.title[locale], days: formatDays(locale, tour.durationDays) }), signal)
      if (body) {
        yield {
          type: "block",
          block: { kind: "plan", title: tour.title[locale], href: `/tours/${tour.slug}`, days: body.itinerary.map((day) => ({ day: day.day, title: day.title[locale] })) },
        }
      }
    } else if (ask.wantsCompare && top.length > 1) {
      yield* this.text(say("brain.compareIntro", { count: Math.min(3, top.length) }), signal)
      yield { type: "block", block: this.compare(top.slice(0, 3)) }
    } else {
      yield* this.text(this.opening(ask, found.tours.length, found.dropped), signal)
      yield { type: "block", block: { kind: "tours", tours: top.map((card) => toAiTour(card, locale)) } }
      const cheapest = Math.min(...found.tours.map((card) => card.fromPriceCents))
      yield* this.text(say("brain.closing", { price: this.money(cheapest) }), signal)
    }

    yield {
      type: "block",
      // "Compare these" only when there's more than one to compare.
      block: { kind: "chips", chips: [...(ask.wantsPlan ? [] : [say("chips.plan")]), ...(ask.wantsCompare || this.last.length < 2 ? [] : [say("chips.compare")])] },
    }
    yield { type: "block", block: { kind: "cta", label: say("chips.custom"), href: `/plan-a-trip?from=concierge&note=${encodeURIComponent(question.slice(0, 160))}` } }
    yield { type: "done" }
  }

  /** Lets go of one wish at a time, the least important first, and remembers which, so the answer can say so. */
  private search(cards: readonly TourCard[], destinations: { id: string; slug: string }[], ask: TripAsk) {
    const destinationIds = ask.places.flatMap((slug) => destinations.find((item) => item.slug === slug)?.id ?? [])
    const query: TourQuery = {
      destinationIds: destinationIds.length ? destinationIds : undefined,
      styles: ask.styles.length ? ask.styles : undefined,
      minDays: ask.minDays,
      maxDays: ask.maxDays,
      maxPriceCents: ask.budgetCents,
      dealsOnly: ask.wantsDeal || undefined,
    }
    const dropped: string[] = []
    const run = (extra: TourQuery) => {
      const months = ask.months
      return cards
        .filter((card) => matchesTour(card, extra))
        .filter((card) => months.length === 0 || card.seasonMonths.some((month) => months.includes(month)))
        .sort((a, b) => Number(b.signature) - Number(a.signature) || b.rating - a.rating || b.reviewCount - a.reviewCount)
    }
    const months = ask.months
    let tours = run(query)
    if (tours.length === 0 && months.length) {
      ask.months = []
      tours = run(query)
      if (tours.length) dropped.push("month")
    }
    if (tours.length === 0 && ask.budgetCents !== undefined) {
      query.maxPriceCents = undefined
      // What's over budget, the cheapest first: the closest thing to what was asked.
      tours = run(query).sort((a, b) => a.fromPriceCents - b.fromPriceCents)
      if (tours.length) dropped.push("budget")
    }
    if (tours.length === 0 && ask.minDays !== undefined) {
      const rest = { ...query, minDays: undefined, maxDays: undefined }
      tours = run(rest)
      if (tours.length) dropped.push("length")
    }
    ask.months = months
    return { tours, dropped }
  }

  private opening(ask: TripAsk, count: number, dropped: string[]) {
    const { say, locale } = this.options
    const wish: string[] = []
    if (ask.months.length) wish.push(say("brain.inMonth", { month: this.monthLabel(ask), raw: count }))
    if (ask.budgetCents !== undefined) wish.push(say("brain.underBudget", { price: this.money(ask.budgetCents), raw: count }))
    const fits = wish.length ? say("brain.withWishes", { wishes: wish.join(say("brain.wishJoin")) }) : ""
    if (dropped.includes("budget")) return say("brain.overBudget", { price: this.money(ask.budgetCents as number), count: formatNumber(locale, count) })
    if (dropped.includes("month")) return say("brain.otherMonth", { month: this.monthLabel(ask), count: formatNumber(locale, count) })
    if (dropped.includes("length")) return say("brain.otherLength", { count: formatNumber(locale, count) })
    return say("brain.found", { count: formatNumber(locale, count), raw: count, wishes: fits })
  }

  /** The month in the words the visitor used: someone who says فروردین hears فروردین back, not مارس. */
  private monthLabel(ask: TripAsk) {
    return ask.monthWord ?? monthName(this.options.locale, ask.months[0] as number)
  }

  private compare(tours: TourCard[]): AiBlock {
    const { say, locale } = this.options
    return {
      kind: "compare",
      columns: tours.map((tour) => ({ title: tour.title[locale], href: `/tours/${tour.slug}` })),
      rows: [
        { label: say("compare.price"), values: tours.map((tour) => this.money(tour.fromPriceCents)) },
        { label: say("compare.length"), values: tours.map((tour) => formatDays(locale, tour.durationDays)) },
        { label: say("compare.rating"), values: tours.map((tour) => `${formatRating(locale, tour.rating)} (${formatNumber(locale, tour.reviewCount)})`) },
        { label: say("compare.group"), values: tours.map((tour) => say(`compare.groups.${tour.groupType}`)) },
        { label: say("compare.months"), values: tours.map((tour) => tour.seasonMonths.slice(0, 3).map((month) => monthName(locale, month, "short")).join(say("brain.listJoin"))) },
      ],
    }
  }

  private money(cents: number) {
    return formatMoney(this.options.locale, cents, { currency: this.options.currency })
  }

  /** The streaming a real model gives: word by word, with nothing to wait for under reduced motion. */
  private async *text(sentence: string, signal: AbortSignal): AsyncIterable<AiEvent> {
    if (!this.options.typewriter) {
      yield { type: "text", delta: sentence }
      return
    }
    for (const token of sentence.match(/\S+\s*/gu) ?? []) {
      if (signal.aborted) return
      yield { type: "text", delta: token }
      await pause(TOKEN_DELAY, signal)
    }
  }
}
