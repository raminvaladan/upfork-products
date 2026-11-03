"use client"

import { Heart } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { PointerEvent } from "react"

import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { bestMonthName } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useWishlistStore } from "@/stores/shell"

/** What Destination Card v2 draws. A list of 31 of these is 3 KB in the document, and `useShellData()` already has all but `bestMonths`. */
export type DestinationCardData = {
  slug: string
  name: string
  country: string
  countryCode: string
  tours: number
  /** USD cents, or null when no tour goes there. */
  from: number | null
  /** 1 to 12, Gregorian, as in the book. */
  bestMonths: readonly number[]
}

const MONTH_CHIPS = 2

/** Runs of months read better as a range ("Mar to May") than as five chips: the book's best months are usually two seasons. */
function monthChips(locale: Locale, months: readonly number[]) {
  const sorted = [...months].sort((a, b) => a - b)
  const runs: number[][] = []
  for (const month of sorted) {
    const run = runs.at(-1)
    if (run && run.at(-1) === month - 1) run.push(month)
    else runs.push([month])
  }
  // December and January are one season.
  if (runs.length > 1 && runs[0]?.[0] === 1 && runs.at(-1)?.at(-1) === 12) runs[0] = [...(runs.pop() as number[]), ...(runs[0] as number[])]
  return runs.slice(0, MONTH_CHIPS).map((run) => {
    const first = bestMonthName(locale, run[0] as number)
    return run.length === 1 ? first : `${first}–${bestMonthName(locale, run.at(-1) as number)}`
  })
}

export type DestinationCardProps = {
  destination: DestinationCardData
  /** About `(min-width: 1280px) 16vw, (min-width: 640px) 33vw, 72vw` in a dense grid. Required: the wrong guess costs a hero's weight on a card. */
  sizes: string
  ratio?: "fill" | `${number} / ${number}`
  /** One more chip beside the months: "Mehr: 24°", from a list that's about one month. */
  note?: string
  className?: string
}

/**
 * Destination Card v2 (§12 row 7): photo, flag, tours, from-price, best months, save. The whole card is one link; the heart sits above it. The picture leans a
 * few pixels toward the pointer, set by a CSS variable on `pointermove`, so no state changes and nothing re-renders.
 */
export function DestinationCard({ destination, sizes, ratio = "4 / 5", note, className }: DestinationCardProps) {
  const locale = useLocale() as Locale
  const t = useTranslations("cards.destination")
  const money = useMoney()
  const currency = useCurrency()
  const saved = useWishlistStore((state) => state.places.includes(destination.slug))
  const toggle = useWishlistStore((state) => state.togglePlace)

  const lean = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return
    const box = event.currentTarget.getBoundingClientRect()
    event.currentTarget.style.setProperty("--lean-x", ((event.clientX - box.left) / box.width - 0.5).toFixed(3))
    event.currentTarget.style.setProperty("--lean-y", ((event.clientY - box.top) / box.height - 0.5).toFixed(3))
  }
  const rest = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.removeProperty("--lean-x")
    event.currentTarget.style.removeProperty("--lean-y")
  }

  return (
    <article data-destination-card={destination.slug} onPointerMove={lean} onPointerLeave={rest} className={cn("destination-card group/card relative isolate flex size-full min-w-0 flex-col justify-end overflow-hidden rounded-card text-night-foreground", className)} style={{ aspectRatio: ratio === "fill" ? undefined : ratio }}>
      <KarvanImage id={`dest-${destination.slug}-cover`} alt="" sizes={sizes} ratio="fill" className="destination-card-photo absolute! inset-0 -z-1" />
      <span aria-hidden="true" className="destination-card-scrim absolute inset-x-0 bottom-0 -z-1 h-4/5" />
      <button
        type="button"
        aria-pressed={saved}
        aria-label={t(saved ? "unsave" : "save", { name: destination.name })}
        onClick={() => toggle(destination.slug)}
        className="glass absolute! end-2.5 top-2.5 z-2 grid size-10 place-items-center rounded-full text-foreground transition-transform duration-150 hover:scale-105 active:scale-95"
      >
        <Heart aria-hidden="true" className={cn("size-[1.125rem] transition-colors duration-150", saved && "fill-highlight text-highlight")} />
      </button>
      <div className="flex min-w-0 flex-col gap-1.5 p-3.5">
        <ul aria-label={t("bestMonths")} className="flex flex-wrap gap-1">
          {note ? <li className="rounded-full bg-night-foreground px-2 py-0.5 text-[0.6875rem] leading-4 font-medium whitespace-nowrap text-night">{note}</li> : null}
          {monthChips(locale, destination.bestMonths).map((chip) => (
            <li key={chip} className="rounded-full bg-night/45 px-2 py-0.5 text-[0.6875rem] leading-4 whitespace-nowrap">
              {chip}
            </li>
          ))}
        </ul>
        <h3 className="type-h4 truncate">
          <IntentLink href={`/destinations/${destination.slug}`} className="outline-none after:absolute after:inset-0 after:z-1 after:rounded-card focus-visible:after:ring-3 focus-visible:after:ring-ring/70">
            {destination.name}
          </IntentLink>
        </h3>
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-night-muted">
          <Flag code={destination.countryCode} className="shrink-0 text-[0.8125rem]" />
          <span className="truncate">{destination.country}</span>
        </p>
        <p className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-2 text-[0.8125rem]">
          <span className="whitespace-nowrap">{t("tours", { count: destination.tours })}</span>
          {destination.from !== null ? <span className="font-semibold whitespace-nowrap">{t("from", { price: money(destination.from, { compact: currency === "IRT" }) })}</span> : null}
        </p>
      </div>
    </article>
  )
}
