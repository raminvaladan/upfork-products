"use client"

import * as React from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, Settings2Icon, StarIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Checkbox } from "@/components/ui/checkbox"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import { ContactAvatar, Highlight, LabelChips, NewBadge, StatusIndicator } from "./bits"
import { commands } from "./commands"
import { ContactMenuItems, RowMenu } from "./contact-menu"
import { onRowsKeyDown, rowClick } from "./contact-list"
import { ListEmptyState } from "./empty-state"
import { useVisible } from "./hooks"
import { formatDate, formatDateTime, formatPhone, fullName, isNew } from "./logic"
import { selection } from "./selection"
import { book, savePrefs, useContacts } from "./store"
import type { Contact, Density, SortField } from "./types"

export const COLUMNS: { id: string; label: string; sort?: SortField; className?: string }[] = [
  { id: "email", label: "Email", sort: "email" },
  { id: "phone", label: "Phone", className: "w-44" },
  { id: "city", label: "City", sort: "city" },
  { id: "labels", label: "Labels" },
  { id: "status", label: "Status", sort: "status", className: "w-28" },
  { id: "added", label: "Added on", sort: "added", className: "w-32" },
  { id: "favourite", label: "Favourite", className: "w-24" },
]

function setPrefs(patch: { hiddenColumns?: string[]; density?: Density }) {
  book.ui(patch)
  savePrefs(book.get())
}

