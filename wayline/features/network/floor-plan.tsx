"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Ban, Building, Check, ChevronsUpDown, Clock3, MapPin, PackageSearch, X } from "lucide-react"
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Button } from "@/components/ui/button"
import { EntityLink } from "@/components/system/entity"
import { ProductGlyph } from "@/components/system/product-glyph"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { cn } from "@/lib/utils"
import { bayState, dockBoard, floorPlan, type Bay, type FloorPlan, type FloorZone } from "@/lib/data/selectors/network"
import { ix_ } from "@/lib/data/selectors/ops"
import type { Warehouse } from "@/lib/domain/types"

const CELL = 12
const STEP = 14
const WALK = 7
const PAD = 10
const LABEL = 20
const HEAD = 46
const COL_GAP = 20
const DOCK_H = 46

const KIND_LABEL: Record<string, string> = { ambient: "Ambient", chilled: "Chilled", bulk: "Bulk", pick: "Pick face", returns: "Returns", staging: "Cross-dock" }

interface ZoneBox {
  fz: FloorZone
  x: number
  y: number
  w: number
  h: number
}

const walkways = (aisles: number) => Math.floor((aisles - 1) / 2)
const zoneW = (fz: FloorZone) => PAD + LABEL + fz.zone.bays * STEP - 2 + PAD
const zoneH = (fz: FloorZone) => HEAD + fz.zone.aisles * STEP - 2 + walkways(fz.zone.aisles) * WALK + PAD
const rowY = (aisle: number) => (aisle - 1) * STEP + Math.floor((aisle - 1) / 2) * WALK

/** Lays zones out in 1–3 columns (masonry), docks along the bottom like the real building. */
function layout(plan: FloorPlan, cols: number) {
  const n = Math.max(1, Math.min(cols, plan.zones.length))
  const colW = Math.max(...plan.zones.map(zoneW))
  const heights = new Array(n).fill(0)
  const boxes: ZoneBox[] = []
  for (const fz of plan.zones) {
    const c = heights.indexOf(Math.min(...heights))
    const box = { fz, x: c * (colW + COL_GAP), y: heights[c], w: zoneW(fz), h: zoneH(fz) }
    boxes.push(box)
    heights[c] += box.h + COL_GAP
  }
  const width = n * colW + (n - 1) * COL_GAP
  const height = Math.max(...heights) + DOCK_H
  return { boxes, width, height, docksY: Math.max(...heights) }
}

function heat(b: Bay) {
  const r = b.occupied / b.levels.length
  return `color-mix(in oklch, var(--signal) ${Math.round(18 + r * 82)}%, var(--surface-sunken))`
}

