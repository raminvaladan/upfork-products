"use client"

import { Download, Image as ImageIcon, Table2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { createContext, useContext, useId, useRef, useState, type ReactNode } from "react"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { demoToday } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/**
 * The chart kit's frame (§14 "charts with accessible summaries and a view-as-table toggle"): every chart says what it shows in a sentence,
 * can be read as a table instead, and exports its numbers as CSV and its picture as PNG (both loaded on intent). P7g's reports and P7e's
 * finance reports use the same frame.
 */

export type ChartTableColumn = {
  id: string
  header: string
  kind?: "text" | "number" | "money" | "date" | "progress"
  align?: "start" | "end"
}
export type ChartTable = {
  columns: readonly ChartTableColumn[]
  rows: readonly Record<string, string | number | null>[]
  format: (columnId: string, value: string | number | null) => string
}

/** The direction a chart's axes read in: time runs right to left in Persian, and the value axis stands at the reading start (§13). */
export function useChartDir() {
  const locale = useLocale() as Locale
  const rtl = locale === "fa"
  return {
    rtl,
    reversed: rtl,
    valueSide: (rtl ? "right" : "left") as "left" | "right",
    otherSide: (rtl ? "left" : "right") as "left" | "right",
  }
}

/**
 * The frame's name, for the drawing inside it. Only a Recharts drawing is named as one picture (`role="img"`, from `chartPicture`): what sits beside
 * it in the frame, a legend of links or a list, stays itself, since a picture's children are presentational and a link in one is
 * `nested-interactive` (LESSONS P7a.8).
 */
const ChartName = createContext<string | null>(null)
export function useChartPicture() {
  const name = useContext(ChartName)
  return name ? ({ role: "img", "aria-label": name } as const) : {}
}

export function ChartFrame({
  name,
  summary,
  table,
  children,
  className,
  actions = true,
}: {
  /** File names and the table's caption: "Revenue and bookings". */
  name: string
  /** One or two sentences a screen reader hears and anyone can read under the chart. */
  summary: string
  table: ChartTable
  children: ReactNode
  className?: string
  actions?: boolean
}) {
  const t = useTranslations("admin.chart")
  const [asTable, setAsTable] = useState(false)
  const summaryId = useId()
  const figure = useRef<HTMLElement>(null)
  const exportCsv = async () => {
    const { buildCsv, downloadCsv } = await import("@/components/data-table/csv")
    const day = demoToday()
    downloadCsv(
      `karvan-${slug(name)}-${day}.csv`,
      buildCsv(
        table.columns.map((column) => ({
          header: column.header,
          kind: column.kind ?? "text",
          currency: column.kind === "money" ? "USD" : undefined,
          value: (row: Record<string, string | number | null>) => row[column.id] ?? null,
        })),
        table.rows,
      ),
    )
  }
  const exportPng = async () => {
    const svg = figure.current?.querySelector<SVGSVGElement>("svg.recharts-surface, svg[data-chart-svg]")
    if (!svg) return
    const { downloadSvgAsPng } = await import("./export")
    await downloadSvgAsPng(svg, `karvan-${slug(name)}.png`)
  }
  return (
    <figure
      ref={figure}
      className={cn("chart-frame", className)}
      aria-describedby={summaryId}
      data-chart-frame={slug(name)}
      data-chart-view={asTable ? "table" : "chart"}
    >
      {actions ? (
        <div className="chart-frame-tools">
          <button
            type="button"
            className="chart-tool"
            aria-pressed={asTable}
            onClick={() => setAsTable(!asTable)}
            data-chart-as-table=""
          >
            <Table2 aria-hidden="true" className="size-3.5" />
            {asTable ? t("asChart") : t("asTable")}
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className="chart-tool" aria-label={t("export", { name })} data-chart-export="">
              <Download aria-hidden="true" className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem className="min-h-9" onClick={() => void exportCsv()} data-chart-csv="">
                <Table2 aria-hidden="true" />
                {t("csv")}
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-9"
                onClick={() => void exportPng()}
                disabled={asTable}
                data-chart-png=""
              >
                <ImageIcon aria-hidden="true" />
                {t("png")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
      {asTable ? (
        <div className="chart-table-wrap" tabIndex={0} role="region" aria-label={name}>
          <table className="chart-table">
            <caption className="sr-only">{name}</caption>
            <thead>
              <tr>
                {table.columns.map((column) => (
                  <th key={column.id} scope="col" className={cn(column.align === "end" && "text-end")}>
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, index) => (
                <tr key={index}>
                  {table.columns.map((column) => (
                    <td key={column.id} className={cn("tabular-nums", column.align === "end" && "text-end")}>
                      {table.format(column.id, row[column.id] ?? null)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="chart-frame-body">
          <ChartName.Provider value={name}>{children}</ChartName.Provider>
        </div>
      )}
      <figcaption id={summaryId} className="chart-summary">
        {summary}
      </figcaption>
    </figure>
  )
}

const slug = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "") || "chart"

/** A tooltip in the kit's voice: the bucket's day in the reader's calendar, then each series with its colour and exact value. */
export function KitTooltip({
  active,
  label,
  rows,
}: {
  active?: boolean
  label: ReactNode
  rows: readonly { key: string; name: string; value: string; color: string; dashed?: boolean }[]
}) {
  if (!active || rows.length === 0) return null
  return (
    <div className="kit-tooltip" data-kit-tooltip="">
      <p className="kit-tooltip-label">{label}</p>
      <ul>
        {rows.map((row) => (
          <li key={row.key}>
            <span
              className={cn("kit-tooltip-swatch", row.dashed && "is-dashed")}
              style={{ color: row.color }}
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1 truncate">{row.name}</span>
            <span className="kit-num font-semibold">{row.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
