"use client"

import type { Column, RowData, Table } from "@tanstack/react-table"
import { ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Ellipsis, PlusCircle, Settings2, X, type LucideIcon } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { CsvValue } from "@/lib/csv"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the generics must match TanStack's declaration
  interface ColumnMeta<TData extends RowData, TValue> {
    /** The column's name in menus and the CSV header (defaults to its id). */
    label?: string
    /** Numbers are right-aligned and tabular (§11.6). */
    align?: "left" | "right"
    /** The value written to CSV; defaults to the cell's value. */
    csv?: (row: TData) => CsvValue
    /** Extra classes for this column's cells. */
    className?: string
  }
}

/** A sortable header (§11.6): click sorts, shift-click adds a second sort; aria-sort is on the <th>. */
export function ColumnHeader<TData, TValue>({ column, title }: { column: Column<TData, TValue>; title: string }) {
  "use no memo" // reads the mutable table instance (see DataTable)
  const right = column.columnDef.meta?.align === "right"
  if (!column.getCanSort()) return <span className={cn(right && "block text-right")}>{title}</span>
  const sorted = column.getIsSorted()
  const Icon = sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown
  return (
    <button
      type="button"
      onClick={column.getToggleSortingHandler()}
      className={cn(
        "-mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 transition-colors duration-(--dur-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        right && "flex-row-reverse",
        sorted && "text-foreground",
      )}
      title="Sort (shift-click to add a second sort)"
    >
      {title}
      <Icon aria-hidden strokeWidth={1.75} className={cn("size-3.5", !sorted && "opacity-50")} />
    </button>
  )
}

export type FacetOption = { value: string; label: string; icon?: LucideIcon }

/**
 * A faceted filter (§11.6): a dashed button with the chosen values as chips; the popover lists every value with a
 * checkbox and its count under the other filters, and "Clear".
 */
