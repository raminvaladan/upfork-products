"use client"

import { useState } from "react"
import { BarChart3, Download, Info, Table2 } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/system/page"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export interface Column<R> {
  key: string
  label: string
  align?: "start" | "end"
  cell: (row: R) => React.ReactNode
  /** Raw value for the CSV (numbers unformatted, dates ISO). */
  csv: (row: R) => string | number
}

/** Downloads rows as CSV and confirms with a toast. */
export function downloadCsv<R>(name: string, columns: Array<Column<R>>, rows: R[]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "")
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const body = [columns.map((c) => esc(c.label)).join(","), ...rows.map((r) => columns.map((c) => esc(c.csv(r))).join(","))].join("\n")
  const file = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  const a = document.createElement("a")
  a.href = URL.createObjectURL(new Blob([body], { type: "text/csv;charset=utf-8" }))
  a.download = file
  a.click()
  URL.revokeObjectURL(a.href)
  toast.success(`Exported ${rows.length} row${rows.length === 1 ? "" : "s"}`, { description: file })
}

/** Info icon with the metric's definition (the wording in lib/data/selectors/metrics.ts). */
export function DefinitionTip({ label, definition }: { label: string; definition: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} role="img" aria-label={`How ${label} is calculated`} className="inline-flex text-faint-foreground hover:text-foreground">
          <Info className="size-3.5" />
        </span>
      </TooltipTrigger>
      <TooltipContent className="max-w-72">{definition}</TooltipContent>
    </Tooltip>
  )
}

/** A data table version of a chart: same rows, readable by screen readers and exportable. */
export function DataTableView<R>({ columns, rows, caption, maxHeight }: { columns: Array<Column<R>>; rows: R[]; caption: string; maxHeight?: number }) {
  return (
    <div className="overflow-auto rounded-[10px] border" style={{ maxHeight }}>
      <table className="w-full min-w-[420px] border-separate border-spacing-0 text-[12.5px]">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 z-[1]">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn("border-b bg-surface-sunken px-3 py-2 font-medium whitespace-nowrap text-muted-foreground", c.align === "end" ? "text-end" : "text-start")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} className={cn("border-b px-3 py-1.5 whitespace-nowrap", c.align === "end" ? "num text-end" : "text-start")}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Every report chart: title with its metric definition, "View as table" (the same data as an accessible table)
 * and CSV export of exactly what the chart shows.
 */
export function ChartCard<R>({
  title,
  description,
  definition,
  columns,
  rows,
  csvName,
  height = 260,
  children,
  footer,
  actions,
  className,
  empty = "No data in this period.",
}: {
  title: string
  description?: React.ReactNode
  definition: string
  columns: Array<Column<R>>
  rows: R[]
  csvName: string
  /** Chart height in px (the table view scrolls inside the same height). */
  height?: number | "auto"
  children: React.ReactNode
  footer?: React.ReactNode
  actions?: React.ReactNode
  className?: string
  empty?: string
}) {
  const [asTable, setAsTable] = useState(false)
  const hasData = rows.length > 0
  return (
    <Card
      className={cn("break-inside-avoid", className)}
      title={
        <span className="inline-flex items-center gap-1.5">
          {title}
          <DefinitionTip label={title} definition={definition} />
        </span>
      }
      description={description}
      actions={
        <div className="flex items-center gap-1 print:hidden">
          {actions}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-pressed={asTable} aria-label={asTable ? `Show ${title} as a chart` : `View ${title} as a table`} onClick={() => setAsTable((v) => !v)} disabled={!hasData}>
                {asTable ? <BarChart3 /> : <Table2 />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{asTable ? "View as chart" : "View as table"}</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Export ${title} as CSV`} onClick={() => downloadCsv(csvName, columns, rows)} disabled={!hasData}>
                <Download />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Export CSV</TooltipContent>
          </Tooltip>
        </div>
      }
    >
      {!hasData ? (
        <div className="flex items-center justify-center rounded-[10px] border border-dashed text-[13px] text-muted-foreground" style={{ height: height === "auto" ? 160 : height }}>
          {empty}
        </div>
      ) : asTable ? (
        <DataTableView columns={columns} rows={rows} caption={title} maxHeight={height === "auto" ? 360 : Math.max(220, height)} />
      ) : (
        <div style={height === "auto" ? undefined : { height }} className="min-w-0">
          {children}
        </div>
      )}
      {footer && <div className="mt-3 text-[12.5px] text-muted-foreground">{footer}</div>}
    </Card>
  )
}
