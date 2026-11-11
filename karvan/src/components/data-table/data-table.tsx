"use client"

import {
  columnFacetingFeature,
  columnFilteringFeature,
  columnPinningFeature,
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { useVirtualizer, useWindowVirtualizer } from "@tanstack/react-virtual"
import {
  ArrowDown,
  ArrowUp,
  ChevronsUpDown,
  EllipsisVertical,
  ExternalLink,
  SearchX,
  TriangleAlert,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { parseAsString, useQueryStates } from "nuqs"
import {
  startTransition,
  Suspense,
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { demoToday, nowMs } from "@/lib/clock"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import { safeSession } from "@/lib/safe-storage"
import { foldText } from "@/lib/site/text-search"
import { cn } from "@/lib/utils"
import { useThemeStore } from "@/stores/theme"

import { BulkBar } from "./bulk-bar"
import { renderCell, sortsDescFirst } from "./columns"
import { readPrefs, writePrefs } from "./prefs"
import { Toolbar } from "./toolbar"
import { useInlineSize } from "@/lib/use-inline-size"
import type { BulkAction, ColumnSpec, DataTableStatus, Density, RouteLink, RowAction, TableView } from "./types"

/** One feature set for every table in the console, at module scope so the row models stay stable (TanStack v9's rule). */
const FEATURES = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  columnFacetingFeature,
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
  columnPinningFeature,
  rowSelectionFeature,
})
/*
 * TanStack Table 9 types every API through the registered features. The component reads the instance through the small types below, and
 * the options go in once, cast, so a list page never meets those generics (DECISIONS P7a.12).
 */
type SortingState = { id: string; desc: boolean }[]
type ColumnFiltersState = { id: string; value: unknown }[]
type VisibilityState = Record<string, boolean>
type ColumnPinningState = { start?: string[]; end?: string[] }
type ColumnSizingState = Record<string, number>
type RowSelectionState = Record<string, boolean>
type ColumnDefLite = Record<string, unknown> & { id: string }
export type RowApi<T> = {
  id: string
  original: T
  getValue: (id: string) => unknown
  getIsSelected: () => boolean
  toggleSelected: (value?: boolean) => void
  getVisibleCells: () => { column: { id: string } }[]
}
export type TableRow<T> = RowApi<T>

const SELECT = "_select"
const ACTIONS = "_actions"
const SEARCH = "_search"
const ROW_PX: Record<Density, number> = { comfortable: 52, compact: 40 }

export type DataTableProps<T> = {
  /** Names this table's saved views, widths and CSV (`karvan-<id>-<day>.csv`). */
  id: string
  /** The table's name for assistive tech and the CSV's subject. */
  label: string
  rows: readonly T[] | undefined
  status: DataTableStatus
  onRetry?: () => void
  columns: readonly ColumnSpec<T>[]
  getRowId: (row: T) => string
  /** A record with a page of its own: the row opens it wherever it's pressed (BUILD-RULES). */
  rowLink?: (row: T) => RouteLink | null
  /** A record without one opens the side peek; with one, the peek is a look before leaving. */
  peek?: (row: T) => ReactNode
  peekTitle?: (row: T) => string
  views?: readonly TableView[]
  bulkActions?: readonly BulkAction<T>[]
  rowActions?: (row: T) => RowAction<T>[]
  /** "Search bookings", a neutral example in the box. */
  searchPlaceholder?: string
  /** No rows at all (not "no matches"): an illustration-free sentence and a way on. */
  empty?: { title: string; body: string; action?: ReactNode }
  /** A view with no rows of its own ("No drafts"): its sentence while nothing but the view filters the table; `null` keeps "No rows match". */
  viewEmpty?: (viewId: string) => { title: string; body: string; action?: ReactNode } | null
  /** Prefixes the address's keys when a page has two tables. */
  urlKey?: string
  /** The scroll box's height; the default fills the window under the console's head. */
  maxHeight?: string
  /** Under this many px of the table's own width, rows become cards (the content column, not the window: P6b.12). */
  cardBelow?: number
  /** Over this many rows the body is virtualised (§12: over 200). */
  virtualizeOver?: number
  toolbar?: boolean
  /**
   * What a press on a row does when it has a page: open the page (the default, BUILD-RULES' clickable rows), or the side peek with the page's
   * link in it (§10.4's bookings list, DECISIONS P7b.2). The record's name stays a link to its page, and Ctrl or ⌘ opens the page in a new tab.
   */
  rowOpens?: "page" | "peek"
  /** Unit for the count line: "{count} bookings". */
  countLabel?: (count: number, total: number) => string
  /**
   * A grid of the same rows (P7c's tours list: Tour Card v2): the page holds the choice ("table" or "grid") and draws each card; the table
   * still filters, sorts, searches and selects them, so the toggle shows exactly the rows the table would.
   */
  layout?: "table" | "grid"
  renderGrid?: (rows: { row: T; id: string; selected: boolean; toggle: (value?: boolean) => void }[]) => ReactNode
}

/** A row's address, from the registry. */
const linkHref = (link: RouteLink) => hrefFor(routeById(link.route), { params: link.params, query: link.query })

const isInteractive = (target: EventTarget | null) =>
  Boolean(
    (target as HTMLElement | null)?.closest?.(
      "a, button, input, label, [role='checkbox'], [role='menuitem'], [data-no-row-click]",
    ),
  )

function compareValues(a: unknown, b: unknown, collator: Intl.Collator) {
  if (a === null || a === undefined || a === "") return b === null || b === undefined || b === "" ? 0 : 1
  if (b === null || b === undefined || b === "") return -1
  if (typeof a === "number" && typeof b === "number") return a - b
  return collator.compare(String(a), String(b))
}

/** The table's state in the address (sort, filters, view, peek): ids and codes only. The search box's words stay out of it (DECISIONS P7a.5). */
function useTableUrl(prefix: string) {
  return useQueryStates(
    {
      [`${prefix}sort`]: parseAsString.withDefault(""),
      [`${prefix}f`]: parseAsString.withDefault(""),
      [`${prefix}view`]: parseAsString.withDefault(""),
      [`${prefix}peek`]: parseAsString.withDefault(""),
    },
    { history: "replace", scroll: false, throttleMs: 150 },
  )
}

const encodeSort = (sorting: SortingState) =>
  sorting.map((item) => `${item.id}.${item.desc ? "desc" : "asc"}`).join(",")
const decodeSort = (text: string): SortingState =>
  text
    .split(",")
    .filter(Boolean)
    .map((part) => {
      const [id, direction] = part.split(".")
      return { id: id ?? "", desc: direction === "desc" }
    })
    .filter((item) => item.id)
const encodeFilters = (filters: ColumnFiltersState) =>
  filters
    .filter((item) => item.id !== SEARCH && Array.isArray(item.value) && (item.value as string[]).length > 0)
    .map((item) => `${item.id}~${(item.value as string[]).join("|")}`)
    .join(";")
const decodeFilters = (text: string): ColumnFiltersState =>
  text
    .split(";")
    .filter(Boolean)
    .map((part) => {
      const [id, values] = part.split("~")
      return { id: id ?? "", value: (values ?? "").split("|").filter(Boolean) }
    })
    .filter((item) => item.id && (item.value as string[]).length > 0)

export function DataTable<T>(props: DataTableProps<T>) {
  return (
    <Suspense fallback={<TableSkeleton rows={8} />}>
      <NuqsAdapter>
        <DataTableInner {...props} />
      </NuqsAdapter>
    </Suspense>
  )
}

function DataTableInner<T>({
  id,
  label,
  rows,
  status,
  onRetry,
  columns: specs,
  getRowId,
  rowLink,
  peek,
  peekTitle,
  views = [],
  bulkActions = [],
  rowActions,
  searchPlaceholder,
  empty,
  viewEmpty,
  urlKey = "",
  maxHeight,
  cardBelow = 720,
  virtualizeOver = 200,
  toolbar = true,
  countLabel,
  rowOpens = "page",
  layout = "table",
  renderGrid,
}: DataTableProps<T>) {
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const router = useRouter()
  const [url, setUrl] = useTableUrl(urlKey)
  const globalDensity = useThemeStore((state) => state.density)
  const prefs = useMemo(() => readPrefs(id), [id])
  const [density, setDensityState] = useState<Density | null>(prefs.density ?? null)
  const rowDensity: Density = density ?? (globalDensity === "compact" ? "compact" : "comfortable")
  const [ownViews, setOwnViews] = useState<TableView[]>(prefs.views ?? [])
  const searchKey = `${urlKey}${id}`
  const [search, setSearchState] = useState(() => {
    try {
      return (JSON.parse(safeSession.getItem("karvan-table-search") ?? "{}") as Record<string, string>)[searchKey] ?? ""
    } catch {
      return ""
    }
  })
  const setSearch = (text: string) => {
    setSearchState(text)
    try {
      const all = JSON.parse(safeSession.getItem("karvan-table-search") ?? "{}") as Record<string, string>
      if (text) all[searchKey] = text
      else delete all[searchKey]
      safeSession.setItem("karvan-table-search", JSON.stringify(all))
    } catch {
      // Kept for this page view.
    }
  }
  // Typing stays quick over hundreds of rows: the filter follows a step behind the box (INP, P2a.2's lesson for long lists).
  const deferredSearch = useDeferredValue(search)
  const selectable = bulkActions.length > 0
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // The first view is the table's default state (P7b): with nothing in the address, its filters and sort apply, so a list whose first view
  // is "Upcoming" opens on upcoming rows. A first view of "All" has neither, as before.
  const untouched = !url[`${urlKey}view`] && !url[`${urlKey}f`]
  // By its words, not its object: a page may pass a new array of views on every render.
  const firstKey = JSON.stringify([views[0]?.filters ?? null, views[0]?.sort ?? null])
  const sorting = useMemo(() => {
    const [, sort] = JSON.parse(firstKey) as [unknown, SortingState | null]
    return url[`${urlKey}sort`] || !untouched || !sort ? decodeSort(url[`${urlKey}sort`] as string) : sort
  }, [url, urlKey, untouched, firstKey])
  const columnFilters = useMemo(() => {
    const [filters] = JSON.parse(firstKey) as [Record<string, string[]> | null]
    return untouched && filters ? Object.entries(filters).map(([key, value]) => ({ id: key, value })) : decodeFilters(url[`${urlKey}f`] as string)
  }, [url, urlKey, untouched, firstKey])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(() => {
    const out: VisibilityState = {}
    for (const spec of specs) if (spec.hidden) out[spec.id] = false
    for (const hidden of prefs.hidden ?? []) out[hidden] = false
    for (const shown of prefs.shown ?? []) out[shown] = true
    out[SEARCH] = false
    return out
  })
  const [columnPinning, setColumnPinning] = useState<ColumnPinningState>(
    () =>
      prefs.pinning ?? {
        start: [
          ...(selectable ? [SELECT] : []),
          ...specs.filter((spec) => spec.pin === "start").map((spec) => spec.id),
        ],
        end: [...specs.filter((spec) => spec.pin === "end").map((spec) => spec.id), ...(rowActions ? [ACTIONS] : [])],
      },
  )
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>(prefs.sizing ?? {})

  const collator = useMemo(
    () => new Intl.Collator(locale === "fa" ? "fa" : "en", { sensitivity: "base", numeric: true }),
    [locale],
  )

  const columns = useMemo<ColumnDefLite[]>(() => {
    const out: ColumnDefLite[] = []
    if (selectable)
      out.push({
        id: SELECT,
        size: 44,
        minSize: 44,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        header: () => null,
        cell: () => null,
      } as ColumnDefLite)
    for (const spec of specs) {
      out.push({
        id: spec.id,
        accessorFn: (row: T) => spec.value(row),
        header: spec.header,
        size:
          spec.size ??
          (spec.kind === "status"
            ? 150
            : spec.kind === "money" || spec.kind === "date"
              ? 136
              : spec.primary
                ? 220
                : 168),
        minSize: spec.minSize ?? 88,
        enableSorting: spec.sortable !== false,
        enableHiding: !spec.required && !spec.primary,
        sortDescFirst: sortsDescFirst(spec.kind),
        sortUndefined: "last",
        sortFn: (a: RowApi<T>, b: RowApi<T>, columnId: string) =>
          compareValues(a.getValue(columnId), b.getValue(columnId), collator),
        filterFn: (row: RowApi<T>, columnId: string, wanted: unknown) => {
          const values = wanted as string[]
          return !Array.isArray(values) || values.length === 0 || values.includes(String(row.getValue(columnId)))
        },
      } as ColumnDefLite)
    }
    // One hidden column holds each row's words, folded, so the global search is one `includes` per word.
    out.push({
      id: SEARCH,
      accessorFn: (row: T) =>
        foldText(
          specs
            .map((spec) =>
              spec.search
                ? spec.search(row)
                : String(spec.label ? spec.label(String(spec.value(row) ?? "")) : (spec.value(row) ?? "")),
            )
            .join(" "),
        ),
      enableHiding: false,
      enableSorting: false,
      header: () => null,
    } as ColumnDefLite)
    if (rowActions)
      out.push({
        id: ACTIONS,
        size: 52,
        minSize: 52,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
        header: () => null,
        cell: () => null,
      } as ColumnDefLite)
    return out
  }, [specs, selectable, rowActions, collator])

  const data = useMemo(() => (rows ? [...rows] : []), [rows])
  const isRtl = locale === "fa"

  const table = useTable({
    features: FEATURES as never,
    columns,
    data,
    getRowId: (row: T) => getRowId(row),
    state: {
      sorting,
      columnFilters,
      globalFilter: deferredSearch,
      columnVisibility,
      columnPinning,
      columnSizing,
      rowSelection,
    },
    onSortingChange: (updater: unknown) => {
      const next =
        typeof updater === "function"
          ? (updater as (old: SortingState) => SortingState)(sorting)
          : (updater as SortingState)
      // A transition: the press paints at once and the rows follow without holding the next frame (INP; LESSONS P7b.14).
      startTransition(() => void setUrl({ [`${urlKey}sort`]: encodeSort(next) || null }))
    },
    onColumnFiltersChange: (updater: unknown) => {
      const next =
        typeof updater === "function"
          ? (updater as (old: ColumnFiltersState) => ColumnFiltersState)(columnFilters)
          : (updater as ColumnFiltersState)
      startTransition(() => void setUrl({ [`${urlKey}f`]: encodeFilters(next) || null }))
    },
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onColumnSizingChange: setColumnSizing,
    onRowSelectionChange: setRowSelection,
    enableMultiSort: true,
    enableSortingRemoval: true,
    maxMultiSortColCount: 3,
    columnResizeMode: "onChange",
    columnResizeDirection: isRtl ? "rtl" : "ltr",
    globalFilterFn: (row: RowApi<T>, _columnId: string, query: unknown) => {
      const words = foldText(String(query ?? ""))
        .split(" ")
        .filter(Boolean)
      const text = String(row.getValue(SEARCH) ?? "")
      return words.every((word) => text.includes(word))
    },
    getColumnCanGlobalFilter: (column: { id: string }) => column.id === SEARCH,
    enableRowSelection: selectable,
  } as never) as unknown as TableApi<T>

  // Widths, pins and hidden columns are kept per table in this browser.
  useEffect(() => {
    const hidden = Object.entries(columnVisibility)
      .filter(([key, visible]) => key !== SEARCH && !visible)
      .map(([key]) => key)
    const shown = Object.entries(columnVisibility)
      .filter(([key, visible]) => visible && specs.find((spec) => spec.id === key)?.hidden)
      .map(([key]) => key)
    writePrefs(id, { hidden, shown, pinning: columnPinning, sizing: columnSizing })
  }, [id, columnVisibility, columnPinning, columnSizing, specs])

  const shownRows = table.getRowModel().rows
  const total = data.length
  const selected = table.getSelectedRowModel().rows.map((row) => row.original)

  // ---- Views ----
  const allViews = [...views, ...ownViews]
  const activeView = (url[`${urlKey}view`] as string) || (views[0]?.id ?? "")
  const applyView = (view: TableView) => {
    setSearch(view.search ?? "")
    startTransition(
      () =>
        void setUrl({
          [`${urlKey}view`]: view.id === views[0]?.id ? null : view.id,
          [`${urlKey}f`]: view.filters
            ? encodeFilters(Object.entries(view.filters).map(([key, value]) => ({ id: key, value }))) || null
            : null,
          [`${urlKey}sort`]: view.sort ? encodeSort(view.sort) || null : null,
        }),
    )
  }
  // Nothing filters the rows but the active view's own filters: no search, no facet of the reader's.
  const viewOnly = (() => {
    const own = allViews.find((view) => view.id === activeView)?.filters ?? {}
    const keys = Object.keys(own)
    return (
      search === "" &&
      columnFilters.length === keys.length &&
      columnFilters.every((item) => {
        const want = own[item.id]
        const have = item.value as string[]
        return want !== undefined && want.length === have.length && want.every((value) => have.includes(value))
      })
    )
  })()
  const ownEmpty = viewOnly && viewEmpty ? viewEmpty(activeView) : null
  const clearAll = () => {
    setSearch("")
    void setUrl({ [`${urlKey}f`]: null, [`${urlKey}view`]: null })
  }
  const saveView = (name: string) => {
    const view: TableView = {
      id: `own-${nowMs().toString(36)}`,
      label: name,
      own: true,
      search,
      sort: sorting,
      filters: Object.fromEntries(columnFilters.map((item) => [item.id, item.value as string[]])),
    }
    const next = [...ownViews, view]
    setOwnViews(next)
    writePrefs(id, { views: next })
    void setUrl({ [`${urlKey}view`]: view.id })
  }
  const deleteView = (viewId: string) => {
    const next = ownViews.filter((view) => view.id !== viewId)
    setOwnViews(next)
    writePrefs(id, { views: next })
    if (activeView === viewId && views[0]) applyView(views[0])
  }
  const setDensity = (next: Density) => {
    setDensityState(next)
    writePrefs(id, { density: next })
  }

  // ---- Peek ----
  const peekId = url[`${urlKey}peek`] as string
  const peekRow = peekId ? data.find((row) => getRowId(row) === peekId) : undefined
  const openPeek = (row: T) => void setUrl({ [`${urlKey}peek`]: getRowId(row) }, { history: "push" })
  const closePeek = () => void setUrl({ [`${urlKey}peek`]: null })

  const open = (row: T, event?: MouseEvent | KeyboardEvent) => {
    const link = rowLink?.(row)
    if (link && peek && rowOpens === "peek" && !(event && (event.metaKey || event.ctrlKey))) {
      openPeek(row)
      return
    }
    if (link) {
      const href = linkHref(link)
      if (event && (event.metaKey || event.ctrlKey))
        window.open(href.startsWith("/") && locale !== "en" ? `/${locale}${href}` : href, "_blank", "noopener")
      else router.push(href as never)
      return
    }
    if (peek) openPeek(row)
  }

  // ---- Card mode by the table's own width ----
  const box = useRef<HTMLDivElement>(null)
  const width = useInlineSize(box)
  const cards = width !== null && width < cardBelow

  const exportCsv = async () => {
    const { buildCsv, downloadCsv } = await import("./csv")
    const source = selected.length > 0 ? selected : shownRows.map((row) => row.original)
    const visible = specs.filter((spec) => columnVisibility[spec.id] !== false)
    const text = buildCsv(
      visible.map((spec) => ({
        header: spec.header,
        kind: spec.kind,
        currency: spec.currency,
        value: (row: T) =>
          spec.csv
            ? spec.csv(row)
            : spec.kind === "status" && spec.label
              ? spec.label(String(spec.value(row) ?? ""))
              : spec.value(row),
      })),
      source,
    )
    downloadCsv(`karvan-${id}-${demoToday()}.csv`, text)
  }

  const filtered = shownRows.length !== total
  const count = countLabel
    ? countLabel(shownRows.length, total)
    : filtered
      ? t("countOf", { shown: shownRows.length, total })
      : t("count", { count: total })

  return (
    <div className="dt-root" data-table={id} data-density={rowDensity} data-mode={layout === "grid" && renderGrid ? "grid" : cards ? "cards" : "table"} ref={box}>
      {toolbar ? (
        <Toolbar
          table={table}
          specs={specs}
          search={search}
          onSearch={setSearch}
          onClearAll={clearAll}
          searchPlaceholder={searchPlaceholder ?? t("searchPlaceholder")}
          views={allViews}
          activeView={activeView}
          onView={applyView}
          onSaveView={saveView}
          onDeleteView={deleteView}
          density={rowDensity}
          onDensity={setDensity}
          onExport={() => void exportCsv()}
          count={status === "pending" ? "" : count}
          disabled={status !== "success"}
        />
      ) : null}
      {status === "pending" ? (
        <TableSkeleton rows={8} />
      ) : status === "error" ? (
        <div className="dt-state" role="alert" data-table-state="error">
          <span className="dt-state-icon bg-destructive-soft text-destructive-text" aria-hidden="true">
            <TriangleAlert className="size-5" />
          </span>
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          {onRetry ? (
            <Button size="sm" variant="outline" onClick={onRetry} data-table-retry="">
              {t("retry")}
            </Button>
          ) : null}
        </div>
      ) : total === 0 ? (
        <div className="dt-state" data-table-state="empty">
          <p className="text-sm font-semibold">{empty?.title ?? t("emptyTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{empty?.body ?? t("emptyBody")}</p>
          {empty?.action}
        </div>
      ) : shownRows.length === 0 && ownEmpty ? (
        <div className="dt-state" role="status" data-table-state="view-empty">
          <p className="text-sm font-semibold">{ownEmpty.title}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{ownEmpty.body}</p>
          {ownEmpty.action}
        </div>
      ) : shownRows.length === 0 ? (
        <div className="dt-state" role="status" data-table-state="no-match">
          <span className="dt-state-icon bg-muted text-muted-foreground" aria-hidden="true">
            <SearchX className="size-5" />
          </span>
          <p className="text-sm font-semibold">{t("noMatchTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("noMatchBody")}</p>
          <Button size="sm" variant="outline" onClick={clearAll} data-table-clear="">
            {t("clearAll")}
          </Button>
        </div>
      ) : layout === "grid" && renderGrid ? (
        <div className="dt-grid-wrap" data-table-grid="">
          {renderGrid(shownRows.map((row) => ({ row: row.original, id: row.id, selected: row.getIsSelected(), toggle: (value?: boolean) => row.toggleSelected(value) })))}
        </div>
      ) : cards ? (
        <CardList
          table={table}
          rows={shownRows}
          specs={specs}
          label={label}
          selectable={selectable}
          rowActions={rowActions}
          open={open}
          rowLink={rowLink}
          virtualize={shownRows.length > virtualizeOver}
          maxHeight={maxHeight}
        />
      ) : (
        <TableBody
          table={table}
          rows={shownRows}
          specs={specs}
          label={label}
          density={rowDensity}
          selectable={selectable}
          rowActions={rowActions}
          open={open}
          rowLink={rowLink}
          virtualize={shownRows.length > virtualizeOver}
          maxHeight={maxHeight}
        />
      )}
      {selectable && selected.length > 0 ? (
        <BulkBar
          count={selected.length}
          actions={bulkActions}
          rows={selected}
          onClear={() => table.resetRowSelection()}
          onExport={() => void exportCsv()}
        />
      ) : null}
      {peek ? (
        <Sheet open={Boolean(peekRow)} onOpenChange={(next) => !next && closePeek()}>
          <SheetContent
            side="end"
            className="dt-peek w-[min(30rem,100vw)] gap-0 p-0"
            data-table-peek={peekId || undefined}
          >
            {peekRow ? (
              <>
                <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
                  <div className="min-w-0">
                    <SheetTitle className="truncate type-h4">{peekTitle?.(peekRow) ?? getRowId(peekRow)}</SheetTitle>
                    <SheetDescription className="text-xs text-muted-foreground">{t(rowLink ? "peekBody" : "peekEdit")}</SheetDescription>
                  </div>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{peek(peekRow)}</div>
                {rowLink?.(peekRow) ? (
                  <div className="border-t px-5 py-3">
                    <IntentLink
                      href={linkHref(rowLink(peekRow) as RouteLink) as never}
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-text underline-offset-2 hover:underline"
                      data-peek-open=""
                    >
                      <ExternalLink aria-hidden="true" className="size-4" />
                      {t("openPage")}
                    </IntentLink>
                  </div>
                ) : null}
              </>
            ) : null}
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  )
}

/** The table API as this file uses it: v9's instance with the features registered above. */
export type TableApi<T> = {
  getHeaderGroups: () => { id: string; headers: HeaderApi<T>[] }[]
  getRowModel: () => { rows: RowApi<T>[] }
  getSelectedRowModel: () => { rows: RowApi<T>[] }
  getIsAllRowsSelected: () => boolean
  getIsSomeRowsSelected: () => boolean
  toggleAllRowsSelected: (value?: boolean) => void
  resetRowSelection: () => void
  getTotalSize: () => number
  getColumn: (id: string) => ColumnApi | undefined
  getAllLeafColumns: () => ColumnApi[]
  setColumnSizing: (updater: (old: ColumnSizingState) => ColumnSizingState) => void
  resetColumnVisibility: () => void
  resetColumnPinning: () => void
  resetColumnSizing: () => void
}
export type ColumnApi = {
  id: string
  getIsSorted: () => false | "asc" | "desc"
  getSortIndex: () => number
  getCanSort: () => boolean
  toggleSorting: (desc?: boolean, multi?: boolean) => void
  clearSorting: () => void
  getToggleSortingHandler: () => ((event: unknown) => void) | undefined
  getIsPinned: () => false | "start" | "end"
  pin: (position: false | "start" | "end") => void
  getStart: (position: "start") => number
  getAfter: (position: "end") => number
  getSize: () => number
  getIsVisible: () => boolean
  getCanHide: () => boolean
  toggleVisibility: (value?: boolean) => void
  getFacetedUniqueValues: () => Map<unknown, number>
  getFilterValue: () => unknown
  setFilterValue: (value: unknown) => void
  getIsResizing: () => boolean
  getCanResize: () => boolean
}
export type HeaderApi<T> = {
  id: string
  column: ColumnApi
  getSize: () => number
  getResizeHandler: () => (event: unknown) => void
  isPlaceholder: boolean
  _t?: T
}

function pinStyle(column: ColumnApi, isLastStart: boolean, isFirstEnd: boolean) {
  const pinned = column.getIsPinned()
  return {
    style: {
      insetInlineStart: pinned === "start" ? `${column.getStart("start")}px` : undefined,
      insetInlineEnd: pinned === "end" ? `${column.getAfter("end")}px` : undefined,
      inlineSize: `${column.getSize()}px`,
    },
    className: cn(
      pinned && "dt-pinned",
      pinned === "start" && isLastStart && "dt-pinned-edge-start",
      pinned === "end" && isFirstEnd && "dt-pinned-edge-end",
    ),
  }
}

type BodyProps<T> = {
  table: TableApi<T>
  rows: RowApi<T>[]
  specs: readonly ColumnSpec<T>[]
  label: string
  selectable: boolean
  rowActions?: (row: T) => RowAction<T>[]
  open: (row: T, event?: MouseEvent | KeyboardEvent) => void
  rowLink?: (row: T) => RouteLink | null
  virtualize: boolean
}

function SelectAll<T>({ table }: { table: TableApi<T> }) {
  const t = useTranslations("admin.table")
  const all = table.getIsAllRowsSelected()
  const some = table.getIsSomeRowsSelected()
  return (
    <Checkbox
      checked={all}
      indeterminate={!all && some}
      onCheckedChange={(checked) => table.toggleAllRowsSelected(Boolean(checked))}
      aria-label={t("selectAll")}
      data-select-all={all ? "all" : some ? "some" : "none"}
    />
  )
}

function RowMenu<T>({ row, actions }: { row: T; actions: RowAction<T>[] }) {
  const t = useTranslations("admin.table")
  const router = useRouter()
  if (actions.length === 0) return null
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="dt-row-menu" aria-label={t("rowActions")} data-row-menu="">
        <EllipsisVertical aria-hidden="true" className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            variant={action.tone === "destructive" ? "destructive" : "default"}
            className="min-h-10"
            onClick={() => {
              if (action.link) router.push(linkHref(action.link) as never)
              else action.run?.(row)
            }}
            data-row-action={action.id}
          >
            {action.Icon ? <action.Icon aria-hidden="true" /> : null}
            {action.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function HeaderCell<T>({
  header,
  spec,
  table,
  isLastStart,
  isFirstEnd,
}: {
  header: HeaderApi<T>
  spec?: ColumnSpec<T>
  table: TableApi<T>
  isLastStart: boolean
  isFirstEnd: boolean
}) {
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const column = header.column
  const pin = pinStyle(column, isLastStart, isFirstEnd)
  if (column.id === SELECT)
    return (
      <th className={cn("dt-th dt-select", pin.className)} style={pin.style} scope="col">
        <SelectAll table={table} />
      </th>
    )
  if (column.id === ACTIONS)
    return (
      <th className={cn("dt-th", pin.className)} style={pin.style} scope="col">
        <span className="sr-only">{t("rowActions")}</span>
      </th>
    )
  if (!spec) return null
  const sorted = column.getIsSorted()
  const index = column.getSortIndex()
  const SortIcon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ChevronsUpDown
  const ariaSort = sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : "none"
  const onResizeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const grow = locale === "fa" ? "ArrowLeft" : "ArrowRight"
    const shrink = locale === "fa" ? "ArrowRight" : "ArrowLeft"
    if (event.key !== grow && event.key !== shrink) return
    event.preventDefault()
    const delta = (event.key === grow ? 1 : -1) * (event.shiftKey ? 48 : 16)
    table.setColumnSizing((old) => ({
      ...old,
      [column.id]: Math.max(spec.minSize ?? 88, Math.min(640, column.getSize() + delta)),
    }))
  }
  return (
    <th
      className={cn("dt-th", spec.align === "end" && "is-end", pin.className)}
      style={pin.style}
      scope="col"
      aria-sort={column.getCanSort() ? ariaSort : undefined}
      data-col={spec.id}
    >
      {column.getCanSort() ? (
        <button
          type="button"
          className="dt-sort"
          onClick={(event) => column.toggleSorting(undefined, event.shiftKey)}
          title={t("sortHint")}
          data-sort={spec.id}
        >
          <span className="truncate">{spec.header}</span>
          <SortIcon aria-hidden="true" className={cn("size-3.5 shrink-0", !sorted && "opacity-40")} />
          {sorted && index > 0 ? <span className="dt-sort-index">{formatNumber(locale, index + 1)}</span> : null}
        </button>
      ) : (
        <span className="truncate">{spec.header}</span>
      )}
      {column.getCanResize() ? (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={t("resizeColumn", { name: spec.header })}
          aria-valuenow={column.getSize()}
          tabIndex={0}
          className={cn("dt-resize", column.getIsResizing() && "is-resizing")}
          onMouseDown={header.getResizeHandler()}
          onTouchStart={header.getResizeHandler()}
          onDoubleClick={() =>
            table.setColumnSizing((old) => Object.fromEntries(Object.entries(old).filter(([key]) => key !== column.id)))
          }
          onKeyDown={onResizeKey}
          onClick={(event) => event.stopPropagation()}
          data-resize={spec.id}
        />
      ) : null}
    </th>
  )
}

/** The table proper: a scroll box of its own, so the header sticks and pinned columns stick while it scrolls either way, in both directions. */
function TableBody<T>({
  table,
  rows,
  specs,
  label,
  density,
  selectable,
  rowActions,
  open,
  rowLink,
  virtualize,
  maxHeight,
}: BodyProps<T> & { density: Density; maxHeight?: string }) {
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const scroll = useRef<HTMLDivElement>(null)
  const [focus, setFocus] = useState(0)
  const wantFocus = useRef(false)
  const rowPx = ROW_PX[density]
  // TanStack Virtual hands back functions the compiler can't memoise; this body re-renders on scroll by design (UpFork L-PF6D).
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroll.current,
    estimateSize: () => rowPx,
    overscan: 8,
    enabled: virtualize,
    getItemKey: (index) => rows[index]?.id ?? index,
  })
  useEffect(() => virtualizer.measure(), [rowPx, virtualizer])
  const items = virtualize
    ? virtualizer.getVirtualItems()
    : rows.map((_, index) => ({ index, start: index * rowPx, end: (index + 1) * rowPx, key: index }))
  const padTop = virtualize ? (items[0]?.start ?? 0) : 0
  const padBottom = virtualize ? virtualizer.getTotalSize() - (items.at(-1)?.end ?? 0) : 0
  const specById = new Map(specs.map((spec) => [spec.id, spec]))
  const headerGroup = table.getHeaderGroups()[0]
  const headers = (headerGroup?.headers ?? []).filter(
    (header) => header.column.getIsVisible() && header.column.id !== SEARCH,
  )
  const startIds = headers.filter((header) => header.column.getIsPinned() === "start").map((header) => header.column.id)
  const endIds = headers.filter((header) => header.column.getIsPinned() === "end").map((header) => header.column.id)
  const ordered = [
    ...headers.filter((header) => header.column.getIsPinned() === "start"),
    ...headers.filter((header) => !header.column.getIsPinned()),
    ...headers.filter((header) => header.column.getIsPinned() === "end"),
  ]
  const focusAt = Math.min(focus, rows.length - 1)
  const roving = items.some((item) => item.index === focusAt) ? focusAt : (items[0]?.index ?? 0)

  useEffect(() => {
    if (!wantFocus.current) return
    const element = scroll.current?.querySelector<HTMLElement>(`tr[data-index="${focusAt}"]`)
    if (element) {
      wantFocus.current = false
      element.focus({ preventScroll: false })
    }
  })

  const move = (index: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, index))
    setFocus(next)
    wantFocus.current = true
    if (virtualize) virtualizer.scrollToIndex(next, { align: "auto" })
  }
  const onKeyDown = (event: KeyboardEvent<HTMLTableSectionElement>) => {
    const element = (event.target as HTMLElement).closest<HTMLElement>("tr[data-index]")
    if (!element || element !== event.target) return
    const at = Number(element.dataset.index)
    const page = Math.max(1, Math.floor((scroll.current?.clientHeight ?? 400) / rowPx) - 1)
    const keys: Record<string, number> = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      Home: 0,
      End: rows.length - 1,
      PageDown: at + page,
      PageUp: at - page,
    }
    if (event.key in keys) {
      event.preventDefault()
      return move(keys[event.key] as number)
    }
    const row = rows[at]
    if (!row) return
    if (event.key === "Enter") {
      event.preventDefault()
      open(row.original, event)
    } else if (event.key === " " && selectable) {
      event.preventDefault()
      row.toggleSelected()
    }
  }

  return (
    <div
      ref={scroll}
      className="dt-scroll"
      style={maxHeight ? { maxBlockSize: maxHeight } : undefined}
      data-table-scroll=""
    >
      <table
        className="dt-table"
        style={{ inlineSize: `${table.getTotalSize()}px` }}
        aria-rowcount={rows.length + 1}
        aria-label={label}
        data-virtual={virtualize ? "" : undefined}
      >
        <thead className="dt-head">
          <tr aria-rowindex={1}>
            {ordered.map((header) => (
              <HeaderCell
                key={header.id}
                header={header}
                spec={specById.get(header.column.id)}
                table={table}
                isLastStart={header.column.id === startIds.at(-1)}
                isFirstEnd={header.column.id === endIds[0]}
              />
            ))}
          </tr>
        </thead>
        <tbody onKeyDown={onKeyDown} className="dt-body">
          {padTop > 0 ? (
            <tr aria-hidden="true" className="dt-spacer" style={{ blockSize: `${padTop}px` }}>
              <td colSpan={ordered.length} />
            </tr>
          ) : null}
          {items.map((item) => {
            const row = rows[item.index]
            if (!row) return null
            const link = rowLink?.(row.original)
            const cellsById = new Map(
              row.getVisibleCells().map((cell: { column: { id: string } }) => [cell.column.id, cell]),
            )
            return (
              <tr
                key={row.id}
                data-index={item.index}
                data-row-id={row.id}
                aria-rowindex={item.index + 2}
                tabIndex={item.index === roving ? 0 : -1}
                className={cn("dt-tr", row.getIsSelected() && "is-selected", link && "is-link")}
                onFocus={() => setFocus(item.index)}
                onClick={(event) => {
                  if (isInteractive(event.target) || (window.getSelection()?.toString() ?? "") !== "") return
                  open(row.original, event)
                }}
              >
                {ordered.map((header) => {
                  const column = header.column
                  const pin = pinStyle(column, column.id === startIds.at(-1), column.id === endIds[0])
                  if (column.id === SELECT)
                    return (
                      <td key={column.id} className={cn("dt-td dt-select", pin.className)} style={pin.style}>
                        <Checkbox
                          checked={row.getIsSelected()}
                          onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
                          aria-label={t("selectRow", { id: row.id })}
                          tabIndex={-1}
                        />
                      </td>
                    )
                  if (column.id === ACTIONS)
                    return (
                      <td key={column.id} className={cn("dt-td", pin.className)} style={pin.style}>
                        <RowMenu row={row.original} actions={rowActions?.(row.original) ?? []} />
                      </td>
                    )
                  const spec = specById.get(column.id)
                  if (!spec || !cellsById.has(column.id)) return null
                  const content = renderCell(spec, row.original, { locale })
                  return (
                    <td
                      key={column.id}
                      className={cn(
                        "dt-td",
                        spec.align === "end" && "is-end",
                        spec.primary && "is-primary",
                        pin.className,
                      )}
                      style={pin.style}
                    >
                      {spec.primary && link ? (
                        <IntentLink
                          href={linkHref(link) as never}
                          tabIndex={-1}
                          className="dt-primary-link"
                          data-row-link=""
                        >
                          {content}
                        </IntentLink>
                      ) : (
                        content
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
          {padBottom > 0 ? (
            <tr aria-hidden="true" className="dt-spacer" style={{ blockSize: `${padBottom}px` }}>
              <td colSpan={ordered.length} />
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}

/**
 * The phone's and a narrow column's layout: one card per row, the record's name first, the columns marked `card` as label and value,
 * virtualised like the table. A list page's cards are the page, scrolled by the window; a table given `maxHeight` (a box on a page of
 * other things, like /design-system's) keeps its cards in that box too, or 320 cards put everything after them 40,000 px down and
 * an anchor to a later section lands among them (LESSONS P7a.16).
 */
function CardList<T>({
  table,
  rows,
  specs,
  label,
  selectable,
  rowActions,
  open,
  rowLink,
  virtualize,
  maxHeight,
}: BodyProps<T> & { maxHeight?: string }) {
  // React Compiler knows `useVirtualizer` as incompatible and leaves its component alone, but not `useWindowVirtualizer`: compiled, this
  // list kept the first render's empty `getVirtualItems()` for good and drew no cards (LESSONS P7a.10).
  "use no memo"
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const list = useRef<HTMLUListElement>(null)
  // The list's place on the page moves while sections above it load (on /design-system the kit itself arrives late): measured again
  // whenever the page's height changes, or the window virtualiser computes rows for a place the list has left and draws none.
  const [offset, setOffset] = useState(0)
  useLayoutEffect(() => {
    const measure = () => setOffset(Math.round((list.current?.getBoundingClientRect().top ?? 0) + window.scrollY))
    const frame = requestAnimationFrame(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(document.body)
    window.addEventListener("resize", measure)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [])
  const boxed = Boolean(maxHeight)
  const box = useRef<HTMLDivElement>(null)
  const byWindow = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => 132,
    overscan: 6,
    scrollMargin: offset,
    enabled: virtualize && !boxed,
    getItemKey: (index) => rows[index]?.id ?? index,
  })
  // eslint-disable-next-line react-hooks/incompatible-library -- this component is already "use no memo" (above)
  const byBox = useVirtualizer({
    count: rows.length,
    getScrollElement: () => box.current,
    estimateSize: () => 132,
    overscan: 6,
    enabled: virtualize && boxed,
    getItemKey: (index) => rows[index]?.id ?? index,
  })
  const virtualizer = boxed ? byBox : byWindow
  const margin = boxed ? 0 : byWindow.options.scrollMargin
  const primary = specs.find((spec) => spec.primary) ?? specs[0]
  const status = specs.find((spec) => spec.kind === "status" && table.getColumn(spec.id)?.getIsVisible())
  const fields = specs.filter(
    (spec) => spec.card && spec !== primary && spec !== status && table.getColumn(spec.id)?.getIsVisible() !== false,
  )
  const items = virtualize ? virtualizer.getVirtualItems() : rows.map((_, index) => ({ index, start: 0, key: index }))
  return (
    <div className="dt-cards-wrap" data-table-cards="">
      {selectable ? (
        <div className="dt-cards-head">
          <SelectAll table={table} />
          <span className="text-xs text-muted-foreground">{t("selectAll")}</span>
        </div>
      ) : null}
      <div
        ref={box}
        className={boxed ? "dt-cards-box" : undefined}
        style={boxed ? { maxBlockSize: maxHeight } : undefined}
        data-table-cards-box={boxed ? "" : undefined}
      >
        <ul
          ref={list}
          className="dt-cards"
          aria-label={label}
          style={virtualize ? { blockSize: `${virtualizer.getTotalSize()}px`, position: "relative" } : undefined}
        >
          {items.map((item) => {
            const row = rows[item.index]
            if (!row || !primary) return null
            const link = rowLink?.(row.original)
            return (
              <li
                key={row.id}
                data-index={item.index}
                data-row-id={row.id}
                ref={virtualize ? virtualizer.measureElement : undefined}
                style={
                  virtualize
                    ? {
                        position: "absolute",
                        insetInline: 0,
                        top: 0,
                        transform: `translateY(${item.start - margin}px)`,
                      }
                    : undefined
                }
                className={cn("dt-card", row.getIsSelected() && "is-selected")}
                onClick={(event) => {
                  if (isInteractive(event.target) || (window.getSelection()?.toString() ?? "") !== "") return
                  open(row.original, event)
                }}
              >
                <div className="dt-card-top">
                  {selectable ? (
                    <Checkbox
                      checked={row.getIsSelected()}
                      onCheckedChange={(checked) => row.toggleSelected(Boolean(checked))}
                      aria-label={t("selectRow", { id: row.id })}
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    {link ? (
                      <IntentLink href={linkHref(link) as never} className="dt-card-title" data-row-link="">
                        {renderCell(primary, row.original, { locale })}
                      </IntentLink>
                    ) : (
                      <button type="button" className="dt-card-title text-start" onClick={() => open(row.original)}>
                        {renderCell(primary, row.original, { locale })}
                      </button>
                    )}
                  </div>
                  {status ? renderCell(status, row.original, { locale }) : null}
                  {rowActions ? <RowMenu row={row.original} actions={rowActions(row.original)} /> : null}
                </div>
                {fields.length > 0 ? (
                  <dl className="dt-card-fields">
                    {fields.map((spec) => (
                      <div key={spec.id} className="min-w-0">
                        <dt>{spec.header}</dt>
                        <dd>{renderCell(spec, row.original, { locale })}</dd>
                      </div>
                    ))}
                  </dl>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

export function TableSkeleton({ rows }: { rows: number }) {
  return (
    <div className="dt-skeleton" aria-hidden="true" data-table-state="pending">
      <Skeleton className="h-10 w-full rounded-control" />
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-11 w-full rounded-control" style={{ opacity: 1 - index * 0.08 }} />
      ))}
    </div>
  )
}