export function FloorPlanView({ warehouse, sku, onSku }: { warehouse: Warehouse; sku: string | null; onSku: (sku: string | null) => void }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const plan = useMemo(() => floorPlan(db, warehouse), [db, warehouse])
  const box = useRef<HTMLDivElement>(null)
  const [cw, setCw] = useState(0)
  useEffect(() => {
    if (!box.current) return
    const ro = new ResizeObserver(([e]) => setCw(e.contentRect.width))
    ro.observe(box.current)
    return () => ro.disconnect()
  }, [])
  const cols = cw >= 1180 ? 3 : cw >= 620 ? 2 : 1
  const lay = useMemo(() => layout(plan, cols), [plan, cols])
  const scale = cw ? cw / lay.width : 1
  const [selected, setSelected] = useState<string | null>(null)
  const [focusId, setFocusId] = useState<string | null>(null)
  const bays = useMemo(() => new Map(plan.zones.flatMap((z) => z.bays.flat()).map((b) => [b.id, b])), [plan])
  const hits = useMemo(() => (sku ? new Set((plan.skuBays.get(sku) ?? []).map((x) => x.bay)) : null), [plan, sku])
  const doors = useMemo(() => {
    const list = dockBoard(db, now, warehouse.code)
    return Array.from({ length: warehouse.docks }, (_, i) => {
      const mine = list.filter((d) => d.appt.dock === i + 1)
      const busy = mine.find((d) => d.state === "at_door" || d.state === "working")
      const late = mine.find((d) => d.state === "late")
      return { dock: i + 1, busy, late }
    })
  }, [db, now, warehouse])
  const firstFocusable = plan.zones[0]?.bays[0]?.[0]?.id ?? null
  const activeFocus = focusId ?? firstFocusable

  const position = (id: string) => {
    const b = bays.get(id)
    if (!b) return null
    const zb = lay.boxes.find((z) => z.fz.zone.id === b.zone)!
    const x = zb.x + PAD + LABEL + (b.bay - 1) * STEP
    const y = zb.y + HEAD + rowY(b.aisle)
    return { x, y }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!activeFocus) return
    const b = bays.get(activeFocus)
    if (!b) return
    const zi = plan.zones.findIndex((z) => z.zone.id === b.zone)
    const z = plan.zones[zi].zone
    let next: string | null = null
    const go = (zone: string, a: number, bay: number) => bays.get(`${zone}-${String(a).padStart(2, "0")}-${String(bay).padStart(2, "0")}`)?.id ?? null
    if (e.key === "ArrowRight") next = go(z.id, b.aisle, Math.min(z.bays, b.bay + 1))
    else if (e.key === "ArrowLeft") next = go(z.id, b.aisle, Math.max(1, b.bay - 1))
    else if (e.key === "ArrowDown") next = go(z.id, Math.min(z.aisles, b.aisle + 1), b.bay)
    else if (e.key === "ArrowUp") next = go(z.id, Math.max(1, b.aisle - 1), b.bay)
    else if (e.key === "PageDown" || e.key === "]") next = plan.zones[(zi + 1) % plan.zones.length].bays[0][0].id
    else if (e.key === "PageUp" || e.key === "[") next = plan.zones[(zi - 1 + plan.zones.length) % plan.zones.length].bays[0][0].id
    else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      setSelected(activeFocus)
      return
    } else return
    e.preventDefault()
    e.stopPropagation()
    if (next) {
      setFocusId(next)
      requestAnimationFrame(() => (box.current?.querySelector(`[data-bay="${next}"]`) as SVGElement | null)?.focus())
    }
  }

  const sel = selected ? bays.get(selected) : null
  const selPos = selected ? position(selected) : null

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <SkuSearch plan={plan} sku={sku} onSku={onSku} />
        {sku && hits && (
          <p className="text-[12.5px] text-muted-foreground" aria-live="polite">
            <EntityLink type="product" id={sku} /> is in <span className="num font-medium text-foreground">{hits.size}</span> bay{hits.size === 1 ? "" : "s"}:{" "}
            {(plan.skuBays.get(sku) ?? []).slice(0, 4).map((x, i) => (
              <button key={x.bay} type="button" onClick={() => setSelected(x.bay)} className="num me-1.5 font-medium text-signal-ink hover:underline">
                {x.bay}
                {i < Math.min(3, hits.size - 1) ? "," : ""}
              </button>
            ))}
            {hits.size > 4 && <span>+{hits.size - 4} more</span>}
          </p>
        )}
        <Legend plan={plan} />
      </div>
      <div ref={box} className="relative w-full" onKeyDown={onKeyDown}>
        {cw > 0 && (
          <svg viewBox={`0 0 ${lay.width} ${lay.height}`} className="block h-auto w-full select-none" role="group" aria-label={`Floor plan of ${warehouse.name}: ${plan.zones.length} zones. Use the arrow keys to move between bays, Enter to open one, Page Up and Page Down to change zone.`}>
            <defs>
              <pattern id="fp-hatch-critical" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="var(--critical-bg)" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="var(--critical-line)" strokeWidth="2" />
              </pattern>
              <pattern id="fp-hatch-planned" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                <rect width="5" height="5" fill="var(--surface-sunken)" />
                <line x1="0" y1="0" x2="0" y2="5" stroke="var(--planned-line)" strokeWidth="1.6" />
              </pattern>
            </defs>
            {lay.boxes.map((zb) => (
              <ZoneBlock key={zb.fz.zone.id} zb={zb} hits={hits} selected={selected} focusId={activeFocus} onSelect={(id) => (setSelected(id), setFocusId(id))} onFocusBay={setFocusId} f={f} />
            ))}
            {/* Docks */}
            <g transform={`translate(0 ${lay.docksY})`}>
              <rect x={0} y={4} width={lay.width} height={DOCK_H - 8} rx={8} fill="var(--surface-sunken)" stroke="var(--border)" />
              <text x={10} y={DOCK_H / 2 + 4} className="num" fontSize={10} fill="var(--muted-foreground)">
                DOCKS
              </text>
              {doors.map((d, i) => {
                const w = Math.min(30, (lay.width - 70) / doors.length - 4)
                const x = 56 + i * (w + 4)
                const fill = d.busy ? "var(--info-line)" : d.late ? "var(--warning-line)" : "var(--surface)"
                return (
                  <g key={d.dock}>
                    <title>{`Door ${d.dock}: ${d.busy ? `${d.busy.appt.ref.id} ${d.busy.state === "working" ? "loading" : "at the door"}` : d.late ? `${d.late.appt.ref.id} late` : "free"}`}</title>
                    <rect x={x} y={12} width={w} height={DOCK_H - 24} rx={4} fill={fill} stroke="var(--border-strong)" />
                    <text x={x + w / 2} y={DOCK_H / 2 + 3.5} textAnchor="middle" className="num" fontSize={9} fontWeight={600} fill={d.busy ? "white" : "var(--foreground)"}>
                      {d.dock}
                    </text>
                  </g>
                )
              })}
            </g>
          </svg>
        )}
        {!cw && <div className="skeleton-shimmer h-[420px] rounded-[12px]" aria-hidden />}
        <Popover open={!!sel} onOpenChange={(o) => !o && setSelected(null)}>
          {/* SVG coordinates are physical (the drawing doesn't mirror in RTL), so the anchor uses `left` on purpose. */}
          {selPos && (
            <PopoverAnchor asChild>
              <span aria-hidden className="pointer-events-none absolute" style={{ left: selPos.x * scale, top: selPos.y * scale, width: CELL * scale, height: CELL * scale }} />
            </PopoverAnchor>
          )}
          <PopoverContent className="w-80 p-0" align="center" sideOffset={8} onOpenAutoFocus={(e) => e.preventDefault()}>
            {sel && <BayContents bay={sel} warehouse={warehouse} highlight={sku} onClose={() => setSelected(null)} />}
          </PopoverContent>
        </Popover>
      </div>
      <p className="text-[12px] text-muted-foreground">
        <span className="num font-medium text-foreground">{f.number(plan.occupied)}</span> of <span className="num">{f.number(plan.positions)}</span> pallet positions occupied ({f.percent0(plan.utilisation)}) ·{" "}
        <span className="num">{f.number(plan.reserved)}</span> reserved for inbound · <span className="num">{f.number(plan.blocked)}</span> blocked · <span className="num">{f.number(plan.empty)}</span> empty. Click a bay for its contents.
      </p>
    </div>
  )
}

