"use client"

import { BadgePercent, CalendarDays, ChevronDown, Crown, Search, ShieldCheck, Star, Zap } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useMemo, useState, type ComponentProps, type ReactNode } from "react"

import { useShellData } from "@/components/site/shell-context"
import { useMoney } from "@/components/site/use-money"
import { ActivityMeter } from "@/components/site/tours/activity-meter"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { monthsAhead } from "@/lib/site/months-ahead"
import {
  DURATION_RANGES,
  HISTOGRAM_BARS,
  RATING_STEPS,
  searchText,
  type Facet,
  type Inclusion,
  type ListingData,
  type ListingQuery,
  type listingFacets,
} from "@/lib/site/tour-listing"
import { ACCOMMODATION_LEVELS, GROUP_TYPES, REGIONS } from "@/lib/schemas/vocabulary"
import type { RegionId, TravelStyle } from "@/lib/schemas/common"
import { cn } from "@/lib/utils"

import { RangeSlider } from "./range-slider"

const DateRangePanel = dynamic(() => import("./date-range-panel").then((module) => module.DateRangePanel), {
  ssr: false,
})

export type Facets = ReturnType<typeof listingFacets>
export type FilterProps = {
  data: ListingData
  query: ListingQuery
  facets: Facets
  onChange: (next: ListingQuery) => void
}

const toggled = <T,>(list: readonly T[], value: T) =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]

/** A group of filters. `<details>`, so it folds with no script, a keyboard works, and the HTML is complete; it starts open only when it matters. */
function Group({
  title,
  active,
  open,
  children,
  facet,
}: {
  title: string
  active?: number
  open?: boolean
  children: ReactNode
  facet: Facet
}) {
  const locale = useLocale() as Locale
  return (
    <details open={open || (active ?? 0) > 0} className="filter-group" data-facet={facet}>
      <summary className="filter-group-title">
        <span className="flex min-w-0 items-center gap-2">
          {title}
          {active ? (
            <span aria-hidden="true" className="filter-badge">
              {formatNumber(locale, active)}
            </span>
          ) : null}
        </span>
        <ChevronDown aria-hidden="true" className="filter-group-chevron size-4 shrink-0 text-muted-foreground" />
      </summary>
      <div className="flex flex-col gap-0.5 pb-4">{children}</div>
    </details>
  )
}

/** One option: a real checkbox, so the keys and a screen reader work with no code. A count of zero can't be chosen, unless it's chosen already and must come off. */
function Option({
  label,
  count,
  checked,
  onChange,
  type = "checkbox",
  name,
  icon,
  indent,
}: {
  label: string
  count?: number
  checked: boolean
  onChange: () => void
  type?: "checkbox" | "radio"
  name?: string
  icon?: ReactNode
  indent?: boolean
}) {
  const locale = useLocale() as Locale
  const empty = count === 0 && !checked
  return (
    <label className={cn("filter-option", indent && "ps-6", empty && "filter-option-empty")} data-count={count}>
      <input
        type={type}
        name={name}
        className="filter-check"
        checked={checked}
        disabled={empty}
        onChange={onChange}
        onClick={type === "radio" && checked ? onChange : undefined}
      />
      {icon}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count === undefined ? null : (
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatNumber(locale, count)}</span>
      )}
    </label>
  )
}