/** Columns and density, in the toolbar while the table shows. */
export function TableOptions() {
  const { hidden, density } = useContacts(useShallow((s) => ({ hidden: s.hiddenColumns, density: s.density })))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="View options"
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted pointer-coarse:h-10 dark:border-input dark:bg-input/30 [&_svg]:size-4"
      >
        <Settings2Icon />
        <span className="hidden @min-[52rem]/main:inline">View</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Columns</DropdownMenuLabel>
          {COLUMNS.map((col) => (
            <DropdownMenuCheckboxItem
              key={col.id}
              checked={!hidden.includes(col.id)}
              onCheckedChange={(on) => setPrefs({ hiddenColumns: on ? hidden.filter((h) => h !== col.id) : [...hidden, col.id] })}
            >
              {col.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Density</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={density} onValueChange={(v) => setPrefs({ density: v as Density })}>
            <DropdownMenuRadioItem value="comfortable">Comfortable</DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="compact">Compact</DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SortHeader({ label, field, className }: { label: string; field: SortField; className?: string }) {
  const sort = useContacts((s) => s.sort)
  const on = sort.field === field
  const Icon = !on ? ArrowUpDownIcon : sort.dir === "asc" ? ArrowUpIcon : ArrowDownIcon
  return (
    <th scope="col" aria-sort={on ? (sort.dir === "asc" ? "ascending" : "descending") : "none"} className={cn("h-10 px-2 text-left align-middle font-medium", className)}>
      <button
        type="button"
        onClick={() => {
          book.ui((s) => ({ sort: { field, dir: s.sort.field === field && s.sort.dir === "asc" ? "desc" : "asc" } }))
          savePrefs(book.get())
        }}
        className={cn(
          "-mx-1.5 inline-flex h-7 items-center gap-1 rounded-md px-1.5 outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
          on ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {label}
        <Icon className={cn("size-3.5", !on && "opacity-50")} />
      </button>
    </th>
  )
}

const Row = React.memo(function Row({
  contact: c,
  selected,
  selecting,
  active,
  hidden,
  compact,
  query,
  now,
  order,
}: {
  contact: Contact
  selected: boolean
  selecting: boolean
  active: boolean
  hidden: string[]
  compact: boolean
  query: string
  now: number
  order: string[]
}) {
  const show = (id: string) => !hidden.includes(id)
  const cell = cn("px-2 align-middle", compact ? "py-1" : "py-2.5")
  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <tr
            data-active={active || undefined}
            data-selected={selected || undefined}
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("button,a,[role=checkbox]")) return
              rowClick(e, c.id, order, selecting)
            }}
            className="group/row border-b transition-colors hover:bg-accent/60 data-active:bg-accent data-selected:bg-accent/70 data-popup-open:bg-accent"
          />
        }
      >
        <td className={cn(cell, "w-10 pl-4")}>
          <Checkbox
            checked={selected}
            aria-label={`Select ${fullName(c)}`}
            onClick={(e) => {
              e.preventDefault()
              if (e.shiftKey) selection.range(c.id, order)
              else selection.toggle(c.id)
            }}
          />
        </td>
        <td className={cn(cell, "min-w-48")}>
          <button
            type="button"
            data-row-button
            data-id={c.id}
            aria-current={active ? "true" : undefined}
            onClick={(e) => rowClick(e, c.id, order, selecting)}
            className="flex max-w-full items-center gap-2.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ContactAvatar person={c} size={compact ? 24 : 32} />
            <Highlight text={fullName(c)} query={query} className="truncate font-medium" />
            {isNew(c, now) && <NewBadge />}
          </button>
        </td>
        {show("email") && (
          <td className={cn(cell, "text-muted-foreground")}>
            <a href={`mailto:${c.email}`} className="rounded-sm outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              <Highlight text={c.email} query={query} />
            </a>
          </td>
        )}
        {show("phone") && <td className={cn(cell, "font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums")}>{formatPhone(c.phone) || "—"}</td>}
        {show("city") && <td className={cn(cell, "whitespace-nowrap text-muted-foreground")}>{c.city || "—"}</td>}
        {show("labels") && (
          <td className={cell}>
            <LabelChips ids={c.labels} />
          </td>
        )}
        {show("status") && (
          <td className={cell}>
            <StatusIndicator status={c.status} />
          </td>
        )}
        {show("added") && (
          <td className={cn(cell, "font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums")} title={formatDateTime(c.addedAt)}>
            {formatDate(c.addedAt)}
          </td>
        )}
        {show("favourite") && (
          <td className={cell}>
            {c.place === "contacts" && (
              <button
                type="button"
                aria-label={c.favourite ? `Remove ${fullName(c)} from Favourites` : `Add ${fullName(c)} to Favourites`}
                aria-pressed={c.favourite}
                onClick={() => commands.toggleFavourite(c.id)}
                className={cn(
                  "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
                  !c.favourite && "opacity-40 group-hover/row:opacity-100 focus-visible:opacity-100"
                )}
              >
                <StarIcon className={cn("size-4", c.favourite && "fill-foreground text-foreground")} />
              </button>
            )}
          </td>
        )}
        <td className={cn(cell, "w-12 pr-3 text-right")}>{!selecting && <RowMenu contact={c} />}</td>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContactMenuItems contact={c} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  )
})

export function ContactTable() {
  const { list } = useVisible()
  const { activeId, selected, selectMode, hidden, density, query, now } = useContacts(
    useShallow((s) => ({
      activeId: s.activeId,
      selected: s.selection,
      selectMode: s.selectMode,
      hidden: s.hiddenColumns,
      density: s.density,
      query: s.filters.query,
      now: s.now,
    }))
  )
  const order = React.useMemo(() => list.map((c) => c.id), [list])
  const set = React.useMemo(() => new Set(selected), [selected])
  const picked = list.filter((c) => set.has(c.id)).length
  const selecting = selectMode || selected.length > 0
  if (!list.length) return <ListEmptyState />
  return (
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain pb-28 [scrollbar-width:thin]" onKeyDown={(e) => onRowsKeyDown(e, order)}>
      <table className="w-full min-w-[56rem] caption-bottom border-separate border-spacing-0 text-sm [&_td]:border-b [&_td]:border-border/70">
        <caption className="sr-only">Contacts</caption>
        <thead className="sticky top-0 z-10 bg-card/95 text-xs backdrop-blur-sm [&_th]:border-b">
          <tr>
            <th scope="col" className="h-10 w-10 pl-4 text-left align-middle">
              <Checkbox
                checked={picked > 0 && picked === list.length}
                indeterminate={picked > 0 && picked < list.length}
                aria-label={picked ? "Clear selection" : "Select all"}
                onCheckedChange={() => selection.set(picked === list.length ? [] : order)}
              />
            </th>
            <SortHeader label="Name" field="name" />
            {COLUMNS.filter((c) => !hidden.includes(c.id)).map((col) =>
              col.sort ? (
                <SortHeader key={col.id} label={col.label} field={col.sort} className={col.className} />
              ) : (
                <th key={col.id} scope="col" className={cn("h-10 px-2 text-left align-middle font-medium text-muted-foreground", col.className)}>
                  {col.label}
                </th>
              )
            )}
            <th scope="col" className="h-10 w-12 pr-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {list.map((c) => (
            <Row
              key={c.id}
              contact={c}
              selected={set.has(c.id)}
              selecting={selecting}
              active={c.id === activeId}
              hidden={hidden}
              compact={density === "compact"}
              query={query}
              now={now}
              order={order}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
