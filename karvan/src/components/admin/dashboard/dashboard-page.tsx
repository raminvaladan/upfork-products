"use client"

import { Download, Eye, LayoutGrid, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useState, type ReactNode } from "react"

import { PageHeader } from "@/components/admin/page-header"
import { RangePicker, useRangeLabel } from "@/components/admin/shell/range-picker"
import { useShellData } from "@/components/site/shell-context"
import { Button } from "@/components/ui/button"
import { useDashboardPart } from "@/lib/api/console-hooks"
import { useNow, useToday } from "@/lib/clock-react"
import { formatDay } from "@/lib/format"
import { periodOf, useConsoleStore, type RangePreset } from "@/stores/console"

import { useConsoleFormat } from "./format"
import { isDefaultLayout, moveWidget, useDashboardLayout, WIDGETS, writeLayout, type WidgetId } from "./registry"
import { RevenueWidget, WIDGET_COMPONENTS, type Chrome } from "./widgets"

const Arrange = dynamic(() => import("./arrange").then((module) => module.Arrange), { ssr: false })

/** The hour where the browser is: "Good morning" is the reader's morning. */
const partOfDay = (now: number | null) => {
  if (now === null) return "day"
  const hour = new Date(now).getHours()
  return hour < 5 ? "night" : hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening"
}

/**
 * Karvan Ops' dashboard (§10.3, rows 42–49). Every number comes from `lib/mock/selectors/dashboard.ts` over the book with the visitor's
 * changes applied, through `lib/api/operations.ts`; nothing is typed (§15, DECISIONS B5). The range and the comparison are the console's
 * context; each card loads, fails and refreshes on its own, and the layout (order, hidden cards) is kept in this browser.
 */
export function DashboardPage() {
  const t = useTranslations("admin.dashboard")
  const f = useConsoleFormat()
  const { people } = useShellData()
  const now = useNow()
  const today = useToday()
  const range = useConsoleStore((state) => state.range)
  const compare = useConsoleStore((state) => state.compare)
  const period = periodOf(range, today)
  const rangeLabel = useRangeLabel(range)
  const layout = useDashboardLayout()
  const [editing, setEditing] = useState(false)
  const kpis = useDashboardPart("kpis", period)
  const first = people.admin.name.split(" ")[0] ?? people.admin.name

  const exportKpis = async () => {
    if (!kpis.data) return
    const { buildCsv, downloadCsv } = await import("@/components/data-table/csv")
    const rows = kpis.data.map((kpi) => ({ name: t(`kpis.names.${kpi.id}`), unit: kpi.unit, value: kpi.value, previous: kpi.previous, delta: kpi.delta }))
    const kind = (unit: string) => (unit === "cents" ? "money" : unit === "ratio" ? "progress" : "number")
    const text = buildCsv(
      [
        { header: t("export.kpi"), kind: "text", value: (row: (typeof rows)[number]) => row.name },
        { header: t("export.from"), kind: "date", value: () => period.from },
        { header: t("export.to"), kind: "date", value: () => period.to },
        { header: t("export.value"), kind: "number", value: (row) => (row.unit === "cents" ? Number((row.value / 100).toFixed(2)) : kind(row.unit) === "progress" ? Number(row.value.toFixed(4)) : row.value) },
        { header: t("export.previous"), kind: "number", value: (row) => (row.unit === "cents" ? Number((row.previous / 100).toFixed(2)) : kind(row.unit) === "progress" ? Number(row.previous.toFixed(4)) : row.previous) },
        { header: t("export.unit"), kind: "text", value: (row) => (row.unit === "cents" ? "USD" : row.unit === "ratio" ? t("export.ratio") : t("export.count")) },
        { header: t("export.change"), kind: "progress", value: (row) => row.delta },
      ],
      rows,
    )
    downloadCsv(`karvan-dashboard-${period.from}-${period.to}.csv`, text)
  }

  const visible = layout.order.filter((id) => !layout.hidden.includes(id))
  const chrome = (id: WidgetId, handle?: ReactNode): Chrome => ({
    onHide: () => writeLayout({ ...layout, hidden: [...new Set([...layout.hidden, id])] }),
    editing,
    onMove: (by) => writeLayout(moveWidget(layout, id, by)),
    handle,
  })
  const render = (id: WidgetId, handle?: ReactNode) => {
    if (id === "revenue") return <RevenueWidget key={id} compare={compare} chrome={chrome(id, handle)} initial={(range.preset === "custom" ? "30d" : range.preset) as RangePreset} />
    const Component = WIDGET_COMPONENTS[id]
    return <Component key={id} period={period} compare={compare} chrome={chrome(id, handle)} />
  }

  return (
    <div className="console-page" data-dashboard="">
      <PageHeader
        eyebrow={formatDay(f.locale, today, "weekday")}
        title={t(`greeting.${partOfDay(now)}`, { name: first })}
        description={t("lead", { range: rangeLabel })}
        actions={
          <>
            <RangePicker />
            <Button variant="outline" onClick={() => void exportKpis()} disabled={!kpis.data} data-dashboard-export="">
              <Download aria-hidden="true" className="size-4" />
              {t("exportButton")}
            </Button>
            <Button variant={editing ? "default" : "outline"} aria-pressed={editing} onClick={() => setEditing(!editing)} data-dashboard-edit="">
              <LayoutGrid aria-hidden="true" className="size-4" />
              {editing ? t("doneEditing") : t("editLayout")}
            </Button>
          </>
        }
      />
      {editing ? (
        <div className="dashboard-editbar" role="status" data-dashboard-editbar="">
          <p className="min-w-0 flex-1 text-[0.8125rem]">{t("editHint")}</p>
          <Button size="sm" variant="ghost" disabled={isDefaultLayout(layout)} onClick={() => writeLayout(null)} data-dashboard-reset="">
            <RotateCcw aria-hidden="true" className="size-4" />
            {t("reset")}
          </Button>
        </div>
      ) : null}
      {layout.hidden.length > 0 ? (
        <div className="dashboard-hidden" data-dashboard-hidden={layout.hidden.length}>
          <span className="text-[0.8125rem] text-muted-foreground">{t("hiddenCount", { count: layout.hidden.length })}</span>
          {layout.hidden.map((id) => (
            <button key={id} type="button" className="dashboard-show" onClick={() => writeLayout({ ...layout, hidden: layout.hidden.filter((item) => item !== id) })} data-dashboard-show={id}>
              <Eye aria-hidden="true" className="size-3.5" />
              {t(`names.${id}`)}
            </button>
          ))}
        </div>
      ) : null}
      {editing ? (
        <Arrange order={visible} onOrder={(order) => writeLayout({ ...layout, order: [...order, ...layout.order.filter((id) => !order.includes(id))] })} render={render} spans={WIDGETS} />
      ) : (
        <div className="dashboard-grid" data-dashboard-grid="">
          {visible.map((id) => render(id))}
        </div>
      )}
    </div>
  )
}
