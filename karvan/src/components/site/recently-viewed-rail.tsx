"use client"

import { X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, type ComponentType } from "react"
import dynamic from "next/dynamic"

import { useMoney } from "@/components/site/use-money"
import { useTourIndex } from "@/components/site/tour-index"
import { IntentLink } from "@/components/site/intent-link"
import { formatDays } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import type { TourIndexItem } from "@/lib/site/shell-data"
import { useRecentStore } from "@/stores/shell"

const Photo = dynamic(() => import("@/components/media/karvan-image").then((module) => module.KarvanImage as ComponentType<{ id: string; alt: string; sizes: string; ratio: "16 / 10"; className: string }>), { ssr: false })

/** Call on a tour's page with its id (P4b): that's all it takes for it to appear in the rail and in the palette. */
export function useTrackRecentlyViewed(tourId: string | null) {
  const view = useRecentStore((state) => state.view)
  // Null: the console's preview of a draft (P7c), which is no visit to remember.
  useEffect(() => {
    if (tourId) view(tourId)
  }, [tourId, view])
}

/**
 * §7.6's rail: what you looked at, on the home, listing and detail pages. Empty for a first-time visitor, so it renders nothing and fetches
 * nothing. It shows the tours from the index once there's something to show, and can be cleared with one click.
 */
export function RecentlyViewedRail({ exclude }: { exclude?: string }) {
  const t = useTranslations("shell.recent")
  const ids = useRecentStore((state) => state.ids)
  const clear = useRecentStore((state) => state.clear)
  const wanted = ids.filter((id) => id !== exclude)
  const { data } = useTourIndex({ enabled: wanted.length > 0 })
  if (wanted.length === 0) return null
  const tours = wanted.flatMap((id) => data?.tours.find((tour) => tour.id === id) ?? [])
  return (
    <section aria-labelledby="recently-viewed" data-recent-rail="">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 id="recently-viewed" className="type-h3">
          {t("title")}
        </h2>
        <button type="button" onClick={clear} className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-[0.8125rem] text-muted-foreground transition-colors duration-150 hover:bg-muted">
          <X aria-hidden="true" className="size-4" />
          {t("clear")}
        </button>
      </div>
      <TourMiniList tours={tours} label={t("title")} />
    </section>
  )
}

/** The rail's row of small tour cards: a photo, the name, days and price. Also the home's "Picked for you" after onboarding (P5b). */
export function TourMiniList({ tours, label }: { tours: TourIndexItem[]; label: string }) {
  const locale = useLocale() as Locale
  const money = useMoney()
  return (
    <ul tabIndex={0} aria-label={label} className="fade-inline -mx-1 flex min-h-48 snap-x gap-3 overflow-x-auto px-1 pb-2 [scrollbar-width:none]">
      {tours.map((tour) => (
        <li key={tour.id} className="w-60 shrink-0 snap-start" data-mini-tour={tour.slug}>
          <IntentLink href={`/tours/${tour.slug}`} className="group flex flex-col gap-2">
            <Photo id={tour.photoId} alt="" sizes="240px" ratio="16 / 10" className="rounded-base" />
            <span className="flex flex-col">
              <span className="truncate text-sm font-medium">{tour.title}</span>
              <span className="truncate text-xs text-muted-foreground">
                {formatDays(locale, tour.days)}
                {separator(locale)}
                {money(tour.from)}
              </span>
            </span>
          </IntentLink>
        </li>
      ))}
    </ul>
  )
}
