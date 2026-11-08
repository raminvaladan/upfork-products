import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import type { Params } from "@/config/routes"

/**
 * The console's one table (§12 "Shared DataTable"). A list page describes its columns with `col.*` (`columns.tsx`) and hands rows to
 * `<DataTable>`; sorting, facets, search, views, selection, CSV, virtualising, the peek and the phone's cards come with it.
 */

export type Tone = "neutral" | "primary" | "lapis" | "success" | "warning" | "destructive" | "accent"

export type ColumnKind = "text" | "number" | "money" | "date" | "status" | "person" | "progress" | "custom"

export type ColumnSpec<T> = {
  id: string
  header: string
  kind: ColumnKind
  /** What sorting, facets and the CSV read: a number for amounts and counts, an ISO day for dates, a code for statuses. */
  value: (row: T) => string | number | null
  /** How the cell draws; each kind has a default. */
  cell?: (row: T) => ReactNode
  /** The CSV's value when it isn't `value` (a name rather than an id). Machine-readable: Latin digits, ISO days, dot decimals. */
  csv?: (row: T) => string | number | null
  /** Words the global search finds this row by, in both languages. */
  search?: (row: T) => string
  /** A faceted filter in the toolbar, its options' words. Counts come from the rows. */
  /** `hidden`: no menu or chip in the toolbar, only the saved views filter by it (P7b: a queue a booking is in, which isn't a column). */
  facet?: { label: (value: string) => string; order?: readonly string[]; hidden?: boolean }
  /** A status chip's colour by value. */
  tone?: (value: string) => Tone
  /** The status or text to show for a value (statuses, codes). */
  label?: (value: string) => string
  size?: number
  minSize?: number
  /** Stuck to the reading start or end while the table scrolls sideways. */
  pin?: "start" | "end"
  /** Hidden until someone shows it from the Columns menu. */
  hidden?: boolean
  /** Can't be hidden (the record's name). */
  required?: boolean
  /** The record's name: a link to its page, the card's title. One per table. */
  primary?: boolean
  /** Shown on the phone's card, in this order after the title. */
  card?: boolean
  /** Numbers read from the end of the cell. Default for numbers, money and progress. */
  align?: "start" | "end"
  /** Money: the currency the book keeps (cents). */
  currency?: "USD"
  sortable?: boolean
}

/** A link to a registry route, so a page that isn't built yet is known to be one (P7a's allowance). */
export type RouteLink = { route: string; params?: Params; query?: Params }

export type BulkAction<T> = {
  id: string
  label: string
  Icon?: LucideIcon
  tone?: "default" | "destructive"
  /** Runs with the chosen rows; a promise keeps the bar busy until it settles. */
  run: (rows: T[]) => void | Promise<void>
}

export type RowAction<T> = {
  id: string
  label: string
  Icon?: LucideIcon
  tone?: "default" | "destructive"
  link?: RouteLink
  run?: (row: T) => void
}

/** A saved view: the filters, sort and search it applies. Built-in ones come from the page, others are saved in this browser. */
export type TableView = {
  id: string
  label: string
  filters?: Record<string, string[]>
  sort?: { id: string; desc: boolean }[]
  search?: string
  /** Saved here by someone (can be deleted), not the page's own. */
  own?: boolean
  /** The view's own count, from the selector that defines it (P7b): shown on its tab, never a count of what's drawn. `null` while it is
   * being counted: an empty pill of the same width holds its place, so the tabs don't move when the numbers arrive (CLS 0). */
  count?: number | null
}

export type Density = "comfortable" | "compact"

export type DataTableStatus = "pending" | "error" | "success"
