"use client"

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { Compass, Dice5, History, MapPin, Minus, Plus, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useMemo, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { useShellData } from "@/components/site/shell-context"
import { useMoney } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { LocaleCalendar } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { addDays, diffDays, type ISODate } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatNumber } from "@/lib/format"
import { intlTag, type Locale } from "@/lib/i18n/locales"
import type { TravelStyle } from "@/lib/schemas/common"
import type { ShellDestination } from "@/lib/site/shell-data"
import { dateOf, dayOf, DEFAULT_CHILD_AGE, type TripLength, type Where } from "@/lib/site/trip-search"
import { cn } from "@/lib/utils"
import { useSearchesStore } from "@/stores/shell"

import { RegionMap } from "@/components/site/header/region-map"

import type { FieldName, FieldsProps } from "./trip-search-console"

const WIDE = "(min-width: 48rem)"
const subscribeWide = (listener: () => void) => {
  const media = matchMedia(WIDE)
  media.addEventListener("change", listener)
  return () => media.removeEventListener("change", listener)
}
/** A popover on anything wide enough; a full-height sheet on a phone (§7.2). */
const useIsWide = () =>
  useSyncExternalStore(
    subscribeWide,
    () => matchMedia(WIDE).matches,
    () => true,
  )

const WIDTHS: Record<FieldName, string> = { where: "w-[40rem]", when: "w-auto", who: "w-[24rem]", style: "w-[28rem]" }

