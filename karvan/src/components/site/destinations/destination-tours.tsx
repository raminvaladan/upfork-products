"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { TourCard } from "@/components/site/cards/tour-card"
import { IntentLink } from "@/components/site/intent-link"
import { useShellData } from "@/components/site/shell-context"
import type { Locale } from "@/lib/i18n/locales"
import type { DestinationTourRow } from "@/lib/site/destination-page"

type Length = "short" | "long"
const SHORT_DAYS = 7
const lengthOf = (tour: DestinationTourRow): Length => (tour.days <= SHORT_DAYS ? "short" : "long")

/**
 * The tours here, with filters inline. A filter only shows when it can split the list: on a place with one tour there's nothing to choose, so it's one wide card and no chips, and the grid takes as many columns as there are cards, so it never leaves a hole.
 */
export function DestinationTours({ tours, slug }: { tours: DestinationTourRow[]; slug: string }) {
  const t = useTranslations("destinations.ui.tours")
  useLocale() as Locale
  const { styles } = useShellData()
  const [style, setStyle] = useState<string | null>(null)
  const [length, setLength] = useState<Length | null>(null)
  const shown = tours.filter((tour) => (!style || tour.styles.includes(style as never)) && (!length || lengthOf(tour) === length))
  const usedStyles = styles.filter((item) => {
    const count = tours.filter((tour) => tour.styles.includes(item.slug)).length
    return count > 0 && count < tours.length
  })
  const lengths = (["short", "long"] as const).filter((item) => tours.some((tour) => lengthOf(tour) === item))
  const splitsByLength = lengths.length === 2
  const single = tours.length === 1
  const count = Math.min(shown.length, 3)
  return (
    <div className="mt-6" data-destination-tours={tours.length}>
      {usedStyles.length > 0 || splitsByLength ? (
        <div role="group" aria-label={t("filter")} className="mb-5 flex flex-wrap gap-2" data-tour-filters="">
          <button type="button" aria-pressed={!style && !length} onClick={() => (setStyle(null), setLength(null))} className="filter-chip">
            {t("all", { count: tours.length })}
          </button>
          {usedStyles.map((item) => (
            <button key={item.slug} type="button" aria-pressed={style === item.slug} onClick={() => setStyle(style === item.slug ? null : item.slug)} className="filter-chip">
              {item.name}
            </button>
          ))}
          {splitsByLength
            ? lengths.map((item) => (
                <button key={item} type="button" aria-pressed={length === item} onClick={() => setLength(length === item ? null : item)} className="filter-chip">
                  {t(item === "short" ? "short" : "long")}
                </button>
              ))
            : null}
        </div>
      ) : null}
      {shown.length > 0 ? (
        <ul className="dest-tour-grid" data-count={count}>
          {shown.map((tour) => (
            <li key={tour.id}>
              <TourCard tour={tour} variant={single ? "list" : "grid"} sizes={single ? "(min-width: 1024px) 34vw, 100vw" : "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 100vw"} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-start gap-3 rounded-card bg-muted p-6" data-tours-empty="">
          <p className="type-body">{t("none")}</p>
          <button type="button" className="filter-chip" onClick={() => (setStyle(null), setLength(null))}>
            {t("clear")}
          </button>
        </div>
      )}
      <IntentLink href={`/tours?dest=${slug}`} className="link-arrow mt-3">
        {t("allLink")}
        <ArrowNext aria-hidden="true" className="size-4" />
      </IntentLink>
    </div>
  )
}
