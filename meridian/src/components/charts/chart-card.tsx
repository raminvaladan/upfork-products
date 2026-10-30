"use client"

import { ChartColumn, Download, Ellipsis, Image as ImageIcon, Maximize2, Table2 } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { ChartTableView, type ChartTable } from "@/components/charts/chart-parts"
import { EmptyState, ErrorState, Skeleton } from "@/components/kit/states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { csvFileName, downloadCsv, downloadFile } from "@/lib/csv"
import { cn } from "@/lib/utils"

export type ChartSilhouette = "bars" | "line" | "donut" | "heatmap" | "list"

const ChartHeightContext = React.createContext(240)

/** The plot height the surrounding ChartCard gives (larger in full screen). */
export const useChartHeight = () => React.useContext(ChartHeightContext)

/** The loading shape of a chart (§8.6): its silhouette, shimmering. */
export function ChartSkeleton({ kind, height }: { kind: ChartSilhouette; height: number }) {
  if (kind === "donut") {
    return (
      <div aria-hidden className="flex items-center gap-6" style={{ height }}>
        <Skeleton className="aspect-square h-[min(100%,11rem)] rounded-full" />
        <div className="flex flex-1 flex-col gap-3">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-3.5" style={{ width: `${80 - index * 12}%` }} />
          ))}
        </div>
      </div>
    )
  }
  if (kind === "line") {
    return (
      <div aria-hidden className="relative overflow-hidden rounded-lg" style={{ height }}>
        <Skeleton className="absolute inset-x-0 bottom-0 h-3/5 rounded-none [clip-path:polygon(0_70%,12%_55%,25%_62%,38%_40%,52%_48%,66%_28%,80%_34%,100%_12%,100%_100%,0_100%)]" />
      </div>
    )
  }
  if (kind === "heatmap") {
    return (
      <div aria-hidden className="grid grid-cols-26 gap-0.75" style={{ height }}>
        {Array.from({ length: 26 * 7 }, (_, index) => (
          <Skeleton key={index} className="aspect-square rounded-[3px]" />
        ))}
      </div>
    )
  }
  if (kind === "list") {
    return (
      <div aria-hidden className="flex flex-col justify-around gap-3" style={{ height }}>
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="flex flex-col gap-2">
            <Skeleton className="h-3.5" style={{ width: `${70 - index * 8}%` }} />
            <Skeleton className="h-1.5" style={{ width: `${90 - index * 15}%` }} />
          </div>
        ))}
      </div>
    )
  }
  const bars = [52, 70, 44, 84, 62, 76, 58, 90, 66, 48, 72, 80]
  return (
    <div aria-hidden className="flex items-end gap-[3%] px-1" style={{ height }}>
      {bars.map((bar, index) => (
        <Skeleton key={index} className="flex-1 rounded-t-sm rounded-b-none" style={{ height: `${bar}%` }} />
      ))}
    </div>
  )
}

/** Copies an SVG with every token colour resolved, so it renders the same outside the page. */
function snapshotSvg(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  const source = svg.querySelectorAll<SVGElement>("*")
  const target = clone.querySelectorAll<SVGElement>("*")
  source.forEach((node, index) => {
    const style = getComputedStyle(node)
    const copy = target[index]
    for (const property of ["fill", "stroke", "stop-color", "opacity", "fill-opacity", "stroke-opacity", "font-family", "font-size", "font-weight"]) {
      const value = style.getPropertyValue(property)
      if (value) copy.style.setProperty(property, value)
    }
  })
  const { width, height } = svg.getBoundingClientRect()
  clone.setAttribute("width", String(width))
  clone.setAttribute("height", String(height))
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  return { markup: new XMLSerializer().serializeToString(clone), width, height }
}

/** The first opaque background behind an element (canvas needs a solid fill: a transparent PNG loses dark text). */
function surfaceColor(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor
    if (color && color !== "transparent" && !/rgba\([^)]*,\s*0\)$/.test(color)) return color
  }
  return getComputedStyle(document.body).backgroundColor
}

