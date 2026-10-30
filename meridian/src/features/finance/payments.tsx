"use client"

import * as React from "react"

import { ChartValue } from "@/components/charts/chart-parts"
import { SplitBar, type Part } from "@/components/charts/part-to-whole"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { ListRow } from "@/components/kit/list-row"
import { SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartSlots } from "@/lib/colors"
import { sumBy } from "@/lib/data/seed"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useProcessing } from "@/lib/queries/cash"
import { useComparisonLabel } from "@/lib/queries/client"

/**
 * §12.1 row 4, the reference's e-commerce widgets re-framed for finance (D1): payment channels (fixes D2 — real,
 * reconciled counts with units) and the counterparties that carry the most transactions.
 */

const channelNames = { card: "Card", bank: "Bank transfer", wallet: "Digital wallet" } as const

type Processing = NonNullable<ReturnType<typeof useProcessing>["data"]>

export function PaymentChannels({ className }: { className?: string }) {
  const { period, range } = useWorkspace()
  const versus = useComparisonLabel()
  const query = useProcessing()
  const [open, setOpen] = React.useState(false)
  const data = query.data
  const parts: Part[] = (data?.channels ?? []).map((channel, index) => ({ key: channel.key, label: channelNames[channel.key], value: channel.count, color: chartSlots[index] }))

  return (
    <SectionCard
      title="Payment channels"
      description={`Payments processed, ${periodPhrase(period, range)}`}
      className={className}
      actions={
        <Button variant="ghost" size="sm" className="h-8" disabled={!data} onClick={() => setOpen(true)}>
          Details
        </Button>
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : !data ? (
        <div className="flex flex-col gap-5" aria-hidden>
          <Skeleton className="h-9 w-36" />
          <Skeleton className="h-2 w-full rounded-full" />
          <SkeletonLines lines={3} />
        </div>
      ) : data.total === 0 ? (
        <EmptyState compact title="No payments in this period" />
      ) : (
        <div className="flex flex-1 flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-caption text-muted-foreground">Total payments</span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-kpi text-foreground tabular-nums">{formatNumber(data.total, { compact: true })}</span>
              {data.totalChange != null && <Delta value={data.totalChange} intent="higher-is-better" suffix={versus} />}
            </div>
          </div>
          <SplitBar parts={parts} kind="number" size="lg" legend={false} label="Payments by channel" />
          <ul className="grid grid-cols-3 gap-3">
            {data.channels.map((channel, index) => (
              <li key={channel.key} className="flex min-w-0 flex-col gap-1">
                <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                  <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: chartSlots[index] }} />
                  <span className="truncate">{channelNames[channel.key]}</span>
                </span>
                <span className="text-body-strong text-foreground tabular-nums">{formatPercent(channel.share, { decimals: 0 })}</span>
                <span className="flex flex-wrap items-center gap-1 text-caption text-muted-foreground tabular-nums">
                  {formatNumber(channel.count, { compact: true })}
                  {channel.change != null && <Delta value={channel.change} intent="higher-is-better" decimals={0} />}
                </span>
              </li>
            ))}
          </ul>
          <PaymentDays days={data.paymentDays} busiest={data.busiest?.date} />
          <dl className="flex flex-col divide-y border-t text-small">
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Payment volume</dt>
              <dd className="text-body-strong">
                <Money value={data.volume} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-3 py-2.5">
              <dt className="text-muted-foreground">Average ticket</dt>
              <dd className="text-body-strong">
                <Money value={data.averageTicket} />
              </dd>
            </div>
            {data.busiest && (
              <div className="flex items-baseline justify-between gap-3 pt-2.5">
                <dt className="text-muted-foreground">Busiest day</dt>
                <dd className="text-body-strong tabular-nums">
                  {formatDate(data.busiest.date, "short")} · {formatNumber(data.busiest.count)}
                </dd>
              </div>
            )}
          </dl>
        </div>
      )}
      {data && <ChannelSheet open={open} onOpenChange={setOpen} data={data} versus={versus} />}
    </SectionCard>
  )
}

/**
 * Payments per day over the period as a strip of bars that takes the card's spare height (the row is as tall as its
 * longest card), the busiest day in slot 1. Each bar names its day and count.
 */