/** Where: places under their regions, with a search over both languages' names. */
function WhereGroup({ query, facets, onChange }: Pick<FilterProps, "query" | "facets" | "onChange">) {
  const t = useTranslations("tours.filters")
  const { destinations, regions } = useShellData()
  const [needle, setNeedle] = useState("")
  const typed = searchText(needle)
  const names = useMemo(
    () => Object.fromEntries(regions.map((region) => [region.id, region.name])) as Record<RegionId, string>,
    [regions],
  )
  return (
    <Group title={t("where")} facet="where" open active={query.dest.length + query.region.length}>
      <div className="relative mb-1.5">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={needle}
          onChange={(event) => setNeedle(event.target.value)}
          placeholder={t("wherePlaceholder")}
          aria-label={t("whereSearch")}
          className="filter-input ps-9"
        />
      </div>
      <div className="filter-scroll" data-lenis-prevent="" tabIndex={-1}>
        {REGIONS.map((region) => {
          const inside = destinations.filter(
            (place) =>
              place.region === region && (!typed || searchText(`${place.name} ${place.country}`).includes(typed)),
          )
          if (typed && inside.length === 0) return null
          return (
            <div key={region} role="group" aria-label={names[region]}>
              {typed ? null : (
                <Option
                  label={names[region]}
                  count={facets.region[region] ?? 0}
                  checked={query.region.includes(region)}
                  onChange={() => onChange({ ...query, region: toggled(query.region, region) })}
                />
              )}
              {inside.map((place) => (
                <Option
                  key={place.slug}
                  indent={!typed}
                  label={place.name}
                  count={facets.dest[place.slug] ?? 0}
                  checked={query.dest.includes(place.slug)}
                  onChange={() => onChange({ ...query, dest: toggled(query.dest, place.slug) })}
                />
              ))}
            </div>
          )
        })}
      </div>
    </Group>
  )
}

function WhenGroup({ query, facets, onChange }: Pick<FilterProps, "query" | "facets" | "onChange">) {
  const t = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const today = useToday()
  const months = useMemo(() => monthsAhead(locale, today), [locale, today])
  const [picking, setPicking] = useState(false)
  const exact = query.from && query.to && !query.month
  return (
    <Group title={t("when")} facet="dates" open active={query.from ? 1 : 0}>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={t("monthLabel")}>
        {months.map((month) => {
          const count = facets.inRange(month.from, month.to)
          const pressed = query.month && query.from === month.from
          return (
            <button
              key={month.from}
              type="button"
              aria-pressed={pressed}
              disabled={count === 0 && !pressed}
              onClick={() =>
                onChange(
                  pressed
                    ? { ...query, from: null, to: null, flex: 0, month: false }
                    : { ...query, from: month.from, to: month.to, flex: 0, month: true },
                )
              }
              className="filter-chip flex-col gap-0"
              data-month={month.from}
              data-count={count}
            >
              <span className="truncate">{month.label}</span>
              <span className="text-[0.6875rem] text-muted-foreground tabular-nums">{formatNumber(locale, count)}</span>
            </button>
          )
        })}
      </div>
      <button
        type="button"
        aria-expanded={picking}
        onClick={() => setPicking((value) => !value)}
        className="filter-chip mt-1.5 w-full justify-start gap-2 px-3"
        aria-pressed={Boolean(exact)}
        data-exact-dates=""
      >
        <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">
          {exact
            ? `${formatDay(locale, query.from as string, "dayMonth")} – ${formatDay(locale, query.to as string, "dayMonth")}`
            : t("exactDates")}
        </span>
      </button>
      {picking ? <DateRangePanel query={query} onChange={onChange} /> : null}
    </Group>
  )
}

