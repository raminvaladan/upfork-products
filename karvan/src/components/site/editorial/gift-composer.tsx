"use client"

import { CalendarDays, Check } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useId, useState } from "react"

import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { amountText } from "@/lib/currency"
import { addDays } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { isEmail, toLatinDigits } from "@/lib/digits"
import { formatDay, formatNumber } from "@/lib/format"
import type { GiftDesignId } from "@/lib/content/types"
import { useRouter } from "@/lib/i18n/navigation"
import type { Locale } from "@/lib/i18n/locales"
import { amountInCents, checkAmount, GIFT_AMOUNTS, GIFT_LIMITS, MESSAGE_LIMIT, writeGiftDraft } from "@/lib/site/gift"

import { GiftTicket } from "./gift-ticket"

const GiftCalendar = dynamic(() => import("./gift-calendar").then((module) => module.GiftCalendar), { ssr: false, loading: () => <Skeleton className="m-2 h-80 w-[20rem] max-w-full" /> })
const preloadCalendar = () => {
  void import("./gift-calendar")
}

type Design = { id: GiftDesignId; name: string; line: string }
type Errors = { amount?: string; to?: boolean; toEmail?: boolean; from?: boolean; message?: boolean }

/**
 * Design, amount, words, date, with the card itself beside them changing as you go. The amount is chosen in the visitor's currency and printed as chosen. Nothing typed here reaches the address: pressing Continue keeps it in this tab's session and goes to `/checkout?gift=draft` (P5a reads it with `readGiftDraft`), which answers 404 until P5a exists: `docs/PROGRESS.md`, P4d.
 */