function ZoneBlock({ zb, hits, selected, focusId, onSelect, onFocusBay, f }: { zb: ZoneBox; hits: Set<string> | null; selected: string | null; focusId: string | null; onSelect: (id: string) => void; onFocusBay: (id: string) => void; f: ReturnType<typeof useFormat> }) {
  const { fz } = zb
  const z = fz.zone
  const util = fz.positions ? fz.occupied / fz.positions : 0
  return (
    <g transform={`translate(${zb.x} ${zb.y})`}>
      <rect width={zb.w} height={zb.h} rx={10} fill="var(--surface)" stroke="var(--border)" />
      <text x={PAD} y={16} fontSize={11} fontWeight={600} fill="var(--foreground)">
        {z.id} · {z.name}
      </text>
      <text x={PAD} y={29} fontSize={9.5} fill="var(--muted-foreground)">
        {KIND_LABEL[z.kind] ?? z.kind} · {z.aisles} aisles × {z.bays} bays × {z.levels} levels
      </text>
      <text x={zb.w - PAD} y={16} textAnchor="end" className="num" fontSize={11} fontWeight={600} fill={util >= 0.9 ? "var(--critical-fg)" : util >= 0.8 ? "var(--warning-fg)" : "var(--foreground)"}>
        {f.percent0(util)}
      </text>
      <text x={zb.w - PAD} y={29} textAnchor="end" className="num" fontSize={9.5} fill="var(--muted-foreground)">
        {f.number(fz.occupied)}/{f.number(fz.positions)}
      </text>
      {fz.bays.map((row, ai) => {
        const y = HEAD + rowY(ai + 1)
        return (
          <g key={ai}>
            <text x={PAD + LABEL - 5} y={y + CELL - 2.5} textAnchor="end" className="num" fontSize={7.5} fill="var(--faint-foreground)">
              {String(ai + 1).padStart(2, "0")}
            </text>
            {row.map((b) => {
              const x = PAD + LABEL + (b.bay - 1) * STEP
              const st = bayState(b)
              const hit = hits?.has(b.id)
              const dim = hits && !hit
              const isSel = selected === b.id
              const isFocus = focusId === b.id
              const fill = st === "blocked" && b.blocked === b.levels.length ? "url(#fp-hatch-critical)" : b.occupied > 0 ? heat(b) : b.reserved > 0 ? "url(#fp-hatch-planned)" : "var(--surface-sunken)"
              return (
                <g key={b.id} opacity={dim ? 0.28 : 1}>
                  <rect
                    data-bay={b.id}
                    x={x}
                    y={y}
                    width={CELL}
                    height={CELL}
                    rx={2.5}
                    fill={fill}
                    stroke={isSel || hit ? "var(--foreground)" : st === "empty" ? "var(--border)" : "none"}
                    strokeWidth={isSel || hit ? 1.6 : 1}
                    tabIndex={isFocus ? 0 : -1}
                    role="button"
                    aria-label={`Bay ${b.id}: ${b.occupied} of ${b.levels.length} levels occupied${b.reserved ? `, ${b.reserved} reserved` : ""}${b.blocked ? `, ${b.blocked} blocked` : ""}`}
                    className="cursor-pointer outline-none transition-[opacity] focus-visible:stroke-[var(--signal-ink)] focus-visible:[stroke-width:2.2]"
                    onClick={() => onSelect(b.id)}
                    onFocus={() => onFocusBay(b.id)}
                  />
                  {b.reserved > 0 && b.occupied > 0 && <path d={`M${x + CELL - 5} ${y} h5 v5 z`} fill="var(--planned-line)" pointerEvents="none" />}
                  {b.blocked > 0 && b.blocked < b.levels.length && <path d={`M${x} ${y + CELL - 5} v5 h5 z`} fill="var(--critical-line)" pointerEvents="none" />}
                </g>
              )
            })}
          </g>
        )
      })}
      {Array.from({ length: Math.floor((z.bays - 1) / 5) + 1 }, (_, k) => k * 5 + 1).map((bay) => (
        <text key={bay} x={PAD + LABEL + (bay - 1) * STEP + CELL / 2} y={HEAD - 4} textAnchor="middle" className="num" fontSize={7} fill="var(--faint-foreground)">
          {bay}
        </text>
      ))}
    </g>
  )
}

