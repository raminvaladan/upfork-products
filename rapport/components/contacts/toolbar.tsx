"use client"

import * as React from "react"
import {
  ArrowDownAZIcon,
  ArrowUpAZIcon,
  CheckSquareIcon,
  ChevronDownIcon,
  LayoutGridIcon,
  ListFilterIcon,
  ListIcon,
  MenuIcon,
  SearchIcon,
  Table2Icon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Kbd } from "@/components/ui/kbd"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { IconButton, LabelDot, StatusDot } from "./bits"
import { commands } from "./commands"
import { TableOptions } from "./contact-table"
import { useVisible, type Layout } from "./hooks"
import { DATE_RANGE_LABEL, FOLDER_LABEL, STATUSES, STATUS_LABEL, refinementCount } from "./logic"
import { filters, selection } from "./selection"
import { book, savePrefs, useContacts } from "./store"
import type { DateRange, SortField, Status, View } from "./types"

function SearchField() {
  const query = useContacts((s) => s.filters.query)
  const focus = useContacts((s) => s.focusSearch)
  const [value, setValue] = React.useState(query)
  const [synced, setSynced] = React.useState(query)
  const ref = React.useRef<HTMLInputElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  // The store changed from elsewhere (Clear search, a chip, the URL): show it.
  if (query !== synced) {
    setSynced(query)
    setValue(query)
  }
  /** Debounced: the list filters 150 ms after the last keystroke. */
  const commit = (next: string, wait = 150) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setSynced(next)
      filters.patch({ query: next })
    }, wait)
  }
  React.useEffect(() => () => clearTimeout(timer.current), [])
  React.useEffect(() => {
    if (focus) ref.current?.focus()
  }, [focus])
  return (
    <InputGroup className="h-8 min-w-0 flex-1 pointer-coarse:h-10 sm:max-w-80">
      <InputGroupAddon>
        <SearchIcon />
      </InputGroupAddon>
      <InputGroupInput
        ref={ref}
        type="search"
        aria-label="Search contacts"
        placeholder="Search Contact"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          commit(e.target.value)
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.stopPropagation()
            setValue("")
            commit("", 0)
          } else if (e.key === "Enter" || e.key === "ArrowDown") {
            const row = ref.current?.closest("[data-contacts-main]")?.querySelector<HTMLElement>("[data-row-button]")
            if (row && e.key === "ArrowDown") {
              e.preventDefault()
              row.focus()
            }
          }
        }}
        className="[&::-webkit-search-cancel-button]:hidden"
      />
      <InputGroupAddon align="inline-end">
        {value ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setValue("")
              commit("", 0)
              ref.current?.focus()
            }}
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <XIcon className="size-3.5" />
          </button>
        ) : (
          <Kbd className="pointer-coarse:hidden">/</Kbd>
        )}
      </InputGroupAddon>
    </InputGroup>
  )
}

const SORT_FIELDS: { value: SortField; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "added", label: "Recently added" },
  { value: "city", label: "City" },
  { value: "status", label: "Status" },
]

function setSort(patch: Partial<{ field: SortField; dir: "asc" | "desc" }>) {
  book.ui((s) => ({ sort: { ...s.sort, ...patch } }))
  savePrefs(book.get())
}

function sortText(field: SortField, dir: "asc" | "desc") {
  if (field === "added") return dir === "asc" ? "Newest first" : "Oldest first"
  const az = dir === "asc" ? "A-Z" : "Z-A"
  if (field === "name") return `Sorted ${az}`
  if (field === "status") return dir === "asc" ? "Status" : "Status, reversed"
  return `${field === "city" ? "City" : "Email"} ${az}`
}

