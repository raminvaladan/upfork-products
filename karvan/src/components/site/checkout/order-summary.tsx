"use client"

import { ChevronUp, Clock, ShieldCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { KarvanImage } from "@/components/media/karvan-image"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { useCurrency } from "@/components/site/use-money"
import { useSecondNow } from "@/lib/clock-react"
import { CURRENCIES, exactMoney, exactPartsText, exactShares } from "@/lib/currency"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { refundTiers } from "@/lib/pricing"
import { cn } from "@/lib/utils"
import { useCurrencyStore } from "@/stores/shell"

import { useCheckout } from "./checkout-context"

/** Two Persian digits around a fixed centre line, so a tick moves nothing but the digit (LESSONS P4c.4). Latin digits are one run. */
function Pair({ value, locale }: { value: number; locale: Locale }) {
  const text = formatNumber(locale, value, { minimumIntegerDigits: 2, useGrouping: false })
  const digits = Array.from(text)
  if (locale !== "fa" || digits.length !== 2) return <span className="hold-pair-plain">{text}</span>
  return (
    <span className="countdown-pair">
      <span>{digits[0]}</span>
      <span>{digits[1]}</span>
    </span>
  )
}

/**
 * The hold's clock. It reads one moment from storage, so a reload, a second tab and the phone's bar all agree, and on the server and during hydration it shows dashes. A warm tone for the last two minutes. It never ticks a live region: a screen reader hears it at five minutes and at one, and at the end.
 */
export function HoldClock({ compact }: { compact?: boolean }) {
  const t = useTranslations("checkout.hold")
  const locale = useLocale() as Locale
  const { holdEnd, holdExpired } = useCheckout()
  const now = useSecondNow()
  const left = holdEnd === null || now === null ? null : Math.max(0, Math.ceil((holdEnd - now) / 1000))
  const minutes = left === null ? null : Math.floor(left / 60)
  const seconds = left === null ? null : left % 60
  const low = left !== null && left <= 120 && left > 0
  const speak = left === 300 ? t("spoken", { minutes: formatNumber(locale, 5) }) : left === 60 ? t("spoken", { minutes: formatNumber(locale, 1) }) : ""
  return (
    <div className={cn("hold-clock", compact && "hold-clock-compact")} data-hold="" data-low={low ? "" : undefined} data-over={holdExpired ? "" : undefined} data-left={left ?? ""}>
      <Clock aria-hidden="true" className="size-4 shrink-0" />
      {holdExpired ? (
        <span className="text-sm font-medium">{t("over")}</span>
      ) : (
        <span className="text-sm">
          {compact ? null : <span>{t("heldFor")} </span>}
          <span dir="ltr" className="hold-digits" role="timer" aria-label={t("timerLabel")} data-hold-digits="">
            {minutes === null || seconds === null ? (
              "––:––"
            ) : (
              <>
                <Pair value={minutes} locale={locale} />
                <span className="hold-colon">:</span>
                <Pair value={seconds} locale={locale} />
              </>
            )}
          </span>
        </span>
      )}
      <span className="sr-only" role="status">
        {speak}
      </span>
    </div>
  )
}

function Breakdown() {
  const t = useTranslations("checkout.summary")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { price, draft, giftCents, payNowCents } = useCheckout()
  const shown = exactShares(locale, price.lines.map((line) => line.amountCents), currency)
  const parts = exactPartsText(locale, price.schedule.map((item) => item.amountCents), currency)
  const [giftShown = "", restShown = ""] = exactPartsText(locale, [giftCents, payNowCents], currency)
  return (
    <div data-summary-money="">
      <ul className="flex flex-col gap-1.5 text-[0.8125rem]" data-breakdown="">
        {price.lines.map((line, index) => (
          <li key={`${line.kind}-${line.extraId ?? index}`} className="flex items-baseline justify-between gap-3" data-line={line.kind} data-cents={line.amountCents}>
            <span className="min-w-0 text-muted-foreground">
              {line.label[locale]}
              {line.quantity > 1 ? ` × ${formatNumber(locale, line.quantity)}` : ""}
            </span>
            <span className={cn("shrink-0", line.kind === "discount" && "text-success-text")} data-line-shown="">
              {line.kind === "discount" ? `−${(shown[index] as string).replace(/^[-−‎‏]+/, "").replace("-", "")}` : shown[index]}
            </span>
          </li>
        ))}
      </ul>
      {price.dealSavingCents > 0 ? <p className="mt-1.5 text-xs text-success-text">{t("dealSaving", { amount: exactMoney(locale, price.dealSavingCents, currency) })}</p> : null}
      <p className="checkout-total" data-total-row="">
        <span className="text-sm font-medium">{t("total")}</span>
        <output className="text-lg font-semibold" aria-live="polite" data-summary-total={price.totalCents}>
          {exactMoney(locale, price.totalCents, currency)}
        </output>
      </p>
      <dl className="mt-1.5 flex flex-col gap-1 text-[0.8125rem]" data-summary-schedule={price.schedule.map((item) => item.kind).join()}>
        {price.schedule.map((item, index) => (
          <div key={`${item.kind}-${index}`} className={cn("flex items-baseline justify-between gap-3", index > 0 && "text-muted-foreground")} data-schedule-part={item.kind} data-cents={item.amountCents} data-due={item.dueDate}>
            <dt className="min-w-0">{index === 0 ? t(price.schedule.length === 1 ? "dueInFull" : "dueToday") : t("dueOn", { date: formatDay(locale, item.dueDate, "dayMonth") })}</dt>
            <dd className={cn("shrink-0", index === 0 && "font-medium")} data-part-shown="">
              {parts[index]}
            </dd>
          </div>
        ))}
        {giftCents > 0 ? (
          <>
            <div className="flex items-baseline justify-between gap-3 text-success-text" data-gift-line={giftCents}>
              <dt className="min-w-0">{t("giftCard")}</dt>
              <dd className="shrink-0">{`−${giftShown}`}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 font-medium" data-pay-now={payNowCents}>
              <dt className="min-w-0">{t("payNow")}</dt>
              <dd className="shrink-0">{restShown}</dd>
            </div>
            {draft.gift && draft.gift.balanceCents > giftCents ? <p className="text-xs text-muted-foreground">{t("giftLeft", { amount: exactMoney(locale, draft.gift.balanceCents - giftCents, currency) })}</p> : null}
          </>
        ) : null}
      </dl>
    </div>
  )
}

function CancellationNote() {
  const t = useTranslations("checkout.summary")
  const locale = useLocale() as Locale
  const { tour } = useCheckout()
  const tiers = refundTiers(tour.freeCancellation)
  return (
    <details className="checkout-fold" data-cancellation="">
      <summary className="checkout-fold-title text-[0.8125rem]">
        <span className="flex items-center gap-1.5">
          <ShieldCheck aria-hidden="true" className="size-4 text-primary-text" />
          {t("cancellation")}
        </span>
        <ChevronUp aria-hidden="true" className="checkout-fold-chevron size-4 rotate-180 text-muted-foreground" />
      </summary>
      <ul className="flex flex-col gap-1 pt-2 text-xs text-muted-foreground" data-refund-tiers="">
        {tiers.map((tier) => (
          <li key={tier.fromDays} className="flex items-baseline justify-between gap-3" data-tier={tier.fromDays} data-pct={tier.refundPct}>
            <span>{tier.toDays === null ? t("tierFrom", { days: formatNumber(locale, tier.fromDays) }) : tier.fromDays === 0 ? t("tierLast", { days: formatNumber(locale, tier.toDays + 1) }) : t("tierBetween", { from: formatNumber(locale, tier.fromDays), to: formatNumber(locale, tier.toDays) })}</span>
            <span className="shrink-0 font-medium">{t("tierPct", { pct: formatNumber(locale, tier.refundPct) })}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** Which currency the summary, the review and the charge are in: one choice, and the payment step says what it means. */
function CurrencyChoice() {
  const t = useTranslations("checkout.summary")
  const p = useTranslations("checkout.payment")
  const currency = useCurrency()
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  return (
    <div className="flex items-center justify-between gap-3" data-summary-currency={currency}>
      <span className="text-xs text-muted-foreground">{t("currency")}</span>
      <MiniSelect label={t("currency")} value={currency} options={CURRENCIES.map((id) => ({ id, label: p(`currencyNames.${id}`) }))} onChange={setCurrency} className="w-44" />
    </div>
  )
}

/**
 * The order, in one place: wide screens keep it beside the form, a phone opens the same thing in a sheet. Everything in it comes from `priceBooking` through `exactShares`, so a line can't disagree with the total, and nothing here is typed.
 */
export function OrderSummary({ priorityPhoto }: { priorityPhoto?: boolean }) {
  const t = useTranslations("checkout.summary")
  const locale = useLocale() as Locale
  const { tour, departure, party, extras, extraIds } = useCheckout()
  const who = [t("adults", { count: party.adults }), party.children ? t("children", { count: party.children }) : null, party.infants ? t("infants", { count: party.infants }) : null].filter(Boolean).join(locale === "fa" ? "، " : ", ")
  const chosen = extras.filter((extra) => extraIds.includes(extra.id))
  return (
    <div className="flex flex-col gap-3.5" data-order-summary="">
      <div className="flex items-center gap-3">
        <KarvanImage id={tour.photoId} alt="" sizes="6rem" ratio="1 / 1" priority={priorityPhoto} className="size-20 shrink-0 rounded-control" />
        <div className="min-w-0">
          <p className="text-[0.9375rem] leading-snug font-semibold" data-summary-title="">
            {tour.title}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{tour.place}</p>
        </div>
      </div>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 text-[0.8125rem]">
        <dt className="text-muted-foreground">{t("dates")}</dt>
        <dd className="text-end font-medium" data-summary-dates={departure.start}>
          {formatDayRange(locale, departure.start, departure.end)}
        </dd>
        <dt className="text-muted-foreground">{t("party")}</dt>
        <dd className="text-end font-medium" data-summary-party="">
          {who}
        </dd>
        {tour.nights > 0 ? (
          <>
            <dt className="text-muted-foreground">{t("rooms")}</dt>
            <dd className="text-end font-medium">{formatNumber(locale, party.rooms)}</dd>
          </>
        ) : null}
        {chosen.length > 0 ? (
          <>
            <dt className="text-muted-foreground">{t("extras")}</dt>
            <dd className="text-end font-medium" data-summary-extras={chosen.length}>
              {chosen.map((extra) => extra.name).join(locale === "fa" ? "، " : ", ")}
            </dd>
          </>
        ) : null}
      </dl>
      <hr className="border-border" />
      <Breakdown />
      <CurrencyChoice />
      <hr className="border-border" />
      <CancellationNote />
    </div>
  )
}

/** For the phone: the total and the clock, and one tap to the whole order. */
export function SummaryBarContent({ open, onOpen }: { open: boolean; onOpen: (button: HTMLButtonElement) => void }) {
  const t = useTranslations("checkout.summary")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { price } = useCheckout()
  return (
    <div className="checkout-bar glass" data-summary-bar="">
      <button type="button" className="checkout-bar-button" aria-expanded={open} aria-haspopup="dialog" onClick={(event) => onOpen(event.currentTarget)} data-summary-open="">
        <span className="min-w-0 text-start">
          <span className="block text-xs text-muted-foreground">{t("total")}</span>
          <span className="block truncate text-sm font-semibold" data-bar-total={price.totalCents}>
            {exactMoney(locale, price.totalCents, currency)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2.5">
          <HoldClock compact />
          <ChevronUp aria-hidden="true" className="size-5 text-muted-foreground" />
        </span>
      </button>
    </div>
  )
}