export function FacetedFilter<TData>({ table, columnId, title, options }: { table: Table<TData>; columnId: string; title: string; options: FacetOption[] }) {
  "use no memo" // reads the mutable table instance (see DataTable)
  const column = table.getColumn(columnId)
  const counts = column?.getFacetedUniqueValues()
  const selected = new Set((column?.getFilterValue() as string[] | undefined) ?? [])

  function toggle(value: string) {
    const next = new Set(selected)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    column?.setFilterValue(next.size ? [...next] : undefined)
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-8 border-dashed shadow-none">
          <PlusCircle strokeWidth={1.75} />
          {title}
          {selected.size > 0 && (
            <>
              <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
              <span className="rounded-sm bg-primary-soft px-1.5 text-caption text-primary-soft-foreground">
                {selected.size > 2 ? `${selected.size} selected` : options.filter((option) => selected.has(option.value)).map((option) => option.label).join(", ")}
              </span>
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-60 p-0">
        <Command>
          <CommandInput placeholder={title} />
          <CommandList>
            <CommandEmpty>Nothing matches.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.has(option.value)
                return (
                  <CommandItem key={option.value} value={option.label} onSelect={() => toggle(option.value)}>
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-4 items-center justify-center rounded-[5px] border border-input",
                        isSelected ? "border-primary bg-primary text-primary-foreground" : "bg-card [&_svg]:invisible",
                      )}
                    >
                      <Check strokeWidth={2.5} className="size-3" />
                    </span>
                    {option.icon && <option.icon aria-hidden strokeWidth={1.75} />}
                    <span className="flex-1">{option.label}</span>
                    <span className="text-caption text-muted-foreground tabular-nums">{formatNumber(counts?.get(option.value) ?? 0)}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {selected.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => column?.setFilterValue(undefined)} className="justify-center">
                    Clear
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** Column visibility (§11.6). */
export function ViewOptions<TData>({ table }: { table: Table<TData> }) {
  "use no memo" // reads the mutable table instance (see DataTable)
  const columns = table.getAllColumns().filter((column) => column.getCanHide())
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="h-8">
          <Settings2 strokeWidth={1.75} />
          <span className="hidden sm:inline">Columns</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-caption text-muted-foreground">Show columns</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map((column) => (
          <DropdownMenuCheckboxItem
            key={column.id}
            checked={column.getIsVisible()}
            onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
            onSelect={(event) => event.preventDefault()}
          >
            {column.columnDef.meta?.label ?? column.id}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Page size, "Showing 1–10 of 37", previous / next and page numbers with the current one in primary-soft (§7.2). */
export function Pagination<TData>({ table, pageSizes }: { table: Table<TData>; pageSizes: number[] }) {
  "use no memo" // reads the mutable table instance (see DataTable)
  const { pageIndex, pageSize } = table.getState().pagination
  const total = table.getFilteredRowModel().rows.length
  const pages = Math.max(1, table.getPageCount())
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)
  const visible = Array.from(new Set([0, pageIndex - 1, pageIndex, pageIndex + 1, pages - 1].filter((page) => page >= 0 && page < pages))).sort((a, b) => a - b)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-small text-muted-foreground">
      <div className="flex items-center gap-3">
        <span aria-live="polite">
          Showing <span className="text-foreground tabular-nums">{formatNumber(from)}–{formatNumber(to)}</span> of{" "}
          <span className="text-foreground tabular-nums">{formatNumber(total)}</span>
        </span>
        <Select value={String(pageSize)} onValueChange={(value) => table.setPageSize(Number(value))}>
          <SelectTrigger size="sm" className="h-8 w-18" aria-label="Rows per page">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            {pageSizes.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <nav aria-label="Pages" className="flex items-center gap-1">
        <Button variant="ghost" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Previous page">
          <ChevronLeft strokeWidth={1.75} />
        </Button>
        {visible.map((page, index) => (
          <React.Fragment key={page}>
            {index > 0 && page - visible[index - 1] > 1 && <span aria-hidden className="px-1">…</span>}
            <button
              type="button"
              onClick={() => table.setPageIndex(page)}
              aria-current={page === pageIndex ? "page" : undefined}
              aria-label={`Page ${page + 1}`}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-md text-small tabular-nums transition-colors duration-(--dur-fast) focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                page === pageIndex ? "bg-primary-soft font-medium text-primary-soft-foreground" : "text-foreground hover:bg-accent",
              )}
            >
              {page + 1}
            </button>
          </React.Fragment>
        ))}
        <Button variant="ghost" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Next page">
          <ChevronRight strokeWidth={1.75} />
        </Button>
      </nav>
    </div>
  )
}

/** The select-all checkbox (this page) and the per-row one; clicks never reach the row. */
export function SelectAllCheckbox<TData>({ table }: { table: Table<TData> }) {
  "use no memo" // reads the mutable table instance (see DataTable)
  return (
    <Checkbox
      checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? "indeterminate" : false}
      onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
      aria-label="Select all rows on this page"
      onClick={(event) => event.stopPropagation()}
    />
  )
}

/**
 * The floating bulk bar (§11.6): bottom centre, popover surface, "3 selected", the actions, ×. Rises in (instant under
 * reduced motion).
 */
export function BulkBar({ count, onClear, children }: { count: number; onClear: () => void; children: React.ReactNode }) {
  if (count === 0) return null
  return (
    <div
      role="toolbar"
      aria-label="Bulk actions"
      className="fixed bottom-6 left-1/2 z-40 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 animate-in items-center gap-1 rounded-xl border bg-popover p-1.5 pl-3.5 text-popover-foreground shadow-lg duration-200 fade-in-0 slide-in-from-bottom-2"
    >
      <span className="pr-2 text-body-strong whitespace-nowrap tabular-nums" aria-live="polite">
        {formatNumber(count)} selected
      </span>
      <span aria-hidden className="h-5 w-px bg-border" />
      <div className="flex items-center gap-0.5 overflow-x-auto">{children}</div>
      <span aria-hidden className="h-5 w-px bg-border" />
      <Button variant="ghost" size="icon-sm" onClick={onClear} aria-label="Clear selection">
        <X strokeWidth={1.75} />
      </Button>
    </div>
  )
}

/** The row's … menu trigger (§11.6: View, Edit, Duplicate, Delete live in a menu, not as icon buttons). */
export function RowActionsTrigger({ label }: { label: string }) {
  return (
    <DropdownMenuTrigger asChild>
      <Button variant="ghost" size="icon-sm" aria-label={label} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
        <Ellipsis strokeWidth={1.75} />
      </Button>
    </DropdownMenuTrigger>
  )
}