function SortControl({ compact }: { compact: boolean }) {
  const sort = useContacts((s) => s.sort)
  const Icon = sort.dir === "asc" ? ArrowDownAZIcon : ArrowUpAZIcon
  return (
    <div className="flex items-center rounded-lg border bg-background dark:border-input dark:bg-input/30">
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              aria-label={`${sortText(sort.field, sort.dir)}. Reverse the order`}
              onClick={() => setSort({ dir: sort.dir === "asc" ? "desc" : "asc" })}
              className="inline-flex h-[calc(2rem-2px)] items-center gap-1.5 rounded-l-[calc(var(--radius)-1px)] px-2.5 text-sm font-medium whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:h-[calc(2.5rem-2px)] [&_svg]:size-4"
            />
          }
        >
          <Icon />
          <span className={cn("sr-only", !compact && "@min-[40rem]/main:not-sr-only")}>{sortText(sort.field, sort.dir)}</span>
        </TooltipTrigger>
        <TooltipContent>Reverse the order</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Sort by"
          className="inline-flex h-[calc(2rem-2px)] w-7 items-center justify-center rounded-r-[calc(var(--radius)-1px)] border-l text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted pointer-coarse:h-[calc(2.5rem-2px)] pointer-coarse:w-9 dark:border-input"
        >
          <ChevronDownIcon className="size-3.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Sort by</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sort.field} onValueChange={(v) => setSort({ field: v as SortField })}>
              {SORT_FIELDS.map((f) => (
                <DropdownMenuRadioItem key={f.value} value={f.value}>
                  {f.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuLabel>Order</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={sort.dir} onValueChange={(v) => setSort({ dir: v as "asc" | "desc" })}>
              <DropdownMenuRadioItem value="asc">{sort.field === "added" ? "Newest first" : "Ascending"}</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="desc">{sort.field === "added" ? "Oldest first" : "Descending"}</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: React.ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
        on ? "border-foreground/30 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      {children}
    </button>
  )
}

function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="grid gap-2">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-medium text-muted-foreground">{title}</h4>
        {aside}
      </div>
      {children}
    </section>
  )
}

export function FilterPopover({ compact }: { compact: boolean }) {
  const { f, labels, contacts } = useContacts(useShallow((s) => ({ f: s.filters, labels: s.labels, contacts: s.contacts })))
  const count = refinementCount(f)
  const cities = React.useMemo(() => [...new Set(contacts.map((c) => c.city).filter(Boolean))].sort(), [contacts])
  const toggleStatus = (s: Status) => filters.patch({ status: f.status.includes(s) ? f.status.filter((x) => x !== s) : [...f.status, s] })
  const toggleLabel = (id: string) => filters.patch({ labels: f.labels.includes(id) ? f.labels.filter((x) => x !== id) : [...f.labels, id] })
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button variant="outline" aria-label={count ? `Filter, ${count} on` : "Filter"} className="relative pointer-coarse:h-10">
            <ListFilterIcon />
            <span className={cn(compact && "sr-only")}>Filter</span>
            {count > 0 && (
              <span className="-mr-0.5 inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums">
                {count}
              </span>
            )}
          </Button>
        }
      />
      <PopoverContent align="end" aria-label="Filters" className="w-[min(22rem,calc(100vw-2rem))] gap-0 p-0">
        <div className="grid max-h-[min(34rem,70dvh)] gap-4 overflow-y-auto p-4">
          <Section title="Status">
            <div className="flex flex-wrap gap-1.5">
              <Chip on={!f.status.length} onClick={() => filters.patch({ status: [] })}>
                All
              </Chip>
              {STATUSES.map((s) => (
                <Chip key={s} on={f.status.includes(s)} onClick={() => toggleStatus(s)}>
                  <StatusDot status={s} />
                  {STATUS_LABEL[s]}
                </Chip>
              ))}
            </div>
          </Section>
          <Section
            title="Labels"
            aside={
              <ToggleGroup
                size="sm"
                variant="outline"
                spacing={0}
                aria-label="Match labels"
                value={[f.labelMatch]}
                onValueChange={(v: string[]) => v[0] && filters.patch({ labelMatch: v[0] as "any" | "all" })}
              >
                <ToggleGroupItem value="any" className="h-6 px-2 text-xs">
                  Any
                </ToggleGroupItem>
                <ToggleGroupItem value="all" className="h-6 px-2 text-xs">
                  All
                </ToggleGroupItem>
              </ToggleGroup>
            }
          >
            <div className="flex flex-wrap gap-1.5">
              {labels.map((l) => (
                <Chip key={l.id} on={f.labels.includes(l.id)} onClick={() => toggleLabel(l.id)}>
                  <LabelDot label={l} className="size-1.5" />
                  {l.name}
                </Chip>
              ))}
            </div>
          </Section>
          <Section title="City">
            <Select
              value={f.city ?? "__any"}
              onValueChange={(v) => filters.patch({ city: v === "__any" || !v ? null : (v as string) })}
              items={[{ value: "__any", label: "Any city" }, ...cities.map((c) => ({ value: c, label: c }))]}
            >
              <SelectTrigger aria-label="City" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__any">Any city</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Section>
          <Section title="Added">
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(DATE_RANGE_LABEL) as DateRange[]).map((r) => (
                <Chip key={r} on={f.added === r} onClick={() => filters.patch({ added: r })}>
                  {DATE_RANGE_LABEL[r]}
                </Chip>
              ))}
            </div>
          </Section>
          <div className="grid gap-2.5 border-t pt-4">
            <label className="flex items-center justify-between gap-3 text-sm">
              Has phone
              <Switch checked={f.hasPhone} onCheckedChange={(v) => filters.patch({ hasPhone: v })} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              Is favourite
              <Switch checked={f.favourite} onCheckedChange={(v) => filters.patch({ favourite: v })} />
            </label>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t px-4 py-2.5">
          <span className="text-xs text-muted-foreground">{count ? `${count} ${count === 1 ? "filter" : "filters"} on` : "No filters"}</span>
          <Button variant="ghost" size="sm" disabled={!count} onClick={() => filters.clearRefinements()}>
            Reset
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