function Legend({ plan }: { plan: FloorPlan }) {
  const f = useFormat()
  const items = [
    { label: "Occupied", value: plan.occupied, swatch: <span className="h-3 w-6 rounded-[3px]" style={{ background: "linear-gradient(90deg, color-mix(in oklch, var(--signal) 18%, var(--surface-sunken)), var(--signal))" }} /> },
    { label: "Reserved", value: plan.reserved, swatch: <span className="size-3 rounded-[3px] border border-planned-line" style={{ background: "repeating-linear-gradient(135deg, var(--planned-line) 0 1.5px, var(--surface-sunken) 1.5px 4px)" }} /> },
    { label: "Empty", value: plan.empty, swatch: <span className="size-3 rounded-[3px] border bg-surface-sunken" /> },
    { label: "Blocked", value: plan.blocked, swatch: <span className="size-3 rounded-[3px] border border-critical-line" style={{ background: "repeating-linear-gradient(135deg, var(--critical-line) 0 2px, var(--critical-bg) 2px 4px)" }} /> },
  ]
  return (
    <ul className="ms-auto flex flex-wrap items-center gap-x-3.5 gap-y-1" aria-label="Legend">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          {i.swatch}
          {i.label}
          <span className="num font-medium text-foreground">{f.number(i.value)}</span>
        </li>
      ))}
    </ul>
  )
}