function DurationGroup({ data, query, facets, onChange }: FilterProps) {
  const t = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const low = query.minDays ?? data.days.min
  const high = Math.min(query.maxDays ?? data.days.max, data.days.max)
  const days = (value: number) => t("daysValue", { count: value })
  return (
    <Group
      title={t("duration")}
      facet="duration"
      open
      active={query.minDays !== null || query.maxDays !== null ? 1 : 0}
    >
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={t("durationPresets")}>
        {DURATION_RANGES.map((range) => {
          const pressed =
            query.minDays === range.min && (query.maxDays === range.max || (range.max === 99 && query.maxDays === null))
          const count = facets.duration[range.id]
          return (
            <button
              key={range.id}
              type="button"
              aria-pressed={pressed}
              disabled={count === 0 && !pressed}
              onClick={() =>
                onChange(
                  pressed
                    ? { ...query, minDays: null, maxDays: null }
                    : { ...query, minDays: range.min, maxDays: range.max === 99 ? null : range.max },
                )
              }
              className="filter-chip justify-between gap-2 px-2.5"
              data-duration={range.id}
              data-count={count}
            >
              <span className="truncate">{t(`durations.${range.id}`)}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{formatNumber(locale, count)}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-3 px-1">
        <RangeSlider
          min={data.days.min}
          max={data.days.max}
          step={1}
          value={[low, high]}
          labels={{ min: t("minDays"), max: t("maxDays"), minText: days(low), maxText: days(high) }}
          onChange={([from, to]) =>
            onChange({
              ...query,
              minDays: from === data.days.min ? null : from,
              maxDays: to === data.days.max ? null : to,
            })
          }
        />
        <p className="mt-1 flex justify-between text-xs text-muted-foreground">
          <span>{days(low)}</span>
          <span>{days(high)}</span>
        </p>
      </div>
    </Group>
  )
}

function PriceGroup({ data, query, facets, onChange }: FilterProps) {
  const t = useTranslations("tours.filters")
  const money = useMoney()
  const low = Math.max(query.minPrice ?? data.price.min, data.price.min)
  const high = Math.min(query.maxPrice ?? data.price.max, data.price.max)
  const span = Math.max(1, data.price.max - data.price.min)
  const tallest = Math.max(1, ...facets.bars)
  const inside = (index: number) => {
    const from = data.price.min + (index / HISTOGRAM_BARS) * span
    const to = data.price.min + ((index + 1) / HISTOGRAM_BARS) * span
    return to > low && from < high
  }
  return (
    <Group title={t("price")} facet="price" open active={query.minPrice !== null || query.maxPrice !== null ? 1 : 0}>
      <div className="px-1">
        <div aria-hidden="true" className="flex h-14 items-end gap-px" data-histogram="">
          {facets.bars.map((count, index) => (
            <span
              key={index}
              className={cn(
                "flex-1 rounded-t-[2px] transition-colors duration-150",
                inside(index) ? "bg-primary/70" : "bg-muted-foreground/25",
              )}
              style={{ height: `${count === 0 ? 0 : 12 + (count / tallest) * 88}%` }}
            />
          ))}
        </div>
        <RangeSlider
          min={data.price.min}
          max={data.price.max}
          step={50}
          value={[low, high]}
          labels={{ min: t("minPrice"), max: t("maxPrice"), minText: money(low * 100), maxText: money(high * 100) }}
          onChange={([from, to]) =>
            onChange({
              ...query,
              minPrice: from === data.price.min ? null : from,
              maxPrice: to === data.price.max ? null : to,
            })
          }
        />
        <p className="mt-1 flex justify-between gap-2 text-xs text-muted-foreground" data-price-range="">
          <span>{money(low * 100, { compact: true })}</span>
          <span>{money(high * 100, { compact: true })}</span>
        </p>
      </div>
    </Group>
  )
}

const LANGUAGE_CACHE = new Map<string, Intl.DisplayNames>()
const languageName = (locale: Locale, code: string) => {
  let names = LANGUAGE_CACHE.get(locale)
  if (!names) {
    names = new Intl.DisplayNames(locale, { type: "language" })
    LANGUAGE_CACHE.set(locale, names)
  }
  return names.of(code) ?? code
}

const SWITCHES = [
  { id: "deals", Icon: BadgePercent },
  { id: "signature", Icon: Crown },
  { id: "instant", Icon: Zap },
  { id: "free", Icon: ShieldCheck },
] as const

/** Every §8.2 facet, one component, on the sidebar and in the phone's sheet. Each change writes the URL straight away, so what's on screen behind a sheet is always the truth. */
export function FilterPanel(props: FilterProps) {
  const { data, query, facets, onChange } = props
  const t = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const { styles } = useShellData()
  const inclusions: Inclusion[] = ["flights", "meals", "guide"]
  return (
    <div className="flex flex-col" data-filter-panel="">
      <div className="flex flex-col gap-0.5 pb-3" role="group" aria-label={t("switches")}>
        {SWITCHES.map(({ id, Icon }) => (
          <Option
            key={id}
            label={t(`switch.${id}`)}
            count={facets[id]}
            checked={query[id]}
            icon={<Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />}
            onChange={() => onChange({ ...query, [id]: !query[id] })}
          />
        ))}
      </div>
      <WhereGroup query={query} facets={facets} onChange={onChange} />
      <WhenGroup query={query} facets={facets} onChange={onChange} />
      <DurationGroup {...props} />
      <PriceGroup {...props} />
      <Group title={t("style")} facet="style" open active={query.style.length}>
        {styles.map((style) => (
          <Option
            key={style.slug}
            label={style.name}
            count={facets.style[style.slug] ?? 0}
            checked={query.style.includes(style.slug as TravelStyle)}
            onChange={() => onChange({ ...query, style: toggled(query.style, style.slug as TravelStyle) })}
          />
        ))}
      </Group>
      <Group title={t("group")} facet="group" open active={query.group.length}>
        {GROUP_TYPES.map((group) => (
          <Option
            key={group}
            label={t(`groups.${group}`)}
            count={facets.group[group] ?? 0}
            checked={query.group.includes(group)}
            onChange={() => onChange({ ...query, group: toggled(query.group, group) })}
          />
        ))}
      </Group>
      <Group title={t("level")} facet="level" active={query.level.length}>
        {[1, 2, 3, 4, 5].map((level) => (
          <Option
            key={level}
            label={t(`levels.${level as 1}`)}
            icon={<ActivityMeter level={level} className="shrink-0" />}
            count={facets.level[level] ?? 0}
            checked={query.level.includes(level)}
            onChange={() => onChange({ ...query, level: toggled(query.level, level) })}
          />
        ))}
      </Group>
      <Group title={t("rating")} facet="rating" active={query.rating === null ? 0 : 1}>
        {RATING_STEPS.map((step) => (
          <Option
            key={step}
            type="radio"
            name="filter-rating"
            icon={<Star aria-hidden="true" className="size-4 shrink-0 fill-accent text-accent" />}
            label={t("ratingUp", { rating: formatRating(locale, step) })}
            count={facets.rating[step] ?? 0}
            checked={query.rating === step}
            onChange={() => onChange({ ...query, rating: query.rating === step ? null : step })}
          />
        ))}
      </Group>
      <Group title={t("stay")} facet="stay" active={query.stay.length}>
        {ACCOMMODATION_LEVELS.map((level) => (
          <Option
            key={level}
            label={t(`stays.${level}`)}
            count={facets.stay[level] ?? 0}
            checked={query.stay.includes(level)}
            onChange={() => onChange({ ...query, stay: toggled(query.stay, level) })}
          />
        ))}
      </Group>
      <Group title={t("included")} facet="inc" active={query.inc.length}>
        {inclusions.map((item) => (
          <Option
            key={item}
            label={t(`inclusions.${item}`)}
            count={facets.inc[item]}
            checked={query.inc.includes(item)}
            onChange={() => onChange({ ...query, inc: toggled(query.inc, item) })}
          />
        ))}
      </Group>
      <Group title={t("language")} facet="lang" active={query.lang.length}>
        {data.langs.map((code) => (
          <Option
            key={code}
            label={languageName(locale, code)}
            count={facets.lang[code] ?? 0}
            checked={query.lang.includes(code)}
            onChange={() => onChange({ ...query, lang: toggled(query.lang, code) })}
          />
        ))}
      </Group>
    </div>
  )
}

export type FilterPanelProps = ComponentProps<typeof FilterPanel>
