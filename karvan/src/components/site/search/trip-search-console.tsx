"use client"

import { CalendarDays, ChevronDown, MapPin, Search, SlidersHorizontal, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react"

import { shellSignal } from "@/components/site/lazy"
import { buttonVariants } from "@/components/ui/button"
import { formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import { EMPTY_TRIP, tripHref, type TripSearch, type TripTab } from "@/lib/site/trip-search"
import { cn } from "@/lib/utils"
import { useSearchesStore } from "@/stores/shell"
import { useShellUi } from "@/stores/shell-ui"

export type FieldName = "where" | "when" | "who" | "style"
export type FieldsProps = {
  field: FieldName
  anchor: HTMLElement
  trip: TripSearch
  onChange: (next: TripSearch) => void
  onClose: () => void
}

const TABS: TripTab[] = ["tours", "experiences", "custom"]

/** The panels behind the fields: combobox, date range, steppers, slider. They and their calendars load when a field is reached for. */
let fieldsPromise: Promise<ComponentType<FieldsProps>> | null = null
const loadFields = () => {
  fieldsPromise ??= import("./console-fields").then((module) => module.ConsoleFields as ComponentType<FieldsProps>)
  fieldsPromise.catch(() => {
    fieldsPromise = null
  })
  return fieldsPromise
}

function Field({ icon, label, value, placeholder, active, onOpen, onIntent, name }: { icon: ReactNode; label: string; value: string | null; placeholder: string; active: boolean; onOpen: (element: HTMLElement) => void; onIntent: () => void; name: FieldName }) {
  return (
    <button
      type="button"
      data-search-field={name}
      aria-haspopup="dialog"
      aria-expanded={active}
      onPointerEnter={onIntent}
      onFocus={onIntent}
      onClick={(event) => onOpen(event.currentTarget)}
      className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-control px-3 py-2 text-start transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] aria-expanded:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]"
    >
      <span className="shrink-0 text-primary-text [&_svg]:size-5">{icon}</span>
      <span className="flex min-w-0 flex-col">
        <span className="text-xs font-semibold">{label}</span>
        <span className={cn("truncate text-sm", value && "font-medium")}>{value ?? placeholder}</span>
      </span>
    </button>
  )
}

/**
 * The Trip Search Console (§7.2). One component: P4a's hero and the /tours page embed `<TripSearchConsole />`, the header's sheet embeds it
 * too. The bar is small and renders from the first paint; every panel behind a field arrives on intent. Its state stays here until the
 * search, then goes to the URL (`lib/site/trip-search.ts`).
 */
