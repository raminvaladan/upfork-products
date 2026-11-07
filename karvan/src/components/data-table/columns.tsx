"use client"

import type { ReactNode } from "react"

import { Badge } from "@/components/ui/badge"
import { avatarSrc } from "@/lib/account/avatar"
import { formatMoney } from "@/lib/currency"
import { formatDay, formatNumber, formatPercent } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import type { ColumnSpec, Tone } from "./types"

/**
 * Column builders: a list page writes columns, not tables. Each kind knows how it sorts (numbers, money and dates largest first on the first
 * press, L-E2S0's sibling in BUILD-RULES), how it draws in both languages and what the CSV holds.
 *
 *   const columns = [
 *     col.text("ref", { header: t("ref"), value: (row) => row.id, primary: true, pin: "start" }),
 *     col.status("status", { header: t("status"), value: (row) => row.status, label: (v) => ts(v), tone: (v) => TONES[v], facet: true }),
 *     col.money("total", { header: t("total"), value: (row) => row.totalCents }),
 *   ]
 */

type Base<T> = Omit<ColumnSpec<T>, "id" | "kind" | "facet"> & { facet?: boolean | ColumnSpec<T>["facet"] }

const TONE_VARIANT: Record<Tone, "outline" | "soft" | "lapis" | "success" | "warning" | "destructive" | "accent-soft"> = {
  neutral: "outline",
  primary: "soft",
  lapis: "lapis",
  success: "success",
  warning: "warning",
  destructive: "destructive",
  accent: "accent-soft",
}

export function StatusChip({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <Badge variant={TONE_VARIANT[tone]} className="dt-chip" data-tone={tone}>
      {children}
    </Badge>
  )
}

const facetOf = <T,>(spec: Base<T>): ColumnSpec<T>["facet"] => {
  if (!spec.facet) return undefined
  if (spec.facet === true) return { label: spec.label ?? ((value) => value) }
  return spec.facet
}

const make = <T,>(id: string, kind: ColumnSpec<T>["kind"], spec: Base<T>): ColumnSpec<T> => ({ ...spec, id, kind, facet: facetOf(spec) })

/** Cells that need the reader's language get it here, so a page's columns stay plain data. */
export type CellContext = { locale: Locale }

export const col = {
  text: <T,>(id: string, spec: Base<T>) => make(id, "text", spec),
  number: <T,>(id: string, spec: Base<T>) => make(id, "number", { align: "end", ...spec }),
  money: <T,>(id: string, spec: Base<T>) => make(id, "money", { align: "end", currency: "USD", ...spec }),
  date: <T,>(id: string, spec: Base<T>) => make(id, "date", spec),
  status: <T,>(id: string, spec: Base<T>) => make(id, "status", spec),
  /** A person: a name and an avatar seed (`avatar`). */
  person: <T,>(id: string, spec: Base<T> & { avatar: (row: T) => string | null }) => {
    const { avatar, ...rest } = spec
    return { ...make(id, "person", rest), avatar } as ColumnSpec<T> & { avatar: (row: T) => string | null }
  },
  /** A share from 0 to 1 as a bar and a percent (paid of total, seats sold). */
  progress: <T,>(id: string, spec: Base<T>) => make(id, "progress", { align: "end", ...spec }),
  custom: <T,>(id: string, spec: Base<T> & { cell: (row: T) => ReactNode }) => make(id, "custom", spec),
}

/** The default cell of each kind. */
export function renderCell<T>(column: ColumnSpec<T>, row: T, { locale }: CellContext): ReactNode {
  if (column.cell) return column.cell(row)
  const value = column.value(row)
  if (value === null || value === "") return <span className="text-muted-foreground">{"—"}</span>
  switch (column.kind) {
    case "money":
      return <span className="dt-num">{formatMoney(locale, Number(value), { currency: column.currency ?? "USD", precise: true })}</span>
    case "number":
      return <span className="dt-num">{formatNumber(locale, Number(value))}</span>
    case "date":
      return <span className="dt-num">{formatDay(locale, String(value), "medium")}</span>
    case "progress": {
      const share = Math.max(0, Math.min(1, Number(value)))
      return (
        <span className="dt-progress">
          <span className="dt-progress-bar" aria-hidden="true">
            <span style={{ inlineSize: `${share * 100}%` }} className={cn(share >= 1 ? "bg-success" : share >= 0.5 ? "bg-primary" : "bg-warning")} />
          </span>
          <span className="dt-num">{formatPercent(locale, share)}</span>
        </span>
      )
    }
    case "status":
      return <StatusChip tone={column.tone?.(String(value)) ?? "neutral"}>{column.label?.(String(value)) ?? String(value)}</StatusChip>
    case "person": {
      const seed = (column as ColumnSpec<T> & { avatar?: (row: T) => string | null }).avatar?.(row)
      return (
        <span className="dt-person">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {seed ? <img src={avatarSrc(null, seed)} alt="" width={24} height={24} loading="lazy" className="size-6 shrink-0 rounded-full bg-muted" /> : null}
          <bdi dir="auto" className="truncate">
            {String(value)}
          </bdi>
        </span>
      )
    }
    default:
      return (
        <bdi dir="auto" className="truncate">
          {column.label?.(String(value)) ?? String(value)}
        </bdi>
      )
  }
}

/** Numbers, money and dates read largest or newest first on the first press. */
export const sortsDescFirst = (kind: ColumnSpec<unknown>["kind"]) => kind === "number" || kind === "money" || kind === "date" || kind === "progress"
