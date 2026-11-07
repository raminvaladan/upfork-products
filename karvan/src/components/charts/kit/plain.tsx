"use client"

import type { ReactNode } from "react"

import { cn } from "@/lib/utils"

/**
 * The kit's charts without Recharts: small, exact, and cheap enough for every card. A sparkline is an SVG path; a funnel, a ranked list and a
 * heatmap are HTML, so their words wrap, mirror and read like text in both languages.
 */

/** A KPI's shape over the period, oldest first, drawn in the reading direction. `ghost` is the same shape a period before. */
export function Sparkline({ values, ghost, rtl, tone = "primary", className }: { values: readonly number[]; ghost?: readonly number[]; rtl: boolean; tone?: "primary" | "success" | "destructive"; className?: string }) {
  const width = 120
  const height = 32
  const all = [...values, ...(ghost ?? [])]
  const max = Math.max(...all, 1)
  const min = Math.min(...all, 0)
  const span = max - min || 1
  const path = (series: readonly number[]) =>
    series
      .map((value, index) => {
        const x = series.length === 1 ? width / 2 : (index / (series.length - 1)) * width
        const y = height - 2 - ((value - min) / span) * (height - 4)
        return `${index === 0 ? "M" : "L"}${(rtl ? width - x : x).toFixed(1)},${y.toFixed(1)}`
      })
      .join(" ")
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn("kit-spark", `is-${tone}`, className)} aria-hidden="true" data-chart-svg="">
      {ghost && ghost.length > 1 ? <path d={path(ghost)} className="kit-spark-ghost" /> : null}
      {values.length > 0 ? <path d={path(values)} className="kit-spark-line" /> : null}
    </svg>
  )
}

export type FunnelStepView = { id: string; label: string; count: string; share: number; step: string; drop: string | null }

/** Each step a bar as long as its share of the first; between steps, how many carried on and how many left (§10.3 row 5, P1's correct maths). */
export function FunnelBars({ steps, dropLabel }: { steps: readonly FunnelStepView[]; dropLabel: (drop: string) => string }) {
  return (
    <ol className="kit-funnel" data-kit-chart="funnel">
      {steps.map((step, index) => (
        <li key={step.id} className="kit-funnel-step" data-funnel-step={step.id}>
          <div className="kit-funnel-head">
            <span className="kit-funnel-label">{step.label}</span>
            <span className="kit-num font-semibold">{step.count}</span>
          </div>
          <div className="kit-funnel-track" aria-hidden="true">
            <span className="kit-funnel-bar" style={{ inlineSize: `${Math.max(step.share * 100, step.share > 0 ? 1.5 : 0)}%`, opacity: 1 - index * 0.12 }} />
          </div>
          {index > 0 ? (
            <p className="kit-funnel-meta">
              <span className="kit-num">{step.step}</span>
              {step.drop ? <span className="text-muted-foreground"> {dropLabel(step.drop)}</span> : null}
            </p>
          ) : null}
        </li>
      ))}
    </ol>
  )
}

export type BarListItem = { key: string; label: ReactNode; value: string; share: number; meta?: ReactNode; href?: string }

/** A ranked list with a bar under each name: top destinations, channels, anything with "how much of the whole". */
export function BarList({ items, className }: { items: readonly BarListItem[]; className?: string }) {
  return (
    <ol className={cn("kit-barlist", className)} data-kit-chart="barlist">
      {items.map((item) => (
        <li key={item.key} className="kit-barlist-row">
          <span className="kit-barlist-fill" style={{ inlineSize: `${Math.max(item.share * 100, 2)}%` }} aria-hidden="true" />
          <span className="kit-barlist-label">{item.label}</span>
          {item.meta ? <span className="kit-barlist-meta">{item.meta}</span> : null}
          <span className="kit-num kit-barlist-value">{item.value}</span>
        </li>
      ))}
    </ol>
  )
}

/** Steps of one hue from faint to full: lightness carries it, so it reads under colour-vision deficiency and in dark (P1.18). */
export const HEAT_STEPS = 5
export const heatStep = (share: number) => (share <= 0 ? 0 : Math.min(HEAT_STEPS, Math.ceil(share * HEAT_STEPS)))

/** A grid of rows by columns, each cell a share shown as a step and its number (the occupancy heatmap, §10.3 row 8). */
export function Heatmap({ rows, columns, caption, cellLabel, empty, rowHead }: { rows: readonly { key: string; label: ReactNode; cells: readonly ({ share: number; text: string; href?: string } | null)[] }[]; columns: readonly { key: string; label: string; long: string }[]; caption: string; cellLabel: (row: number, column: number) => string; empty: string; rowHead: string }) {
  return (
    <div className="kit-heat-wrap" tabIndex={0} role="region" aria-label={caption} data-kit-chart="heatmap">
      <table className="kit-heat">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="kit-heat-corner">
              <span className="sr-only">{rowHead}</span>
            </th>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="kit-heat-col">
                <abbr title={column.long} className="no-underline">
                  {column.label}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={row.key}>
              <th scope="row" className="kit-heat-row">
                {row.label}
              </th>
              {row.cells.map((cell, columnIndex) => (
                <td key={columnIndex} className="kit-heat-cell" data-step={cell ? heatStep(cell.share) : "none"} title={cell ? cellLabel(rowIndex, columnIndex) : empty}>
                  {cell ? (
                    <span className="kit-heat-value">
                      <span aria-hidden="true">{cell.text}</span>
                      <span className="sr-only">{cellLabel(rowIndex, columnIndex)}</span>
                    </span>
                  ) : (
                    <span className="sr-only">{empty}</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