function FieldPopup({ field, anchor, title, onClose, children }: { field: FieldName; anchor: HTMLElement; title: string; onClose: () => void; children: ReactNode }) {
  const t = useTranslations("search")
  const wide = useIsWide()
  if (!wide) {
    return (
      <DialogPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-night/45 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0" />
          <DialogPrimitive.Popup
            data-search-panel={field}
            data-lenis-prevent=""
            finalFocus={() => anchor}
            className="fixed inset-x-0 bottom-0 z-50 flex h-[92dvh] flex-col rounded-t-card bg-popover text-popover-foreground shadow-xl outline-hidden transition-[translate,opacity] duration-300 ease-karvan data-ending-style:translate-y-8 data-ending-style:opacity-0 data-starting-style:translate-y-8 data-starting-style:opacity-0"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-2">
              <DialogPrimitive.Title className="text-base font-semibold">{title}</DialogPrimitive.Title>
              <DialogPrimitive.Close aria-label={t("close")} className="grid size-11 place-items-center rounded-control transition-colors duration-150 hover:bg-muted">
                <X aria-hidden="true" className="size-5" />
              </DialogPrimitive.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
            <div className="shrink-0 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <Button className="w-full" size="lg" onClick={onClose}>
                {t("done")}
              </Button>
            </div>
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    )
  }
  return (
    <PopoverPrimitive.Root
      open
      modal={false}
      onOpenChange={(open, details) => {
        if (open) return
        if (details.reason === "outside-press" && anchor.contains(details.event.target as Node)) return
        onClose()
      }}
    >
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={anchor} side="bottom" align="start" sideOffset={10} collisionPadding={12} className="isolate z-50">
          <PopoverPrimitive.Popup
            data-search-panel={field}
            data-lenis-prevent=""
            aria-label={title}
            finalFocus={() => anchor}
            className={cn("max-h-[calc(100dvh-1.5rem)] max-w-[calc(100vw-1.5rem)] origin-(--transform-origin) overflow-y-auto rounded-card bg-popover p-4 text-popover-foreground shadow-xl ring-1 ring-foreground/10 outline-hidden transition-[opacity,scale] duration-150 ease-karvan data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:scale-[0.98] data-starting-style:opacity-0", WIDTHS[field])}
          >
            {children}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

function Highlight({ text, needle }: { text: string; needle: string }) {
  const at = needle ? text.toLocaleLowerCase().indexOf(needle) : -1
  if (at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[0.1875rem] bg-accent-soft font-semibold text-accent-text">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  )
}

type Option = { id: string; group: "start" | "recent" | "places" | "regions"; where: Where; label: string; detail?: string; photoId?: string; icon?: "any" | "surprise" | "recent" | "region" }

/** The Where field: a real combobox (the input keeps focus, the arrow keys move a highlight through the list), with no native datalist. */
function WherePanel({ trip, onChange, onClose }: Pick<FieldsProps, "trip" | "onChange" | "onClose">) {
  const t = useTranslations("search.where")
  const { destinations, regions, trending } = useShellData()
  const recent = useSearchesStore((state) => state.recent)
  const money = useMoney()
  const listId = useId()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const needle = query.trim().toLocaleLowerCase()

  const options = useMemo<Option[]>(() => {
    const destination = (item: ShellDestination): Option => ({
      id: `d-${item.slug}`,
      group: "places",
      where: { kind: "destination", slug: item.slug, label: item.name },
      label: item.name,
      detail: item.from !== null ? `${item.country} · ${t("from", { price: money(item.from) })}` : item.country,
      photoId: `dest-${item.slug}-cover`,
    })
    const matches = (text: string) => text.toLocaleLowerCase().includes(needle)
    if (needle) {
      return [
        ...destinations.filter((item) => matches(item.name) || matches(item.country) || item.slug.includes(needle)).map(destination),
        ...regions.filter((item) => matches(item.name)).map((item): Option => ({ id: `r-${item.id}`, group: "regions", where: { kind: "region", id: item.id, label: item.name }, label: item.name, icon: "region" })),
      ]
    }
    return [
      { id: "any", group: "start", where: { kind: "anywhere" }, label: t("anywhere"), detail: t("anywhereDetail"), icon: "any" },
      { id: "surprise", group: "start", where: { kind: "surprise", slug: "", label: "" }, label: t("surprise"), detail: t("surpriseDetail"), icon: "surprise" },
      ...recent.map((item): Option => ({ id: `h-${item.where}`, group: "recent", where: { kind: "destination", slug: item.where, label: item.label }, label: item.label, icon: "recent" })),
      ...trending.flatMap((slug) => destinations.find((item) => item.slug === slug) ?? []).map(destination),
      ...regions.map((item): Option => ({ id: `r-${item.id}`, group: "regions", where: { kind: "region", id: item.id, label: item.name }, label: item.name, icon: "region" })),
    ]
    // `money` follows the currency, which the store owns.
  }, [needle, destinations, regions, trending, recent, t, money])

  const choose = (option: Option) => {
    // Surprise me picks at the click, so it can be a different place each time.
    const pick = destinations[Math.floor(Math.random() * destinations.length)] as ShellDestination
    onChange({ ...trip, where: option.where.kind === "surprise" ? { kind: "surprise", slug: pick.slug, label: pick.name } : option.where })
    onClose()
  }
  const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((index) => (index + 1) % Math.max(1, options.length))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % Math.max(1, options.length))
    } else if (event.key === "Enter") {
      event.preventDefault()
      const option = options[active]
      if (option) choose(option)
    }
  }
  const selected = trip.where.kind === "destination" || trip.where.kind === "surprise" ? destinations.find((item) => item.slug === (trip.where as { slug: string }).slug) : undefined
  const preview = options[active]?.id.startsWith("d-") ? destinations.find((item) => `d-${item.slug}` === options[active]?.id) : selected

  const groups: { id: Option["group"]; title: string | null }[] = [
    { id: "start", title: null },
    { id: "recent", title: t("recent") },
    { id: "places", title: needle ? t("matches") : t("popular") },
    { id: "regions", title: t("regions") },
  ]
  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_13rem]">
      <div className="flex min-w-0 flex-col gap-2">
        <Input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={options[active] ? `${listId}-${options[active].id}` : undefined}
          aria-label={t("label")}
          placeholder={t("searchPlaceholder")}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
          }}
          onKeyDown={onKey}
        />
        <div id={listId} role="listbox" aria-label={t("label")} className="flex max-h-[min(24rem,60dvh)] flex-col gap-0.5 overflow-y-auto">
          {groups.map(({ id, title }) => {
            const inside = options.filter((option) => option.group === id)
            if (inside.length === 0) return null
            return (
              <div key={id} role="group" aria-label={title ?? undefined} className="flex flex-col gap-0.5">
                {title ? <span className="type-overline px-2 pt-2 pb-1 text-muted-foreground">{title}</span> : null}
                {inside.map((option) => {
                  const index = options.indexOf(option)
                  return (
                    <div
                      key={option.id}
                      id={`${listId}-${option.id}`}
                      role="option"
                      aria-selected={index === active}
                      onPointerMove={() => setActive(index)}
                      onClick={() => choose(option)}
                      className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-2 py-1 aria-selected:bg-muted"
                    >
                      {option.photoId ? (
                        <KarvanImage id={option.photoId} alt="" sizes="48px" ratio="1 / 1" className="size-10 shrink-0 rounded-control" />
                      ) : (
                        <span className="grid size-10 shrink-0 place-items-center rounded-control bg-muted text-muted-foreground">
                          {option.icon === "any" ? <Compass aria-hidden="true" className="size-4" /> : option.icon === "surprise" ? <Dice5 aria-hidden="true" className="size-4" /> : option.icon === "recent" ? <History aria-hidden="true" className="size-4" /> : <MapPin aria-hidden="true" className="size-4" />}
                        </span>
                      )}
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-medium">
                          <Highlight text={option.label} needle={needle} />
                        </span>
                        {option.detail ? <span className="truncate text-xs text-muted-foreground">{option.detail}</span> : null}
                      </span>
                    </div>
                  )
                })}
              </div>
            )
          })}
          {options.length === 0 ? <p className="px-2 py-6 text-center text-sm text-muted-foreground">{t("noMatches", { query })}</p> : null}
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2 max-md:hidden">
        {preview ? (
          <>
            <KarvanImage id={`dest-${preview.slug}-cover`} alt="" sizes="208px" ratio="4 / 3" className="rounded-base" />
            <p className="text-sm font-medium">{preview.name}</p>
            <p className="text-xs leading-snug text-muted-foreground">{preview.country}</p>
            <RegionMap destinations={destinations.filter((item) => item.region === preview.region)} highlighted={preview.slug} name={preview.country} />
          </>
        ) : (
          <div className="topo grid aspect-[4/3] place-items-center rounded-base bg-muted p-3 text-center text-xs text-muted-foreground">{t("previewHint")}</div>
        )}
      </div>
    </div>
  )
}

