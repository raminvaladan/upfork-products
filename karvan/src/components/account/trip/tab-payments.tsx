"use client"

import { Check, CircleDashed, CreditCard, LoaderCircle, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { useAccountMoney } from "@/components/account/parts"
import { CardForm, firstCardProblem } from "@/components/site/checkout/card-form"
import { DocumentButton } from "@/components/site/checkout/document-buttons"
import { Countdown } from "@/components/site/deals/countdown"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { bookingsApi } from "@/lib/api/bookings"
import { balanceDueOf, waitingOf } from "@/lib/account/trips"
import { instantOn } from "@/lib/clock"
import { amountText, exactPartsText } from "@/lib/currency"
import { formatDay, formatInstant } from "@/lib/format"
import { separator } from "@/lib/i18n/locales"
import { cardDigits, cardVerdict, type CardFields } from "@/lib/site/card"
import { cn } from "@/lib/utils"

import type { TripTabProps } from "./tab-props"

const EMPTY_CARD: CardFields = { number: "", name: "", expiry: "", cvc: "" }

/** P5a's card step in a dialog: the same fields, the same demo cards and verdicts, and `recordPayment` with the same rules. No real card, and nothing claims to be PCI anything. */
function PayDialog({ open, onOpenChange, trip, customerId, today, choices }: { open: boolean; onOpenChange: (open: boolean) => void; trip: TripTabProps["trip"]; customerId: string; today: string; choices: { id: "next" | "all"; cents: number }[] }) {
  const t = useTranslations("account.trip.payments.pay")
  const { money } = useAccountMoney()
  const [choice, setChoice] = useState<"next" | "all">(choices[0]?.id ?? "all")
  const [card, setCard] = useState<CardFields>(EMPTY_CARD)
  const [attempted, setAttempted] = useState(false)
  const [state, setState] = useState<"idle" | "paying" | "declined" | "funds" | "failed">("idle")
  const cents = choices.find((item) => item.id === choice)?.cents ?? 0
  const pay = async () => {
    setAttempted(true)
    const problem = firstCardProblem(card, today)
    if (problem) {
      document.querySelector<HTMLElement>(`[data-pay-dialog] [data-card-field="${problem}"]`)?.focus()
      return
    }
    const verdict = cardVerdict(cardDigits(card.number))
    if (verdict) {
      setState(verdict)
      return
    }
    setState("paying")
    try {
      await bookingsApi.payOwn(trip.booking.id, customerId, cents, "card")
      toast.success(t("done", { amount: money(cents) }))
      onOpenChange(false)
      setCard(EMPTY_CARD)
      setAttempted(false)
      setState("idle")
    } catch {
      setState("failed")
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-lg" data-pay-dialog="">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("lead", { title: trip.tour?.title ?? trip.booking.id })}</DialogDescription>
        <form
          noValidate
          className="grid grid-cols-1 gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            void pay()
          }}
        >
          {choices.length > 1 ? (
            <fieldset className="grid grid-cols-1 gap-2">
              <legend className="mb-1 text-sm font-medium">{t("howMuch")}</legend>
              {choices.map((item) => (
                <label key={item.id} className={cn("account-choice", choice === item.id && "account-choice-on")}>
                  <input type="radio" name="pay-amount" value={item.id} checked={choice === item.id} onChange={() => setChoice(item.id)} className="account-choice-input" />
                  <span className="account-choice-dot" aria-hidden="true" />
                  <span className="flex-1 text-sm">{t(`choice.${item.id}`)}</span>
                  <span className="text-sm font-semibold">{money(item.cents)}</span>
                </label>
              ))}
            </fieldset>
          ) : null}
          <CardForm card={card} onChange={setCard} attempted={attempted} today={today} />
          {state === "declined" || state === "funds" || state === "failed" ? (
            <p role="alert" className="rounded-control bg-destructive-soft p-3 text-[0.8125rem] text-destructive-text" data-pay-error={state}>
              {t(`errors.${state}`)}
            </p>
          ) : null}
          <Button type="submit" className="h-12" disabled={state === "paying"} aria-busy={state === "paying" || undefined} data-pay-submit="">
            {state === "paying" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <CreditCard aria-hidden="true" className="size-4" />}
            {t("submit", { amount: money(cents) })}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** §9.3's Payments: the schedule from the booking's own parts, the balance's countdown, "Pay now", the receipts and any refund. */
export default function PaymentsTab({ trip, customerId, today, locale }: TripTabProps) {
  const t = useTranslations("account.trip.payments")
  const { money, currency } = useAccountMoney()
  const [paying, setPaying] = useState(false)
  const { booking } = trip
  const parts = exactPartsText(locale, booking.schedule.map((item) => item.amountCents), currency)
  const due = balanceDueOf(trip)
  const waiting = waitingOf(trip)
  // Which parts the money has covered, oldest first: the first one it hasn't is next.
  const sums = booking.schedule.map((_, index) => booking.schedule.slice(0, index + 1).reduce((sum, part) => sum + part.amountCents, 0))
  const firstOpen = sums.findIndex((sum) => sum > trip.money.paidCents)
  const rows = booking.schedule.map((item, index) => ({ item, text: parts[index] ?? "", covered: sums[index] as number, state: (index === firstOpen ? "next" : (sums[index] as number) <= trip.money.paidCents ? "paid" : "later") as "paid" | "next" | "later" }))
  const nextPart = rows.find((row) => row.state === "next")
  const nextLeft = nextPart ? nextPart.covered - trip.money.paidCents : 0
  const choices = trip.money.dueCents <= 0 ? [] : nextLeft > 0 && nextLeft < trip.money.dueCents ? [{ id: "next" as const, cents: nextLeft }, { id: "all" as const, cents: trip.money.dueCents }] : [{ id: "all" as const, cents: trip.money.dueCents }]
  const canPay = trip.phase === "upcoming" && choices.length > 0 && !waiting
  const paid = trip.payments.filter((payment) => payment.status === "succeeded")
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_24rem]" data-payments="">
      <div className="grid grid-cols-1 content-start gap-4">
        <section className="account-card" aria-labelledby="schedule-title" data-schedule={booking.schedule.length}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="schedule-title" className="type-h4">
              {t("scheduleTitle")}
            </h3>
            <p className="text-[0.8125rem] text-muted-foreground">{t("total", { amount: money(booking.totalCents) })}</p>
          </div>
          <ol className="account-schedule">
            {rows.map(({ item, text, state }, index) => (
              <li key={`${item.kind}-${index}`} className="account-schedule-row" data-part={item.kind} data-state={state}>
                <span className="account-schedule-mark" aria-hidden="true">
                  {state === "paid" ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{t(`parts.${item.kind}`, { n: index + 1 })}</span>
                  <span className="block text-xs text-muted-foreground">{state === "paid" ? t("paidPart") : t("dueOn", { date: formatDay(locale, item.dueDate) })}</span>
                </span>
                <span className="text-sm font-semibold" data-part-amount={item.amountCents}>
                  {text}
                </span>
              </li>
            ))}
          </ol>
          <div className="account-pay mt-4">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span>{t("paidOf", { paid: money(trip.money.paidCents), total: money(booking.totalCents) })}</span>
              <span className="text-muted-foreground">{trip.money.dueCents > 0 ? t("left", { amount: money(trip.money.dueCents) }) : t("allPaid")}</span>
            </div>
            <div className="account-pay-bar" aria-hidden="true">
              <span style={{ inlineSize: `${Math.round(trip.money.progress * 100)}%` }} />
            </div>
          </div>
        </section>
        <section className="account-card" aria-labelledby="receipts-title" data-receipts={paid.length}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="receipts-title" className="type-h4">
              {t("receiptsTitle")}
            </h3>
            <DocumentButton reference={booking.id} kind="invoice" label={t("invoice")} making={t("making")} failed={t("docFailed")} compact />
          </div>
          {paid.length === 0 ? (
            <p className="mt-2 text-[0.8125rem] text-muted-foreground">{t("noReceipts")}</p>
          ) : (
            <ul className="mt-2 grid grid-cols-1 gap-1">
              {paid.map((payment) => (
                <li key={payment.id} className="account-receipt" data-receipt={payment.id}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">{t(`kinds.${payment.kind}`)}</span>
                    <span className="block text-xs text-muted-foreground">
                      {formatInstant(locale, payment.createdAt, { dateStyle: "medium" })}
                      {separator(locale)}
                      <bdi dir="ltr">{payment.reference}</bdi>
                    </span>
                  </span>
                  <span className="text-end">
                    <span className="block text-sm font-semibold">{money(payment.amountCents)}</span>
                    {payment.currency !== currency ? <span className="block text-xs text-muted-foreground">{t("charged", { amount: amountText(locale, payment.chargedAmount, payment.currency) })}</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
        {trip.refunds.length > 0 ? (
          <section className="account-card" aria-labelledby="refunds-title" data-refunds={trip.refunds.length}>
            <h3 id="refunds-title" className="type-h4">
              {t("refundsTitle")}
            </h3>
            <ul className="mt-2 grid grid-cols-1 gap-2">
              {trip.refunds.map((refund) => (
                <li key={refund.id} className="account-receipt" data-refund={refund.status}>
                  <RotateCcw aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm">{t(`refund.${refund.status}`)}</span>
                    <span className="block text-xs text-muted-foreground">{t("refundAsked", { date: formatDay(locale, refund.requestedAt.slice(0, 10)) })}</span>
                  </span>
                  <span className="text-sm font-semibold">{money(refund.amountCents)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">{t("refundNote")}</p>
          </section>
        ) : null}
      </div>
      <aside className="grid grid-cols-1 content-start gap-4">
        <section className="account-card account-due" aria-labelledby="due-title" data-balance={trip.money.dueCents}>
          <h3 id="due-title" className="text-[0.9375rem] font-semibold">
            {waiting ? t("waitingTitle") : trip.money.dueCents > 0 ? t("dueTitle") : t("doneTitle")}
          </h3>
          <p className="account-due-amount">{money(waiting ? waiting.cents : trip.money.dueCents)}</p>
          {waiting ? (
            <p className="text-[0.8125rem] text-muted-foreground">{t(`waiting.${waiting.method}`)}</p>
          ) : due && trip.phase === "upcoming" ? (
            <>
              <p className="text-[0.8125rem] text-muted-foreground">{t("dueBy", { date: formatDay(locale, due, "long") })}</p>
              <Countdown to={instantOn(due, 24)} label={t("countdownAria", { date: formatDay(locale, due) })} ended={<span className="text-sm">{t("dueToday")}</span>} units={["days", "hours", "minutes"]} className="account-due-countdown" />
            </>
          ) : (
            <p className="text-[0.8125rem] text-muted-foreground">{trip.phase === "cancelled" ? t("cancelledNote") : t("doneNote")}</p>
          )}
          {canPay ? (
            <Button type="button" className="mt-2 h-11 w-full" onClick={() => setPaying(true)} data-pay-now="">
              <CreditCard aria-hidden="true" className="size-4" />
              {t("payNow")}
            </Button>
          ) : null}
        </section>
        <p className="px-1 text-xs text-muted-foreground">{t("currencyNote", { currency: booking.currency })}</p>
      </aside>
      {canPay ? <PayDialog open={paying} onOpenChange={setPaying} trip={trip} customerId={customerId} today={today} choices={choices} /> : null}
    </div>
  )
}
