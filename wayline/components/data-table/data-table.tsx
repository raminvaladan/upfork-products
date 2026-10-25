"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type RowSelectionState,
  type SortingState,
  type VisibilityState,
  type Row,
} from "@tanstack/react-table"
import { useVirtualizer } from "@tanstack/react-virtual"
import { parseAsArrayOf, parseAsInteger, parseAsString, useQueryStates } from "nuqs"
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Columns3, Download, FilterX, ListFilter, Plus, Search, Trash2, X, ChevronRight as Chevron, Bookmark } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { EmptyState } from "@/components/system/states"
import { useMediaQuery } from "@/lib/use-media"
import { toast } from "sonner"

export interface FilterDef<T> {
  id: string
  label: string
  options: Array<{ value: string; label: string; count?: number }>
  /** Does the row match one of the chosen values? */
  match: (row: T, values: string[]) => boolean
}

export interface ViewDef<T> {
  id: string
  label: string
  filter?: (row: T) => boolean
  count?: number
}

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    align?: "start" | "end" | "center"
    sticky?: "start" | "end"
    hidden?: boolean
    width?: number
    label?: string
    csv?: (row: TData) => string | number
  }
}

interface Props<T> {
  /** Key for URL state and saved views ("orders"). */
  id: string
  data: T[]
  columns: Array<ColumnDef<T, unknown>>
  getRowId: (row: T) => string
  rowHref?: (row: T) => string
  searchPlaceholder?: string
  search?: (row: T, q: string) => boolean
  filters?: Array<FilterDef<T>>
  views?: Array<ViewDef<T>>
  initialSort?: SortingState
  selectable?: boolean
  bulkActions?: (rows: T[], clear: () => void) => React.ReactNode
  toolbar?: React.ReactNode
  /** Rows above this many use virtual scrolling instead of pages. */
  virtualize?: boolean
  pageSizes?: number[]
  mobileCard?: (row: T) => React.ReactNode
  onPreview?: (row: T) => void
  empty?: { title: string; description: string; action?: React.ReactNode; icon?: React.ComponentType<{ className?: string }> }
  rowClassName?: (row: T) => string | undefined
  className?: string
  /** Row IDs to flash (status just changed). */
  flash?: Set<string>
  exportName?: string
  height?: number
}

const SAVED_KEY = (id: string) => `wayline:views:${id}`

