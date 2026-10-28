"use client"

import { createParser, createSerializer, parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"

import { defaultEntityId, entityById } from "@/lib/data/entities"
import { today } from "@/lib/data/clock"
import { defaultPeriod, periodRange, periods, type DateRange, type Period } from "@/lib/period"
import { currencies, entityIds, type Currency, type EntityId } from "@/types/entity"

/**
 * A calendar day in the URL ("2026-10-01") as a local-midnight Date, the form react-day-picker and date-fns use.
 * nuqs's parseAsIsoDate serializes with toISOString(), which moves a local midnight to the previous day anywhere east
 * of UTC (Oct 1 picked in UTC+3:30 was stored as 2026-09-30).
 */
export const parseAsCalendarDate = createParser<Date>({
  parse: (value) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
    if (!match) return null
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    return Number.isNaN(date.getTime()) ? null : date
  },
  serialize: (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`,
  eq: (a, b) => a.getTime() === b.getTime(),
})

/**
 * Global URL state (§3, §10.2): period, entity and currency travel in the query string (`?period=ytd&entity=europe`),
 * so a link or a reload keeps them. Defaults stay out of the URL. Read them through this hook, not Next's
 * useSearchParams: nuqs updates the URL shallowly, and its own hooks are the ones that see that.
 */
export const workspaceParsers = {
  period: parseAsStringLiteral(periods).withDefault(defaultPeriod),
  from: parseAsCalendarDate,
  to: parseAsCalendarDate,
  entity: parseAsStringLiteral(entityIds).withDefault(defaultEntityId),
  /** Overrides the entity's base currency when present. */
  currency: parseAsStringLiteral(currencies),
}

const serializeWorkspace = createSerializer(workspaceParsers)

export type Workspace = {
  period: Period
  range: DateRange
  entityId: EntityId
  currency: Currency
  setPeriod: (period: Exclude<Period, "custom">) => void
  setCustomRange: (range: DateRange) => void
  setEntity: (entity: EntityId) => void
}

export function useWorkspace(): Workspace {
  const [state, setState] = useQueryStates(workspaceParsers)
  const { period, from, to, entity, currency } = state

  return React.useMemo<Workspace>(
    () => ({
      period,
      range: periodRange(period, today(), { from: from ?? undefined, to: to ?? undefined }),
      entityId: entity,
      currency: currency ?? entityById(entity).currency,
      setPeriod: (next) => void setState({ period: next, from: null, to: null }),
      setCustomRange: (range) => void setState({ period: "custom", from: range.from, to: range.to }),
      // A new entity brings its own base currency; an explicit ?currency= belongs to the old one.
      setEntity: (next) => void setState({ entity: next, currency: null }),
    }),
    [period, from, to, entity, currency, setState],
  )
}

type WorkspaceState = { period: Period; from: Date | null; to: Date | null; entity: EntityId; currency: Currency | null }

/**
 * Builds in-app links that keep the global state: the sidebar, breadcrumbs and palette use it, so moving between pages
 * never resets the period or entity. `overrides` changes part of it for one link (a month page linking to that
 * month's transactions).
 */
export function useWorkspaceHref() {
  const [state] = useQueryStates(workspaceParsers)
  return React.useCallback(
    (href: string, overrides?: Partial<WorkspaceState>) => {
      const [path, query] = href.split("?")
      const withState = serializeWorkspace(path, { ...state, ...overrides })
      if (!query) return withState
      return `${withState}${withState.includes("?") ? "&" : "?"}${query}`
    },
    [state],
  )
}
