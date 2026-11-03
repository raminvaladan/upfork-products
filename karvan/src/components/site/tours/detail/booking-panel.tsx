"use client"

import { ChevronDown, Lock, MessageCircle, Minus, Plus, ShieldCheck, Sparkles, Tag, X, Zap } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useId, useState, type FormEvent, type ReactNode } from "react"

import { useCurrency, useMoney } from "@/components/site/use-money"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { siteConfig } from "@/config/site"
import { CURRENCIES, currencySymbol, formatMoney, shareForDisplay } from "@/lib/currency"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import { Link } from "@/lib/i18n/navigation"
import type { Locale } from "@/lib/i18n/locales"
import { CHILD_AGE_LIMIT, INFANT_AGE_LIMIT, freeCancellationUntil, roomRange } from "@/lib/pricing"
import { bookingHref, type DepartureRow } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"
import { useCurrencyStore } from "@/stores/shell"

import { useBookingData, useBookingDraft, useBookingQuote, type WidgetCoupon } from "./booking-store"

const FEW_SEATS = 6

/** One folding part of the widget, its answer showing while it's shut. Folded so the widget fits a screen, and a browser's own control, so it needs no script. */
function Fold({
  title,
  value,
  children,
  defaultOpen,
  slot,
}: {
  title: string
  value?: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  slot: string
}) {
  return (
    <details open={defaultOpen} className="booking-fold" data-booking-fold={slot}>
      <summary className="booking-fold-title">
        <span className="shrink-0 font-medium">{title}</span>
        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
          <span className="truncate text-[0.8125rem]">{value}</span>
          <ChevronDown aria-hidden="true" className="booking-fold-chevron size-4 shrink-0" />
        </span>
      </summary>
      <div className="pb-3">{children}</div>
    </details>
  )
}

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  onChange,
  name,
  limit,
}: {
  label: string
  hint?: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  name: string
  limit?: string
}) {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const atMax = value >= max
  return (
    <div className="flex min-h-11 items-center justify-between gap-3" data-stepper={name}>
      <span className="min-w-0">
        <span className="block text-sm">{label}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
        {atMax && limit ? <span className="block text-xs text-muted-foreground">{limit}</span> : null}
      </span>
      <span className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={t("less", { label })}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className="stepper-button"
        >
          <Minus aria-hidden="true" className="size-4" />
        </button>
        <output
          className="w-7 text-center text-sm font-medium tabular-nums"
          aria-live="polite"
          data-stepper-value={value}
        >
          {formatNumber(locale, value)}
        </output>
        <button
          type="button"
          aria-label={t("more", { label })}
          disabled={atMax}
          onClick={() => onChange(value + 1)}
          className="stepper-button"
        >
          <Plus aria-hidden="true" className="size-4" />
        </button>
      </span>
    </div>
  )
}

const STATUS_TONE: Partial<Record<DepartureRow["status"], string>> = {
  guaranteed: "text-success-text",
  few_seats: "text-warning-text",
  sold_out: "text-muted-foreground",
  waitlist: "text-muted-foreground",
}

