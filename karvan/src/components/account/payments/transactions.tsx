"use client"

import { ArrowDown, ArrowUp, ChevronsUpDown, SlidersHorizontal, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useState } from "react"

import { useAccountMoney } from "@/components/account/parts"
import { DocumentButton } from "@/components/site/checkout/document-buttons"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { formatInstant } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import type { Payment } from "@/lib/schemas/commerce"
import { cn } from "@/lib/utils"

const Filters = lazy(() => import("./transaction-filters"))

export type TransactionFilter = { status: string | null; method: string | null; trip: string | null }
export type TransactionRow = Payment & { trip: string }
type SortKey = "date" | "amount"

/**
 * §9.5's transaction history. A plain table that sorts by date or amount, not the console's DataTable: P7a builds that, and a traveler's
 * few dozen rows don't need virtualising, column pinning or bulk actions (DECISIONS P6b.5). A row opens its trip's payments; the
 * receipt button is its own. Under 48rem each row is a card. Filters arrive when asked for.
 */
export function Transactions({ rows, filter, setFilter }: { rows: TransactionRow[]; filter: TransactionFilter; setFilter: (change: Partial<TransactionFilter>) => void }) {
  const t = useTranslations("account.payments.history")
  const locale = useLocale() as Locale
  const router = useRouter()
  const { money } = useAccountMoney()
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "date", desc: true })
  const [showFilters, setShowFilters] = useState(Boolean(filter.status || filter.method || filter.trip))
  const shown = rows
    .filter((row) => (!filter.status || row.status === filter.status) && (!filter.method || row.method === filter.method) && (!filter.trip || row.bookingId === filter.trip))
    .sort((a, b) => {
      const order = sort.key === "date" ? a.createdAt.localeCompare(b.createdAt) : a.amountCents - b.amountCents
      return sort.desc ? -order : order
    })
  const active = [filter.status, filter.method, filter.trip].filter(Boolean).length
  const header = (key: SortKey, label: string) => {
    const on = sort.key === key
    const Icon = !on ? ChevronsUpDown : sort.desc ? ArrowDown : ArrowUp
    return (
      <th scope="col" aria-sort={on ? (sort.desc ? "descending" : "ascending") : "none"} className={key === "amount" ? "text-end" : undefined}>
        {/* Amounts sort largest first on the first press, dates newest first: what someone looking at money wants. */}
        <button type="button" className="tx-sort" onClick={() => setSort({ key, desc: on ? !sort.desc : true })} data-sort={key}>
          {label}
          <Icon aria-hidden="true" className="size-3.5" />
        </button>
      </th>
    )
  }
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="history-title" data-history={shown.length}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="history-title" className="type-h3">
            {t("title")}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-muted-foreground" aria-live="polite">
            {t("count", { count: shown.length, all: rows.length })}
          </p>
        </div>
        <Button type="button" variant="outline" className="h-10" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)} onPointerEnter={() => void import("./transaction-filters")} data-filters-open="">
          <SlidersHorizontal aria-hidden="true" className="size-4" />
          {t("filters")}
          {active ? <span className="account-count">{active}</span> : null}
        </Button>
      </div>
      {showFilters ? (
        <Suspense fallback={<div className="h-11" />}>
          <Filters rows={rows} filter={filter} setFilter={setFilter} />
        </Suspense>
      ) : null}
      {shown.length === 0 ? (
        <div className="account-card flex flex-wrap items-center justify-between gap-3" data-empty="history">
          <p className="text-[0.875rem] text-muted-foreground">{rows.length ? t("noMatch") : t("none")}</p>
          {rows.length ? (
            <Button type="button" variant="outline" className="h-10" onClick={() => setFilter({ status: null, method: null, trip: null })}>
              <X aria-hidden="true" className="size-4" />
              {t("clear")}
            </Button>
          ) : null}
        </div>
      ) : (
        <div className="account-card tx-card">
          <table className="tx-table">
            <caption className="sr-only">{t("caption")}</caption>
            <thead>
              <tr>
                {header("date", t("columns.date"))}
                <th scope="col">{t("columns.trip")}</th>
                <th scope="col">{t("columns.method")}</th>
                <th scope="col">{t("columns.status")}</th>
                {header("amount", t("columns.amount"))}
                <th scope="col">
                  <span className="sr-only">{t("columns.receipt")}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.id}
                  className="tx-row"
                  data-payment={row.id}
                  data-status={row.status}
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest("button, a")) return
                    router.push(`/account/trips/${row.bookingId}?tab=payments` as never)
                  }}
                >
                  <td data-label={t("columns.date")}>{formatInstant(locale, row.createdAt, { dateStyle: "medium" })}</td>
                  <td data-label={t("columns.trip")}>
                    <IntentLink href={`/account/trips/${row.bookingId}?tab=payments` as never} className="tx-trip">
                      <span className="block truncate font-medium">{row.trip}</span>
                      <span className="block text-xs text-muted-foreground">
                        {t(`kinds.${row.kind}`)}
                        {separator(locale)}
                        <bdi dir="ltr">{row.bookingId}</bdi>
                      </span>
                    </IntentLink>
                  </td>
                  <td data-label={t("columns.method")}>
                    <bdi>{row.method === "card" ? `${t("methods.card")} ${row.reference.replace(/^.*?(\d{4})$/, "•••• $1")}` : t(`methods.${row.method}`)}</bdi>
                  </td>
                  <td data-label={t("columns.status")}>
                    <span className={cn("account-chip", row.status === "succeeded" ? "bg-success-soft text-success-text" : row.status === "pending" ? "bg-warning-soft text-warning-text" : "bg-destructive-soft text-destructive-text")}>{t(`statuses.${row.status}`)}</span>
                  </td>
                  <td data-label={t("columns.amount")} className="text-end font-semibold tabular-nums">
                    {money(row.amountCents)}
                  </td>
                  <td className="tx-receipt">
                    {row.status === "succeeded" ? <DocumentButton reference={row.bookingId} kind="receipt" payment={row.id} label={t("receipt")} ariaLabel={t("receiptOf", { date: formatInstant(locale, row.createdAt, { dateStyle: "medium" }) })} making={t("making")} failed={t("docFailed")} compact /> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