function SkuSearch({ plan, sku, onSku }: { plan: FloorPlan; sku: string | null; onSku: (sku: string | null) => void }) {
  const db = useDb()
  const [open, setOpen] = useState(false)
  const items = useMemo(() => {
    const ix = ix_(db, db.anchor)
    return [...plan.skuBays.keys()].map((s) => ({ sku: s, product: ix.product.get(s)! })).filter((x) => x.product).sort((a, b) => a.product.name.localeCompare(b.product.name))
  }, [db, plan])
  const current = sku ? items.find((x) => x.sku === sku) : null
  return (
    <div className="flex items-center gap-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" role="combobox" aria-expanded={open} className="h-9 max-w-[280px] justify-between max-md:h-10">
            <PackageSearch />
            <span className={cn("truncate", !current && "text-muted-foreground")}>{current ? current.product.name : "Find a SKU in the racks"}</span>
            <ChevronsUpDown className="size-3.5 opacity-60" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[300px] p-0">
          <Command>
            <CommandInput placeholder="Product name or SKU" />
            <CommandList>
              <CommandEmpty>No SKU stored here matches.</CommandEmpty>
              <CommandGroup heading={`${items.length} SKUs on the shelves`}>
                {items.map((x) => (
                  <CommandItem
                    key={x.sku}
                    value={`${x.sku} ${x.product.name}`}
                    onSelect={() => {
                      onSku(x.sku)
                      setOpen(false)
                    }}
                  >
                    <ProductGlyph icon={x.product.icon} category={x.product.category} size={24} />
                    <span className="min-w-0 flex-1 truncate">{x.product.name}</span>
                    <span className="num text-[11.5px] text-faint-foreground">{x.sku}</span>
                    {sku === x.sku && <Check className="size-3.5" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {sku && (
        <Button variant="ghost" size="icon-sm" aria-label="Clear SKU highlight" onClick={() => onSku(null)} className="max-md:size-10">
          <X />
        </Button>
      )}
    </div>
  )
}

function BayContents({ bay, warehouse, highlight, onClose }: { bay: Bay; warehouse: Warehouse; highlight: string | null; onClose: () => void }) {
  const db = useDb()
  const f = useFormat()
  const ix = ix_(db, db.anchor)
  const zone = warehouse.zones.find((z) => z.id === bay.zone)
  const levels = bay.levels.map((c, i) => ({ c, level: i + 1 })).reverse()
  return (
    <div>
      <div className="flex items-start justify-between gap-2 border-b px-3.5 py-3">
        <div>
          <p className="micro text-faint-foreground">
            {zone?.name ?? bay.zone} · {warehouse.short}
          </p>
          <p className="num text-[15px] font-semibold">Bay {bay.id}</p>
          <p className="text-[12px] text-muted-foreground">
            <span className="num">{bay.occupied}</span> of <span className="num">{bay.levels.length}</span> levels occupied
            {bay.reserved ? (
              <>
                {" "}
                · <span className="num">{bay.reserved}</span> reserved
              </>
            ) : null}
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Close bay details" onClick={onClose}>
          <X />
        </Button>
      </div>
      <ol className="divide-y divide-dashed px-3.5 py-1">
        {levels.map(({ c, level }) => (
          <li key={level} className={cn("flex items-center gap-2.5 py-2", c?.kind === "sku" && c.sku === highlight && "rounded-md bg-[color-mix(in_oklch,var(--signal)_14%,transparent)] px-1.5")}>
            <span className="num flex h-6 w-8 shrink-0 items-center justify-center rounded-md border bg-surface-sunken text-[11px] text-muted-foreground">L{level}</span>
            {!c && <span className="text-[12.5px] text-faint-foreground">Empty</span>}
            {c?.kind === "sku" &&
              (() => {
                const p = ix.product.get(c.sku)
                return p ? (
                  <>
                    <ProductGlyph icon={p.icon} category={p.category} size={26} />
                    <div className="min-w-0 flex-1">
                      <EntityLink type="product" id={p.sku} className="block truncate text-[12.5px] text-foreground">
                        {p.name}
                      </EntityLink>
                      <span className="num text-[11.5px] text-muted-foreground">{p.sku}</span>
                    </div>
                    <span className="num shrink-0 text-[12.5px] font-medium">
                      {f.number(c.qty)} <span className="text-faint-foreground">{p.unit}</span>
                    </span>
                  </>
                ) : null
              })()}
            {c?.kind === "client" && (
              <>
                <span className="flex size-[26px] shrink-0 items-center justify-center rounded-md bg-surface-sunken text-muted-foreground">
                  <Building className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <EntityLink type="client" id={c.client} className="block truncate text-[12.5px] text-foreground">
                    {ix.client.get(c.client)?.name ?? c.client}
                  </EntityLink>
                  <span className="text-[11.5px] text-muted-foreground">Client storage · 1 pallet</span>
                </div>
              </>
            )}
            {c?.kind === "reserved" && (
              <>
                <span className="flex size-[26px] shrink-0 items-center justify-center rounded-md bg-planned-bg text-planned-fg">
                  <Clock3 className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1 text-[12.5px]">
                  Reserved for <EntityLink type={c.refType} id={c.ref} />
                  <span className="block truncate text-[11.5px] text-muted-foreground">{ix.product.get(c.sku)?.name ?? c.sku}</span>
                </div>
              </>
            )}
            {c?.kind === "blocked" && (
              <>
                <span className="flex size-[26px] shrink-0 items-center justify-center rounded-md bg-critical-bg text-critical-fg">
                  <Ban className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 text-[12px] text-muted-foreground">{c.reason}</span>
              </>
            )}
          </li>
        ))}
      </ol>
      <p className="flex items-center gap-1.5 border-t px-3.5 py-2 text-[11.5px] text-faint-foreground">
        <MapPin className="size-3.5 shrink-0" /> Bin codes: zone-aisle-bay-level · <span className="num">{bay.id}-1</span> is the floor
      </p>
    </div>
  )
}
