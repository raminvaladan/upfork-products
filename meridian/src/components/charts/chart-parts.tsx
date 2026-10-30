"use client"

import * as React from "react"

import type { ValueKind } from "@/components/charts/chart-utils"
import { Money } from "@/components/kit/money"
import { formatNumber, formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * The chart kit's shared pieces (§8.6, §8.7): one tooltip, one legend, one table view, one way to print a value.
 * Amounts go through <Money>, so privacy mode blurs them everywhere a chart prints one.
 */

/** A value as HTML: amounts through <Money> (privacy, muted cents off), percentages and counts as text. */
export function ChartValue({
  value,
  kind,
  compact = false,
  sign = false,
  decimals,
  className,
}: {
  value: number
  kind: ValueKind
  compact?: boolean
  sign?: boolean
  decimals?: number
  className?: string
}) {
  if (kind === "money") return <Money value={value} compact={compact} sign={sign} className={className} />
  if (kind === "price") return <Money value={value} precision="auto" sign={sign} className={className} />
  return (
    <span data-num className={cn("tabular-nums", className)}>
      {kind === "percent" ? formatPercent(value, { sign, decimals: decimals ?? 1 }) : formatNumber(value, { compact, sign, decimals })}
    </span>
  )
}

export type TooltipSeries = { key: string; label: string; color: string; kind?: ValueKind; dashed?: boolean }

type TooltipEntry = { dataKey?: unknown; value?: unknown; payload?: Record<string, unknown> }

/**
 * Tooltip content (§8.6): `bg-popover border shadow-md rounded-lg p-3`; the period as a muted caption; one row per
 * series (8px swatch, name, value right-aligned and tabular); a total row for stacks; an optional extra line.
 */
export function ChartTooltipContent({
  active,
  payload,
  label,
  series,
  kind = "money",
  total = false,
  labelFormatter,
  footer,
}: {
  active?: boolean
  payload?: readonly TooltipEntry[]
  label?: string | number
  series: TooltipSeries[]
  kind?: ValueKind
  /** Adds a "Total" row (stacked bars). */
  total?: boolean
  labelFormatter?: (label: string | number | undefined, row: Record<string, unknown> | undefined) => React.ReactNode
  /** A last line under the rows (a delta, a note), from the hovered datum. */
  footer?: (row: Record<string, unknown>) => React.ReactNode
}) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  const shown = series.filter((item) => payload.some((entry) => entry.dataKey === item.key))
  const sum = shown.reduce((acc, item) => acc + Number(row?.[item.key] ?? 0), 0)
  return (
    <div className="min-w-44 rounded-lg border bg-popover p-3 text-popover-foreground shadow-md">
      <p className="mb-2 text-caption text-muted-foreground">{labelFormatter ? labelFormatter(label, row) : label}</p>
      <div className="flex flex-col gap-1.5">
        {shown.map((item) => (
          <div key={item.key} className="flex items-center gap-2 text-small">
            <span
              aria-hidden
              className={cn("size-2 shrink-0 rounded-sm", item.dashed && "border border-dashed border-current bg-transparent")}
              style={item.dashed ? { color: item.color } : { background: item.color }}
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.label}</span>
            <ChartValue value={Number(row?.[item.key] ?? 0)} kind={item.kind ?? kind} className="font-medium text-foreground" />
          </div>
        ))}
        {total && shown.length > 1 && (
          <div className="mt-0.5 flex items-center gap-2 border-t pt-1.5 text-small">
            <span className="flex-1 text-muted-foreground">Total</span>
            <ChartValue value={sum} kind={kind} className="font-semibold text-foreground" />
          </div>
        )}
        {footer && row && <div className="mt-0.5 border-t pt-1.5 text-caption text-muted-foreground">{footer(row)}</div>}
      </div>
    </div>
  )
}

export type LegendItem = { key: string; label: string; color: string; value?: React.ReactNode; hidden?: boolean; dashed?: boolean }

/**
 * The legend above a plot (§8.6): left-aligned chips with swatch, label and an optional value. With `onToggle` a chip
 * hides or shows its series — the colour stays with the series either way.
 */
export function ChartLegend({ items, onToggle, className }: { items: LegendItem[]; onToggle?: (key: string) => void; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap items-center gap-1.5", className)} aria-label="Legend">
      {items.map((item) => {
        const swatch = (
          <span
            aria-hidden
            className={cn("size-2 shrink-0 rounded-sm", item.dashed && "border border-dashed border-current bg-transparent", item.hidden && "opacity-35")}
            style={item.dashed ? { color: item.color } : { background: item.color }}
          />
        )
        const content = (
          <>
            {swatch}
            <span className={cn("text-caption", item.hidden ? "text-muted-foreground line-through decoration-muted-foreground/60" : "text-foreground")}>{item.label}</span>
            {item.value !== undefined && <span className="text-caption text-muted-foreground tabular-nums">{item.value}</span>}
          </>
        )
        return (
          <li key={item.key}>
            {onToggle ? (
              <button
                type="button"
                aria-pressed={!item.hidden}
                onClick={() => onToggle(item.key)}
                className="inline-flex h-6 items-center gap-1.5 rounded-full border bg-card px-2.5 transition-colors duration-(--dur-fast) hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {content}
              </button>
            ) : (
              <span className="inline-flex h-6 items-center gap-1.5 rounded-full px-1">{content}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export type TableColumn = { key: string; label: string; kind?: ValueKind | "text" }

export type ChartTable = { columns: TableColumn[]; rows: Record<string, string | number>[] }

/** "View as table" (§8.6): the chart's data as an accessible table, amounts through <Money>. */
export function ChartTableView({ table, caption, className }: { table: ChartTable; caption: string; className?: string }) {
  return (
    // Focusable so a keyboard can scroll it (axe scrollable-region-focusable).
    <div role="region" aria-label={`${caption}: table`} tabIndex={0} className={cn("max-h-80 overflow-auto rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none", className)}>
      <table className="w-full text-small">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-muted text-caption text-muted-foreground">
          <tr>
            {table.columns.map((column, index) => (
              <th key={column.key} scope="col" className={cn("px-3 py-2 font-medium whitespace-nowrap", index === 0 ? "text-left" : "text-right")}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-t">
              {table.columns.map((column, index) => {
                const value = row[column.key]
                const numeric = typeof value === "number" && column.kind !== "text"
                return (
                  <td key={column.key} className={cn("px-3 py-2 whitespace-nowrap", index === 0 ? "text-left text-foreground" : "text-right text-foreground")}>
                    {numeric ? <ChartValue value={value} kind={(column.kind as ValueKind | undefined) ?? "number"} /> : (value ?? "—")}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
