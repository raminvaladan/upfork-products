"use client"

import { useTranslations } from "next-intl"
import { startTransition, useCallback, useState } from "react"
import { flushSync } from "react-dom"

import { ArrowNext } from "@/components/icons/directional"
import { DestinationCard } from "@/components/site/cards/destination-card"
import { IntentLink } from "@/components/site/intent-link"
import { lazyInView } from "@/components/site/lazy-in-view"
import { PillTabs } from "@/components/site/pill-tabs"
import { useShellData } from "@/components/site/shell-context"
import type { RegionId } from "@/lib/schemas/common"
import type { ShellDestination } from "@/lib/site/shell-data"
import { cn } from "@/lib/utils"

import { WorldDots } from "./world-dots"

/** The globe's code and its still map arrive when the section comes near, on a screen wide enough to show them: a phone gets tabs and a rail, and never asks (§8.1). */
const GlobeIsland = lazyInView<GlobeIslandProps>(() => import("./globe-island").then((module) => module.GlobeIsland), { when: () => matchMedia("(min-width: 64rem)").matches })

export type GlobeIslandProps = {
  /** "all" lights every place and leaves the globe turning: the destinations index opens that way. */
  region: RegionId | "all"
  places: ShellDestination[]
  onRegion: (region: RegionId) => void
  labels: { hint: string; tours: (count: number) => string; open: string }
}

/** How many tiles a region shows beside its "All of" tile. */
const TILES = 5
const SIZES = "(min-width: 1536px) 15vw, (min-width: 1024px) 18vw, (min-width: 640px) 40vw, 72vw"

/**
 * §8.1 row 4, §12 rows 7 and 8. Every region's tiles fill the same two rows, whether it has eight places or two, so the panel keeps its height and a tab can't shift the page. Switching
 * crossfades through a view transition where there is one, and just swaps where there isn't. All the data is the shell's, already in the document, plus each place's best months.
 */
export function DestinationExplorer({ bestMonths }: { bestMonths: Record<string, readonly number[]> }) {
  const t = useTranslations("cards.explorer")
  const { regions, destinations } = useShellData()
  const [region, setRegion] = useState<RegionId>((regions[0] as { id: RegionId }).id)

  const choose = useCallback((next: RegionId) => {
    const apply = () => setRegion(next)
    if (!("startViewTransition" in document) || matchMedia("(prefers-reduced-motion: reduce)").matches) return startTransition(apply)
    document.startViewTransition(() => flushSync(apply))
  }, [])

  const inRegion = destinations.filter((place) => place.region === region)
  const shown = [...inRegion].sort((a, b) => b.tours - a.tours).slice(0, TILES)
  const regionName = regions.find((item) => item.id === region)?.name ?? ""
  const tiles = shown.length + 1

  return (
    <div className="explorer-grid">
      <GlobeIsland className="explorer-globe max-lg:hidden" region={region} places={destinations} onRegion={choose} labels={{ hint: t("hint"), tours: (count: number) => t("tours", { count }), open: t("open") }}>
        <div className="explorer-still" data-explorer-still="">
          <WorldDots places={destinations} region={region} />
        </div>
      </GlobeIsland>
      <div className="flex min-w-0 flex-col gap-5">
        <PillTabs tabs={regions.map((item) => ({ id: item.id, label: item.name }))} value={region} onChange={choose} label={t("regions")} idPrefix="explorer-region" className="w-full max-w-full" />
        <div id="explorer-region-panel" role="tabpanel" aria-labelledby={`explorer-region-${region}`} className="explorer-panel">
          <ul data-tiles={tiles} className="explorer-tiles">
            {shown.map((place) => (
              <li key={place.slug} className="explorer-tile">
                <DestinationCard destination={{ slug: place.slug, name: place.name, country: place.country, countryCode: place.countryCode, tours: place.tours, from: place.from, bestMonths: bestMonths[place.slug] ?? [] }} sizes={SIZES} ratio="fill" />
              </li>
            ))}
            <li className={cn("explorer-tile explorer-tile-all")}>
              <IntentLink href={`/destinations?region=${region}`} className="group/all topo relative flex size-full flex-col justify-end gap-2 overflow-hidden rounded-card bg-primary-soft p-4 text-primary-soft-foreground transition-colors duration-200">
                <span className="type-h4">{t("all", { region: regionName })}</span>
                <span className="flex items-center gap-1.5 text-sm">
                  {t("places", { count: inRegion.length })}
                  <ArrowNext aria-hidden="true" className="size-4 transition-transform duration-200 group-hover/all:translate-x-[calc(var(--dir)*0.25rem)]" />
                </span>
              </IntentLink>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
