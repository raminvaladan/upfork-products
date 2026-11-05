"use client"

import { CalendarDays, Check, Download, FileText, LoaderCircle, Mail, Receipt, Ticket, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { IntentLink } from "@/components/site/intent-link"
import { DocumentButton } from "@/components/site/checkout/document-buttons"
import { useCurrency } from "@/components/site/use-money"
import { useToday } from "@/lib/clock-react"
import { exactMoney, exactPartsText } from "@/lib/currency"
import { formatDay, formatDayRange, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { BANK_HOLD_WORKING_DAYS } from "@/lib/pricing"
import { bookingTimeline, type TrackStepView, type TrackView } from "@/lib/site/track"
import { cn } from "@/lib/utils"

/** A document's row: what it is, and a download on a click. */
function DocumentRow({ icon, title, note, action }: { icon: React.ReactNode; title: string; note: string; action: React.ReactNode }) {
  return (
    <li className="track-doc">
      <span aria-hidden="true" className="track-doc-icon">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      {action}
    </li>
  )
}

function ItineraryButton({ slug }: { slug: string }) {
  const t = useTranslations("track.ui.documents")
  const locale = useLocale() as Locale
  const [state, setState] = useState<"idle" | "making" | "failed">("idle")
  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <button
        type="button"
        className="filter-chip gap-1.5"
        disabled={state === "making"}
        data-track-pdf={state}
        onClick={async () => {
          setState("making")
          try {
            const response = await fetch(`/api/tours/${locale}/${slug}/pdf`)
            if (!response.ok) throw new Error(String(response.status))
            const resource = (await response.json()) as import("@/lib/site/tour-page.server").ItineraryResource
            const { downloadItinerary } = await import("@/lib/pdf/itinerary")
            const fill = (template: string, values: Record<string, number>) => template.replace(/\{(\w+)\}/g, (_, key: string) => formatNumber(locale, values[key] as number))
            await downloadItinerary({
              ...resource.data,
              locale,
              strings: {
                ...resource.strings,
                dayLabel: (day) => fill(resource.strings.dayLabel, { day }),
                refundFrom: (days, pct) => fill(resource.strings.refundFrom, { days, pct }),
                refundNone: (days) => fill(resource.strings.refundNone, { days }),
              },
            })
            setState("idle")
          } catch {
            setState("failed")
          }
        }}
      >
        {state === "making" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Download aria-hidden="true" className="size-4" />}
        {t(state === "making" ? "making" : "download")}
      </button>
      {state === "failed" ? (
        <p role="alert" className="text-xs text-destructive-text">
          {t("failed")}
        </p>
      ) : null}
    </div>
  )
}

/** The eight steps down the page, in the route language of the tour page: a line, and a stop at each step. Only for a booking that's going ahead: a cancellation has its own panel, because it would be a lie to show it stuck at step two. */
function Timeline({ steps, waitingForMoney }: { steps: TrackStepView[]; waitingForMoney: boolean }) {
  const t = useTranslations("track.ui.steps")
  const locale = useLocale() as Locale
  return (
    <ol className="track-line" data-track-timeline="">
      {steps.map((step) => (
        <li key={step.id} className="track-step" data-step={step.id} data-state={step.state} aria-current={step.state === "now" ? "step" : undefined}>
          <span aria-hidden="true" className="track-step-dot">
            {step.state === "done" ? <Check className="size-3" /> : null}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {t(`${step.id}.title`)}
              <span className="sr-only">{` (${t(`state.${step.state}`)})`}</span>
            </p>
            <p className="text-xs text-muted-foreground">{step.id === "confirmed" && waitingForMoney ? t("confirmed.waitMoney") : t(`${step.id}.${step.state === "done" ? "done" : "wait"}`)}</p>
            {step.on ? <p className="text-xs text-muted-foreground">{step.expected ? t("expected", { date: formatDay(locale, step.on) }) : formatDay(locale, step.on)}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  )
}

/** The status page: a boarding pass with its stub, the next thing to do, the steps, the documents and a person to write to. It takes every state in the book. */
export function TrackStatus({ view, onLeave }: { view: TrackView; onLeave: () => void }) {
  const t = useTranslations("track.ui")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  // To the cent, in parts that add up to the total shown: the same as the checkout, the invoice and the voucher.
  const money = (cents: number) => exactMoney(locale, cents, currency)
  const [paidShown = "", dueShown = ""] = exactPartsText(locale, [view.paidCents, view.dueCents], currency)
  const today = useToday()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])
  const cancelled = view.status === "cancelled"
  const steps = cancelled ? [] : bookingTimeline({ status: view.status, createdOn: view.createdOn, startDate: view.startDate, endDate: view.endDate, paidOn: view.paidOn, balanceDue: view.balanceDue, today })
  // The words below are about the step you're waiting on. With none left, the trip is over: the last step's own words are for someone still on it.
  const now = (steps.find((step) => step.state === "now")?.id ?? "done") as Exclude<(typeof steps)[number]["id"], "requested"> | "done"
  const title = view.tour?.title[locale] ?? view.ref
  const place = view.place?.[locale] ?? ""
  const party = [view.adults > 0 ? t("party.adults", { count: view.adults }) : null, view.children > 0 ? t("party.children", { count: view.children }) : null, view.infants > 0 ? t("party.infants", { count: view.infants }) : null].filter(Boolean).join(t("party.join"))
  const refundKey = view.refund?.status ?? "none"
  const mail = view.coordinator ? `mailto:${view.coordinator.email}?subject=${encodeURIComponent(view.ref)}` : `mailto:hello@karvan.example?subject=${encodeURIComponent(view.ref)}`
  const voucherReady = view.status === "deposit_paid" || view.status === "fully_paid" || view.status === "completed"
  const pass = (key: "dates" | "travelers" | "route" | "total", value: React.ReactNode) => (
    <div className="min-w-0">
      <dt className="text-[0.6875rem] tracking-wide text-muted-foreground uppercase">{t(`pass.${key}`)}</dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  )
  return (
    <div className="track-status" data-track-status={view.status} data-refund={cancelled ? refundKey : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 ref={heading} tabIndex={-1} className="type-h2 outline-none">
          {t("hello", { name: view.firstName[locale] })}
        </h2>
        <button type="button" className="filter-chip" onClick={onLeave} data-track-leave="">
          {t("another")}
        </button>
      </div>

      <div className="track-pass mt-5" data-cancelled={cancelled ? "" : undefined}>
        <div className="track-pass-main">
          {view.tour ? <KarvanImage id={view.tour.photoId} alt="" sizes="(min-width: 768px) 280px, 100vw" ratio="16 / 9" className="track-pass-photo" /> : null}
          <div className="min-w-0 flex-1 p-4">
            <p className="flex flex-wrap items-center gap-2">
              <span className="track-status-chip" data-status={view.status}>
                {t(`status.${view.status}`)}
              </span>
              <span className="text-xs text-muted-foreground">{place}</span>
            </p>
            <h3 className="type-h4 mt-1.5">{title}</h3>
            <dl className="mt-3 grid grid-cols-2 gap-3">
              {pass("dates", formatDayRange(locale, view.startDate, view.endDate))}
              {pass("travelers", party)}
              {view.tour ? pass("route", view.tour.startCity[locale] === view.tour.endCity[locale] ? view.tour.startCity[locale] : `${view.tour.startCity[locale]} – ${view.tour.endCity[locale]}`) : null}
              {pass("total", money(view.totalCents))}
            </dl>
          </div>
        </div>
        <div className="track-pass-stub">
          <p className="text-[0.6875rem] tracking-wide text-muted-foreground uppercase">{t("pass.ref")}</p>
          <p dir="ltr" className="font-mono text-lg font-semibold" data-track-ref-shown="">
            {view.ref}
          </p>
          <p className="mt-2 text-[0.6875rem] tracking-wide text-muted-foreground uppercase">{t("pass.paid")}</p>
          <p className="text-sm font-medium" data-track-paid={view.paidCents}>
            {paidShown}
          </p>
          {view.dueCents > 0 ? (
            <p className="text-xs text-muted-foreground" data-track-due={view.dueCents}>
              {t("pass.due", { amount: dueShown })}
            </p>
          ) : null}
        </div>
      </div>

      <div className="track-grid mt-6">
        <div className="flex min-w-0 flex-col gap-6">
          <section className="track-next" aria-labelledby="track-next" data-track-next={cancelled ? refundKey : now}>
            <p className="type-overline text-primary-text">{t("next.overline")}</p>
            {cancelled ? (
              <>
                <h3 id="track-next" className="type-h4 mt-1">
                  {t(`cancelled.${refundKey}.title`)}
                </h3>
                <p className="type-body-sm mt-1 text-muted-foreground">
                  {t(`cancelled.${refundKey}.body`, {
                    amount: money(view.refund?.amountCents ?? 0),
                    date: view.refund?.on ? formatDay(locale, view.refund.on) : "",
                    cancelledOn: view.cancelledOn ? formatDay(locale, view.cancelledOn) : "",
                  })}
                </p>
                <IntentLink href={view.tour ? `/tours/${view.tour.slug}` : "/tours"} className="link-arrow mt-1">
                  {t("cancelled.again")}
                  <ArrowNext aria-hidden="true" className="size-4" />
                </IntentLink>
              </>
            ) : (
              <>
                <h3 id="track-next" className="type-h4 mt-1" data-track-waiting={view.pending?.method}>
                  {view.pending ? t(`next.waiting.${view.pending.method}.title`) : t(`next.${now}.title`)}
                </h3>
                <p className="type-body-sm mt-1 text-muted-foreground">
                  {view.pending
                    ? t(`next.waiting.${view.pending.method}.body`, { amount: money(view.pending.cents), days: formatNumber(locale, BANK_HOLD_WORKING_DAYS), ref: view.ref })
                    : t(`next.${now}.body`, {
                        amount: money(view.dueCents),
                        date: view.balanceDue ? formatDay(locale, view.balanceDue) : "",
                        start: formatDay(locale, view.startDate),
                      })}
                </p>
              </>
            )}
          </section>
          {cancelled ? null : (
            <section aria-labelledby="track-steps">
              <h3 id="track-steps" className="type-h4">
                {t("stepsTitle")}
              </h3>
              <Timeline steps={steps} waitingForMoney={Boolean(view.pending)} />
              <p className="mt-3 text-xs text-muted-foreground">{t("stepsNote")}</p>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {cancelled ? null : (
            <section aria-labelledby="track-docs" data-track-documents="">
              <h3 id="track-docs" className="type-h4">
                {t("documents.title")}
              </h3>
              <ul className="mt-3 flex flex-col gap-2">
                {view.tour ? <DocumentRow icon={<FileText className="size-4" />} title={t("documents.itinerary")} note={t("documents.itineraryNote")} action={<ItineraryButton slug={view.tour.slug} />} /> : null}
                {/* The voucher waits for the first payment, and says so. The invoice is there from the start. button that does nothing. */}
                <DocumentRow icon={<Ticket className="size-4" />} title={t("documents.voucher")} note={voucherReady ? t("documents.voucherNote") : t("documents.voucherLater")} action={voucherReady ? <DocumentButton reference={view.ref} kind="voucher" label={t("documents.download")} making={t("documents.making")} failed={t("documents.failed")} compact /> : null} />
                <DocumentRow icon={<Receipt className="size-4" />} title={t("documents.invoice")} note={t("documents.invoiceNote")} action={<DocumentButton reference={view.ref} kind="invoice" label={t("documents.download")} making={t("documents.making")} failed={t("documents.failed")} compact />} />
              </ul>
            </section>
          )}
          <section className="track-contact" aria-labelledby="track-contact" data-track-contact="">
            <h3 id="track-contact" className="type-h4">
              {t("contact.title")}
            </h3>
            {view.coordinator ? (
              <div className="mt-3 flex items-center gap-3">
                <PersonAvatar seed={view.coordinator.seed} name={view.coordinator.name[locale]} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{view.coordinator.name[locale]}</p>
                  <p className="truncate text-xs text-muted-foreground">{view.coordinator.title[locale]}</p>
                </div>
              </div>
            ) : null}
            <p className="type-body-sm mt-2 text-muted-foreground">{t("contact.body")}</p>
            <a href={mail} className="link-arrow mt-1">
              <Mail aria-hidden="true" className="size-4" />
              {t("contact.write")}
            </a>
          </section>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <CalendarDays aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("reload")}
          </p>
          <p className={cn("flex items-start gap-2 text-xs text-muted-foreground")}>
            <Users aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
            {t("travelersNote", { count: formatNumber(locale, view.adults + view.children + view.infants) })}
          </p>
        </div>
      </div>
    </div>
  )
}
