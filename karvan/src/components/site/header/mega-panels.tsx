"use client"

import { Users, Star, Flame, type LucideIcon, UserRound, Baby } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState, type ComponentProps } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { TravelIcon } from "@/components/icons/travel"
import { STYLE_ICONS } from "@/components/site/style-icons"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useShellData } from "@/components/site/shell-context"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { useToday } from "@/lib/clock-react"
import { moneyParts } from "@/lib/currency"
import { formatDay, formatDays, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { RegionId } from "@/lib/schemas/common"
import type { ShellDestination } from "@/lib/site/shell-data"
import { toursHref } from "@/lib/site/tour-links"
import { cn } from "@/lib/utils"

import type { MenuId } from "./mega-nav"
import { RegionMap } from "./region-map"

type PanelProps = { onNavigate: () => void }

function MegaLink({ className, onClick, ...props }: ComponentProps<typeof IntentLink>) {
  return <IntentLink data-mega-item="" className={cn("rounded-control outline-offset-2", className)} onClick={onClick} {...props} />
}

const heading = "type-overline text-muted-foreground mb-3 block"

/** A row of plain text with its count at the far end: the same row in every list of every menu. */
const rowClass = "flex min-h-11 items-center justify-between gap-3 rounded-control px-2.5 py-1.5 text-sm transition-colors duration-150 hover:bg-muted"

/** Lays out what a region has with no holes: a lone row stays one row tall, seven get an eighth tile that says "all of them". */
function tileGrid(count: number) {
  if (count <= 2) return "grid-cols-2 grid-rows-1"
  if (count === 3) return "grid-cols-3 grid-rows-1"
  if (count === 4) return "grid-cols-2 grid-rows-2"
  if (count <= 6) return "grid-cols-3 grid-rows-2"
  return "grid-cols-4 grid-rows-2"
}

function DestinationsPanel({ onNavigate }: PanelProps) {
  const t = useTranslations("menus")
  const locale = useLocale() as Locale
  const { regions, destinations, trending } = useShellData()
  const money = useMoney()
  const [region, setRegion] = useState<RegionId>(regions[0]?.id ?? "asia")
  const [hovered, setHovered] = useState<string | null>(null)
  const switchTimer = useRef(0)
  const here = destinations.filter((item) => item.region === region)
  const tiles = here.slice(0, 8)
  const fillers = tiles.length === 5 || tiles.length === 7
  const regionName = regions.find((item) => item.id === region)?.name ?? ""

  return (
    <div className="grid grid-cols-[13rem_minmax(0,1fr)_16.5rem] gap-6 p-6">
      <div role="tablist" aria-orientation="vertical" aria-label={t("regions")} className="flex flex-col gap-0.5 border-e pe-3">
        {regions.map((item) => (
          <button
            key={item.id}
            id={`mega-region-${item.id}`}
            type="button"
            role="tab"
            data-mega-item=""
            aria-selected={item.id === region}
            aria-controls="mega-region-panel"
            tabIndex={item.id === region ? 0 : -1}
            className={cn(rowClass, "w-full text-start aria-selected:bg-primary-soft aria-selected:font-medium aria-selected:text-primary-soft-foreground")}
            onPointerEnter={() => {
              window.clearTimeout(switchTimer.current)
              switchTimer.current = window.setTimeout(() => setRegion(item.id), 90)
            }}
            onPointerLeave={() => window.clearTimeout(switchTimer.current)}
            onFocus={() => setRegion(item.id)}
            onClick={() => setRegion(item.id)}
          >
            <span>{item.name}</span>
            <span className="text-xs tabular-nums opacity-70">{formatNumber(locale, destinations.filter((destination) => destination.region === item.id).length)}</span>
          </button>
        ))}
      </div>

      <div id="mega-region-panel" role="tabpanel" aria-labelledby={`mega-region-${region}`} className={cn("mega-panel grid h-[23.5rem] gap-4", tileGrid(tiles.length))} key={region}>
        {tiles.map((destination) => (
          <MegaLink
            key={destination.slug}
            href={`/destinations/${destination.slug}`}
            onClick={onNavigate}
            onPointerEnter={() => setHovered(destination.slug)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setHovered(destination.slug)}
            className="group flex min-h-0 flex-col gap-2"
          >
            <KarvanImage id={`dest-${destination.slug}-cover`} alt="" sizes="(min-width: 1600px) 18vw, 22vw" ratio="fill" className="min-h-0 flex-1 rounded-base" imgClassName="transition-transform duration-700 ease-karvan group-hover:scale-[1.04] motion-reduce:group-hover:scale-100" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-medium">{destination.name}</span>
              <span className="truncate text-xs text-muted-foreground">
                {destination.from !== null ? t("fromPrice", { price: money(destination.from) }) : destination.country}
                {" · "}
                {t("tourCount", { count: destination.tours })}
              </span>
            </span>
          </MegaLink>
        ))}
        {fillers ? (
          <MegaLink href={toursHref({ region })} onClick={onNavigate} className="topo group flex min-h-0 flex-col justify-end gap-1 rounded-base bg-muted p-4 text-sm font-medium transition-colors duration-150 hover:bg-primary-soft">
            <span>{t("allIn", { region: regionName })}</span>
            <ArrowNext aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-[calc(var(--dir)*0.25rem)]" />
          </MegaLink>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-col gap-4 border-s ps-6">
        <div>
          <span className={heading}>{t("trending")}</span>
          <ol className="flex flex-col">
            {trending.slice(0, 4).map((slug, index) => {
              const destination = destinations.find((item) => item.slug === slug) as ShellDestination
              return (
                <li key={slug}>
                  <MegaLink href={`/destinations/${slug}`} onClick={onNavigate} className={cn(rowClass, "-mx-2.5")}>
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="w-4 text-center text-xs text-muted-foreground tabular-nums">{formatNumber(locale, index + 1)}</span>
                      <span className="truncate">{destination.name}</span>
                    </span>
                    <span className="truncate text-xs text-muted-foreground">{destination.country}</span>
                  </MegaLink>
                </li>
              )
            })}
          </ol>
        </div>
        <RegionMap destinations={here} highlighted={hovered} name={regionName} />
        <MegaLink href="/destinations" onClick={onNavigate} className="group mt-auto flex min-h-11 items-center justify-between gap-2 rounded-control bg-primary px-3.5 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]">
          {t("allDestinations", { count: destinations.length })}
          <ArrowNext aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-[calc(var(--dir)*0.25rem)]" />
        </MegaLink>
      </div>
    </div>
  )
}

const GROUP_ICONS: Record<string, LucideIcon> = { small_group: Users, private: UserRound, family: Baby }

function ToursPanel({ onNavigate }: PanelProps) {
  const t = useTranslations("menus")
  const locale = useLocale() as Locale
  const { tours } = useShellData()
  const money = useMoney()
  // Nine-digit tomans won't fit a narrow column: "۳۴۵ میلیون تومان" is also how anyone would say it.
  const currency = useCurrency()
  const compact = currency === "IRT"
  const budgetMoney = (cents: number) => money(cents, { compact })
  // In a range the unit is said once: «۱۷۲٫۵ میلیون تا ۳۴۵ میلیون تومان».
  const rangeStart = (cents: number) => {
    const { text, suffix } = moneyParts(locale, cents, { currency, compact })
    return suffix ? text.slice(0, -suffix.length) : text
  }
  const today = useToday()
  const { featured } = tours
  return (
    <div className="mega-panel flex flex-col gap-5 p-6" style={{ "--mega-from": 0 } as React.CSSProperties}>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,0.85fr)_minmax(0,1.2fr)_minmax(0,1.25fr)] gap-6">
        <section>
          <span className={heading}>{t("byLength")}</span>
          <ul className="flex flex-col gap-1.5">
            {tours.byLength.map((bucket) => (
              <li key={bucket.id}>
                <MegaLink href={toursHref({ minDays: bucket.min, maxDays: bucket.max === 99 ? undefined : bucket.max })} onClick={onNavigate} className="group -mx-1.5 flex items-center gap-3 p-1.5 transition-colors duration-150 hover:bg-muted">
                  <KarvanImage id={bucket.photoId} alt="" sizes="72px" ratio="1 / 1" className="size-14 shrink-0 rounded-control" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{t(`length.${bucket.id}`)}</span>
                    <span className="truncate text-xs text-muted-foreground">{t("tourCount", { count: bucket.count })}</span>
                  </span>
                </MegaLink>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <span className={heading}>{t("byBudget")}</span>
          <ul className="-mx-2.5 flex flex-col">
            {tours.byBudget.map((bucket) => (
              <li key={bucket.id}>
                <MegaLink href={toursHref({ minPrice: bucket.min ? bucket.min / 100 : undefined, maxPrice: bucket.id === "over6000" ? undefined : bucket.max / 100 })} onClick={onNavigate} className={rowClass}>
                  <span className="truncate">{bucket.id === "under1500" ? t("budget.under", { price: budgetMoney(bucket.max) }) : bucket.id === "over6000" ? t("budget.over", { price: budgetMoney(bucket.min) }) : t("budget.between", { from: rangeStart(bucket.min), to: budgetMoney(bucket.max) })}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(locale, bucket.count)}</span>
                </MegaLink>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <span className={heading}>{t("byGroup")}</span>
          <ul className="-mx-2.5 flex flex-col">
            {tours.byGroup.map((bucket) => {
              const Icon = GROUP_ICONS[bucket.id] as LucideIcon
              return (
                <li key={bucket.id}>
                  <MegaLink href={toursHref({ group: bucket.id })} onClick={onNavigate} className={rowClass}>
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                      <span className="truncate">{t(`group.${bucket.id}`)}</span>
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(locale, bucket.count)}</span>
                  </MegaLink>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="min-w-0 border-s ps-6">
          <span className={heading}>{t("featured")}</span>
          <MegaLink href={`/tours/${featured.slug}`} onClick={onNavigate} className="group flex flex-col gap-2.5">
            <KarvanImage id={featured.photoId} alt="" sizes="24vw" ratio="16 / 10" className="rounded-base" imgClassName="transition-transform duration-700 ease-karvan group-hover:scale-[1.04] motion-reduce:group-hover:scale-100" />
            <span className="flex flex-col gap-0.5">
              <span className="line-clamp-1 text-sm font-medium">{featured.title}</span>
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
                <span>{formatRating(locale, featured.rating)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatDays(locale, featured.days)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-foreground">{t("fromPrice", { price: money(featured.from) })}</span>
              </span>
            </span>
          </MegaLink>
        </section>
        <section className="min-w-0">
          <span className={cn(heading, "flex items-center gap-1.5")}>
            <Flame aria-hidden="true" className="size-3.5 text-highlight-text" />
            {t("lastMinute")}
          </span>
          <ul className="-mx-2.5 flex flex-col">
            {tours.lastMinute.slice(0, 4).map((tour) => (
              <li key={tour.slug}>
                <MegaLink href={`/tours/${tour.slug}`} onClick={onNavigate} className="flex flex-col gap-0.5 rounded-control px-2.5 py-1.5 transition-colors duration-150 hover:bg-muted">
                  <span className="truncate text-sm font-medium">{tour.title}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {tour.next ? (tour.next >= today ? formatDay(locale, tour.next, "short") : null) : null}
                    {" · "}
                    {t("seatsLeft", { count: tour.seats ?? 0 })}
                    {" · "}
                    {money(tour.from)}
                  </span>
                </MegaLink>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="flex justify-end border-t pt-4">
        <MegaLink href="/tours" onClick={onNavigate} className="group inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]">
          {t("allTours", { count: tours.total })}
          <ArrowNext aria-hidden="true" className="size-4 transition-transform duration-200 group-hover:translate-x-[calc(var(--dir)*0.25rem)]" />
        </MegaLink>
      </div>
    </div>
  )
}

function StylesPanel({ onNavigate }: PanelProps) {
  const t = useTranslations("menus")
  const { styles } = useShellData()
  return (
    <div className="mega-panel grid grid-cols-4 gap-5 p-6">
      {styles.map((style) => (
        <MegaLink key={style.slug} href={`/travel-styles/${style.slug}`} onClick={onNavigate} className="group flex min-w-0 flex-col gap-2.5">
          <KarvanImage id={style.photoId} alt="" sizes="24vw" ratio="16 / 9" className="rounded-base" imgClassName="transition-transform duration-700 ease-karvan group-hover:scale-[1.04] motion-reduce:group-hover:scale-100" />
          <span className="flex min-w-0 items-start gap-2.5">
            <TravelIcon name={STYLE_ICONS[style.slug]} className="size-6 text-primary-text" />
            <span className="flex min-w-0 flex-col">
              <span className="flex items-baseline gap-2">
                <span className="truncate text-sm font-medium">{style.name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{t("tourCount", { count: style.tours })}</span>
              </span>
              <span className="line-clamp-1 text-xs text-muted-foreground">{style.tagline}</span>
            </span>
          </span>
        </MegaLink>
      ))}
    </div>
  )
}

/** All three menus, in one chunk that arrives on first intent. KarvanImage's photo table comes with it, not with the page. */
export function MegaPanels({ menu, from, onNavigate }: { menu: MenuId; from: number; onNavigate: () => void }) {
  return (
    <div key={menu} style={{ "--mega-from": from } as React.CSSProperties}>
      {menu === "destinations" ? <DestinationsPanel onNavigate={onNavigate} /> : menu === "tours" ? <ToursPanel onNavigate={onNavigate} /> : <StylesPanel onNavigate={onNavigate} />}
    </div>
  )
}