function DepartureFold() {
  const t = useTranslations("tour.booking")
  const s = useTranslations("tour.status")
  const locale = useLocale() as Locale
  const money = useMoney()
  const { departures } = useBookingData()
  const departureId = useBookingDraft((state) => state.departureId)
  const set = useBookingDraft((state) => state.set)
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const chosen = departures.find((item) => item.id === departureId)
  const listed = all ? departures : departures.slice(0, 6)
  return (
    <div className="booking-part" data-booking-departure="">
      <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="booking-choose">
        <span className="min-w-0 text-start">
          <span className="block text-xs text-muted-foreground">{t("departure")}</span>
          <span className="block truncate text-sm font-medium" data-chosen-date={chosen?.start}>
            {chosen ? formatDayRange(locale, chosen.start, chosen.end) : t("noDeparture")}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
        />
      </button>
      {chosen && !open ? (
        <p
          className={cn(
            "mt-1.5 text-xs font-medium",
            chosen.seats <= FEW_SEATS ? "text-warning-text" : "text-muted-foreground",
          )}
          data-seats-note=""
        >
          {chosen.seats <= FEW_SEATS ? t("fewSeats", { count: chosen.seats }) : s(chosen.status)}
        </p>
      ) : null}
      {open ? (
        <div role="radiogroup" aria-label={t("departure")} className="mt-2 flex flex-col gap-1">
          {listed.map((departure) => {
            const full = departure.seats === 0
            const on = departure.id === departureId
            return (
              <label
                key={departure.id}
                data-departure-option={departure.id}
                data-disabled={full ? "" : undefined}
                className={cn("booking-option", on && "booking-option-on", full && "booking-option-full")}
              >
                <input
                  type="radio"
                  name="booking-departure"
                  className="sr-only"
                  checked={on}
                  disabled={full}
                  onChange={() => {
                    set({ departureId: departure.id })
                    setOpen(false)
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[0.8125rem]", full && "line-through")}>
                    {formatDayRange(locale, departure.start, departure.end, "dayMonth")}
                  </span>
                  <span className={cn("block text-xs", STATUS_TONE[departure.status] ?? "text-muted-foreground")}>
                    {full
                      ? s(`${departure.status === "waitlist" ? "waitlist" : "sold_out"}Why`, {
                          capacity: departure.capacity,
                        })
                      : departure.seats <= FEW_SEATS
                        ? t("fewSeats", { count: departure.seats })
                        : s(departure.status)}
                  </span>
                </span>
                <span className="shrink-0 text-end text-[0.8125rem] font-medium">
                  {departure.sale ? (
                    <s className="me-1 text-xs font-normal text-muted-foreground">
                      {money(departure.price, { compact: true })}
                    </s>
                  ) : null}
                  {money(departure.sale ?? departure.price, { compact: true })}
                </span>
              </label>
            )
          })}
          {departures.length > listed.length ? (
            <button
              type="button"
              onClick={() => setAll(true)}
              className="min-h-10 rounded-control text-[0.8125rem] font-medium text-primary-text hover:bg-muted"
            >
              {t("allDates", { count: departures.length })}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function PartyFold() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const money = useMoney()
  const { facts } = useBookingData()
  const { departure, singleRooms } = useBookingQuote()
  const adults = useBookingDraft((state) => state.adults)
  const children = useBookingDraft((state) => state.children)
  const infants = useBookingDraft((state) => state.infants)
  const rooms = useBookingDraft((state) => state.rooms)
  const set = useBookingDraft((state) => state.set)
  const seats = departure?.seats ?? 0
  const taken = adults + children + infants
  const room = seats - taken
  const limit = t("seatLimit", { count: seats })
  const range = roomRange(adults)
  const childrenAllowed = facts.ageMin <= CHILD_AGE_LIMIT
  const infantsAllowed = facts.ageMin <= INFANT_AGE_LIMIT
  const party = [
    t("adultsCount", { count: adults }),
    children ? t("childrenCount", { count: children }) : null,
    infants ? t("infantsCount", { count: infants }) : null,
  ]
    .filter(Boolean)
    .join(locale === "fa" ? "، " : ", ")
  return (
    <Fold title={t("travelers")} value={party} slot="party" defaultOpen>
      <Stepper
        name="adults"
        label={t("adults")}
        value={adults}
        min={1}
        max={adults + Math.max(0, room)}
        limit={limit}
        onChange={(value) => {
          const next = roomRange(value)
          set({
            adults: value,
            infants: Math.min(infants, value),
            rooms: facts.nights > 0 ? Math.max(next.min, Math.min(next.max, rooms)) : 0,
          })
        }}
      />
      {childrenAllowed ? (
        <Stepper
          name="children"
          label={t("children")}
          hint={t("childrenHint", {
            from: formatNumber(locale, Math.max(facts.ageMin, INFANT_AGE_LIMIT + 1)),
            to: formatNumber(locale, CHILD_AGE_LIMIT),
          })}
          value={children}
          min={0}
          max={children + Math.max(0, room)}
          limit={limit}
          onChange={(value) => set({ children: value })}
        />
      ) : null}
      {infantsAllowed ? (
        <Stepper
          name="infants"
          label={t("infants")}
          hint={t("infantsHint", { to: formatNumber(locale, INFANT_AGE_LIMIT + 1) })}
          value={infants}
          min={0}
          max={Math.min(adults, infants + Math.max(0, room))}
          limit={t("infantLimit")}
          onChange={(value) => set({ infants: value })}
        />
      ) : null}
      {!childrenAllowed || !infantsAllowed ? (
        <p className="pb-1 text-xs text-muted-foreground">
          {t("ageRule", { age: formatNumber(locale, facts.ageMin) })}
        </p>
      ) : null}
      {facts.nights > 0 ? (
        <Stepper
          name="rooms"
          label={t("rooms")}
          hint={
            singleRooms > 0
              ? t("singleRooms", { count: singleRooms, price: money(facts.singleSupplement) })
              : t("twinShare")
          }
          value={rooms}
          min={range.min}
          max={range.max}
          onChange={(value) => set({ rooms: value })}
        />
      ) : null}
    </Fold>
  )
}

function ExtrasFold() {
  const t = useTranslations("tour.booking")
  const money = useMoney()
  const { extras } = useBookingData()
  const extraIds = useBookingDraft((state) => state.extraIds)
  const toggle = useBookingDraft((state) => state.toggleExtra)
  if (extras.length === 0) return null
  return (
    <Fold
      title={t("addOns")}
      value={extraIds.length ? t("addOnsChosen", { count: extraIds.length }) : t("addOnsNone")}
      slot="extras"
    >
      <ul className="flex flex-col gap-0.5">
        {extras.map((extra) => (
          <li key={extra.id}>
            <label className="filter-option items-start py-2" data-extra-option={extra.id}>
              <input
                type="checkbox"
                className="filter-check mt-0.5"
                checked={extraIds.includes(extra.id)}
                onChange={() => toggle(extra.id)}
              />
              <span className="min-w-0 flex-1 text-[0.8125rem] leading-snug">{extra.name}</span>
              <span className="shrink-0 text-end text-[0.8125rem] font-medium">
                {money(extra.price, { compact: true })}
                <span className="block text-[0.6875rem] font-normal text-muted-foreground">
                  {t(extra.unit === "per_person" ? "perPerson" : "perBooking")}
                </span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </Fold>
  )
}

function CouponFold() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const money = useMoney()
  const { today } = useBookingData()
  const { couponIssue, price } = useBookingQuote()
  const coupon = useBookingDraft((state) => state.coupon)
  const set = useBookingDraft((state) => state.set)
  const [code, setCode] = useState("")
  const [state, setState] = useState<
    "idle" | "checking" | "unknown" | "expired" | "scheduled" | "exhausted" | "failed"
  >("idle")
  const inputId = useId()
  const apply = async (event: FormEvent) => {
    event.preventDefault()
    if (!code.trim()) return
    setState("checking")
    try {
      const { marketingApi } = await import("@/lib/api/operations")
      const view = await marketingApi.lookupCoupon(code)
      if (!view) setState("unknown")
      else if (view.endsAt < today) setState("expired")
      else if (view.startsAt > today) setState("scheduled")
      else if (view.status === "exhausted") setState("exhausted")
      else {
        set({
          coupon: {
            code: view.code,
            kind: view.kind,
            value: view.value,
            minSpendCents: view.minSpendCents,
            startsAt: view.startsAt,
            endsAt: view.endsAt,
            status: view.status,
            firstBookingOnly: view.firstBookingOnly,
          } satisfies WidgetCoupon,
        })
        setCode("")
        setState("idle")
      }
    } catch {
      setState("failed")
    }
  }
  const message = state === "idle" || state === "checking" ? null : t(`coupon.${state}`)
  return (
    <Fold title={t("coupon.title")} value={coupon ? coupon.code : t("coupon.none")} slot="coupon">
      {coupon ? (
        <div data-coupon-applied={coupon.code}>
          <p className="flex min-h-11 items-center justify-between gap-2 rounded-control bg-primary-soft ps-3 pe-1 text-sm font-medium">
            <span className="flex min-w-0 items-center gap-2">
              <Tag aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
              <span className="truncate">{coupon.code}</span>
              <span className="shrink-0 text-[0.8125rem] font-normal text-muted-foreground">
                {coupon.kind === "percent"
                  ? t("coupon.percent", { value: formatNumber(locale, coupon.value) })
                  : money(coupon.value)}
              </span>
            </span>
            <button
              type="button"
              aria-label={t("coupon.remove", { code: coupon.code })}
              onClick={() => set({ coupon: null })}
              className="grid size-9 shrink-0 place-items-center rounded-control transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)]"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </p>
          {couponIssue === "min_spend" ? (
            <p role="status" className="mt-1.5 text-xs text-warning-text" data-coupon-issue="min_spend">
              {t("coupon.minSpend", {
                amount: money(coupon.minSpendCents),
                short: money(Math.max(0, coupon.minSpendCents - (price?.subtotalCents ?? 0))),
              })}
            </p>
          ) : coupon.firstBookingOnly ? (
            <p className="mt-1.5 text-xs text-muted-foreground">{t("coupon.firstOnly")}</p>
          ) : null}
        </div>
      ) : (
        <form onSubmit={(event) => void apply(event)} className="flex items-start gap-2" noValidate>
          <div className="min-w-0 flex-1">
            <label htmlFor={inputId} className="sr-only">
              {t("coupon.label")}
            </label>
            <input
              id={inputId}
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setState("idle")
              }}
              placeholder="WELCOME10"
              dir="ltr"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(message)}
              className="filter-input px-3 uppercase placeholder:normal-case"
              data-coupon-input=""
            />
          </div>
          <button
            type="submit"
            disabled={state === "checking" || !code.trim()}
            className="h-11 shrink-0 rounded-control border border-input-strong/60 bg-card px-3.5 text-sm font-medium transition-colors duration-150 hover:bg-muted disabled:opacity-50"
            data-coupon-apply=""
          >
            {state === "checking" ? t("coupon.checking") : t("coupon.apply")}
          </button>
        </form>
      )}
      <p
        role="status"
        className={cn("text-xs text-destructive-text", message ? "mt-1.5" : "sr-only")}
        data-coupon-message={state}
      >
        {message}
      </p>
    </Fold>
  )
}

/** "Prices in USD": a currency switch that doesn't cost a menu's code on a page with a budget. Written to the same store as the header's, so every price on the page moves together. */
function CurrencySwitch() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  // The toman has no code anyone reads: its word, in either language.
  const code = (item: typeof currency) => (item === "IRT" ? currencySymbol(locale, item) : item)
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-end gap-1.5" data-currency-switch="">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-9 items-center gap-1 rounded-control px-1.5 text-xs whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:text-foreground"
      >
        {t("pricesIn", { currency: code(currency) })}
        <ChevronDown
          aria-hidden="true"
          className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      {open ? (
        <div role="radiogroup" aria-label={t("currencyLabel")} className="flex flex-wrap justify-end gap-1">
          {CURRENCIES.map((item) => (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={currency === item}
              onClick={() => {
                setCurrency(item)
                setOpen(false)
              }}
              className="min-h-9 min-w-11 rounded-control border border-input-strong/60 px-2 text-xs transition-colors duration-150 hover:bg-muted aria-checked:border-primary aria-checked:bg-primary-soft aria-checked:font-medium"
              data-currency={item}
            >
              {code(item)}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function Breakdown() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { price } = useBookingQuote()
  if (!price) return null
  const shown = shareForDisplay(
    price.lines.map((line) => line.amountCents),
    currency,
  )
  const format = (cents: number) => formatMoney(locale, cents, { currency })
  return (
    <div className="booking-part" data-booking-breakdown="">
      <ul className="flex flex-col gap-1 text-[0.8125rem]">
        {price.lines.map((line, index) => (
          <li
            key={`${line.kind}-${line.extraId ?? index}`}
            className="flex items-baseline justify-between gap-3"
            data-line={line.kind}
            data-cents={line.amountCents}
          >
            <span className="min-w-0 text-muted-foreground">
              {line.label[locale]}
              {line.quantity > 1 ? ` × ${formatNumber(locale, line.quantity)}` : ""}
            </span>
            <span className={cn("shrink-0", line.kind === "discount" && "text-success-text")}>
              {line.kind === "discount"
                ? `−${format(Math.abs(shown[index] as number))}`
                : format(shown[index] as number)}
            </span>
          </li>
        ))}
      </ul>
      {price.dealSavingCents > 0 ? (
        <p className="mt-1.5 text-xs text-success-text" data-deal-saving={price.dealSavingCents}>
          {t("dealSaving", { amount: formatMoney(locale, price.dealSavingCents, { currency }) })}
        </p>
      ) : null}
    </div>
  )
}

const PARTY_MESSAGE = {
  no_adult: "needAdult",
  too_many_infants: "tooManyInfants",
  not_enough_seats: "notEnoughSeats",
  children_not_allowed: "noChildren",
  infants_not_allowed: "noInfants",
} as const

function Actions() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const { facts, departures } = useBookingData()
  const { departure, price, party } = useBookingQuote()
  const adults = useBookingDraft((state) => state.adults)
  const children = useBookingDraft((state) => state.children)
  const infants = useBookingDraft((state) => state.infants)
  const rooms = useBookingDraft((state) => state.rooms)
  const extraIds = useBookingDraft((state) => state.extraIds)
  const coupon = useBookingDraft((state) => state.coupon)
  const soldOut = departures.every((item) => item.seats === 0)
  const whatsapp = `https://wa.me/${siteConfig.company.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(t("whatsappText", { title: facts.title }))}`
  const href = departure
    ? bookingHref({
        slug: facts.slug,
        departureId: departure.id,
        adults,
        children,
        infants,
        rooms,
        extraIds,
        coupon: coupon?.code ?? null,
      })
    : null
  const blocked = !href || party !== null
  const primary =
    "flex h-12 w-full items-center justify-center gap-2 rounded-control text-sm font-semibold transition-colors duration-150"
  return (
    <div className="flex flex-col gap-2" data-booking-actions="">
      {party ? (
        <p role="alert" className="text-[0.8125rem] text-destructive-text" data-party-problem={party}>
          {t(PARTY_MESSAGE[party], { seats: departure?.seats ?? 0, age: facts.ageMin })}
        </p>
      ) : null}
      {soldOut ? (
        <p role="status" className="text-[0.8125rem] font-medium" data-all-full="">
          {t("allFull")}
        </p>
      ) : blocked ? (
        <button
          type="button"
          disabled
          aria-disabled="true"
          className={cn(primary, "bg-muted text-muted-foreground")}
          data-reserve=""
        >
          {t("reserve")}
        </button>
      ) : (
        <Link
          href={href as never}
          prefetch={false}
          className={cn(
            primary,
            "bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]",
          )}
          data-reserve={href}
        >
          {price?.balanceDueDate ? t("reserve") : t("reserveFull")}
        </Link>
      )}
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <button
          type="button"
          onPointerEnter={() => preloadPanel("concierge", locale)}
          onFocus={() => preloadPanel("concierge", locale)}
          onClick={() => void openPanel("concierge", locale)}
          className="flex min-h-11 items-center justify-center gap-2 rounded-control border border-input-strong/60 text-sm font-medium transition-colors duration-150 hover:bg-muted"
          data-ask-designer=""
        >
          <Sparkles aria-hidden="true" className="size-4 text-primary-text" />
          {t("askDesigner")}
        </button>
        <a
          href={whatsapp}
          target="_blank"
          rel="noreferrer"
          aria-label={t("whatsapp")}
          className="grid size-11 place-items-center rounded-control border border-input-strong/60 transition-colors duration-150 hover:bg-muted"
          data-whatsapp=""
        >
          <MessageCircle aria-hidden="true" className="size-4" />
        </a>
      </div>
    </div>
  )
}

/** What it comes to, always in view: the foot of the panel, above the button that pays it. */
function Totals() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { price } = useBookingQuote()
  if (!price) return null
  const total = shareForDisplay(price.lines.map((line) => line.amountCents), currency).reduce((sum, value) => sum + value, 0)
  const [today = 0, later = 0] = shareForDisplay([price.dueTodayCents, price.balanceCents], currency)
  const format = (cents: number) => formatMoney(locale, cents, { currency })
  return (
    <div className="pb-2.5" data-booking-totals="">
      <p className="flex items-baseline justify-between gap-3" data-total-row="">
        <span className="text-sm font-medium">{t("total")}</span>
        <output className="text-lg font-semibold" aria-live="polite" data-booking-total={price.totalCents}>
          {format(total)}
        </output>
      </p>
      <dl className="mt-0.5 grid grid-cols-[1fr_auto] gap-x-3 text-[0.8125rem]" data-schedule={price.schedule.map((item) => item.kind).join()}>
        <dt>{price.balanceDueDate ? t("dueToday") : t("dueInFull")}</dt>
        <dd className="text-end font-medium" data-due-today={price.dueTodayCents}>
          {format(today)}
        </dd>
        {price.balanceDueDate ? (
          <>
            <dt className="text-muted-foreground">{t("balanceBy", { date: formatDay(locale, price.balanceDueDate, "dayMonth") })}</dt>
            <dd className="text-end text-muted-foreground" data-balance={price.balanceCents}>
              {format(later)}
            </dd>
          </>
        ) : null}
      </dl>
    </div>
  )
}

function Trust() {
  const t = useTranslations("tour.booking")
  const locale = useLocale() as Locale
  const { facts, today } = useBookingData()
  const { departure } = useBookingQuote()
  const until = departure ? freeCancellationUntil(facts.freeCancellation, departure.start, today) : null
  return (
      <ul className="booking-part flex flex-col gap-1 text-xs text-muted-foreground" data-trust="">
        <li className="flex items-center gap-1.5">
          <Lock aria-hidden="true" className="size-3.5 shrink-0" />
          {t("trustSecure")}
        </li>
        {until ? (
          <li className="flex items-center gap-1.5 text-success-text" data-free-until={until}>
            <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
            {t("trustFree", { date: formatDay(locale, until, "dayMonth") })}
          </li>
        ) : null}
        {facts.instant ? (
          <li className="flex items-center gap-1.5">
            <Zap aria-hidden="true" className="size-3.5 shrink-0" />
            {t("trustInstant")}
          </li>
        ) : null}
      </ul>
  )
}

function Head() {
  const t = useTranslations("tour.booking")
  const money = useMoney()
  const { departure, price } = useBookingQuote()
  const { facts } = useBookingData()
  return (
    <div className="flex items-start justify-between gap-2" data-booking-head="">
      <p className="min-w-0">
        <span className="block text-xs text-muted-foreground">{t("perAdult")}</span>
        <span className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-2xl font-semibold" data-unit-price={price?.unitPriceCents}>
            {price ? money(price.unitPriceCents) : "—"}
          </span>
          {departure?.sale ? <s className="text-sm text-muted-foreground">{money(departure.price)}</s> : null}
        </span>
      </p>
      <CurrencySwitch />
      <span className="sr-only">{facts.title}</span>
    </div>
  )
}

/** Booking, as the widget and the sheet both show it: the form scrolls in the middle, the price and the buttons stay at the bottom, so a tall list of add-ons can't push "Reserve" out of reach. */
export function BookingPanel({ variant = "column" }: { variant?: "column" | "sheet" }) {
  return (
    <div className={cn("booking-panel", variant === "sheet" && "booking-panel-sheet")} data-booking-panel={variant}>
      <div className="booking-scroll" data-lenis-prevent="">
        <Head />
        <DepartureFold />
        <PartyFold />
        <ExtrasFold />
        <CouponFold />
        <Breakdown />
        <Trust />
      </div>
      <div className="booking-foot">
        <Totals />
        <Actions />
      </div>
    </div>
  )
}
