"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"

import { TourCard } from "@/components/site/cards/tour-card"
import { PillTabs } from "@/components/site/pill-tabs"
import { Rail } from "@/components/site/rail"
import type { TourCardData } from "@/lib/site/tour-card-data"

const TABS = ["trending", "bestSellers", "newest", "lastMinute"] as const
type Tab = (typeof TABS)[number]

/** §8.1 row 5. A tab switches with no fetch: the cards are props, one set shared by the four lists. Only the chosen tab's cards are in the HTML, and only their first photos load. */
export function TourRail({ tours, tabs }: { tours: Record<string, TourCardData>; tabs: Record<Tab, string[]> }) {
  const t = useTranslations("cards.rail")
  const [tab, setTab] = useState<Tab>("trending")
  const list = tabs[tab].flatMap((id) => tours[id] ?? [])
  return (
    <div className="flex flex-col gap-6">
      <div className="container-marketing flex flex-wrap items-center justify-between gap-3">
        <PillTabs tabs={TABS.map((id) => ({ id, label: t(id) }))} value={tab} onChange={setTab} label={t("tabs")} idPrefix="tour-rail" className="max-w-full" />
      </div>
      <div id="tour-rail-panel" role="tabpanel" aria-labelledby={`tour-rail-${tab}`}>
        <Rail key={tab} label={t(tab)} controlsClassName="rail-controls-floating">
          {list.map((tour) => (
            <li key={tour.id} className="rail-item tour-rail-item">
              <TourCard tour={tour} />
            </li>
          ))}
        </Rail>
      </div>
    </div>
  )
}
