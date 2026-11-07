"use client"

import { Copy, Gift, Receipt, RotateCcw, Sparkles, Wallet as WalletIcon } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"

import { AccountGate, AccountPageHead, Bone, useAccountMoney } from "@/components/account/parts"
import { DocumentButton } from "@/components/site/checkout/document-buttons"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { balanceDueOf, tripsOf } from "@/lib/account/trips"
import { useTripCatalog } from "@/lib/account/use-account"
import { addDays, type ISODate } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { copyText } from "@/lib/copy-text"
import { formatDay } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import type { Refund } from "@/lib/schemas/commerce"
import { cn } from "@/lib/utils"

import { Transactions, type TransactionRow } from "./transactions"
import { Wallet } from "./wallet"

/**
 * A refund's road (§9.5), from P2a.11's promise: asked, reviewed within two working days, sent, then in the bank five to ten working
 * days later. The dates are when each step is due or was done, never a claim about what a bank did.
 */
function refundSteps(refund: Refund) {
  const asked = refund.requestedAt.slice(0, 10) as ISODate
  const decided = refund.processedAt?.slice(0, 10) as ISODate | undefined
  return [
    { id: "asked", on: asked, state: "done" },
    { id: "reviewed", on: decided ?? addDays(asked, 2), state: decided ? "done" : "now" },
    { id: "sent", on: decided ?? null, state: refund.status === "completed" ? "done" : refund.status === "rejected" ? "stopped" : "next" },
    { id: "bank", on: decided ? addDays(decided, 14) : null, state: refund.status === "completed" ? "now" : "next" },
  ] as const
}

