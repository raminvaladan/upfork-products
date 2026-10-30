"use client"

import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type FilterFn,
  type Row,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table"
import { Download, Rows3, Rows4 } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import {
  BulkBar,
  FacetedFilter,
  Pagination,
  SelectAllCheckbox,
  ViewOptions,
  type FacetOption,
} from "@/components/data-table/parts"
import { FilterBar, SearchInput } from "@/components/kit/filter-bar"
import { EmptyState, ErrorState, Skeleton } from "@/components/kit/states"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { useIsMobile } from "@/hooks/use-mobile"
import { csvFileName, downloadCsv, type CsvValue } from "@/lib/csv"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { EXPORT_TABLE_EVENT, type ExportTableDetail } from "@/lib/events"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

export type SavedView<TData> = { id: string; label: string; filter?: (row: TData) => boolean }

export type Facet = { columnId: string; title: string; options: FacetOption[] }

/**
 * Rows grouped under header rows (§12.4: transactions by day, "Today", "Yesterday", "Mon, Oct 26" with the day's net).
 * Groups show only while the table is sorted by `columnId` first; any other sort lists the rows plainly.
 */
export type RowGroups<TData> = {
  columnId: string
  key: (row: TData) => string
  header: (key: string, rows: TData[]) => React.ReactNode
}

export type DataTableProps<TData> = {
  /** Names the table for screen readers and the CSV file ("Transactions"). */
  title: string
  columns: ColumnDef<TData, unknown>[]
  data: TData[] | undefined
  getRowId: (row: TData) => string
  loading?: boolean
  error?: unknown
  onRetry?: () => void
  /** Saved views above the toolbar (§11.6): All · Income · Expenses · Pending … */
  views?: SavedView<TData>[]
  facets?: Facet[]
  searchPlaceholder?: string
  /** Text searched for each row (defaults to every column's CSV value). */
  searchText?: (row: TData) => string
  initialSorting?: SortingState
  initialHidden?: string[]
  pageSizes?: number[]
  initialPageSize?: number
  /** The primary row action (§11.6): opens the detail sheet or page. Rows become keyboard-reachable. */
  onRowClick?: (row: TData) => void
  /** Turns on row selection and the floating bulk bar. */
  bulkActions?: (rows: TData[], clear: () => void) => React.ReactNode
  /** Buttons at the right of the toolbar ("Invite member"). */
  toolbarActions?: React.ReactNode
  /** Something at the right end of the saved-views row (the Transactions date range). */
  viewsAside?: React.ReactNode
  /** Phones (< 768px) get these cards instead of columns (Transactions, Invoices). */
  renderCard?: (row: TData) => React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  /** Answers the palette's "Export current table" (only the first table on a page does). */
  exportable?: boolean
  /** The saved view, when the page controls it (a "Total liabilities" row that opens the Liabilities view). */
  view?: string
  onViewChange?: (view: string) => void
  /** The column filters, when the page controls them (a `?category=` link that preselects the Category facet). */
  columnFilters?: ColumnFiltersState
  onColumnFiltersChange?: (filters: ColumnFiltersState) => void
  /** Header rows between groups of rows, sticky under the column header (see RowGroups). */
  groups?: RowGroups<TData>
  /** A row that just arrived: it gets a 1s primary-soft highlight. */
  highlightRowId?: string | null
  className?: string
}

const SELECT = "__select"

const facetFilter: FilterFn<unknown> = (row, columnId, value: string[]) => !value?.length || value.includes(String(row.getValue(columnId)))

function cellValue<TData>(row: Row<TData>, columnId: string): CsvValue {
  const column = row.getAllCells().find((cell) => cell.column.id === columnId)?.column
  const csv = column?.columnDef.meta?.csv
  if (csv) return csv(row.original)
  const value = row.getValue(columnId)
  return typeof value === "object" && value !== null ? JSON.stringify(value) : (value as CsvValue)
}

/**
 * The one table of the app (§11.6) on TanStack Table v8: saved views, debounced search, faceted filters with counts,
 * sortable columns (shift for a second sort), column visibility, a density toggle, pagination, row selection with a
 * floating bulk bar, a sticky header and first column, clickable rows, CSV export of the filtered rows, skeleton /
 * empty / error states, and cards on phones.
 */