async function downloadPng(container: HTMLElement, title: string) {
  const svg = container.querySelector<SVGSVGElement>("svg.recharts-surface")
  if (!svg) throw new Error("No chart to capture")
  const { markup, width, height } = snapshotSvg(svg)
  const scale = 2
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`
  await image.decode()
  const canvas = document.createElement("canvas")
  canvas.width = width * scale
  canvas.height = height * scale
  const context = canvas.getContext("2d")!
  // the plot's own surface: the card it sits on (the hero card's body is transparent over its aurora)
  context.fillStyle = surfaceColor(container)
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.scale(scale, scale)
  context.drawImage(image, 0, 0, width, height)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) throw new Error("Couldn't encode the image")
  downloadFile(csvFileName(title, workspaceDay(today())).replace(/\.csv$/, ".png"), blob, "image/png")
}

/**
 * A chart in a card (§8.7): title, description, actions, and a … menu — View as table, Download CSV, Download PNG,
 * Full screen. It shows the chart's silhouette while loading, an empty state with "Adjust filters" (same height), or an
 * error with a retry.
 */
export function ChartCard({
  title,
  description,
  actions,
  legend,
  footer,
  table,
  height = 240,
  loading = false,
  error,
  onRetry,
  empty = false,
  emptyTitle = "No data for this period",
  onAdjustFilters,
  skeleton = "bars",
  png = true,
  variant = "default",
  headline,
  className,
  children,
}: {
  title: string
  description?: React.ReactNode
  /** "hero": the page's one signature surface (§6.2) — the aurora runs behind the plot, no box around it. */
  variant?: "default" | "hero"
  /** The headline figure under the title (the hero's net worth and its delta). */
  headline?: React.ReactNode
  /** Segmented ranges, a period control… (left of the menu). */
  actions?: React.ReactNode
  /** A ChartLegend, above the plot. */
  legend?: React.ReactNode
  footer?: React.ReactNode
  /** The same data as a table: "View as table" and "Download CSV". */
  table?: ChartTable
  height?: number
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  empty?: boolean
  emptyTitle?: string
  onAdjustFilters?: () => void
  skeleton?: ChartSilhouette
  /** HTML charts (heatmap, ranked bars) have no SVG to export. */
  png?: boolean
  className?: string
  children: React.ReactNode
}) {
  const [asTable, setAsTable] = React.useState(false)
  const [fullscreen, setFullscreen] = React.useState(false)
  const body = React.useRef<HTMLDivElement>(null)
  const headingId = React.useId()
  const ready = !loading && !error && !empty

  function exportCsv() {
    // Privacy mode hides figures on screen; a file someone asks for still carries them.
    if (!table) return
    downloadCsv(
      csvFileName(title, workspaceDay(today())),
      table.columns.map((column) => column.label),
      table.rows.map((row) => table.columns.map((column) => row[column.key])),
    )
  }

  async function exportPng() {
    if (!body.current) return
    try {
      await downloadPng(body.current, title)
    } catch {
      toast("Couldn't export this chart", { description: "Try Download CSV instead." })
    }
  }

  const content = (size: number) => {
    if (loading) return <ChartSkeleton kind={skeleton} height={size} />
    if (error) return <ErrorState onRetry={onRetry} className="py-0" />
    if (empty) {
      return (
        <div style={{ minHeight: size }} className="flex items-center justify-center">
          <EmptyState
            icon={ChartColumn}
            title={emptyTitle}
            description="Try a longer period or another entity."
            action={
              onAdjustFilters && (
                <Button variant="secondary" size="sm" onClick={onAdjustFilters}>
                  Adjust filters
                </Button>
              )
            }
            className="py-0"
          />
        </div>
      )
    }
    if (asTable && table) return <ChartTableView table={table} caption={title} />
    return <ChartHeightContext value={size}>{children}</ChartHeightContext>
  }

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={loading || undefined}
      data-slot="chart-card"
      className={cn("flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight", variant === "hero" && "surface-hero", className)}
    >
      {/* Title, actions, menu in one row from 640px; on phones the actions (a range control) take a row of their own
          under the title so it never squeezes into a narrow column. From 640px the title and actions wrap inside a
          column of their own, so in a narrow card the actions drop under the title and the … menu stays on its row. */}
      <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-2 sm:flex-nowrap">
        <div className="contents sm:flex sm:min-w-0 sm:flex-1 sm:flex-wrap sm:items-start sm:gap-x-3 sm:gap-y-2">
          <div className="flex min-w-0 flex-1 basis-40 flex-col gap-0.5">
            <h2 id={headingId} className="text-card-title text-foreground">
              {title}
            </h2>
            {description && <p className="text-small text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="order-3 -mt-0.5 flex basis-full items-center gap-1.5 sm:order-0 sm:basis-auto">{actions}</div>}
        </div>
        <div className="order-2 -mt-0.5 shrink-0 sm:order-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`${title}: chart options`}>
                <Ellipsis strokeWidth={1.75} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {table && (
                <DropdownMenuItem disabled={!ready} onSelect={() => setAsTable((value) => !value)}>
                  {asTable ? <ChartColumn strokeWidth={1.75} /> : <Table2 strokeWidth={1.75} />}
                  {asTable ? "View as chart" : "View as table"}
                </DropdownMenuItem>
              )}
              {table && (
                <DropdownMenuItem disabled={!ready} onSelect={exportCsv}>
                  <Download strokeWidth={1.75} />
                  Download CSV
                </DropdownMenuItem>
              )}
              {png && (
                <DropdownMenuItem disabled={!ready || asTable} onSelect={() => void exportPng()}>
                  <ImageIcon strokeWidth={1.75} />
                  Download PNG
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={!ready} onSelect={() => setFullscreen(true)}>
                <Maximize2 strokeWidth={1.75} />
                Full screen
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {headline && (loading ? <div aria-hidden className="flex flex-col gap-2"><Skeleton className="h-10 w-48" /><Skeleton className="h-5 w-28" /></div> : headline)}
      {legend && ready && !asTable && legend}
      <div ref={body} className={cn("min-w-0", variant === "default" && "bg-card")}>
        {content(height)}
      </div>
      {footer && <div className="-mb-1 flex items-center justify-between gap-3 border-t pt-3">{footer}</div>}

      <Dialog open={fullscreen} onOpenChange={setFullscreen}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-4 bg-card sm:max-w-[min(72rem,calc(100%-2rem))]">
          <DialogHeader>
            <DialogTitle className="text-h2">{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : <DialogDescription className="sr-only">Chart in full screen</DialogDescription>}
          </DialogHeader>
          {legend}
          <div className="min-h-0 overflow-auto">{fullscreen && content(Math.max(height, 460))}</div>
        </DialogContent>
      </Dialog>
    </section>
  )
}
