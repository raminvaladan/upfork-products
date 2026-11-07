"use client"

import { ArrowDown, ArrowUp, BarChart3, EllipsisVertical, EyeOff, RefreshCw, TriangleAlert } from "lucide-react"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"
import { useRouter } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"

import { WIDGETS, type WidgetId } from "./registry"

export type WidgetQuery = { isPending: boolean; isError: boolean; isFetching: boolean; refetch: () => unknown }

/**
 * A dashboard card's chrome (§10.3): its title, a menu with refresh, view report and hide, and a designed skeleton, empty and error state of
 * its own. While a refresh or a new range is on its way the last answer stays and a thin line moves along the top edge.
 */
export function Widget({
  id,
  title,
  description,
  query,
  empty,
  emptyTitle,
  emptyBody,
  skeleton,
  onHide,
  editing,
  onMove,
  handle,
  headExtra,
  children,
  className,
}: {
  id: WidgetId
  title: string
  description?: string
  query: WidgetQuery
  empty: boolean
  emptyTitle: string
  emptyBody: string
  skeleton: ReactNode
  onHide: () => void
  editing?: boolean
  onMove?: (by: -1 | 1) => void
  /** The drag handle, from the arranging layer (dnd-kit), when editing. */
  handle?: ReactNode
  headExtra?: ReactNode
  children: ReactNode
  className?: string
}) {
  const t = useTranslations("admin.dashboard.widget")
  const router = useRouter()
  const report = WIDGETS[id].report
  const state = query.isPending ? "pending" : query.isError ? "error" : empty ? "empty" : "ready"
  const headingId = `widget-${id}-title`
  return (
    <section className={cn("widget", `span-${WIDGETS[id].span}`, editing && "is-editing", className)} aria-labelledby={headingId} data-widget={id} data-widget-state={state} aria-busy={query.isFetching || undefined}>
      {query.isFetching && !query.isPending ? <span className="widget-progress" aria-hidden="true" /> : null}
      <header className="widget-head">
        {editing ? handle : null}
        <div className="min-w-0 flex-1">
          <h2 id={headingId} className="widget-title">
            {title}
          </h2>
          {description ? <p className="widget-description">{description}</p> : null}
        </div>
        {headExtra}
        {editing && onMove ? (
          <span className="widget-move" role="group" aria-label={t("moveLabel", { name: title })}>
            <button type="button" className="widget-tool" onClick={() => onMove(-1)} aria-label={t("moveUp", { name: title })} data-widget-move="up">
              <ArrowUp aria-hidden="true" className="size-4" />
            </button>
            <button type="button" className="widget-tool" onClick={() => onMove(1)} aria-label={t("moveDown", { name: title })} data-widget-move="down">
              <ArrowDown aria-hidden="true" className="size-4" />
            </button>
          </span>
        ) : null}
        <DropdownMenu>
          <DropdownMenuTrigger className="widget-tool" aria-label={t("menu", { name: title })} data-widget-menu={id}>
            <EllipsisVertical aria-hidden="true" className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem className="min-h-9" onClick={() => void query.refetch()} data-widget-refresh={id}>
              <RefreshCw aria-hidden="true" />
              {t("refresh")}
            </DropdownMenuItem>
            {report ? (
              <DropdownMenuItem className="min-h-9" onClick={() => router.push(hrefFor(routeById(report.route), { query: report.query }) as never)} data-widget-report={id}>
                <BarChart3 aria-hidden="true" />
                {t("report")}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem className="min-h-9" onClick={onHide} data-widget-hide={id}>
              <EyeOff aria-hidden="true" />
              {t("hide")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="widget-body">
        {state === "pending" ? (
          <div aria-hidden="true" className="widget-skeleton">
            {skeleton}
          </div>
        ) : state === "error" ? (
          <div className="widget-state" role="alert" data-widget-error={id}>
            <span className="widget-state-icon bg-destructive-soft text-destructive-text" aria-hidden="true">
              <TriangleAlert className="size-5" />
            </span>
            <p className="text-sm font-semibold">{t("errorTitle")}</p>
            <p className="max-w-xs text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
            <Button size="sm" variant="outline" onClick={() => void query.refetch()} data-widget-retry={id}>
              {t("retry")}
            </Button>
          </div>
        ) : state === "empty" ? (
          <div className="widget-state" data-widget-empty={id}>
            <span className="widget-state-dots" aria-hidden="true" />
            <p className="text-sm font-semibold">{emptyTitle}</p>
            <p className="max-w-xs text-[0.8125rem] text-muted-foreground">{emptyBody}</p>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  )
}
