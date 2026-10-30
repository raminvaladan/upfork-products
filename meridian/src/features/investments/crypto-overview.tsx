"use client"

import { Plus } from "lucide-react"

import { EntityLogo } from "@/components/kit/entity-logo"
import { ExportMenu } from "@/components/kit/export-menu"
import { ListRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { ErrorState, SkeletonLines } from "@/components/kit/states"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { useHoldingControls } from "@/features/investments/holding-controls"
import { HoldingsTable } from "@/features/investments/holdings-table"
import { LiveIndicator, useLiveBook } from "@/features/investments/live"
import { BookKpis, Concentration, DistributionCard, MoversCard, PerformanceCard, WatchlistCard, partsOf } from "@/features/investments/sections"
import { livePrice } from "@/hooks/use-live-quotes"
import { cryptoBook, type CryptoPosition } from "@/lib/data/selectors"
import { formatPercent, formatQuantity } from "@/lib/format"
import { useCrypto } from "@/lib/queries/investments"

/**
 * Crypto (§12.12): coins around the clock — KPIs and the performance chart from the same live book (D19: the chart's
 * Invested equals the KPI), allocation by category as a donut, coins as ranked bars (not a radar, D30), watchlist,
 * movers and the holdings with adaptive price precision (D18: a sub-cent average price keeps its digits).
 */
export function CryptoOverview() {
  const query = useCrypto()
  const positions = query.data?.positions
  const controls = useHoldingControls("crypto", positions)

  const csv = () =>
    positions && {
      title: "Crypto holdings",
      header: ["Coin", "Symbol", "Category", "Quantity", "Avg. price", "Invested", "Price", "Current value", "Weight %", "Total return"],
      rows: positions.map((item) => {
        const price = livePrice(item.id, item.price)
        return [item.name, item.symbol, item.holding.category, item.quantity, item.avgPrice, item.invested, price, Math.round(price * item.quantity * 100) / 100, Number(item.weight.toFixed(2)), Math.round((price * item.quantity - item.invested) * 100) / 100]
      }),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Crypto"
        description="Coins and tokens, trading around the clock."
        meta={
          <>
            <LiveIndicator detail="24/7 · prices delayed 15 min" />
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <UpdatedMeta />
          </>
        }
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={controls.openAdd}>
              <Plus strokeWidth={1.75} />
              Add investment
            </Button>
          </>
        }
        className="mb-1"
      />

      <CryptoKpis positions={positions} loading={query.isPending} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:gap-5">
        <CryptoPerformance positions={positions} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} className="md:col-span-2 xl:col-span-8" />
        <Allocation positions={positions} loading={query.isPending} error={query.error} className="md:col-span-2 xl:col-span-4" />
        <Coins positions={positions} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={controls.openDetail} className="xl:col-span-6" />
        <WatchlistCard kind="crypto" dayLabel="24h" onBuy={controls.buyWatched} className="xl:col-span-6" />
        <Movers kind="gainers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-6" />
        <Movers kind="losers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-6" />
      </div>

      <HoldingsTable
        book="crypto"
        positions={positions}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        onOpen={controls.openDetail}
        onAction={controls.onRowAction}
        onAdd={controls.openAdd}
        highlightId={controls.highlight}
      />
      {controls.overlays}
    </div>
  )
}

type SectionProps = { positions: CryptoPosition[] | undefined; loading: boolean; error?: unknown; onRetry?: () => void; className?: string }

function CryptoKpis({ positions, loading }: SectionProps) {
  const book = useLiveBook("crypto", positions, cryptoBook)
  return <BookKpis book="crypto" summary={book} loading={loading} unit="coins" dayLabel="24h P&L" dayVersus="vs 24 hours ago" />
}

function CryptoPerformance({ positions, loading, error, onRetry, className }: SectionProps) {
  const book = useLiveBook("crypto", positions, cryptoBook)
  return <PerformanceCard book="crypto" summary={book} loading={loading} error={error} onRetry={onRetry} session={false} className={className} />
}

/** Allocation by category (§12.12): a donut in slots 1–4 + Other; the centre shows the hovered slice and its coin count. */
function Allocation({ positions, loading, error, className }: SectionProps) {
  const book = useLiveBook("crypto", positions, cryptoBook)
  return (
    <DistributionCard
      title="Allocation distribution"
      description="By category, by current value"
      parts={partsOf(book?.categories ?? [], { unit: ["coin", "coins"] })}
      forms={["donut"]}
      height={232}
      footer={
        book && (
          <span className="text-small text-muted-foreground">
            {book.positions.length} coins in {book.categories.length} categories · largest {book.categories[0]?.name} {formatPercent(book.categories[0]?.share ?? 0)}
          </span>
        )
      }
      loading={loading}
      error={error}
      centerLabel="Crypto"
      className={className}
    />
  )
}

/** Coin distribution (§12.12, fixes D30): the four largest coins and Other as ranked rows with their logo, value and share. */
function Coins({ positions, loading, error, onRetry, onOpen, className }: SectionProps & { onOpen: (position: CryptoPosition) => void }) {
  const book = useLiveBook("crypto", positions, cryptoBook)
  const parts = partsOf(book?.coins ?? [], { unit: ["coin", "coins"] })
  const largest = Math.max(...parts.map((part) => part.value), 1)
  return (
    <SectionCard title="Coin distribution" description="The largest coins by current value" className={className} footer={book && <Concentration positions={book.positions} />} data-slot="coins">
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !book ? (
        <SkeletonLines lines={5} />
      ) : (
        <ul className="flex flex-1 flex-col justify-between">
          {(book.coins ?? []).map((entry, index) => {
            const position = book.positions.find((item) => item.name === entry.name)
            return (
              <li key={entry.name}>
                <ListRow
                  onClick={position && (() => onOpen(position))}
                  leading={<EntityLogo name={entry.name} initials={entry.name === "Other" ? `+${entry.count}` : undefined} size="md" />}
                  title={entry.name}
                  subtitle={position ? <span className="font-mono">{position.symbol} · {formatQuantity(position.quantity)}</span> : `${entry.count} coins`}
                  value={<Money value={entry.value} compact />}
                  secondary={formatPercent(entry.share)}
                  below={<Meter value={entry.value} max={largest} segments={[{ value: entry.value, color: parts[index].color, label: entry.name }]} className="mt-1.5" ariaLabel={`${entry.name}: ${formatPercent(entry.share)}`} />}
                />
              </li>
            )
          })}
        </ul>
      )}
    </SectionCard>
  )
}

function Movers({ kind, positions, loading, onOpen, className }: SectionProps & { kind: "gainers" | "losers"; onOpen: (position: CryptoPosition) => void }) {
  const book = useLiveBook("crypto", positions, cryptoBook)
  return <MoversCard title={kind === "gainers" ? "Top gainers" : "Top losers"} kind={kind} rows={book?.[kind]} loading={loading} onOpen={(position) => onOpen(position as CryptoPosition)} className={className} />
}

