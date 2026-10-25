"use client"

import { useMemo, useState } from "react"
import { ArrowDownWideNarrow, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { FAMILY_CLASS } from "@/components/system/status-badge"
import { UserAvatar } from "@/components/shell/user-menu"
import { VEHICLE_STATUS, type VehicleStatus } from "@/lib/domain/status"
import type { VehicleLive } from "@/lib/data/selectors/ops"
import type { Vehicle, VehicleType } from "@/lib/domain/types"
import { useFormat } from "@/lib/format"
import { cn } from "@/lib/utils"
import { SITE_BY_ID, WAREHOUSE_SITES } from "@/lib/data/network"

export interface FleetRow {
  v: Vehicle
  live: VehicleLive
}

const GROUPS: Array<{ key: string; label: string; statuses: VehicleStatus[]; completed?: boolean }> = [
  { key: "delayed", label: "Delayed", statuses: ["delayed"] },
  { key: "on_route", label: "On route", statuses: ["on_route"] },
  { key: "loading", label: "Loading", statuses: ["loading"] },
  { key: "completed", label: "Route completed", statuses: ["idle"], completed: true },
  { key: "idle", label: "Idle", statuses: ["idle"] },
  { key: "unavailable", label: "Unavailable", statuses: ["maintenance", "blocked", "out_of_service"] },
]

type Sort = "delay" | "eta" | "id"

export function FleetList({
  rows,
  now,
  selected,
  onSelect,
  onHover,
  statusFilter,
  setStatusFilter,
}: {
  rows: FleetRow[]
  now: number
  selected: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  statusFilter: VehicleStatus | null
  setStatusFilter: (s: VehicleStatus | null) => void
}) {
  const f = useFormat()
  const [q, setQ] = useState("")
  const [types, setTypes] = useState<Set<VehicleType>>(new Set())
  const [whs, setWhs] = useState<Set<string>>(new Set())
  const [sort, setSort] = useState<Sort>("delay")
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase()
    return rows.filter(({ v, live }) => {
      if (statusFilter && live.status !== statusFilter) return false
      if (types.size && !types.has(v.type)) return false
      if (whs.size && !whs.has(v.home)) return false
      if (term && !`${v.id} ${v.plate} ${live.driver?.name ?? ""} ${v.model}`.toLowerCase().includes(term)) return false
      return true
    })
  }, [rows, q, types, whs, statusFilter])
  const groups = useMemo(() => {
    const sorter = (a: FleetRow, b: FleetRow) => {
      if (sort === "id") return a.v.id.localeCompare(b.v.id)
      if (sort === "eta") return (a.live.route?.next?.arriveAt ?? Infinity) - (b.live.route?.next?.arriveAt ?? Infinity)
      return (b.live.route?.delayMin ?? 0) - (a.live.route?.delayMin ?? 0) || (b.live.route?.atRisk ?? 0) - (a.live.route?.atRisk ?? 0) || a.v.id.localeCompare(b.v.id)
    }
    return GROUPS.map((g) => ({
      ...g,
      rows: filtered
        .filter(({ live }) => g.statuses.includes(live.status) && (g.key === "completed" ? live.route?.status === "completed" : g.key === "idle" ? live.route?.status !== "completed" : true))
        .sort(sorter),
    })).filter((g) => g.rows.length)
  }, [filtered, sort])
  const activeFilters = types.size + whs.size + (statusFilter ? 1 : 0)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pb-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Vehicle, driver, plate" className="h-9 ps-8" aria-label="Search vehicles" />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="relative size-9" aria-label={`Filters${activeFilters ? `, ${activeFilters} active` : ""}`}>
              <SlidersHorizontal />
              {activeFilters > 0 && <span className="num absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-signal text-[10px] font-bold text-on-signal">{activeFilters}</span>}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="micro text-faint-foreground">Status</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={statusFilter ?? "all"} onValueChange={(v) => setStatusFilter(v === "all" ? null : (v as VehicleStatus))}>
              <DropdownMenuRadioItem value="all">All statuses</DropdownMenuRadioItem>
              {(Object.keys(VEHICLE_STATUS) as VehicleStatus[]).map((s) => (
                <DropdownMenuRadioItem key={s} value={s}>
                  {VEHICLE_STATUS[s].label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="micro text-faint-foreground">Type</DropdownMenuLabel>
            {(["truck", "van", "reefer", "bike"] as VehicleType[]).map((t) => (
              <DropdownMenuCheckboxItem key={t} checked={types.has(t)} onSelect={(e) => e.preventDefault()} onCheckedChange={(c) => setTypes((s) => toggle(s, t, c))}>
                <VehicleGlyph type={t} /> {t === "bike" ? "Cargo bikes" : t === "reefer" ? "Reefers" : t === "van" ? "Vans" : "Trucks"}
              </DropdownMenuCheckboxItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="micro text-faint-foreground">Warehouse</DropdownMenuLabel>
            {WAREHOUSE_SITES.map((w) => (
              <DropdownMenuCheckboxItem key={w.code} checked={whs.has(w.code)} onSelect={(e) => e.preventDefault()} onCheckedChange={(c) => setWhs((s) => toggle(s, w.code, c))}>
                {w.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="size-9" aria-label="Sort">
              <ArrowDownWideNarrow />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={sort} onValueChange={(v) => setSort(v as Sort)}>
              <DropdownMenuRadioItem value="delay">Most delayed first</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="eta">Next ETA</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="id">Vehicle ID</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {(statusFilter || types.size > 0 || whs.size > 0) && (
        <div className="flex flex-wrap gap-1.5 px-3 pb-2">
          {statusFilter && <Chip label={VEHICLE_STATUS[statusFilter].label} onClear={() => setStatusFilter(null)} />}
          {[...types].map((t) => (
            <Chip key={t} label={t} onClear={() => setTypes((s) => toggle(s, t, false))} />
          ))}
          {[...whs].map((w) => (
            <Chip key={w} label={WAREHOUSE_SITES.find((x) => x.code === w)!.short} onClear={() => setWhs((s) => toggle(s, w, false))} />
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto pb-3" role="listbox" aria-label="Fleet">
        {groups.length === 0 && <p className="px-4 py-10 text-center text-[13px] text-muted-foreground">No vehicles match. Clear a filter to see more.</p>}
        {groups.map((g) => (
          <div key={g.key} className="mt-1">
            <button
              type="button"
              onClick={() => setCollapsed((c) => ({ ...c, [g.key]: !c[g.key] }))}
              className="micro sticky top-0 z-[1] flex h-8 w-full items-center gap-2 bg-[inherit] px-4 text-faint-foreground backdrop-blur hover:text-muted-foreground"
              aria-expanded={!collapsed[g.key]}
            >
              <ChevronDown className={cn("size-3.5 transition-transform", collapsed[g.key] && "-rotate-90 rtl:rotate-90")} />
              {g.label}
              <span className="num">{g.rows.length}</span>
            </button>
            {!collapsed[g.key] &&
              g.rows.map(({ v, live }) => {
                const def = VEHICLE_STATUS[live.status]
                const rl = live.route
                const pct = rl && rl.total ? (rl.done / rl.total) * 100 : 0
                const isSel = selected === v.id
                return (
                  <div
                    key={v.id}
                    role="option"
                    aria-selected={isSel}
                    tabIndex={0}
                    onClick={() => onSelect(v.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault()
                        onSelect(v.id)
                      }
                    }}
                    onMouseEnter={() => onHover(v.id)}
                    onMouseLeave={() => onHover(null)}
                    className={cn(
                      "group relative mx-2 flex cursor-pointer gap-3 rounded-[12px] px-2.5 py-2.5 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-signal-ink",
                      isSel && "bg-accent ring-1 ring-signal-ink/50",
                    )}
                  >
                    <span className={cn("relative mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px] border bg-surface")}>
                      <VehicleGlyph type={v.type} className="size-[18px]" />
                      <span className={cn("absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-surface", FAMILY_CLASS[def.family].dot)} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="num text-[13.5px] font-semibold">{v.id}</span>
                        <span className={cn("truncate text-[12px]", FAMILY_CLASS[def.family].text)}>{def.label}</span>
                        {rl && rl.delayMin >= 5 && <span className="num ms-auto shrink-0 rounded-full bg-warning-bg px-1.5 text-[11px] font-semibold text-warning-fg">+{rl.delayMin} min</span>}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                        {live.driver ? (
                          <>
                            <UserAvatar name={live.driver.name} hue={live.driver.hue} size={16} />
                            <span className="truncate">{live.driver.name}</span>
                          </>
                        ) : (
                          <span className="truncate">{live.reason}</span>
                        )}
                      </div>
                      {rl && rl.total > 0 && (
                        <div className="mt-2 flex items-center gap-2">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-surface-sunken" aria-label={`${rl.done} of ${rl.total} stops`}>
                            <div className={cn("h-full rounded-full", rl.status === "completed" ? "bg-success-line" : FAMILY_CLASS[def.family].dot)} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="num text-[11px] text-muted-foreground">
                            {rl.done}/{rl.total}
                          </span>
                          {rl.next && rl.status === "dispatched" && (
                            <span className={cn("num text-[11.5px]", rl.next.atRisk ? "font-semibold text-critical-fg" : "text-foreground")} title={`Next stop: ${SITE_BY_ID.get(rl.next.site)?.area}`}>
                              {f.eta(rl.next.arriveAt, now)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
          </div>
        ))}
      </div>
    </div>
  )
}

function Chip({ label, onClear }: { label: string; onClear: () => void }) {
  return (
    <span className="flex h-6 items-center gap-1 rounded-full border bg-surface-sunken ps-2 pe-1 text-[12px] capitalize">
      {label}
      <button type="button" onClick={onClear} aria-label={`Remove filter ${label}`} className="rounded-full p-0.5 hover:bg-accent">
        <X className="size-3" />
      </button>
    </span>
  )
}

function toggle<T>(s: Set<T>, v: T, on: boolean | "indeterminate") {
  const n = new Set(s)
  if (on === true) n.add(v)
  else n.delete(v)
  return n
}