export function GiftComposer({ designs }: { designs: readonly Design[] }) {
  const t = useTranslations("gift.ui")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const today = useToday()
  const router = useRouter()
  const id = useId()
  const [designId, setDesignId] = useState<GiftDesignId>(designs[0]?.id ?? "route")
  const [chip, setChip] = useState<number | null>(1)
  const [custom, setCustom] = useState("")
  const [to, setTo] = useState("")
  const [toEmail, setToEmail] = useState("")
  const [from, setFrom] = useState("")
  const [message, setMessage] = useState("")
  const [deliverOn, setDeliverOn] = useState<string | null>(null)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [leaving, setLeaving] = useState(false)

  // Another currency chosen in the header: a chip stays the same chip, in that currency's own round numbers. A typed amount was in the old currency, so it's cleared rather than quietly meaning something else.
  useEffect(() => {
    queueMicrotask(() => {
      setCustom("")
      setChip((value) => value ?? 1)
    })
  }, [currency])

  const chips = GIFT_AMOUNTS[currency]
  const limits = GIFT_LIMITS[currency]
  const typed = chip === null ? checkAmount(custom, currency) : null
  const amount = chip !== null ? (chips[chip] as number) : typed?.ok ? typed.amount : null
  const money = (value: number) => amountText(locale, value, currency)
  const design = designs.find((item) => item.id === designId) ?? (designs[0] as Design)
  const send = deliverOn ?? today
  const over = message.length > MESSAGE_LIMIT
  const amountError = (reason: string) => t(`amountError.${reason}` as "amountError.low", { min: money(limits.min), max: money(limits.max) })

  const go = () => {
    const next: Errors = {
      amount: chip === null && typed && !typed.ok ? amountError(typed.reason) : undefined,
      to: to.trim().length < 1,
      toEmail: !isEmail(toEmail),
      from: from.trim().length < 1,
      message: over,
    }
    setErrors(next)
    const first = (["amount", "to", "toEmail", "from", "message"] as const).find((key) => next[key])
    if (first) {
      document.getElementById(`${id}-${first}`)?.focus()
      return
    }
    if (amount === null) return
    setLeaving(true)
    writeGiftDraft({ design: designId, amount, currency, cents: amountInCents(amount, currency), to: to.trim(), toEmail: toLatinDigits(toEmail).trim(), from: from.trim(), message: message.trim(), deliverOn: send })
    router.push("/checkout?gift=draft")
  }

  const aria = (key: keyof Errors) => ({ id: `${id}-${key}`, "aria-invalid": errors[key] ? true : undefined, "aria-describedby": errors[key] ? `${id}-${key}-error` : undefined })
  const error = (key: keyof Errors, text: string | undefined) =>
    errors[key] && text ? (
      <p id={`${id}-${key}-error`} role="alert" className="mt-1 text-sm font-medium text-destructive">
        {text}
      </p>
    ) : null

  return (
    <div className="gift-composer" data-gift-composer="">
      <form
        noValidate
        className="gift-form"
        onSubmit={(event) => {
          event.preventDefault()
          go()
        }}
      >
        <fieldset>
          <legend className="gift-legend">{t("designLegend")}</legend>
          <div className="gift-designs" data-gift-designs="">
            {designs.map((item) => (
              <label key={item.id} className="gift-design" data-checked={item.id === designId ? "" : undefined}>
                <input type="radio" name="gift-design" value={item.id} checked={item.id === designId} onChange={() => setDesignId(item.id)} className="peer sr-only" data-gift-design={item.id} />
                <span aria-hidden="true" className="gift-design-swatch" data-design={item.id} />
                <span className="text-sm font-medium">{item.name}</span>
                {item.id === designId ? <Check aria-hidden="true" className="gift-design-check size-4" /> : null}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="gift-legend">{t("amountLegend")}</legend>
          <div role="group" aria-label={t("amountChips")} className="flex flex-wrap gap-2" data-gift-chips="">
            {chips.map((value, index) => (
              <button
                key={value}
                type="button"
                aria-pressed={chip === index}
                data-gift-chip={index}
                className="filter-chip"
                onClick={() => {
                  setChip(index)
                  setCustom("")
                  setErrors((current) => ({ ...current, amount: undefined }))
                }}
              >
                {money(value)}
              </button>
            ))}
            <button type="button" aria-pressed={chip === null} data-gift-chip="custom" className="filter-chip" onClick={() => {
              setChip(null)
              requestAnimationFrame(() => document.getElementById(`${id}-amount`)?.focus())
            }}>
              {t("amountOther")}
            </button>
          </div>
          {chip === null ? (
            <div className="mt-3 max-w-xs">
              <label htmlFor={`${id}-amount`} className="mb-1.5 block text-sm font-medium">
                {t("amountCustom", { currency: t(`currency.${currency}` as "currency.USD") })}
              </label>
              <Input {...aria("amount")} inputMode="numeric" autoComplete="off" value={custom} data-gift-custom="" onChange={(event) => setCustom(event.target.value)} />
              {errors.amount ? error("amount", errors.amount) : null}
            </div>
          ) : null}
          <p className="mt-2 text-[0.8125rem] text-muted-foreground" data-gift-limits="">
            {t("amountLimits", { min: money(limits.min), max: money(limits.max) })}
          </p>
        </fieldset>

        <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <legend className="gift-legend">{t("wordsLegend")}</legend>
          <div>
            <label htmlFor={`${id}-to`} className="mb-1.5 block text-sm font-medium">
              {t("to")}
            </label>
            <Input {...aria("to")} value={to} autoComplete="off" placeholder={t("toPlaceholder")} onChange={(event) => setTo(event.target.value)} />
            {error("to", t("errorTo"))}
          </div>
          <div>
            <label htmlFor={`${id}-toEmail`} className="mb-1.5 block text-sm font-medium">
              {t("toEmail")}
            </label>
            <Input {...aria("toEmail")} type="email" dir="ltr" className="ltr-field" autoComplete="off" value={toEmail} placeholder={t("emailPlaceholder")} onChange={(event) => setToEmail(event.target.value)} />
            {error("toEmail", t("errorEmail"))}
          </div>
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-from`} className="mb-1.5 block text-sm font-medium">
              {t("from")}
            </label>
            <Input {...aria("from")} value={from} autoComplete="name" placeholder={t("fromPlaceholder")} onChange={(event) => setFrom(event.target.value)} />
            {error("from", t("errorFrom"))}
          </div>
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-baseline justify-between gap-3">
              <label htmlFor={`${id}-message`} className="text-sm font-medium">
                {t("message")}
              </label>
              <span className="gift-count" data-over={over ? "" : undefined} data-gift-count={message.length}>
                {t("messageCount", { used: formatNumber(locale, message.length), limit: formatNumber(locale, MESSAGE_LIMIT) })}
              </span>
            </div>
            <Textarea {...aria("message")} rows={3} value={message} placeholder={t("messagePlaceholder")} onChange={(event) => setMessage(event.target.value)} />
            {error("message", t("errorMessage", { limit: formatNumber(locale, MESSAGE_LIMIT) }))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="gift-legend">{t("whenLegend")}</legend>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger render={<Button type="button" variant="outline" className="h-11 gap-2" onPointerEnter={preloadCalendar} onFocus={preloadCalendar} data-gift-when="" />}>
              <CalendarDays aria-hidden="true" className="size-4" />
              {send === today ? t("whenToday") : formatDay(locale, send, "long")}
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-1">
              {calendarOpen ? (
                <GiftCalendar
                  value={send}
                  min={today}
                  max={addDays(today, 365)}
                  onChange={(day) => {
                    setDeliverOn(day)
                    setCalendarOpen(false)
                  }}
                />
              ) : null}
            </PopoverContent>
          </Popover>
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">{t("whenHint")}</p>
        </fieldset>

        <div className="flex flex-col gap-2">
          <Button type="submit" className="h-12 w-full sm:w-auto sm:self-start sm:px-8" disabled={leaving} data-gift-continue="">
            {amount !== null ? t("continue", { amount: money(amount) }) : t("continueEmpty")}
          </Button>
          <p className="text-[0.8125rem] text-muted-foreground">{t("continueNote")}</p>
        </div>
      </form>
      <aside className="gift-preview" aria-label={t("previewLabel")} data-gift-preview="">
        <p className="type-overline text-muted-foreground">{t("previewLabel")}</p>
        <GiftTicket data={{ design: design.id, line: design.line, amount: amount !== null ? money(amount) : "—", to: to.trim(), from: from.trim(), message: message.trim().slice(0, MESSAGE_LIMIT), deliverOn: send }} />
      </aside>
    </div>
  )
}
