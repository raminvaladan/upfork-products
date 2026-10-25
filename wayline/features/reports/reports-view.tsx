"use client"

import Link from "next/link"
import { useState } from "react"
import { CalendarClock, ChartColumn, Printer } from "lucide-react"
import { Page, PageHeader, MetaSep, useCrumbs } from "@/components/system/page"
import { EmptyState } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { cn } from "@/lib/utils"
import { REPORT_TABS, type ReportTab } from "./config"
import { PeriodPicker, useReportPeriod, useReportQuery } from "./period"
import { DeliveryTab } from "./delivery-tab"
import { RevenueTab } from "./revenue-tab"
import { InventoryTab } from "./inventory-tab"
import { FleetTab } from "./fleet-tab"
import { WarehouseTab } from "./warehouse-tab"
import { ServiceTab } from "./service-tab"
import { CustomTab } from "./custom-tab"
import { ScheduleDialog } from "./schedule-dialog"

export function ReportsView({ tab: raw }: { tab?: string }) {
  const tabId = (raw ?? "delivery").toLowerCase()
  const tab = REPORT_TABS.find((t) => t.id === tabId)
  useCrumbs([{ label: "Insights" }, { label: "Reports", href: "/reports" }, { label: tab?.label ?? "Not found" }])
  const now = useNow(60_000)
  const f = useFormat()
  const rp = useReportPeriod()
  const [q] = useReportQuery()
  const [scheduling, setScheduling] = useState(false)
  // Keep period and compare when switching tabs.
  const qs = new URLSearchParams()
  if (q.period !== "30d") qs.set("period", q.period)
  if (q.period === "custom" && q.from) qs.set("from", q.from)
  if (q.period === "custom" && q.to) qs.set("to", q.to)
  if (q.compare) qs.set("compare", "true")
  const suffix = qs.toString() ? `?${qs}` : ""

  if (!tab)
    return (
      <Page>
        <EmptyState
          icon={ChartColumn}
          title={`There's no “${raw}” report`}
          description="Reports cover delivery performance, revenue, inventory, fleet efficiency, warehouse operations and customer service."
          action={
            <Button asChild>
              <Link href="/reports">Open delivery performance</Link>
            </Button>
          }
        />
      </Page>
    )

  return (
    <Page>
      <PageHeader
        title="Reports"
        description={tab.description}
        meta={
          tab.id !== "custom" ? (
            <>
              <span>{rp.label}</span>
              {rp.compare && (
                <>
                  <MetaSep />
                  <span>vs {rp.prevLabel}</span>
                </>
              )}
              <MetaSep />
              <span>
                Data through <span className="num">{rp.p.live ? f.when(now, now) : f.date(rp.p.end)}</span>
              </span>
            </>
          ) : undefined
        }
        actions={
          <div className="flex items-center gap-2 print:hidden">
            <Button variant="outline" onClick={() => setScheduling(true)}>
              <CalendarClock /> Schedule report
            </Button>
            <Button variant="outline" size="icon" aria-label="Print this report" onClick={() => window.print()}>
              <Printer />
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 border-b pb-3 print:hidden">
        <nav aria-label="Report sections" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max items-center gap-1">
            {REPORT_TABS.map((t) => {
              const active = t.id === tab.id
              return (
                <li key={t.id}>
                  <Link
                    href={`/reports${t.id === "delivery" ? "" : `/${t.id}`}${suffix}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-9 items-center rounded-[9px] px-3 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground",
                      active && "bg-surface text-foreground shadow-card hairline",
                    )}
                  >
                    {t.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
        {tab.id !== "custom" && <PeriodPicker />}
      </div>

      <div key={tab.id} className="fade-up">
        {tab.id === "delivery" && <DeliveryTab rp={rp} />}
        {tab.id === "revenue" && <RevenueTab rp={rp} />}
        {tab.id === "inventory" && <InventoryTab rp={rp} />}
        {tab.id === "fleet" && <FleetTab rp={rp} />}
        {tab.id === "warehouse" && <WarehouseTab rp={rp} />}
        {tab.id === "service" && <ServiceTab rp={rp} />}
        {tab.id === "custom" && <CustomTab onSchedule={() => setScheduling(true)} />}
      </div>

      <ScheduleDialog open={scheduling} onOpenChange={setScheduling} report={tab.id as ReportTab} />
    </Page>
  )
}