const VIEWS: { value: View; label: string; icon: React.ComponentType; key: string }[] = [
  { value: "list", label: "List", icon: ListIcon, key: "1" },
  { value: "grid", label: "Grid", icon: LayoutGridIcon, key: "2" },
  { value: "table", label: "Table", icon: Table2Icon, key: "3" },
]

export function setView(view: View) {
  book.ui({ view })
  savePrefs(book.get())
}

function ViewSwitcher({ compact }: { compact: boolean }) {
  const view = useContacts((s) => s.view)
  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      aria-label="Layout"
      value={[view]}
      onValueChange={(v: string[]) => v[0] && setView(v[0] as View)}
      className="shrink-0"
    >
      {VIEWS.map((v) => (
        <Tooltip key={v.value}>
          <TooltipTrigger
            render={
              <ToggleGroupItem value={v.value} aria-label={`${v.label} view`} className="h-8 px-2.5 pointer-coarse:h-10">
                <v.icon />
                {!compact && <span className="hidden @min-[56rem]/main:inline">{v.label}</span>}
              </ToggleGroupItem>
            }
          />
          <TooltipContent>
            {v.label} <Kbd className="ml-1">{v.key}</Kbd>
          </TooltipContent>
        </Tooltip>
      ))}
    </ToggleGroup>
  )
}