/** The months ahead in the visitor's calendar: Jalali in Persian. Works by reading the days, so it needs no calendar of its own. */
function monthsAhead(locale: Locale, today: ISODate) {
  const name = new Intl.DateTimeFormat(intlTag(locale), { month: "short", year: "2-digit", timeZone: "UTC" })
  const months: { label: string; from: ISODate; to: ISODate }[] = []
  for (let offset = 0; offset < 366; offset++) {
    const day = addDays(today, offset)
    const label = name.format(Date.parse(`${day}T00:00:00Z`))
    const last = months[months.length - 1]
    if (last?.label === label) last.to = day
    else months.push({ label, from: day, to: day })
  }
  return months.slice(0, 12)
}

const FLEX = [0, 1, 2, 3] as const
const LENGTHS: TripLength[] = ["weekend", "week", "two-weeks"]

/** The When field: exact dates, ± days, or just a month and a length; dots under the days that have departures, from the server's digest. */
function WhenPanel({ trip, onChange }: Pick<FieldsProps, "trip" | "onChange">) {
  const t = useTranslations("search.when")
  const locale = useLocale() as Locale
  const today = useToday()
  const wide = useIsWide()
  const { search } = useShellData()
  const [mode, setMode] = useState<"exact" | "month">(trip.dateMode === "month" ? "month" : "exact")
  const months = useMemo(() => monthsAhead(locale, today), [locale, today])
  const level = (date: Date) => Number(search.availability[diffDays(search.from, dayOf(date))] ?? 0)
  const selected = trip.dateMode === "exact" && trip.from ? { from: dateOf(trip.from), to: trip.to ? dateOf(trip.to) : undefined } : undefined
  const chip = "min-h-10 rounded-full border border-input-strong/60 px-3 text-[0.8125rem] transition-colors duration-150 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:font-medium aria-pressed:text-primary-soft-foreground"
  return (
    <div className="flex flex-col gap-3" data-when-panel="">
      <div role="tablist" aria-label={t("modeLabel")} className="inline-grid w-fit grid-cols-2 gap-1 rounded-control bg-muted p-1">
        {(["exact", "month"] as const).map((item) => (
          <button key={item} type="button" role="tab" aria-selected={mode === item} onClick={() => setMode(item)} className="min-h-9 rounded-md px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-xs">
            {t(`modes.${item}`)}
          </button>
        ))}
      </div>
      {mode === "exact" ? (
        <>
          <LocaleCalendar
            mode="range"
            numberOfMonths={wide ? 2 : 1}
            selected={selected}
            defaultMonth={selected?.from ?? dateOf(today)}
            disabled={{ before: dateOf(today) }}
            startMonth={dateOf(today)}
            endMonth={dateOf(addDays(today, 364))}
            modifiers={{ someDepartures: (date: Date) => level(date) === 1 || level(date) === 2, manyDepartures: (date: Date) => level(date) === 3 }}
            modifiersClassNames={{ someDepartures: "day-dot", manyDepartures: "day-dot day-dot-many" }}
            onSelect={(range: { from?: Date; to?: Date } | undefined) => onChange({ ...trip, dateMode: range?.from ? "exact" : "any", from: range?.from ? dayOf(range.from) : null, to: range?.to ? dayOf(range.to) : range?.from ? dayOf(range.from) : null })}
            className="mx-auto bg-transparent p-0"
          />
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-primary-text" />
            {t("dotsNote")}
          </p>
          <div role="group" aria-label={t("flexLabel")} className="flex flex-wrap gap-1.5">
            {FLEX.map((days) => (
              <button key={days} type="button" aria-pressed={trip.flex === days} onClick={() => onChange({ ...trip, flex: days })} className={chip}>
                {days === 0 ? t("exactDates") : t("flex", { days: formatNumber(locale, days) })}
              </button>
            ))}
          </div>
          {trip.from && trip.to ? (
            <p className="text-xs text-muted-foreground" data-when-picked="">
              {formatDay(locale, trip.from)} – {formatDay(locale, trip.to)}
            </p>
          ) : null}
        </>
      ) : (
        <>
          <div role="group" aria-label={t("monthLabel")} className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {months.map((month) => {
              const pressed = trip.dateMode === "month" && trip.from === month.from
              return (
                <button key={month.from} type="button" aria-pressed={pressed} onClick={() => onChange({ ...trip, dateMode: pressed ? "any" : "month", from: pressed ? null : month.from, to: pressed ? null : month.to, flex: 0 })} className={cn(chip, "rounded-control px-2")}>
                  {month.label}
                </button>
              )
            })}
          </div>
          <div role="group" aria-label={t("lengthLabel")} className="flex flex-wrap gap-1.5">
            {LENGTHS.map((length) => (
              <button key={length} type="button" aria-pressed={trip.length === length} onClick={() => onChange({ ...trip, length: trip.length === length ? null : length })} className={chip}>
                {t(`length.${length}`)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/** Big enough for a thumb, and the number between the buttons is announced when it changes. */
function Stepper({ label, detail, value, min, max, onChange, compact }: { label: string; detail?: string; value: number; min: number; max: number; onChange: (next: number) => void; compact?: boolean }) {
  const t = useTranslations("search.who")
  const locale = useLocale() as Locale
  const button = "grid size-11 place-items-center rounded-full border border-input-strong/60 transition-colors duration-150 hover:bg-muted disabled:opacity-40 disabled:hover:bg-transparent"
  return (
    <div role="group" aria-label={label} data-stepper={label} className={cn("flex items-center justify-between gap-3", compact ? "min-h-11" : "min-h-14")}>
      <span className="flex min-w-0 flex-col">
        <span className="text-sm font-medium">{label}</span>
        {detail ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
      </span>
      <span className="flex shrink-0 items-center gap-2">
        <button type="button" aria-label={t("decrease", { label })} disabled={value <= min} onClick={() => onChange(value - 1)} className={button}>
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <output aria-live="polite" className="w-6 text-center text-sm font-semibold tabular-nums">
          {formatNumber(locale, value)}
        </output>
        <button type="button" aria-label={t("increase", { label })} disabled={value >= max} onClick={() => onChange(value + 1)} className={button}>
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </span>
    </div>
  )
}

function WhoPanel({ trip, onChange }: Pick<FieldsProps, "trip" | "onChange">) {
  const t = useTranslations("search.who")
  const locale = useLocale() as Locale
  return (
    <div className="flex flex-col divide-y" data-who-panel="">
      <Stepper label={t("adults")} detail={t("adultsDetail")} value={trip.adults} min={1} max={9} onChange={(adults) => onChange({ ...trip, adults })} />
      <div className="flex flex-col">
        <Stepper
          label={t("children")}
          detail={t("childrenDetail")}
          value={trip.children.length}
          min={0}
          max={6}
          onChange={(count) => onChange({ ...trip, children: count > trip.children.length ? [...trip.children, DEFAULT_CHILD_AGE] : trip.children.slice(0, count) })}
        />
        {trip.children.map((age, index) => (
          <div key={index} className="ps-3">
            <Stepper
              compact
              label={t("childAge", { number: formatNumber(locale, index + 1) })}
              value={age}
              min={2}
              max={11}
              onChange={(next) => {
                const children = [...trip.children]
                children[index] = next
                onChange({ ...trip, children })
              }}
            />
          </div>
        ))}
      </div>
      <Stepper label={t("infants")} detail={t("infantsDetail")} value={trip.infants} min={0} max={4} onChange={(infants) => onChange({ ...trip, infants })} />
      <Stepper label={t("rooms")} value={trip.rooms} min={1} max={5} onChange={(rooms) => onChange({ ...trip, rooms })} />
      <label className="flex min-h-14 items-center justify-between gap-3 text-sm font-medium">
        {t("pets")}
        <Switch checked={trip.pets} onCheckedChange={(pets) => onChange({ ...trip, pets })} />
      </label>
      <label className="flex min-h-14 items-center justify-between gap-3 text-sm font-medium">
        {t("access")}
        <Switch checked={trip.access} onCheckedChange={(access) => onChange({ ...trip, access })} />
      </label>
    </div>
  )
}

function StylePanel({ trip, onChange }: Pick<FieldsProps, "trip" | "onChange">) {
  const t = useTranslations("search.style")
  const { styles, search } = useShellData()
  const money = useMoney()
  const [low, high] = [search.min / 100, search.max / 100]
  const range: [number, number] = [trip.minPrice ?? low, trip.maxPrice ?? high]
  const peak = Math.max(...search.histogram, 1)
  const step = (high - low) / search.histogram.length
  const toggle = (style: TravelStyle) => onChange({ ...trip, styles: trip.styles.includes(style) ? trip.styles.filter((item) => item !== style) : [...trip.styles, style] })
  return (
    <div className="flex flex-col gap-4" data-style-panel="">
      <div>
        <h3 className="mb-1.5 text-sm font-medium">{t("styles")}</h3>
        <div role="group" aria-label={t("styles")} className="flex flex-wrap gap-1.5">
          {styles.map((style) => (
            <button key={style.slug} type="button" aria-pressed={trip.styles.includes(style.slug)} onClick={() => toggle(style.slug)} className="min-h-10 rounded-full border border-input-strong/60 px-3 text-[0.8125rem] transition-colors duration-150 hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:font-medium aria-pressed:text-primary-soft-foreground">
              {style.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium">
          {t("budget")}
          <span className="text-xs font-normal text-muted-foreground" data-budget-range="">
            {money(range[0] * 100)} – {money(range[1] * 100)}
          </span>
        </h3>
        <div aria-hidden="true" className="flex h-14 items-end gap-0.5" dir="ltr">
          {search.histogram.map((count, index) => {
            const inside = low + index * step + step > range[0] && low + index * step < range[1]
            return <span key={index} className={cn("min-w-0 flex-1 rounded-t-[0.1875rem] transition-colors duration-150", inside ? "bg-primary" : "bg-muted")} style={{ height: `${Math.max(6, (count / peak) * 100)}%` }} />
          })}
        </div>
        <Slider
          value={range}
          min={low}
          max={high}
          step={50}
          thumbLabels={[t("budgetMin"), t("budgetMax")]}
          onValueChange={(next) => {
            const [from, to] = next as number[]
            onChange({ ...trip, minPrice: from === low ? null : (from as number), maxPrice: to === high ? null : (to as number) })
          }}
          className="-mt-0.5"
        />
      </div>
    </div>
  )
}

/** Everything behind the console's fields. One chunk, on first intent; the calendars come with their own dynamic import. */
export function ConsoleFields({ field, anchor, trip, onChange, onClose }: FieldsProps) {
  const t = useTranslations("search")
  const title = t(`${field}.label`)
  return (
    <FieldPopup field={field} anchor={anchor} title={title} onClose={onClose}>
      {field === "where" ? <WherePanel trip={trip} onChange={onChange} onClose={onClose} /> : field === "when" ? <WhenPanel trip={trip} onChange={onChange} /> : field === "who" ? <WhoPanel trip={trip} onChange={onChange} /> : <StylePanel trip={trip} onChange={onChange} />}
    </FieldPopup>
  )
}