function PaymentDays({ days, busiest }: { days: { date: string; value: number }[]; busiest?: string }) {
  const max = Math.max(1, ...days.map((day) => day.value))
  if (days.length < 2) return null
  return (
    <figure className="flex min-h-20 flex-1 flex-col gap-2">
      <figcaption className="flex items-baseline justify-between gap-3 text-caption text-muted-foreground">
        <span>Payments per day</span>
        <span className="tabular-nums">
          {formatDate(days[0]!.date, "short")} – {formatDate(days[days.length - 1]!.date, "short")}
        </span>
      </figcaption>
      <ul className="flex min-h-14 flex-1 items-end gap-px" aria-label="Payments per day">
        {days.map((day) => (
          <li
            key={day.date}
            title={`${formatDate(day.date, "medium")} · ${formatNumber(day.value)} payments`}
            className="flex h-full flex-1 items-end"
          >
            <span
              className="block w-full rounded-t-xs"
              style={{ height: `${Math.max(4, (day.value / max) * 100)}%`, background: day.date === busiest ? "var(--chart-1)" : "var(--chart-other)" }}
            />
            <span className="sr-only">
              {formatDate(day.date, "medium")}: {formatNumber(day.value)} payments
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}

function ChannelSheet({ open, onOpenChange, data, versus }: { open: boolean; onOpenChange: (open: boolean) => void; data: Processing; versus: string }) {
  const previousTotal = sumBy(data.channels, (channel) => channel.previous)
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
        <SheetHeader className="border-b p-5">
          <SheetTitle className="text-h2">Payment channels</SheetTitle>
          <SheetDescription>Payments by channel, {versus.replace(/^vs /, "compared with ")}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-6 overflow-y-auto p-5">
          <dl className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <dt className="text-caption text-muted-foreground">Payments</dt>
              <dd className="text-kpi tabular-nums">{formatNumber(data.total)}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-caption text-muted-foreground">Average ticket</dt>
              <dd className="text-kpi tabular-nums">
                <ChartValue value={data.averageTicket} kind="money" />
              </dd>
            </div>
          </dl>
          <table className="w-full text-small tabular-nums">
            <caption className="sr-only">Payments by channel</caption>
            <thead className="bg-muted/60 text-caption text-muted-foreground">
              <tr>
                <th scope="col" className="rounded-l-md px-3 py-2 text-left font-medium">Channel</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Payments</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Share</th>
                <th scope="col" className="rounded-r-md px-3 py-2 text-right font-medium">Change</th>
              </tr>
            </thead>
            <tbody>
              {data.channels.map((channel, index) => (
                <tr key={channel.key} className="border-b">
                  <th scope="row" className="px-3 py-2.5 text-left font-normal">
                    <span className="flex items-center gap-2">
                      <span aria-hidden className="size-2 rounded-sm" style={{ background: chartSlots[index] }} />
                      {channelNames[channel.key]}
                    </span>
                  </th>
                  <td className="px-3 py-2.5 text-right">{formatNumber(channel.count)}</td>
                  <td className="px-3 py-2.5 text-right">{formatPercent(channel.share)}</td>
                  <td className="px-3 py-2.5 text-right">{channel.change != null ? <Delta value={channel.change} intent="higher-is-better" /> : "—"}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="px-3 py-2.5 text-left text-body-strong">Total</th>
                <td className="px-3 py-2.5 text-right text-body-strong">{formatNumber(data.total)}</td>
                <td className="px-3 py-2.5 text-right text-muted-foreground">100%</td>
                <td className="px-3 py-2.5 text-right">{data.totalChange != null ? <Delta value={data.totalChange} intent="higher-is-better" /> : "—"}</td>
              </tr>
            </tfoot>
          </table>
          <p className="text-caption text-muted-foreground">
            Same days before: {formatNumber(previousTotal)} payments. Volume this period <ChartValue value={data.volume} kind="money" compact className="text-foreground" />.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  )
}

type Counterparty = Processing["counterparties"][number]

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function TopCounterparties({ className }: { className?: string }) {
  const { period, range } = useWorkspace()
  const versus = useComparisonLabel()
  const query = useProcessing()
  const [open, setOpen] = React.useState<Counterparty | null>(null)
  const list = query.data?.counterparties.slice(0, 5) ?? []
  // the counterparties split the same payments as Payment channels: this is its "Total payments"
  const total = sumBy(query.data?.counterparties ?? [], (item) => item.count)
  return (
    <SectionCard
      title="Top counterparties by volume"
      description={`Payments, ${periodPhrase(period, range)}`}
      className={className}
      footer={
        query.data && (
          <span className="text-small text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{formatNumber(total, { compact: true })}</span> payments through {query.data.counterparties.length} counterparties
          </span>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !list.length || total === 0 ? (
        <EmptyState compact title="No payments in this period" />
      ) : (
        <div className="flex flex-col gap-1">
          {list.map((item) => (
            <ListRow
              key={item.id}
              onClick={() => setOpen(item)}
              logoName={item.name}
              title={item.name}
              subtitle={item.category}
              value={`${formatNumber(item.count, { compact: true })} payments`}
              secondary={item.change != null && <Delta value={item.change} intent="higher-is-better" decimals={0} />}
            />
          ))}
        </div>
      )}
      <Sheet open={Boolean(open)} onOpenChange={(next) => !next && setOpen(null)}>
        <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-md">
          {open && (
            <>
              <SheetHeader className="flex-row items-center gap-3 border-b p-5">
                <EntityLogo name={open.name} size="md" />
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate text-h2">{open.name}</SheetTitle>
                  <SheetDescription>{open.category}</SheetDescription>
                </div>
              </SheetHeader>
              <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-3 p-5 text-small">
                <dt className="text-muted-foreground">{capitalize(periodPhrase(period, range))}</dt>
                <dd className="tabular-nums">{formatNumber(open.count)} payments</dd>
                <dt className="text-muted-foreground">Same days before</dt>
                <dd className="tabular-nums">{formatNumber(open.previousCount)} payments</dd>
                <dt className="text-muted-foreground">Change</dt>
                <dd>{open.change != null ? <Delta value={open.change} intent="higher-is-better" suffix={versus} /> : "—"}</dd>
                <dt className="text-muted-foreground">Share of payments</dt>
                <dd className="tabular-nums">{formatPercent((open.count / total) * 100)} of all {formatNumber(total)}</dd>
                <dt className="text-muted-foreground">Channel</dt>
                <dd>{channelNames[open.channel]}</dd>
              </dl>
            </>
          )}
        </SheetContent>
      </Sheet>
    </SectionCard>
  )
}
