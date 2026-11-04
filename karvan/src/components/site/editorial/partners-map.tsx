"use client"

import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"

import { DestinationMap } from "@/components/site/destinations/destination-map"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

type Place = { id: string; name: string; country: string; lat: number; lng: number; suppliers: string[]; guides: string[] }

/**
 * Who the company works with on the ground, from the book's suppliers and guides. The map is P4c's: a still drawn from the coordinates, and the live one only on approach on a wide screen or when asked on a phone, so it's never a grey box. Dots rather than numbers, because a list of places has no order. The list beside it is the same data
 * in words, and works with no map at all.
 */
export function PartnersMap({ places }: { places: readonly Place[] }) {
  const t = useTranslations("about.ui")
  const locale = useLocale() as Locale
  const [open, setOpen] = useState<string | null>(null)
  const stops = useMemo(() => places.map((place) => ({ name: place.name, lat: place.lat, lng: place.lng })), [places])
  const comma = locale === "fa" ? "، " : ", "
  return (
    <div className="about-partners mt-8" data-partners-map="">
      <DestinationMap stops={stops} name={t("mapName")} dots ahead="0px" />
      <ul className="about-partners-list" data-lenis-prevent="" tabIndex={0} aria-label={t("listLabel", { count: places.length, shown: formatNumber(locale, places.length) })}>
        {places.map((place) => (
          <li key={place.id}>
            <details className="about-partner" open={open === place.id} onToggle={(event) => event.currentTarget.open && setOpen(place.id)}>
              <summary className="about-partner-summary">
                <span className="min-w-0 flex-1 truncate font-medium">{place.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{t("partnerCount", { count: place.suppliers.length + place.guides.length, shown: formatNumber(locale, place.suppliers.length + place.guides.length) })}</span>
              </summary>
              <div className="pb-3 text-sm text-muted-foreground">
                {place.guides.length > 0 ? (
                  <p>
                    <span className="font-medium text-foreground">{t("guides")}</span> {place.guides.join(comma)}
                  </p>
                ) : null}
                {place.suppliers.length > 0 ? (
                  <p className="mt-1">
                    <span className="font-medium text-foreground">{t("suppliers")}</span> {place.suppliers.join(comma)}
                  </p>
                ) : null}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  )
}