export function DataTable<T>(props: Props<T>) {
  const { id, data, columns, getRowId, rowHref, search, filters = [], views = [], initialSort = [], selectable, bulkActions, toolbar, virtualize, pageSizes = [25, 50, 100], mobileCard, onPreview, empty, rowClassName, className, exportName, height = 640 } = props
  const router = useRouter()
  const isMobile = useMediaQuery("(max-width: 767px)")
  const [qs, setQs] = useQueryStates(
    {
      q: parseAsString.withDefault(""),
      view: parseAsString.withDefault(views[0]?.id ?? "all"),
      page: parseAsInteger.withDefault(1),
      size: parseAsInteger.withDefault(pageSizes[0]),
      sort: parseAsString.withDefault(""),
      f: parseAsArrayOf(parseAsString, ";").withDefault([]),
    },
    { history: "replace", shallow: true, urlKeys: { q: `${id}_q`, view: "view", page: "page", size: "size", sort: "sort", f: "f" } },
  )
  const [sorting, setSorting] = useState<SortingState>(() => (qs.sort ? qs.sort.split(",").map((s) => ({ id: s.replace(/^-/, ""), desc: s.startsWith("-") })) : initialSort))
  const [visibility, setVisibility] = useState<VisibilityState>(() => Object.fromEntries(columns.filter((c) => c.meta?.hidden).map((c) => [String(c.id ?? (c as { accessorKey?: string }).accessorKey), false])))
  const [selection, setSelection] = useState<RowSelectionState>({})
  const [saved, setSaved] = useState<Array<{ id: string; label: string; q: string; f: string[] }>>([])
  const [filterSheet, setFilterSheet] = useState(false)
  const [focusIdx, setFocusIdx] = useState(-1)
  const tableRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    try {
      setSaved(JSON.parse(localStorage.getItem(SAVED_KEY(id)) ?? "[]"))
    } catch {}
  }, [id])

  // Filter values from the URL: "status:a,b;type:c"
  const active = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const part of qs.f) {
      const [k, v] = part.split(":")
      if (k && v) m.set(k, v.split(",").filter(Boolean))
    }
    return m
  }, [qs.f])
  const setFilter = (fid: string, values: string[]) => {
    const next = new Map(active)
    if (values.length) next.set(fid, values)
    else next.delete(fid)
    setQs({ f: [...next].map(([k, v]) => `${k}:${v.join(",")}`), page: 1 })
  }

  const viewDef = views.find((v) => v.id === qs.view)
  const savedView = saved.find((v) => v.id === qs.view)
  const rows = useMemo(() => {
    const q = qs.q.trim().toLowerCase()
    return data.filter((r) => {
      if (viewDef?.filter && !viewDef.filter(r)) return false
      for (const [fid, values] of active) {
        const fdef = filters.find((x) => x.id === fid)
        if (fdef && values.length && !fdef.match(r, values)) return false
      }
      if (q && search && !search(r, q)) return false
      return true
    })
  }, [data, qs.q, viewDef, active, filters, search])

  const allColumns = useMemo<Array<ColumnDef<T, unknown>>>(() => {
    if (!selectable) return columns
    return [
      {
        id: "_select",
        size: 44,
        enableSorting: false,
        meta: { sticky: "start", width: 44, label: "Select" },
        header: ({ table }) => (
          <Checkbox
            aria-label="Select all rows on this page"
            checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "indeterminate" : false}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            onClick={(e) => e.stopPropagation()}
          />
        ),
        cell: ({ row }) => <Checkbox aria-label="Select row" checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
      },
      ...columns,
    ]
  }, [columns, selectable])

  const table = useReactTable({
    data: rows,
    columns: allColumns,
    state: { sorting, columnVisibility: visibility, rowSelection: selection },
    getRowId,
    onSortingChange: (u) => {
      const next = typeof u === "function" ? u(sorting) : u
      setSorting(next)
      setQs({ sort: next.map((s) => (s.desc ? "-" : "") + s.id).join(",") || null })
    },
    onColumnVisibilityChange: setVisibility,
    onRowSelectionChange: setSelection,
    enableMultiSort: true,
    isMultiSortEvent: (e) => (e as MouseEvent).shiftKey,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  const sortedRows = table.getRowModel().rows
  const pageCount = Math.max(1, Math.ceil(sortedRows.length / qs.size))
  const page = Math.min(qs.page, pageCount)
  const visibleRows = virtualize ? sortedRows : sortedRows.slice((page - 1) * qs.size, page * qs.size)
  // Phones list cards instead of a virtual grid: a long (virtualised) table shows 50 at a time with "Show more".
  const [phoneLimit, setPhoneLimit] = useState(50)
  useEffect(() => setPhoneLimit(50), [qs.q, qs.f, qs.view])
  const phoneRows = virtualize ? visibleRows.slice(0, phoneLimit) : visibleRows
  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original)

  const open = (r: Row<T>, newTab = false) => {
    if (!rowHref) return
    const href = rowHref(r.original)
    if (newTab) window.open(href, "_blank")
    else router.push(href)
  }

  // Keyboard: j/k move, Enter open, Space select, o preview.
  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement
    if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName) && t.getAttribute("role") !== "row") return
    if (e.key === "j" || e.key === "ArrowDown") {
      e.preventDefault()
      setFocusIdx((i) => Math.min(visibleRows.length - 1, i + 1))
    } else if (e.key === "k" || e.key === "ArrowUp") {
      e.preventDefault()
      setFocusIdx((i) => Math.max(0, i - 1))
    } else if (e.key === "Enter" && focusIdx >= 0) {
      e.preventDefault()
      open(visibleRows[focusIdx], e.metaKey || e.ctrlKey)
    } else if (e.key === " " && focusIdx >= 0 && selectable) {
      e.preventDefault()
      visibleRows[focusIdx].toggleSelected()
    } else if (e.key === "o" && focusIdx >= 0 && onPreview) {
      e.preventDefault()
      onPreview(visibleRows[focusIdx].original)
    }
  }
  useEffect(() => {
    if (focusIdx < 0) return
    const el = tableRef.current?.querySelector<HTMLElement>(`[data-row-index="${focusIdx}"]`)
    el?.focus({ preventScroll: false })
  }, [focusIdx])

  const exportCsv = (kind: "csv" | "xls") => {
    const cols = table.getVisibleLeafColumns().filter((c) => c.id !== "_select" && c.columnDef.meta?.label !== "Actions")
    const head = cols.map((c) => c.columnDef.meta?.label ?? c.id)
    const body = sortedRows.map((r) =>
      cols.map((c) => {
        const csv = c.columnDef.meta?.csv
        const v = csv ? csv(r.original) : r.getValue(c.id)
        return v === undefined || v === null ? "" : String(v)
      }),
    )
    const name = `${exportName ?? id}-${new Date().toISOString().slice(0, 10)}`
    let blob: Blob
    if (kind === "csv") {
      const esc = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
      blob = new Blob([[head, ...body].map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" })
    } else {
      const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
      const rowsXml = [head, ...body].map((r) => `<Row>${r.map((c) => `<Cell><Data ss:Type="${/^-?\d+(\.\d+)?$/.test(c) ? "Number" : "String"}">${xml(c)}</Data></Cell>`).join("")}</Row>`).join("")
      blob = new Blob([`<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="${xml(id)}"><Table>${rowsXml}</Table></Worksheet></Workbook>`], { type: "application/vnd.ms-excel" })
    }
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = `${name}.${kind}`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success(`Exported ${sortedRows.length} rows`, { description: `${name}.${kind} · current filters and visible columns` })
  }

  const saveView = () => {
    const label = window.prompt("Name this view", "My view")
    if (!label) return
    const v = { id: `saved-${Date.now().toString(36)}`, label, q: qs.q, f: qs.f }
    const next = [...saved, v]
    setSaved(next)
    try {
      localStorage.setItem(SAVED_KEY(id), JSON.stringify(next))
    } catch {}
    setQs({ view: v.id })
    toast.success(`Saved view “${label}”`)
  }
  const deleteView = (vid: string) => {
    const next = saved.filter((v) => v.id !== vid)
    setSaved(next)
    try {
      localStorage.setItem(SAVED_KEY(id), JSON.stringify(next))
    } catch {}
    setQs({ view: views[0]?.id ?? "all" })
  }

  const activeCount = [...active.values()].reduce((a, v) => a + v.length, 0)
  const parentRef = useRef<HTMLDivElement>(null)
  const virtualizer = useVirtualizer({ count: virtualize ? visibleRows.length : 0, getScrollElement: () => parentRef.current, estimateSize: () => 48, overscan: 12 })

  // Scroll shadows for the horizontal scroller.
  const [shadow, setShadow] = useState({ start: false, end: false })
  const onScroll = () => {
    const el = parentRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    const x = Math.abs(el.scrollLeft)
    setShadow({ start: x > 2, end: x < max - 2 })
  }
  useEffect(onScroll, [rows.length, visibility])

  const viewTabs = (views.length > 0 || saved.length > 0) && (
    <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-0.5" role="tablist" aria-label="Views">
      {views.map((v) => {
        const count = v.count ?? (v.filter ? data.filter(v.filter).length : data.length)
        return (
          <button
            key={v.id}
            role="tab"
            type="button"
            aria-selected={qs.view === v.id}
            onClick={() => setQs({ view: v.id, page: 1 })}
            className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground", qs.view === v.id && "bg-surface text-foreground shadow-card hairline")}
          >
            {v.label}
            <span className="num text-[11.5px] text-faint-foreground">{count}</span>
          </button>
        )
      })}
      {saved.map((v) => (
        <span key={v.id} className={cn("group flex h-8 shrink-0 items-center rounded-[9px] ps-2.5 text-[13px] font-medium text-muted-foreground", qs.view === v.id && "bg-surface text-foreground shadow-card hairline")}>
          <button type="button" role="tab" aria-selected={qs.view === v.id} onClick={() => setQs({ view: v.id, q: v.q, f: v.f, page: 1 })} className="flex items-center gap-1.5">
            <Bookmark className="size-3.5" /> {v.label}
          </button>
          <button type="button" aria-label={`Delete view ${v.label}`} onClick={() => deleteView(v.id)} className="ms-1 rounded p-1 opacity-0 group-hover:opacity-100 hover:bg-accent">
            <X className="size-3" />
          </button>
        </span>
      ))}
      <Button variant="ghost" size="sm" className="h-8 shrink-0 text-muted-foreground" onClick={saveView}>
        <Plus /> Save view
      </Button>
    </div>
  )

  const filterMenus = filters.map((fd) => {
    const values = active.get(fd.id) ?? []
    return (
      <DropdownMenu key={fd.id}>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className={cn("h-9 shrink-0", values.length && "border-signal-ink")}>
            {fd.label}
            {values.length > 0 && <span className="num rounded-full bg-signal px-1.5 text-[11px] font-bold text-on-signal">{values.length}</span>}
            <ChevronsUpDown className="size-3.5 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
          {fd.options.map((o) => (
            <DropdownMenuCheckboxItem
              key={o.value}
              checked={values.includes(o.value)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(c) => setFilter(fd.id, c ? [...values, o.value] : values.filter((x) => x !== o.value))}
            >
              <span className="flex-1 truncate">{o.label}</span>
              {o.count !== undefined && <span className="num text-[11.5px] text-faint-foreground">{o.count}</span>}
            </DropdownMenuCheckboxItem>
          ))}
          {values.length > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setFilter(fd.id, [])}>Clear</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  })

  const toolbarRow = (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1 md:max-w-[320px]">
        <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={qs.q} onChange={(e) => setQs({ q: e.target.value || null, page: 1 })} placeholder={props.searchPlaceholder ?? "Search"} className="h-9 ps-8" aria-label="Search" />
      </div>
      {isMobile ? (
        filters.length > 0 && (
          <Button variant="outline" size="sm" className="h-9" onClick={() => setFilterSheet(true)}>
            <ListFilter /> Filters{activeCount ? ` (${activeCount})` : ""}
          </Button>
        )
      ) : (
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto">{filterMenus}</div>
      )}
      <div className="ms-auto flex shrink-0 items-center gap-2">
        {toolbar}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="size-9" aria-label="Export">
              <Download />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel className="micro text-faint-foreground">Export {sortedRows.length} rows</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => exportCsv("csv")}>CSV</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => exportCsv("xls")}>Excel (.xls)</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {!isMobile && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="size-9" aria-label="Columns">
                <Columns3 />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="micro text-faint-foreground">Columns</DropdownMenuLabel>
              {table
                .getAllLeafColumns()
                .filter((c) => c.id !== "_select" && c.getCanHide())
                .map((c) => (
                  <DropdownMenuCheckboxItem key={c.id} checked={c.getIsVisible()} onSelect={(e) => e.preventDefault()} onCheckedChange={(v) => c.toggleVisibility(!!v)}>
                    {c.columnDef.meta?.label ?? c.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </div>
  )

  const chips = activeCount > 0 && (
    <div className="flex flex-wrap items-center gap-1.5">
      {[...active].flatMap(([fid, values]) => {
        const fd = filters.find((x) => x.id === fid)
        return values.map((v) => (
          <span key={`${fid}:${v}`} className="flex h-6 items-center gap-1 rounded-full border bg-surface ps-2 pe-1 text-[12px]">
            <span className="text-muted-foreground">{fd?.label}:</span> {fd?.options.find((o) => o.value === v)?.label ?? v}
            <button type="button" aria-label="Remove filter" onClick={() => setFilter(fid, values.filter((x) => x !== v))} className="rounded-full p-0.5 hover:bg-accent">
              <X className="size-3" />
            </button>
          </span>
        ))
      })}
      <button type="button" onClick={() => setQs({ f: null, page: 1 })} className="text-[12px] font-medium text-signal-ink hover:underline">
        Clear all
      </button>
    </div>
  )

  const noResults = rows.length === 0 && data.length > 0
  const noData = data.length === 0

  return (
    <div className={cn("flex min-w-0 flex-col gap-3", className)}>
      {viewTabs}
      <div className="flex flex-col gap-2">
        {toolbarRow}
        {chips}
      </div>
      <div className="relative min-w-0 overflow-hidden rounded-[var(--radius)] border bg-surface shadow-card" ref={tableRef} onKeyDown={onKey}>
        {noData ? (
          <EmptyState icon={empty?.icon} title={empty?.title ?? "Nothing here yet"} description={empty?.description ?? "Records you create will appear here."} action={empty?.action} />
        ) : noResults ? (
          <EmptyState
            icon={FilterX}
            title="No results"
            description={`Nothing matches ${qs.q ? `“${qs.q}”` : "these filters"}${activeCount ? ` with ${activeCount} filter${activeCount === 1 ? "" : "s"}` : ""}${savedView || (viewDef && viewDef.id !== views[0]?.id) ? ` in the ${(savedView ?? viewDef)!.label} view` : ""}.`}
            action={
              <Button variant="outline" onClick={() => setQs({ q: null, f: null, view: views[0]?.id ?? null, page: 1 })}>
                <FilterX /> Clear filters
              </Button>
            }
          />
        ) : isMobile ? (
          <ul className="divide-y">
            {phoneRows.map((r) => (
              <li key={r.id} className={cn("relative", rowClassName?.(r.original))}>
                <div className="flex items-center gap-3 px-4 py-3">
                  {selectable && <Checkbox aria-label="Select row" checked={r.getIsSelected()} onCheckedChange={(v) => r.toggleSelected(!!v)} className="relative z-[2]" />}
                  <div className="min-w-0 flex-1">{mobileCard ? mobileCard(r.original) : <DefaultCard row={r} />}</div>
                  {rowHref && <Chevron className="size-4 shrink-0 text-faint-foreground rtl:-scale-x-100" />}
                </div>
                {rowHref && <Link href={rowHref(r.original)} className="absolute inset-0 z-[1]" aria-label={`Open ${r.id}`} />}
              </li>
            ))}
            {phoneRows.length < visibleRows.length && (
              <li className="p-3">
                <Button variant="outline" className="w-full" onClick={() => setPhoneLimit((n) => n + 50)}>
                  Show more <span className="num text-muted-foreground">{(visibleRows.length - phoneRows.length).toLocaleString()} left</span>
                </Button>
              </li>
            )}
          </ul>
        ) : (
          <div ref={parentRef} onScroll={onScroll} className="relative overflow-auto" style={virtualize ? { maxHeight: height } : undefined}>
            <table className="w-full border-separate border-spacing-0 text-[13px]" role="grid" aria-rowcount={sortedRows.length}>
              <thead className="sticky top-0 z-[3]">
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => {
                      const meta = h.column.columnDef.meta
                      const sort = h.column.getIsSorted()
                      return (
                        <th
                          key={h.id}
                          scope="col"
                          aria-sort={sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined}
                          style={{ width: meta?.width, minWidth: meta?.width }}
                          className={cn(
                            "h-10 border-b bg-surface-sunken px-3 text-[12px] font-medium whitespace-nowrap text-muted-foreground first:ps-4 last:pe-4",
                            meta?.align === "end" ? "text-end" : meta?.align === "center" ? "text-center" : "text-start",
                            meta?.sticky === "start" && "sticky start-0 z-[2]",
                            meta?.sticky === "end" && "sticky end-0 z-[2]",
                            meta?.sticky === "start" && shadow.start && "shadow-[inset_-1px_0_0_var(--border),6px_0_10px_-8px_oklch(0.2_0.02_135/0.25)]",
                            meta?.sticky === "end" && shadow.end && "shadow-[inset_1px_0_0_var(--border),-6px_0_10px_-8px_oklch(0.2_0.02_135/0.25)]",
                          )}
                        >
                          {h.isPlaceholder ? null : h.column.getCanSort() ? (
                            <button type="button" onClick={h.column.getToggleSortingHandler()} className={cn("inline-flex items-center gap-1 hover:text-foreground", meta?.align === "end" && "flex-row-reverse")}>
                              {flexRender(h.column.columnDef.header, h.getContext())}
                              {sort === "asc" ? <ArrowUp className="size-3.5" /> : sort === "desc" ? <ArrowDown className="size-3.5" /> : <ChevronsUpDown className="size-3 opacity-40" />}
                            </button>
                          ) : (
                            flexRender(h.column.columnDef.header, h.getContext())
                          )}
                        </th>
                      )
                    })}
                  </tr>
                ))}
              </thead>
              <tbody>
                {virtualize && virtualizer.getVirtualItems().length > 0 && <tr style={{ height: virtualizer.getVirtualItems()[0].start }} aria-hidden />}
                {(virtualize ? virtualizer.getVirtualItems().map((vi) => visibleRows[vi.index]) : visibleRows).map((r, i) => {
                  const idx = virtualize ? virtualizer.getVirtualItems()[i].index : i
                  return (
                    <tr
                      key={r.id}
                      role="row"
                      tabIndex={0}
                      data-row-index={idx}
                      aria-selected={selectable ? r.getIsSelected() : undefined}
                      onFocus={() => setFocusIdx(idx)}
                      onClick={(e) => {
                        if ((e.target as HTMLElement).closest("a,button,[role=checkbox],input,label")) return
                        open(r, e.metaKey || e.ctrlKey)
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1 && !(e.target as HTMLElement).closest("a")) open(r, true)
                      }}
                      className={cn(
                        "group outline-none",
                        rowHref && "cursor-pointer",
                        props.flash?.has(r.id) && "row-flash",
                        rowClassName?.(r.original),
                      )}
                      style={{ height: "var(--row-h)" }}
                    >
                      {r.getVisibleCells().map((c) => {
                        const meta = c.column.columnDef.meta
                        return (
                          <td
                            key={c.id}
                            className={cn(
                              "border-b bg-surface px-3 transition-colors group-last:border-b-0 group-hover:bg-[color-mix(in_oklch,var(--surface),var(--foreground)_3%)] group-focus-visible:bg-[color-mix(in_oklch,var(--signal)_10%,var(--surface))] first:ps-4 last:pe-4",
                              r.getIsSelected() && "bg-[color-mix(in_oklch,var(--signal)_8%,var(--surface))]",
                              meta?.align === "end" ? "text-end" : meta?.align === "center" ? "text-center" : "text-start",
                              meta?.sticky === "start" && "sticky start-0 z-[1]",
                              meta?.sticky === "end" && "sticky end-0 z-[1]",
                              meta?.sticky === "start" && shadow.start && "shadow-[inset_-1px_0_0_var(--border),6px_0_10px_-8px_oklch(0.2_0.02_135/0.25)]",
                              meta?.sticky === "end" && shadow.end && "shadow-[inset_1px_0_0_var(--border),-6px_0_10px_-8px_oklch(0.2_0.02_135/0.25)]",
                            )}
                            style={{ width: meta?.width, minWidth: meta?.width, maxWidth: meta?.width ? meta.width * 1.6 : undefined }}
                          >
                            {flexRender(c.column.columnDef.cell, c.getContext())}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
                {virtualize && virtualizer.getVirtualItems().length > 0 && <tr style={{ height: virtualizer.getTotalSize() - (virtualizer.getVirtualItems().at(-1)?.end ?? 0) }} aria-hidden />}
              </tbody>
            </table>
          </div>
        )}
        {!noData && !noResults && !virtualize && (
          <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[12.5px] text-muted-foreground">
            <span className="num">
              {(page - 1) * qs.size + 1}–{Math.min(page * qs.size, sortedRows.length)} of {sortedRows.length.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              {!isMobile && (
                <Select value={String(qs.size)} onValueChange={(v) => setQs({ size: Number(v), page: 1 })}>
                  <SelectTrigger size="sm" aria-label="Rows per page" className="num h-8 text-[12.5px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pageSizes.map((s) => (
                      <SelectItem key={s} value={String(s)} className="num">
                        {s} / page
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Button variant="outline" size="icon-sm" disabled={page <= 1} onClick={() => setQs({ page: page - 1 })} aria-label="Previous page">
                <ChevronLeft className="rtl:-scale-x-100" />
              </Button>
              <span className="num">
                {page} / {pageCount}
              </span>
              <Button variant="outline" size="icon-sm" disabled={page >= pageCount} onClick={() => setQs({ page: page + 1 })} aria-label="Next page">
                <ChevronRight className="rtl:-scale-x-100" />
              </Button>
            </div>
          </div>
        )}
        {virtualize && !noData && !noResults && (
          <div className="border-t px-4 py-2.5 text-[12.5px] text-muted-foreground">
            <span className="num">{sortedRows.length.toLocaleString()}</span> rows{isMobile ? "" : " · scroll to load more"}
          </div>
        )}
      </div>

      {/* Floating bulk action bar */}
      {selectable && selectedRows.length > 0 && bulkActions && (
        <div className="fixed inset-x-3 bottom-4 z-40 mx-auto flex max-w-[720px] items-center gap-2 rounded-[14px] border bg-foreground px-3 py-2 text-background shadow-float fade-up sm:inset-x-6">
          <span className="num ps-1 text-[13px] font-medium">{selectedRows.length} selected</span>
          <div className="ms-auto flex flex-wrap items-center justify-end gap-1.5 [&_button]:h-8">{bulkActions(selectedRows, () => setSelection({}))}</div>
          <Button size="icon-sm" variant="ghost" onClick={() => setSelection({})} aria-label="Clear selection" className="text-background hover:bg-background/15 hover:text-background">
            <X />
          </Button>
        </div>
      )}

      <Sheet open={filterSheet} onOpenChange={setFilterSheet}>
        <SheetContent side="bottom" className="max-h-[80dvh] rounded-t-[18px]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
            <SheetDescription>{rows.length} matching</SheetDescription>
          </SheetHeader>
          <div className="space-y-5 overflow-y-auto px-4 pb-6">
            {filters.map((fd) => {
              const values = active.get(fd.id) ?? []
              return (
                <fieldset key={fd.id}>
                  <legend className="micro mb-2 text-faint-foreground">{fd.label}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {fd.options.map((o) => {
                      const on = values.includes(o.value)
                      return (
                        <button key={o.value} type="button" aria-pressed={on} onClick={() => setFilter(fd.id, on ? values.filter((x) => x !== o.value) : [...values, o.value])} className={cn("h-9 rounded-full border px-3 text-[13px]", on && "border-signal-ink bg-signal text-on-signal")}>
                          {o.label}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              )
            })}
            <Button variant="outline" className="w-full" onClick={() => setQs({ f: null })}>
              <Trash2 /> Clear all filters
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}

function DefaultCard<T>({ row }: { row: Row<T> }) {
  const cells = row.getVisibleCells().filter((c) => c.column.id !== "_select")
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">{flexRender(cells[0].column.columnDef.cell, cells[0].getContext())}</div>
      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] text-muted-foreground">
        {cells.slice(1, 4).map((c) => (
          <span key={c.id} className="min-w-0 truncate">
            {flexRender(c.column.columnDef.cell, c.getContext())}
          </span>
        ))}
      </div>
    </div>
  )
}
