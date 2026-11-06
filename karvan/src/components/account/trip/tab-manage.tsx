"use client"

import { ArrowRight, CalendarRange, CircleCheck, CircleSlash, LoaderCircle, MessageSquareText } from "lucide-react"
import { useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { Bone, useAccountMoney } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { bookingsApi } from "@/lib/api/bookings"
import { cancelQuote } from "@/lib/account/trips"
import { addDays } from "@/lib/clock"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import { amendSchedule, refundTiers, requote } from "@/lib/pricing"
import { cn } from "@/lib/utils"

import type { TripTabProps } from "./tab-props"

const REASONS = ["plans", "health", "work", "price", "other"] as const
const CHANGE_TOPICS = ["room", "diet", "pickup", "access", "other"] as const

/** Other dates of the same tour, each with what moving there costs or gives back: `requote` at that date's seat price, against the booking. */
function ChangeDates({ trip, customerId, today, resource, locale }: TripTabProps) {
  const t = useTranslations("account.trip.manage.dates")
  const { money } = useAccountMoney()
  const [picked, setPicked] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  if (!resource) return <Bone className="h-56 rounded-card" />
  const { booking } = trip
  const units = Object.fromEntries(resource.extras.map((extra) => [extra.id, extra.unit])) as Record<string, "per_person" | "per_booking">
  const options = resource.departures.filter((row) => row.id !== booking.departureId && row.start > today && row.status !== "cancelled" && row.seats >= trip.seats).slice(0, 8)
  const priced = options.map((row) => {
    const quote = requote(booking.lines, units, { unitPriceCents: row.sale ?? row.price })
    return { row, quote, diff: quote.totalCents - booking.totalCents }
  })
  const chosen = priced.find((item) => item.row.id === picked) ?? null
  const plan = chosen ? amendSchedule(booking.schedule, trip.money.paidCents, chosen.quote.totalCents, today) : null
  const move = async () => {
    if (!chosen) return
    setBusy(true)
    try {
      await bookingsApi.changeDates(booking.id, customerId, chosen.row.id)
      toast.success(t("moved", { dates: formatDayRange(locale, chosen.row.start, chosen.row.end) }))
      setPicked(null)
    } catch {
      toast.error(t("failed"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="account-card" aria-labelledby="dates-title" data-change-dates={options.length}>
      <h3 id="dates-title" className="flex items-center gap-2 type-h4">
        <CalendarRange aria-hidden="true" className="size-5 text-primary-text" />
        {t("title")}
      </h3>
      <p className="mt-1 text-[0.875rem] text-muted-foreground">{t("lead", { dates: formatDayRange(locale, booking.startDate, booking.endDate) })}</p>
      {priced.length === 0 ? (
        <p className="mt-3 text-[0.875rem]">{t("none")}</p>
      ) : (
        <fieldset className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2" data-date-options="">
          <legend className="sr-only">{t("legend")}</legend>
          {priced.map(({ row, diff }) => (
            <label key={row.id} className={cn("account-choice", picked === row.id && "account-choice-on")} data-date-option={row.id} data-diff={diff}>
              <input type="radio" name="new-date" value={row.id} checked={picked === row.id} onChange={() => setPicked(row.id)} className="account-choice-input" />
              <span className="account-choice-dot" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{formatDayRange(locale, row.start, row.end)}</span>
                <span className="block text-xs text-muted-foreground">{t("seats", { count: row.seats })}</span>
              </span>
              <span className={cn("text-sm font-semibold", diff < 0 ? "text-success-text" : diff > 0 ? "" : "text-muted-foreground")}>{diff === 0 ? t("same") : diff > 0 ? t("more", { amount: money(diff) }) : t("less", { amount: money(-diff) })}</span>
            </label>
          ))}
        </fieldset>
      )}
      {chosen && plan ? (
        <div className="account-preview mt-3" aria-live="polite" data-fare-difference={chosen.diff}>
          <dl className="grid grid-cols-1 gap-1 text-[0.8125rem]">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("now")}</dt>
              <dd>{money(booking.totalCents)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{t("after")}</dt>
              <dd>{money(chosen.quote.totalCents)}</dd>
            </div>
            <div className="flex justify-between gap-3 font-semibold">
              <dt>{t("difference")}</dt>
              <dd>{chosen.diff === 0 ? t("same") : chosen.diff > 0 ? t("more", { amount: money(chosen.diff) }) : t("less", { amount: money(-chosen.diff) })}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">{plan.refundCents > 0 ? t("refundNote", { amount: money(plan.refundCents) }) : chosen.diff > 0 ? t("dueNote", { date: formatDay(locale, plan.schedule.at(-1)?.dueDate ?? today) }) : t("sameNote")}</p>
          <Button type="button" className="mt-3 h-11" disabled={busy} aria-busy={busy || undefined} onClick={() => void move()} data-move-dates="">
            {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />}
            {t("confirm", { dates: formatDayRange(locale, chosen.row.start, chosen.row.end) })}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

/** Anything else changes through the coordinator: a message in the trip's thread, with what it's about. */
function RequestChange({ trip, customerId, locale }: TripTabProps) {
  const t = useTranslations("account.trip.manage.request")
  const [topic, setTopic] = useState<(typeof CHANGE_TOPICS)[number]>("room")
  const [text, setText] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const send = async () => {
    if (!text.trim()) return
    setState("sending")
    const body = `${t(`topics.${topic}`)}: ${text.trim()}`
    try {
      if (trip.thread) await bookingsApi.reply(trip.thread.id, customerId, body)
      else await bookingsApi.message(trip.booking.id, customerId, { subject: t("subject", { ref: trip.booking.id }), body, language: locale, topic: "change" })
      setText("")
      setState("sent")
    } catch {
      toast.error(t("failed"))
      setState("idle")
    }
  }
  return (
    <section className="account-card" aria-labelledby="request-title" data-request-change="">
      <h3 id="request-title" className="flex items-center gap-2 type-h4">
        <MessageSquareText aria-hidden="true" className="size-5 text-primary-text" />
        {t("title")}
      </h3>
      <p className="mt-1 text-[0.875rem] text-muted-foreground">{t("lead", { name: trip.coordinator?.name ?? "" })}</p>
      {state === "sent" ? (
        <p className="mt-3 flex items-center gap-2 text-[0.875rem] text-success-text" role="status" data-request-sent="">
          <CircleCheck aria-hidden="true" className="size-4" />
          {t("sent")}
          <IntentLink href={`/account/trips/${trip.booking.id}?tab=messages` as never} className="link-arrow ms-1 text-foreground">
            {t("see")}
          </IntentLink>
        </p>
      ) : (
        <form
          className="mt-3 grid grid-cols-1 gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void send()
          }}
        >
          <div className="flex flex-wrap gap-2" role="group" aria-label={t("topicLabel")}>
            {CHANGE_TOPICS.map((id) => (
              <button key={id} type="button" aria-pressed={topic === id} onClick={() => setTopic(id)} className="filter-chip">
                {t(`topics.${id}`)}
              </button>
            ))}
          </div>
          <label htmlFor="change-text" className="sr-only">
            {t("label")}
          </label>
          <textarea id="change-text" rows={3} dir="auto" value={text} onChange={(event) => setText(event.target.value)} placeholder={t("placeholder")} className="account-composer-input" />
          <Button type="submit" variant="outline" className="h-11 justify-self-start" disabled={!text.trim() || state === "sending"} aria-busy={state === "sending" || undefined}>
            {t("send")}
          </Button>
        </form>
      )}
    </section>
  )
}

/**
 * The cancel flow (§9.3): a reason, then the sum and a confirmation, then what happened. The refund is `cancelQuote`, which is
 * `refundPct` and the policy tiers, the same rule as the tour page, the conditions, the e-ticket and `cancelBooking` (DECISIONS P4d.12,
 * P4d.13). Once cancelled the trip moves to Cancelled through the overlay; this card keeps its own "done" so it never flashes the form.
 */
function CancelTrip({ trip, customerId, today, locale, onLeaving }: TripTabProps & { onLeaving: (leaving: boolean) => void }) {
  const t = useTranslations("account.trip.manage.cancel")
  const { money } = useAccountMoney()
  const [step, setStep] = useState<"start" | "reason" | "confirm" | "done">("start")
  const [reason, setReason] = useState<(typeof REASONS)[number] | null>(null)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [attempted, setAttempted] = useState(false)
  const [done, setDone] = useState<{ refundCents: number; pct: number } | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const quote = cancelQuote(trip, today)
  const tiers = refundTiers(trip.tour?.freeCancellation ?? false)
  const at = tiers.find((tier) => quote.daysBefore >= tier.fromDays && (tier.toDays === null || quote.daysBefore <= tier.toDays)) ?? tiers.at(-1)
  const go = (next: typeof step) => {
    setStep(next)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: false }))
  }
  const confirm = async () => {
    setBusy(true)
    // Set before the booking changes: the trip turns cancelled the moment the overlay does, and this card must stay to say what happened (LESSONS P5b.11).
    onLeaving(true)
    try {
      const reasonText = `${t(`reasons.${reason ?? "other"}`)}${note.trim() ? ` — ${note.trim()}` : ""}`
      const result = await bookingsApi.cancelOwn(trip.booking.id, customerId, { en: reasonText, fa: reasonText })
      setDone({ refundCents: result.refund?.amountCents ?? 0, pct: quote.pct })
      go("done")
    } catch {
      toast.error(t("failed"))
      onLeaving(false)
    } finally {
      setBusy(false)
    }
  }
  if (step === "done" && done) {
    return (
      <section className="account-card account-cancel-done" aria-labelledby="cancel-title" data-cancel-step="done" data-refund-cents={done.refundCents}>
        <span className="grid grid-cols-1 size-11 place-items-center rounded-full bg-muted text-foreground" aria-hidden="true">
          <CircleSlash className="size-5" />
        </span>
        <h3 id="cancel-title" ref={heading} tabIndex={-1} className="type-h4 outline-hidden">
          {t("doneTitle")}
        </h3>
        <p className="text-[0.875rem]">{done.refundCents > 0 ? t("doneRefund", { amount: money(done.refundCents) }) : t("doneNoRefund")}</p>
        <div className="flex flex-wrap gap-2">
          <IntentLink href={"/account/trips?tab=cancelled" as never} className={buttonVariants({ className: "h-11" })}>
            {t("seeCancelled")}
          </IntentLink>
          <IntentLink href={trip.tour ? `/tours/${trip.tour.slug}` : "/tours"} className={buttonVariants({ variant: "outline", className: "h-11" })}>
            {t("rebook")}
          </IntentLink>
        </div>
      </section>
    )
  }
  return (
    <section className="account-card account-cancel" aria-labelledby="cancel-title" data-cancel-step={step} data-refund-pct={quote.pct} data-refund-cents={quote.refundCents}>
      <h3 id="cancel-title" ref={heading} tabIndex={-1} className="flex items-center gap-2 type-h4 outline-hidden">
        <CircleSlash aria-hidden="true" className="size-5 text-destructive-text" />
        {step === "confirm" ? t("confirmTitle") : t("title")}
      </h3>
      <div className="account-refund" data-refund-calculator="">
        <ol className="account-tiers" aria-label={t("tiersLabel")}>
          {tiers.map((tier) => (
            <li key={tier.fromDays} data-tier={tier.refundPct} data-current={tier === at ? "" : undefined} className={cn("account-tier-step", tier === at && "account-tier-now")}>
              <span className="block text-sm font-semibold">{tier.refundPct === 0 ? t("noRefund") : t("pct", { pct: formatNumber(locale, tier.refundPct) })}</span>
              <span className="block text-xs text-muted-foreground">
                {tier.toDays === null ? t("tierFrom", { days: formatNumber(locale, tier.fromDays), date: formatDay(locale, addDays(trip.booking.startDate, -tier.fromDays), "dayMonth") }) : tier.fromDays === 0 ? t("tierLast", { days: formatNumber(locale, tier.toDays + 1) }) : t("tierBetween", { from: formatNumber(locale, tier.fromDays), to: formatNumber(locale, tier.toDays) })}
              </span>
              {tier === at ? <span className="mt-1 inline-block rounded-full bg-foreground px-2 py-0.5 text-[0.6875rem] font-semibold text-background">{t("youAreHere", { days: formatNumber(locale, Math.max(0, quote.daysBefore)) })}</span> : null}
            </li>
          ))}
        </ol>
        <dl className="grid grid-cols-1 gap-1 text-[0.875rem]">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{t("paid")}</dt>
            <dd>{money(trip.money.paidCents)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{t("kept")}</dt>
            <dd>{money(quote.keptCents)}</dd>
          </div>
          <div className="flex justify-between gap-3 text-base font-semibold">
            <dt>{t("back", { pct: formatNumber(locale, quote.pct) })}</dt>
            <dd data-refund-amount={quote.refundCents}>{money(quote.refundCents)}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">{t("rule", { days: formatNumber(locale, Math.max(0, quote.daysBefore)) })}</p>
      </div>
      {step === "start" ? (
        <Button type="button" variant="outline" className="h-11 justify-self-start border-destructive/40 text-destructive-text" onClick={() => go("reason")} data-cancel-start="">
          {t("start")}
        </Button>
      ) : null}
      {step === "reason" ? (
        <form
          className="grid grid-cols-1 gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            setAttempted(true)
            if (reason) go("confirm")
          }}
          data-cancel-reason-form=""
        >
          <fieldset className="grid grid-cols-1 gap-2">
            <legend className="mb-1 text-sm font-medium">{t("reasonLegend")}</legend>
            {REASONS.map((id) => (
              <label key={id} className={cn("account-choice", reason === id && "account-choice-on")}>
                <input type="radio" name="cancel-reason" value={id} checked={reason === id} onChange={() => setReason(id)} className="account-choice-input" aria-describedby={attempted && !reason ? "cancel-reason-error" : undefined} />
                <span className="account-choice-dot" aria-hidden="true" />
                <span className="text-sm">{t(`reasons.${id}`)}</span>
              </label>
            ))}
          </fieldset>
          {attempted && !reason ? (
            <p id="cancel-reason-error" role="alert" className="text-[0.8125rem] text-destructive-text">
              {t("reasonError")}
            </p>
          ) : null}
          <label htmlFor="cancel-note" className="text-sm font-medium">
            {t("noteLabel")} <span className="font-normal text-muted-foreground">{t("optional")}</span>
          </label>
          <textarea id="cancel-note" rows={2} dir="auto" value={note} onChange={(event) => setNote(event.target.value)} className="account-composer-input" placeholder={t("notePlaceholder")} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11" data-cancel-next="">
              {t("next")}
            </Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => go("start")}>
              {t("keep")}
            </Button>
          </div>
        </form>
      ) : null}
      {step === "confirm" ? (
        <div className="grid grid-cols-1 gap-3" data-cancel-confirm="">
          <p className="text-[0.875rem]">{quote.refundCents > 0 ? t("confirmBody", { title: trip.tour?.title ?? trip.booking.id, amount: money(quote.refundCents) }) : t("confirmNothing", { title: trip.tour?.title ?? trip.booking.id })}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="destructive" className="h-11" disabled={busy} aria-busy={busy || undefined} onClick={() => void confirm()} data-cancel-confirm-button="">
              {busy ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
              {t("confirm")}
            </Button>
            <Button type="button" variant="outline" className="h-11" onClick={() => go("start")}>
              {t("keep")}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  )
}

/** §9.3's Manage: change dates, ask for a change, or cancel. A trip that's over or already cancelled says so instead, unless it was cancelled here a moment ago. */
export default function ManageTab(props: TripTabProps) {
  const t = useTranslations("account.trip.manage")
  const { trip } = props
  const [cancelling, setCancelling] = useState(false)
  if (trip.phase !== "upcoming" && !cancelling) {
    return <p className="account-card text-[0.875rem] text-muted-foreground" data-manage-closed={trip.phase}>{t(`closed.${trip.phase}`)}</p>
  }
  // The cancel card keeps its place in the tree while the others step aside, so its own state (the "done" it's about to show) survives.
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2" data-manage="">
      {cancelling ? null : <ChangeDates {...props} />}
      {cancelling ? null : <RequestChange {...props} />}
      <div className="xl:col-span-2">
        <CancelTrip {...props} onLeaving={setCancelling} />
      </div>
    </div>
  )
}