export function TripSearchClient({ embedded = false, initial, onSearched }: { embedded?: boolean; initial?: TripSearch; onSearched?: () => void }) {
  const t = useTranslations("search")
  const locale = useLocale() as Locale
  const router = useRouter()
  const remember = useSearchesStore((state) => state.remember)
  const setConsoleAway = useShellUi((state) => state.setConsoleAway)
  const [trip, setTrip] = useState<TripSearch>(initial ?? EMPTY_TRIP)
  const [open, setOpen] = useState<{ field: FieldName; anchor: HTMLElement } | null>(null)
  const [Fields, setFields] = useState<ComponentType<FieldsProps> | null>(null)
  const root = useRef<HTMLDivElement>(null)

  const intent = useCallback(() => {
    void loadFields().catch(() => undefined)
  }, [])

  const openField = useCallback((field: FieldName, anchor: HTMLElement) => {
    setOpen((current) => (current?.field === field ? null : { field, anchor }))
    shellSignal.start()
    void loadFields()
      .then((component) => setFields(() => component))
      .catch(() => shellSignal.failed())
      .finally(() => shellSignal.done())
  }, [])

  // When this console scrolls away, the header folds it into its pill (§7.2). The sheet's own copy doesn't take part.
  useEffect(() => {
    const element = root.current
    if (!element || embedded) return
    const observer = new IntersectionObserver((entries) => {
      const entry = entries.at(-1)
      if (entry) setConsoleAway(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    })
    observer.observe(element)
    return () => {
      observer.disconnect()
      setConsoleAway(false)
    }
  }, [embedded, setConsoleAway])

  const search = () => {
    if (trip.where.kind === "destination" || trip.where.kind === "surprise") remember({ where: trip.where.slug, label: trip.where.label })
    setOpen(null)
    onSearched?.()
    router.push(tripHref(trip))
  }

  const whereValue = trip.where.kind === "anywhere" ? null : trip.where.label
  const whenValue =
    trip.dateMode === "month" && trip.from && trip.to
      ? formatDayRange(locale, trip.from, trip.to, "short")
      : trip.from && trip.to
        ? trip.flex
          ? t("when.flexRange", { range: formatDayRange(locale, trip.from, trip.to, "short"), days: formatNumber(locale, trip.flex) })
          : formatDayRange(locale, trip.from, trip.to, "short")
        : trip.length
          ? t(`when.length.${trip.length}`)
          : null
  const people = trip.adults + trip.children.length + trip.infants
  const whoValue = t("who.summary", { people, count: formatNumber(locale, people), rooms: trip.rooms, roomCount: formatNumber(locale, trip.rooms) })
  const styleCount = trip.styles.length + (trip.minPrice !== null || trip.maxPrice !== null ? 1 : 0)

  return (
    <div ref={root} data-trip-console="" className={cn("rounded-card p-2", !embedded && "glass")}>
      <div role="tablist" aria-label={t("tabsLabel")} className="mb-1.5 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none]">
        {TABS.map((tab) => (
          <button key={tab} type="button" role="tab" aria-selected={trip.tab === tab} onClick={() => setTrip({ ...trip, tab })} className="h-9 shrink-0 rounded-full px-3.5 text-[0.8125rem] font-medium whitespace-nowrap transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] aria-selected:bg-foreground aria-selected:text-background">
            {t(`tabs.${tab}`)}
          </button>
        ))}
      </div>
      <div className="flex flex-col gap-1 md:grid md:grid-cols-2 lg:flex lg:flex-row lg:items-stretch lg:gap-0">
        <Field name="where" icon={<MapPin aria-hidden="true" />} label={t("where.label")} value={whereValue} placeholder={t("where.placeholder")} active={open?.field === "where"} onIntent={intent} onOpen={(element) => openField("where", element)} />
        <span aria-hidden="true" className="my-2 w-px bg-border max-lg:hidden" />
        <Field name="when" icon={<CalendarDays aria-hidden="true" />} label={t("when.label")} value={whenValue} placeholder={t("when.placeholder")} active={open?.field === "when"} onIntent={intent} onOpen={(element) => openField("when", element)} />
        <span aria-hidden="true" className="my-2 w-px bg-border max-lg:hidden" />
        <Field name="who" icon={<Users aria-hidden="true" />} label={t("who.label")} value={whoValue} placeholder={t("who.placeholder")} active={open?.field === "who"} onIntent={intent} onOpen={(element) => openField("who", element)} />
        <span aria-hidden="true" className="my-2 w-px bg-border max-lg:hidden" />
        <button
          type="button"
          data-search-field="style"
          aria-haspopup="dialog"
          aria-expanded={open?.field === "style"}
          onPointerEnter={intent}
          onFocus={intent}
          onClick={(event) => openField("style", event.currentTarget)}
          className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-control px-3 text-sm font-medium transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] aria-expanded:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]"
        >
          <SlidersHorizontal aria-hidden="true" className="size-4 text-primary-text" />
          {t("style.label")}
          {styleCount ? <span className="grid size-5 place-items-center rounded-full bg-primary text-[0.6875rem] font-semibold text-primary-foreground">{formatNumber(locale, styleCount)}</span> : null}
          <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
        </button>
        <button type="button" data-search-submit="" onClick={search} className={cn(buttonVariants({ size: "lg" }), "md:max-lg:col-span-2 lg:ms-2 lg:h-auto lg:min-h-14")}>
          <Search aria-hidden="true" />
          {t("submit")}
        </button>
      </div>
      {open && Fields ? <Fields field={open.field} anchor={open.anchor} trip={trip} onChange={setTrip} onClose={() => setOpen(null)} /> : null}
    </div>
  )
}