export function ContactsToolbar({ layout }: { layout: Layout }) {
  const { f, labels, selectMode, view } = useContacts(useShallow((s) => ({ f: s.filters, labels: s.labels, selectMode: s.selectMode, view: s.view })))
  const { total } = useVisible()
  const label = f.label ? labels.find((l) => l.id === f.label) : null
  const compact = layout === "phone" || layout === "narrow"
  return (
    <div className="flex flex-col gap-3 border-b px-4 pt-4 pb-3">
      <div className="flex min-w-0 items-center gap-2">
        {(layout === "narrow" || layout === "phone") && (
          <IconButton label="Open navigation" icon={<MenuIcon />} onClick={() => book.ui({ navOpen: true })} className="-ml-1.5" />
        )}
        <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold tracking-tight">
          {label && <LabelDot label={label} className="size-2.5" />}
          <span className="truncate">{label ? label.name : FOLDER_LABEL[f.folder]}</span>
          <span className="font-mono text-sm font-normal text-muted-foreground tabular-nums">{total}</span>
        </h2>
        {layout === "phone" && (
          <div className="ml-auto">
            <ViewSwitcher compact />
          </div>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <SearchField />
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SortControl compact={compact} />
          <FilterPopover compact={compact} />
          {view === "table" && <TableOptions />}
          {layout !== "phone" && <ViewSwitcher compact={compact} />}
          <IconButton
            label={selectMode ? "Stop selecting" : "Select contacts"}
            shortcut="X"
            icon={<CheckSquareIcon />}
            variant="outline"
            aria-pressed={selectMode}
            onClick={() => (selectMode ? selection.exit() : book.ui({ selectMode: true }))}
            className={cn("text-foreground", selectMode && "bg-accent")}
          />
        </div>
      </div>
    </div>
  )
}

/** Chips for the folder or label, each filter and the search, all removable, plus the result count. */
export function ActiveFiltersBar() {
  const { f, labels } = useContacts(useShallow((s) => ({ f: s.filters, labels: s.labels })))
  const { list, total } = useVisible()
  const chips: { key: string; text: React.ReactNode; clear: () => void }[] = []
  const label = (id: string) => labels.find((l) => l.id === id)
  if (f.folder !== "all") chips.push({ key: "folder", text: FOLDER_LABEL[f.folder], clear: () => filters.folder("all") })
  if (f.label && label(f.label)) chips.push({ key: "label", text: <>Label: {label(f.label)!.name}</>, clear: () => filters.label(null) })
  if (f.status.length) chips.push({ key: "status", text: `Status: ${f.status.map((s) => STATUS_LABEL[s]).join(", ")}`, clear: () => filters.patch({ status: [] }) })
  if (f.labels.length)
    chips.push({
      key: "labels",
      text: `${f.labelMatch === "all" ? "All of" : "Any of"}: ${f.labels.map((l) => label(l)?.name ?? l).join(", ")}`,
      clear: () => filters.patch({ labels: [] }),
    })
  if (f.city) chips.push({ key: "city", text: `City: ${f.city}`, clear: () => filters.patch({ city: null }) })
  if (f.added !== "any") chips.push({ key: "added", text: `Added: ${DATE_RANGE_LABEL[f.added]}`, clear: () => filters.patch({ added: "any" }) })
  if (f.hasPhone) chips.push({ key: "phone", text: "Has phone", clear: () => filters.patch({ hasPhone: false }) })
  if (f.favourite) chips.push({ key: "fav", text: "Favourites only", clear: () => filters.patch({ favourite: false }) })
  if (f.query.trim()) chips.push({ key: "q", text: <>“{f.query.trim()}”</>, clear: () => filters.clearSearch() })
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 border-b bg-muted/30 px-4 py-2" aria-label="Active filters">
      {chips.map((c) => (
        <span key={c.key} className="inline-flex h-6 max-w-full items-center gap-1 rounded-full border bg-background pr-0.5 pl-2.5 text-xs font-medium">
          <span className="truncate">{c.text}</span>
          <button
            type="button"
            aria-label={`Remove filter: ${typeof c.text === "string" ? c.text : c.key}`}
            onClick={c.clear}
            className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-8"
          >
            <XIcon className="size-3" />
          </button>
        </span>
      ))}
      <button type="button" onClick={() => filters.clearAll()} className="ml-1 rounded-sm text-xs font-medium text-foreground underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        Clear all
      </button>
      <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums" aria-live="polite">
        {list.length} of {total} contacts
      </span>
    </div>
  )
}

/** "Select all" / "N selected", "Select all 25 matching", Delete and close: while selecting. */
export function SelectHeader() {
  const { selected, selectMode } = useContacts(useShallow((s) => ({ selected: s.selection, selectMode: s.selectMode })))
  const { list } = useVisible()
  if (!selectMode && !selected.length) return null
  const shown = list.filter((c) => selected.includes(c.id)).length
  const all = shown > 0 && shown === list.length
  return (
    <div className="flex items-center gap-3 border-b px-4 py-2">
      <label className="flex items-center gap-3 text-sm font-medium whitespace-nowrap">
        <Checkbox
          checked={all}
          indeterminate={shown > 0 && !all}
          onCheckedChange={() => selection.set(all ? [] : list.map((c) => c.id))}
          aria-label={all ? "Clear selection" : "Select all"}
        />
        {selected.length ? `${selected.length} selected` : "Select all"}
      </label>
      {selected.length > 0 && !all && list.length > 1 && (
        <button type="button" className="rounded-sm text-xs font-medium whitespace-nowrap text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => selection.set(list.map((c) => c.id))}>
          Select all {list.length}
          <span className="hidden @min-[30rem]/main:inline"> matching</span>
        </button>
      )}
      <div className="ml-auto flex items-center gap-1">
        <Button variant="destructive" size="sm" disabled={!selected.length} onClick={() => commands.remove(selected)}>
          <Trash2Icon />
          Delete
        </Button>
        <IconButton label="Stop selecting" icon={<XIcon />} onClick={() => selection.exit()} />
      </div>
    </div>
  )
}
