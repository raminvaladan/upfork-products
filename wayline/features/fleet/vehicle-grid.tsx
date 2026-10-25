"use client"

import { useMemo } from "react"
import { parseAsArrayOf, parseAsString, useQueryStates } from "nuqs"
import { ChevronsUpDown, FilterX, Search, Truck, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { EmptyState } from "@/components/system/states"
import type { FilterDef, ViewDef } from "@/components/data-table/data-table"
import type { VehicleRow } from "@/lib/data/selectors/fleet"
import { cn } from "@/lib/utils"
import { VehicleCard } from "./vehicle-cells"

/**
 * The card grid for vehicles. It reads and writes the same URL state as the table (search, view, filters), so
 * switching between grid and table keeps what the viewer narrowed down.
 */
export function VehicleGrid({
  rows,
  views,
  filters,
  search,
  now,
  toolbar,
  emptyAction,
}: {
  rows: VehicleRow[]
  views: Array<ViewDef<VehicleRow>>
  filters: Array<FilterDef<VehicleRow>>
  search: (r: VehicleRow, q: string) => boolean
  now: number
  toolbar?: React.ReactNode
  emptyAction?: React.ReactNode
}) {
  const [qs, setQs] = useQueryStates(
    { q: parseAsString.withDefault(""), view: parseAsString.withDefault(views[0]?.id ?? "all"), f: parseAsArrayOf(parseAsString, ";").withDefault([]), page: parseAsString },
    { history: "replace", shallow: true, urlKeys: { q: "fleet_q", view: "view", f: "f", page: "page" } },
  )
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
    setQs({ f: next.size ? [...next].map(([k, v]) => `${k}:${v.join(",")}`) : null, page: null })
  }
  const viewDef = views.find((v) => v.id === qs.view)
  const shown = useMemo(() => {
    const q = qs.q.trim().toLowerCase()
    return rows.filter((r) => {
      if (viewDef?.filter && !viewDef.filter(r)) return false
      for (const [fid, values] of active) {
        const fd = filters.find((x) => x.id === fid)
        if (fd && values.length && !fd.match(r, values)) return false
      }
      return !(q && !search(r, q))
    })
  }, [rows, qs.q, viewDef, active, filters, search])
  const activeCount = [...active.values()].reduce((a, v) => a + v.length, 0)

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-0.5" role="tablist" aria-label="Views">
        {views.map((v) => {
          const count = v.filter ? rows.filter(v.filter).length : rows.length
          return (
            <button
              key={v.id}
              role="tab"
              type="button"
              aria-selected={qs.view === v.id}
              onClick={() => setQs({ view: v.id === views[0]?.id ? null : v.id, page: null })}
              className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground", qs.view === v.id && "bg-surface text-foreground shadow-card hairline")}
            >
              {v.label}
              <span className="num text-[11.5px] text-faint-foreground">{count}</span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1 md:max-w-[320px]">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={qs.q} onChange={(e) => setQs({ q: e.target.value || null })} placeholder="Vehicle, plate, driver, model" className="h-9 ps-8" aria-label="Search vehicles" />
          </div>
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
            {filters.map((fd) => {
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
                      <DropdownMenuCheckboxItem key={o.value} checked={values.includes(o.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={(c) => setFilter(fd.id, c ? [...values, o.value] : values.filter((x) => x !== o.value))}>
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
            })}
          </div>
          <div className="ms-auto flex shrink-0 items-center gap-2">{toolbar}</div>
        </div>
        {activeCount > 0 && (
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
            <button type="button" onClick={() => setQs({ f: null })} className="text-[12px] font-medium text-signal-ink hover:underline">
              Clear all
            </button>
          </div>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="rounded-[var(--radius)] border bg-surface shadow-card">
          <EmptyState icon={Truck} title="No vehicles yet" description="Vehicles you add appear here with their live status, driver and service plan." action={emptyAction} />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-[var(--radius)] border bg-surface shadow-card">
          <EmptyState
            icon={FilterX}
            title="No results"
            description={`No vehicle matches ${qs.q ? `“${qs.q}”` : "these filters"}${viewDef && viewDef.id !== views[0]?.id ? ` in the ${viewDef.label} view` : ""}.`}
            action={
              <Button variant="outline" onClick={() => setQs({ q: null, f: null, view: null })}>
                <FilterX /> Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {shown.map((r) => (
              <li key={r.v.id} className="flex">
                <div className="flex w-full flex-col [&>article]:flex-1">
                  <VehicleCard row={r} now={now} />
                </div>
              </li>
            ))}
          </ul>
          <p className="num text-[12.5px] text-muted-foreground">
            {shown.length} of {rows.length} vehicles
          </p>
        </>
      )}
    </div>
  )
}
