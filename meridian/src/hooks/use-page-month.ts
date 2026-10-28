"use client"

import { createParser, useQueryState } from "nuqs"
import * as React from "react"

import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { endOfMonth, isoFromLocal, localFromIso, startOfMonth, workspaceDay, type ISODay } from "@/lib/data/dates"

/** "2026-10" in the URL, the month's first day ("2026-10-01") in the app. */
const parseAsMonth = createParser<ISODay>({
  parse: (value) => (/^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? `${value}-01` : null),
  serialize: (month) => month.slice(0, 7),
})

/**
 * The month a month page shows (§12.5 Monthly analytics, §12.6 Budget): `?month=2026-10`, or — without one — the month
 * the global period ends in (This month, QTD, YTD → the current month; Last month → the one before), never after the
 * current month. `transactionsHref` links to that month's transactions with the period set to it.
 */
export function usePageMonth() {
  const { range } = useWorkspace()
  const href = useWorkspaceHref()
  const [param, setParam] = useQueryState("month", parseAsMonth)
  const latest = startOfMonth(workspaceDay(today()))
  const fallback = startOfMonth(isoFromLocal(range.to))
  const wanted = param ?? fallback
  const month = wanted > latest ? latest : wanted
  const current = month === latest

  const setMonth = React.useCallback((next: ISODay) => void setParam(startOfMonth(next) === fallback ? null : startOfMonth(next)), [setParam, fallback])

  const transactionsHref = React.useCallback(
    (query: string) => {
      const to = current ? workspaceDay(today()) : endOfMonth(month)
      return href(
        `/transactions?${query}`,
        current ? { period: "this-month", from: null, to: null } : { period: "custom", from: localFromIso(month), to: localFromIso(to) },
      )
    },
    [href, current, month],
  )

  return { month, latest, current, setMonth, transactionsHref }
}
