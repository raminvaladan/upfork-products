"use client"

import { useSyncExternalStore } from "react"

import type { RouteLink } from "@/components/data-table/types"
import { safeStorage } from "@/lib/safe-storage"

/**
 * The dashboard's widgets (§10.3), in the brief's order, with the width each takes on a wide content column (12 columns) and the report
 * its "View report" opens. Every report is a registry route, so an unbuilt one is known (P7a's allowance).
 */
export const WIDGET_IDS = ["kpis", "revenue", "pipeline", "departures", "actions", "funnel", "channels", "activity", "destinations", "tours", "occupancy"] as const
export type WidgetId = (typeof WIDGET_IDS)[number]

export const WIDGETS: Record<WidgetId, { span: 4 | 8 | 12; report: RouteLink | null }> = {
  kpis: { span: 12, report: { route: "admin.reports", query: { tab: "sales" } } },
  revenue: { span: 8, report: { route: "admin.finance.reports" } },
  pipeline: { span: 4, report: { route: "admin.bookings.board" } },
  departures: { span: 8, report: { route: "admin.departures" } },
  actions: { span: 4, report: null },
  funnel: { span: 4, report: { route: "admin.reports", query: { tab: "marketing" } } },
  channels: { span: 4, report: { route: "admin.reports", query: { tab: "marketing" } } },
  activity: { span: 4, report: { route: "admin.settings.audit-log" } },
  destinations: { span: 12, report: { route: "admin.destinations" } },
  tours: { span: 12, report: { route: "admin.tours" } },
  occupancy: { span: 12, report: { route: "admin.departures.calendar" } },
}

export type DashboardLayout = { order: WidgetId[]; hidden: WidgetId[] }
const DEFAULT: DashboardLayout = { order: [...WIDGET_IDS], hidden: [] }
const KEY = "karvan-admin-layout"
const EVENT = "karvan:admin-layout"

let cached: { text: string | null; layout: DashboardLayout } | null = null

/** The layout kept in this browser, repaired: an unknown id is dropped, a widget added later joins at the end. */
function read(): DashboardLayout {
  const text = safeStorage.getItem(KEY)
  if (cached && cached.text === text) return cached.layout
  let layout = DEFAULT
  try {
    const parsed = text ? (JSON.parse(text) as Partial<DashboardLayout>) : null
    if (parsed && Array.isArray(parsed.order)) {
      const known = parsed.order.filter((id): id is WidgetId => (WIDGET_IDS as readonly string[]).includes(id))
      const order = [...new Set([...known, ...WIDGET_IDS])]
      const hidden = (parsed.hidden ?? []).filter((id): id is WidgetId => (WIDGET_IDS as readonly string[]).includes(id))
      layout = { order, hidden }
    }
  } catch {
    layout = DEFAULT
  }
  cached = { text, layout }
  return layout
}

export function writeLayout(layout: DashboardLayout | null) {
  if (layout) safeStorage.setItem(KEY, JSON.stringify(layout))
  else safeStorage.removeItem(KEY)
  window.dispatchEvent(new Event(EVENT))
}

const subscribe = (listener: () => void) => {
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}

export const useDashboardLayout = () => useSyncExternalStore(subscribe, read, () => DEFAULT)
export const isDefaultLayout = (layout: DashboardLayout) => layout.hidden.length === 0 && layout.order.every((id, index) => id === WIDGET_IDS[index])

/** One place up or down in reading order, for the keyboard (§14: a drag needs a keyboard alternative). */
export function moveWidget(layout: DashboardLayout, id: WidgetId, by: -1 | 1): DashboardLayout {
  const order = [...layout.order]
  const from = order.indexOf(id)
  const to = from + by
  if (from < 0 || to < 0 || to >= order.length) return layout
  order.splice(from, 1)
  order.splice(to, 0, id)
  return { ...layout, order }
}