function Refunds({ refunds, titles }: { refunds: Refund[]; titles: Map<string, string> }) {
  const t = useTranslations("account.payments.refunds")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  return (
    <section className="account-card grid grid-cols-1 content-start gap-3" aria-labelledby="refunds-title" data-refunds={refunds.length}>
      <h2 id="refunds-title" className="type-h4 flex items-center gap-2">
        <RotateCcw aria-hidden="true" className="size-4 text-primary-text" />
        {t("title")}
      </h2>
      {refunds.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground" data-empty="refunds">
          {t("none")}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4">
          {refunds.map((refund) => (
            <li key={refund.id} className="grid grid-cols-1 gap-2" data-refund={refund.id} data-refund-status={refund.status}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-[0.875rem] font-medium">{titles.get(refund.bookingId) ?? refund.bookingId}</p>
                <p className="text-[0.9375rem] font-semibold tabular-nums">{money(refund.amountCents)}</p>
              </div>
              <ol className="refund-steps" aria-label={t("stepsLabel")}>
                {refundSteps(refund).map((step) => (
                  <li key={step.id} data-state={step.state}>
                    <span className="refund-dot" aria-hidden="true" />
                    <span className="text-[0.8125rem] font-medium">{t(`steps.${step.id}`)}</span>
                    <span className="text-xs text-muted-foreground">{step.state === "stopped" ? t("rejected") : step.on ? (step.state === "done" ? formatDay(locale, step.on) : t("by", { date: formatDay(locale, step.on) })) : step.id === "sent" || step.id === "bank" ? t(`hint.${step.id}`) : null}</span>
                  </li>
                ))}
              </ol>
              <p className="text-xs text-muted-foreground">{refund.reason[locale]}</p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </section>
  )
}

function Invoices({ rows, titles }: { rows: AccountRows; titles: Map<string, string> }) {
  const t = useTranslations("account.payments.invoices")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const invoices = [...rows.invoices].sort((a, b) => b.issueDate.localeCompare(a.issueDate))
  return (
    <section className="account-card grid grid-cols-1 content-start gap-3" aria-labelledby="invoices-title" data-invoices={invoices.length}>
      <h2 id="invoices-title" className="type-h4 flex items-center gap-2">
        <Receipt aria-hidden="true" className="size-4 text-primary-text" />
        {t("title")}
      </h2>
      {invoices.length === 0 ? (
        <p className="text-[0.8125rem] text-muted-foreground" data-empty="invoices">
          {t("none")}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-1">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="flex flex-wrap items-center gap-3 border-b border-border py-2 last:border-b-0" data-invoice={invoice.id}>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.875rem] font-medium">{titles.get(invoice.bookingId) ?? invoice.bookingId}</p>
                <p className="text-xs text-muted-foreground">
                  <bdi dir="ltr">{invoice.id}</bdi>
                  {separator(locale)}
                  {formatDay(locale, invoice.issueDate)}
                  {invoice.voided ? `${separator(locale)}${t("voided")}` : ""}
                </p>
              </div>
              <span className="text-[0.875rem] font-semibold tabular-nums">{money(invoice.totalCents)}</span>
              <DocumentButton reference={invoice.bookingId} kind="invoice" label={t("download")} ariaLabel={t("downloadOf", { id: invoice.id })} making={t("making")} failed={t("failed")} compact />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Gift cards held (sent to this person's e-mail, or bought with points) with what's left on them, and the ones they sent. */
function GiftCards({ rows, today }: { rows: AccountRows; today: string }) {
  const t = useTranslations("account.payments.gifts")
  const locale = useLocale() as Locale
  const { money } = useAccountMoney()
  const email = rows.customer?.email.trim().toLowerCase() ?? ""
  const held = rows.giftCards.filter((card) => card.recipientEmail.trim().toLowerCase() === email)
  const sent = rows.giftCards.filter((card) => card.recipientEmail.trim().toLowerCase() !== email)
  const spent = (id: string) => rows.payments.filter((payment) => payment.giftCardId === id && payment.status === "succeeded").reduce((sum, payment) => sum + payment.amountCents, 0)
  const cards = held.map((card) => ({ card, left: Math.max(0, card.initialCents - spent(card.id)), expired: card.expiresAt < today, points: rows.rewards.some((row) => row.redemption?.giftCardId === card.id) }))
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="gifts-title" data-gift-cards={held.length}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="gifts-title" className="type-h3">
            {t("title")}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{t("lead")}</p>
        </div>
        <IntentLink href="/gift-cards" className={buttonVariants({ variant: "outline", className: "h-10" })}>
          <Gift aria-hidden="true" className="size-4" />
          {t("buy")}
        </IntentLink>
      </div>
      {cards.length === 0 ? (
        <div className="account-card flex flex-wrap items-center justify-between gap-3" data-empty="gift-cards">
          <p className="max-w-prose text-[0.875rem] text-muted-foreground">{t("none")}</p>
          <IntentLink href={"/account/rewards" as never} className={buttonVariants({ className: "h-10" })}>
            <Sparkles aria-hidden="true" className="size-4" />
            {t("usePoints")}
          </IntentLink>
        </div>
      ) : (
        <ul className="gift-list">
          {cards.map(({ card, left, expired, points }) => (
            <li key={card.id} className={cn("account-card gift-item", expired && "opacity-70")} data-gift={card.id}>
              <div className="flex items-start justify-between gap-2">
                <p className="text-[0.8125rem] text-muted-foreground">{points ? t("fromPoints") : t("received")}</p>
                <p className="text-[1.25rem] font-semibold tabular-nums" data-gift-left={left}>
                  {money(left)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <code dir="ltr" className="gift-code" data-gift-code="">
                  {card.code}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10"
                  aria-label={t("copy")}
                  onClick={async () => {
                    if (await copyText(card.code)) toast.success(t("copied"))
                  }}
                >
                  <Copy aria-hidden="true" className="size-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{expired ? t("expired") : t("until", { date: formatDay(locale, card.expiresAt), of: money(card.initialCents) })}</p>
            </li>
          ))}
        </ul>
      )}
      {sent.length ? <p className="text-xs text-muted-foreground">{t("sent", { count: sent.length })}</p> : null}
    </section>
  )
}

function Payments({ rows, customerId, initial }: { rows: AccountRows; customerId: string; initial: Record<"status" | "method" | "trip", string | null> }) {
  const t = useTranslations("account.payments")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  const { money } = useAccountMoney()
  const [filter, setFilter] = useUrlFilters(["status", "method", "trip"] as const, initial)
  const trips = tripsOf(rows, catalog.data, today)
  const titles = new Map(trips.map((trip) => [trip.booking.id, trip.tour?.title ?? trip.booking.id]))
  const history: TransactionRow[] = rows.payments.map((payment) => ({ ...payment, trip: titles.get(payment.bookingId) ?? payment.bookingId }))
  const paid = rows.payments.filter((payment) => payment.status === "succeeded").reduce((sum, payment) => sum + payment.amountCents, 0)
  const due = trips
    .filter((trip) => trip.phase === "upcoming")
    .flatMap((trip) => {
      const on = balanceDueOf(trip)
      return on ? [{ trip, on }] : []
    })
    .sort((a, b) => a.on.localeCompare(b.on))[0]
  const email = rows.customer?.email.trim().toLowerCase() ?? ""
  const credit = rows.giftCards
    .filter((card) => card.recipientEmail.trim().toLowerCase() === email && card.expiresAt >= today)
    .reduce((sum, card) => sum + Math.max(0, card.initialCents - rows.payments.filter((payment) => payment.giftCardId === card.id && payment.status === "succeeded").reduce((total, payment) => total + payment.amountCents, 0)), 0)
  return (
    <div className="account-page" data-payments-page="">
      <AccountPageHead title={t("title")} lead={t("lead")} />
      <div className="pay-tiles">
        <section className="account-card pay-tile" data-tile="paid">
          <p className="text-[0.8125rem] text-muted-foreground">{t("tiles.paid")}</p>
          <p className="pay-tile-value">{money(paid)}</p>
          <p className="text-xs text-muted-foreground">{t("tiles.paidNote", { count: trips.length })}</p>
        </section>
        <section className="account-card pay-tile" data-tile="due">
          <p className="text-[0.8125rem] text-muted-foreground">{t("tiles.due")}</p>
          <p className="pay-tile-value">{money(due ? due.trip.money.dueCents : 0)}</p>
          <p className="text-xs text-muted-foreground">{due ? t("tiles.dueOn", { date: formatDay(locale, due.on), trip: due.trip.tour?.title ?? due.trip.booking.id }) : t("tiles.nothingDue")}</p>
          {due ? (
            <IntentLink href={`/account/trips/${due.trip.booking.id}?tab=payments` as never} className={buttonVariants({ className: "mt-auto h-10" })} data-tile-pay="">
              {t("tiles.pay")}
            </IntentLink>
          ) : null}
        </section>
        <section className="account-card pay-tile" data-tile="credit">
          <p className="text-[0.8125rem] text-muted-foreground">{t("tiles.credit")}</p>
          <p className="pay-tile-value" data-credit={credit}>
            {money(credit)}
          </p>
          <p className="text-xs text-muted-foreground">{t("tiles.creditNote")}</p>
          <IntentLink href={"/account/rewards" as never} className={buttonVariants({ variant: "outline", className: "mt-auto h-10" })}>
            <WalletIcon aria-hidden="true" className="size-4" />
            {t("tiles.earn")}
          </IntentLink>
        </section>
      </div>
      <Wallet cards={rows.savedMethods} today={today} customerId={customerId} />
      <Transactions rows={history} filter={filter} setFilter={(change) => setFilter(change)} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Invoices rows={rows} titles={titles} />
        <Refunds refunds={[...rows.refunds].sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))} titles={titles} />
      </div>
      <GiftCards rows={rows} today={today} />
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <div className="pay-tiles">
        {[0, 1, 2].map((key) => (
          <Bone key={key} className="h-36 w-full" />
        ))}
      </div>
      <Bone className="h-56 w-full" />
      <Bone className="h-80 w-full" />
    </div>
  )
}

/** §9.5, row 38. */
export function PaymentsPage({ initial }: { initial: Record<"status" | "method" | "trip", string | null> }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Payments rows={rows} customerId={customerId} initial={initial} />}</AccountGate>
}