export function DataTable<TData>({
  title,
  columns,
  data,
  getRowId,
  loading = false,
  error,
  onRetry,
  views,
  facets = [],
  searchPlaceholder = "Search",
  searchText,
  initialSorting = [],
  initialHidden = [],
  pageSizes = [10, 25, 50],
  initialPageSize = 10,
  onRowClick,
  bulkActions,
  toolbarActions,
  viewsAside,
  renderCard,
  emptyTitle = "Nothing matches these filters",
  emptyDescription = "Try another search, or clear the filters.",
  exportable = true,
  view: viewProp,
  onViewChange,
  columnFilters: filtersProp,
  onColumnFiltersChange,
  groups,
  highlightRowId,
  className,
}: DataTableProps<TData>) {
  // TanStack Table's instance is one mutable object whose getters change under a stable reference, which the React
  // Compiler can't memoise. The compiler is off in this project; if you turn it on, this component and the parts that
  // receive `table` stay uncompiled ("use no memo"), so pages, sorting and filters never show stale rows.
  "use no memo"
  const { appearance } = useThemeCustomizer()
  const mobile = useIsMobile()
  const [ownView, setOwnView] = React.useState(views?.[0]?.id ?? "all")
  const view = viewProp ?? ownView
  const setView = (next: string) => {
    setOwnView(next)
    onViewChange?.(next)
  }
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting)
  const [ownFilters, setOwnFilters] = React.useState<ColumnFiltersState>([])
  const columnFilters = filtersProp ?? ownFilters
  const setColumnFilters = (updater: ColumnFiltersState | ((old: ColumnFiltersState) => ColumnFiltersState)) => {
    const next = typeof updater === "function" ? updater(columnFilters) : updater
    setOwnFilters(next)
    onColumnFiltersChange?.(next)
  }
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>(() => Object.fromEntries(initialHidden.map((id) => [id, false])))
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [pagination, setPagination] = React.useState({ pageIndex: 0, pageSize: initialPageSize })
  // a view chosen from outside starts on its first page, like one chosen from the tabs
  const [lastViewProp, setLastViewProp] = React.useState(viewProp)
  if (viewProp !== lastViewProp) {
    setLastViewProp(viewProp)
    setPagination((current) => ({ ...current, pageIndex: 0 }))
  }
  const [density, setDensity] = React.useState<"comfortable" | "compact" | null>(null)
  const [scrolledX, setScrolledX] = React.useState(false)
  const shownDensity = density ?? appearance.density

  const viewFilter = views?.find((candidate) => candidate.id === view)?.filter
  const rows = React.useMemo(() => (data && viewFilter ? data.filter(viewFilter) : (data ?? [])), [data, viewFilter])
  const facetIds = facets.map((facet) => facet.columnId).join("|")

  const allColumns = React.useMemo<ColumnDef<TData, unknown>[]>(() => {
    const facetSet = new Set(facetIds.split("|"))
    const withFacets = columns.map((column) =>
      column.id && facetSet.has(column.id) && !column.filterFn ? { ...column, filterFn: facetFilter as FilterFn<TData> } : column,
    )
    if (!bulkActions) return withFacets
    return [
      {
        id: SELECT,
        header: ({ table }) => <SelectAllCheckbox table={table} />,
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
            aria-label="Select row"
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
          />
        ),
        enableSorting: false,
        enableHiding: false,
        size: 40,
      },
      ...withFacets,
    ]
  }, [columns, bulkActions, facetIds])

  // The lint warns about the same thing even with "use no memo" above (react-hooks 7.1): the opt-out is deliberate.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: rows,
    columns: allColumns,
    getRowId,
    state: { sorting, columnFilters, globalFilter, columnVisibility, rowSelection, pagination },
    onSortingChange: setSorting,
    onColumnFiltersChange: (updater) => {
      setColumnFilters(updater)
      setPagination((current) => ({ ...current, pageIndex: 0 }))
    },
    onGlobalFilterChange: setGlobalFilter,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onPaginationChange: setPagination,
    enableRowSelection: Boolean(bulkActions),
    enableMultiSort: true,
    autoResetPageIndex: false,
    globalFilterFn: (row, _columnId, query: string) => {
      const needle = query.trim().toLowerCase()
      if (!needle) return true
      const haystack = searchText
        ? searchText(row.original)
        : row
            .getAllCells()
            .map((cell) => String(cellValue(row, cell.column.id) ?? ""))
            .join(" ")
      return haystack.toLowerCase().includes(needle)
    },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  // A row that just arrived is shown: the table turns to its page once it is in the data (a new holding sorts
  // wherever its value puts it, often past the first page).
  const [shownHighlight, setShownHighlight] = React.useState(highlightRowId)
  if (highlightRowId !== shownHighlight) {
    const index = highlightRowId ? table.getPrePaginationRowModel().rows.findIndex((row) => row.id === highlightRowId) : -1
    if (!highlightRowId || index >= 0) {
      setShownHighlight(highlightRowId)
      const page = Math.floor(index / pagination.pageSize)
      if (index >= 0 && page !== pagination.pageIndex) setPagination((current) => ({ ...current, pageIndex: page }))
    }
  }

  const exportColumns = table.getVisibleLeafColumns().filter((column) => column.id !== SELECT && column.id !== "actions")

  const exportCsv = React.useCallback(() => {
    // Filtered and sorted, before pagination: every matching row, in the order on screen. (Not
    // getSortedRowModel().rows filtered by identity: the sorted model holds shallow copies of the rows.)
    const sorted = table.getPrePaginationRowModel().rows
    downloadCsv(
      csvFileName(title, workspaceDay(today())),
      exportColumns.map((column) => column.columnDef.meta?.label ?? column.id),
      sorted.map((row) => exportColumns.map((column) => cellValue(row, column.id))),
    )
    toast(`Exported ${formatNumber(sorted.length)} ${sorted.length === 1 ? "row" : "rows"}`, { description: `${title} as CSV` })
  }, [table, title, exportColumns])

  // The command palette's "Export current table": the first table that hears it answers.
  const latestExport = React.useRef(exportCsv)
  React.useEffect(() => {
    latestExport.current = exportCsv
  })
  React.useEffect(() => {
    if (!exportable) return
    function onExport(event: Event) {
      const detail = (event as CustomEvent<ExportTableDetail>).detail
      if (!detail || detail.handled) return
      detail.handled = true
      latestExport.current()
    }
    window.addEventListener(EXPORT_TABLE_EVENT, onExport)
    return () => window.removeEventListener(EXPORT_TABLE_EVENT, onExport)
  }, [exportable])

  const filtered = Boolean(globalFilter) || columnFilters.length > 0
  const pageRows = table.getRowModel().rows
  // Group headers only while the grouping column leads the sort (a day header means nothing in amount order).
  const grouped = groups && sorting[0]?.id === groups.columnId ? groups : null
  // every row of a group across pages (a day's net counts the rows on the next page too)
  const groupRows = new Map<string, TData[]>()
  if (grouped) {
    for (const row of table.getPrePaginationRowModel().rows) {
      const key = grouped.key(row.original)
      const list = groupRows.get(key)
      if (list) list.push(row.original)
      else groupRows.set(key, [row.original])
    }
  }
  const groupStart = (index: number) => {
    if (!grouped) return null
    const key = grouped.key(pageRows[index].original)
    if (index > 0 && grouped.key(pageRows[index - 1].original) === key) return null
    return { key, rows: groupRows.get(key) ?? [] }
  }
  const selectedRows = table.getSelectedRowModel().rows.map((row) => row.original)
  const clearSelection = () => table.resetRowSelection()
  const clearFilters = () => {
    setGlobalFilter("")
    setColumnFilters([])
    setPagination((current) => ({ ...current, pageIndex: 0 }))
  }
  const visibleColumns = table.getVisibleLeafColumns()
  // The selection column and the first data column stay put when the table scrolls sideways.
  const stickyIds = visibleColumns.slice(0, bulkActions ? 2 : 1).map((column) => column.id)
  const stickyLeft = (id: string) => (bulkActions && id === stickyIds[1] ? "left-10" : "left-0")

  function rowKeyDown(event: React.KeyboardEvent, original: TData) {
    if (event.target !== event.currentTarget) return
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault()
      onRowClick?.(original)
    }
  }

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)} data-slot="data-table">
      {views && views.length > 1 && (
        <div className="flex items-end gap-2 border-b">
        <div role="tablist" aria-label={`${title} views`} className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {views.map((candidate) => {
            const count = data ? (candidate.filter ? data.filter(candidate.filter).length : data.length) : null
            const selected = candidate.id === view
            return (
              <button
                key={candidate.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setView(candidate.id)
                  setPagination((current) => ({ ...current, pageIndex: 0 }))
                  clearSelection()
                }}
                className={cn(
                  "relative -mb-px inline-flex h-9 shrink-0 items-center gap-1.5 border-b-2 px-2.5 text-body transition-colors duration-(--dur-fast) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  selected ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {candidate.label}
                {count !== null && (
                  <span className={cn("rounded-full px-1.5 text-caption tabular-nums", selected ? "bg-primary-soft text-primary-soft-foreground" : "bg-muted text-muted-foreground")}>
                    {formatNumber(count)}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {viewsAside && <div className="shrink-0 pb-1.5">{viewsAside}</div>}
        </div>
      )}

      <FilterBar
        active={filtered}
        onClear={clearFilters}
        actions={
          <>
            {toolbarActions}
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setDensity(shownDensity === "compact" ? "comfortable" : "compact")}
              aria-label={shownDensity === "compact" ? "Comfortable rows" : "Compact rows"}
              title={shownDensity === "compact" ? "Comfortable rows" : "Compact rows"}
              className="hidden sm:inline-flex"
            >
              {shownDensity === "compact" ? <Rows3 strokeWidth={1.75} /> : <Rows4 strokeWidth={1.75} />}
            </Button>
            <ViewOptions table={table} />
            <Button variant="outline" size="sm" className="h-8" onClick={exportCsv} disabled={loading || !data}>
              <Download strokeWidth={1.75} />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sr-only sm:hidden">Export CSV</span>
            </Button>
          </>
        }
      >
        <SearchInput
          value={globalFilter}
          onSearch={(value) => {
            setGlobalFilter(value)
            setPagination((current) => ({ ...current, pageIndex: 0 }))
          }}
          placeholder={searchPlaceholder}
          label={`Search ${title.toLowerCase()}`}
        />
        {facets.map((facet) => (
          <FacetedFilter key={facet.columnId} table={table} columnId={facet.columnId} title={facet.title} options={facet.options} />
        ))}
      </FilterBar>

      {error ? (
        <div className="rounded-xl border bg-card">
          <ErrorState onRetry={onRetry} />
        </div>
      ) : mobile && renderCard && !loading ? (
        pageRows.length ? (
          <ul className="flex flex-col gap-2" aria-label={title}>
            {pageRows.map((row, index) => {
              const start = groupStart(index)
              return (
              <React.Fragment key={row.id}>
              {start && grouped && (
                <li data-slot="group-header" className="sticky top-14 z-5 -mx-1 bg-background px-1 pt-2 pb-1 text-overline text-muted-foreground uppercase first:pt-0">
                  {grouped.header(start.key, start.rows)}
                </li>
              )}
              <li className={cn(row.id === highlightRowId && "*:row-arrive")}>
                {onRowClick ? (
                  <button
                    type="button"
                    onClick={() => onRowClick(row.original)}
                    className="w-full rounded-xl border bg-card p-3 text-left shadow-xs transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {renderCard(row.original)}
                  </button>
                ) : (
                  <div className="rounded-xl border bg-card p-3 shadow-xs">{renderCard(row.original)}</div>
                )}
              </li>
              </React.Fragment>
              )
            })}
          </ul>
        ) : (
          <div className="rounded-xl border bg-card">
            <EmptyState title={emptyTitle} description={emptyDescription} action={filtered && <Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>} />
          </div>
        )
      ) : (
        <div
          role="region"
          aria-label={title}
          tabIndex={-1}
          data-table-density={density ?? undefined}
          data-scrolled-x={scrolledX || undefined}
          onScroll={(event) => setScrolledX(event.currentTarget.scrollLeft > 0)}
          // grouped rows (day headers) need more room: 10 rows and their headers still fit a 900px window
          className={cn("group/table relative overflow-auto rounded-xl border bg-card shadow-xs", groups ? "max-h-[calc(100svh-8rem)]" : "max-h-[70svh]")}
        >
          <table className="w-full min-w-max border-separate border-spacing-0 text-small">
            <caption className="sr-only">{title}</caption>
            <thead className="sticky top-0 z-10">
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted()
                    const sticky = stickyIds.includes(header.column.id)
                    return (
                      <th
                        key={header.id}
                        scope="col"
                        aria-sort={sorted === "asc" ? "ascending" : sorted === "desc" ? "descending" : header.column.getCanSort() ? "none" : undefined}
                        className={cn(
                          "h-10 border-b bg-muted px-3 text-left align-middle text-caption font-medium whitespace-nowrap text-muted-foreground",
                          header.column.columnDef.meta?.align === "right" && "text-right",
                          header.column.id === SELECT && "w-10 px-0 pl-3",
                          sticky && cn("sticky z-10", stickyLeft(header.column.id)),
                          sticky && header.column.id === stickyIds.at(-1) && "group-data-[scrolled-x=true]/table:shadow-edge",
                        )}
                      >
                        {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    )
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: 8 }, (_, index) => (
                  <tr key={index} aria-hidden>
                    {visibleColumns.map((column, columnIndex) => (
                      <td key={column.id} className="h-row border-b px-3">
                        <Skeleton className={cn("h-3.5", columnIndex === 0 ? "w-4" : column.columnDef.meta?.align === "right" ? "ml-auto w-16" : "w-28")} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : pageRows.length === 0 ? (
                <tr>
                  <td colSpan={visibleColumns.length} className="border-b">
                    <EmptyState
                      title={emptyTitle}
                      description={emptyDescription}
                      action={filtered && <Button variant="secondary" size="sm" onClick={clearFilters}>Clear filters</Button>}
                    />
                  </td>
                </tr>
              ) : (
                pageRows.map((row, index) => {
                  const selected = row.getIsSelected()
                  const start = groupStart(index)
                  return (
                    <React.Fragment key={row.id}>
                    {start && grouped && (
                      <tr data-slot="group-header">
                        {/* sticky just under the column header (h-10), opaque so rows slide beneath it */}
                        <td colSpan={visibleColumns.length} className="sticky top-10 z-5 h-8 border-b bg-card px-3 align-middle text-overline text-muted-foreground uppercase">
                          {grouped.header(start.key, start.rows)}
                        </td>
                      </tr>
                    )}
                    <tr
                      data-highlight={row.id === highlightRowId || undefined}
                      data-state={selected ? "selected" : undefined}
                      data-clickable={onRowClick ? true : undefined}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                      onKeyDown={onRowClick ? (event) => rowKeyDown(event, row.original) : undefined}
                      className={cn(
                        "group/row transition-colors duration-(--dur-fast) outline-none",
                        onRowClick && "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                        // Row hover / selected (§7.2): accent/60 and primary-soft/60, painted on cells so sticky ones match.
                        "[&>td]:bg-card hover:[&>td]:bg-accent/60 data-[state=selected]:[&>td]:bg-primary-soft/60",
                        "data-highlight:[&>td]:row-arrive",
                      )}
                    >
                      {row.getVisibleCells().map((cell) => {
                        const sticky = stickyIds.includes(cell.column.id)
                        const meta = cell.column.columnDef.meta
                        return (
                          <td
                            key={cell.id}
                            className={cn(
                              "h-row border-b px-3 align-middle text-foreground group-last/row:border-b-0",
                              meta?.align === "right" && "text-right tabular-nums",
                              cell.column.id === SELECT && "w-10 px-0 pl-3",
                              sticky && cn("sticky z-1", stickyLeft(cell.column.id)),
                              sticky && cell.column.id === stickyIds.at(-1) && "group-data-[scrolled-x=true]/table:shadow-edge",
                              meta?.className,
                            )}
                          >
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </td>
                        )
                      })}
                    </tr>
                    </React.Fragment>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {!error && <Pagination table={table} pageSizes={pageSizes} />}

      {bulkActions && <BulkBar count={selectedRows.length} onClear={clearSelection}>{bulkActions(selectedRows, clearSelection)}</BulkBar>}
    </div>
  )
}
