"use client"

import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Command as Cmdk } from "cmdk"
import {
  ArrowRight,
  Building,
  ClipboardList,
  CornerDownLeft,
  Factory,
  FileInput,
  IdCard,
  Keyboard,
  Moon,
  Package,
  Pause,
  Play,
  Plus,
  Route,
  Search,
  Siren,
  Tags,
  Warehouse as WarehouseIcon,
  Languages,
  RotateCcw,
} from "lucide-react"
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { useShell } from "@/lib/shell-store"
import { useData, useClock, useNow } from "@/lib/data/store"
import type { DB } from "@/lib/data/db-types"
import { ALL_NAV } from "./nav"
import { entityHref } from "@/lib/domain/ids"
import type { EntityType } from "@/lib/domain/types"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { StatusBadge } from "@/components/system/status-badge"
import { orderStatus, orderTotal, shipmentLive, vehicleLive, driverLive, ix_ } from "@/lib/data/selectors/ops"
import { productStock } from "@/lib/data/selectors/metrics"
import { useFormat } from "@/lib/format"
import { useUi } from "@/lib/ui-store"
import { useExceptions } from "@/lib/data/hooks"
import { SITE_BY_ID } from "@/lib/data/network"
import { cn } from "@/lib/utils"
import { Kbd } from "@/components/ui/kbd"

interface Hit {
  type: EntityType
  id: string
  title: string
  sub: string
  key: string
}

const TYPE_LABEL: Partial<Record<EntityType, string>> = {
  order: "Orders",
  shipment: "Shipments",
  vehicle: "Vehicles",
  driver: "Drivers",
  route: "Routes",
  product: "Products",
  client: "Clients",
  supplier: "Suppliers",
  warehouse: "Warehouses",
  po: "Purchase orders",
  exception: "Exceptions",
}

const TYPE_ICON: Partial<Record<EntityType, React.ComponentType<{ className?: string }>>> = {
  order: ClipboardList,
  shipment: Package,
  driver: IdCard,
  route: Route,
  product: Tags,
  client: Building,
  supplier: Factory,
  warehouse: WarehouseIcon,
  po: FileInput,
  exception: Siren,
}

function buildIndex(db: DB): Hit[] {
  const ix = ix_(db, db.anchor)
  const hits: Hit[] = []
  for (const v of db.vehicles) hits.push({ type: "vehicle", id: v.id, title: v.id, sub: `${v.model} · ${v.plate}`, key: `${v.id} ${v.plate} ${v.model} ${v.type}`.toLowerCase() })
  for (const d of db.drivers) hits.push({ type: "driver", id: d.id, title: d.name, sub: `${d.id} · ${d.licenseClass}`, key: `${d.name} ${d.id}`.toLowerCase() })
  for (const c of db.clients) hits.push({ type: "client", id: c.id, title: c.name, sub: `${c.id} · ${c.industry}`, key: `${c.name} ${c.id} ${c.contacts.map((x) => x.name).join(" ")}`.toLowerCase() })
  for (const s of db.suppliers) hits.push({ type: "supplier", id: s.id, title: s.name, sub: `${s.id} · ${s.category}`, key: `${s.name} ${s.id}`.toLowerCase() })
  for (const w of db.warehouses) hits.push({ type: "warehouse", id: w.code, title: w.name, sub: `${w.code} · ${w.city}, ${w.state}`, key: `${w.name} ${w.code} ${w.city}`.toLowerCase() })
  for (const p of db.products) hits.push({ type: "product", id: p.sku, title: p.name, sub: `${p.sku} · ${p.category}`, key: `${p.name} ${p.sku} ${p.barcode}`.toLowerCase() })
  for (const r of db.routes.slice(-400)) hits.push({ type: "route", id: r.id, title: r.id, sub: `${r.vehicle} · ${r.stops.length} stops`, key: `${r.id} ${r.vehicle}`.toLowerCase() })
  for (const p of db.pos.slice(-200)) hits.push({ type: "po", id: p.id, title: p.id, sub: ix.supplier.get(p.supplier)?.name ?? "", key: `${p.id} ${ix.supplier.get(p.supplier)?.name ?? ""}`.toLowerCase() })
  for (let i = db.orders.length - 1; i >= 0; i--) {
    const o = db.orders[i]
    const c = ix.client.get(o.client)
    hits.push({ type: "order", id: o.id, title: o.id, sub: `${c?.name ?? ""} · ${SITE_BY_ID.get(o.site)?.area ?? ""}`, key: `${o.id} ${c?.name ?? ""} ${o.reference}`.toLowerCase() })
  }
  for (let i = db.shipments.length - 1; i >= 0; i--) {
    const s = db.shipments[i]
    hits.push({ type: "shipment", id: s.id, title: s.id, sub: `${s.tracking} · ${s.order}`, key: `${s.id} ${s.tracking} ${s.order}`.toLowerCase() })
  }
  return hits
}

const indexCache = new WeakMap<DB, Hit[]>()

function search(db: DB, q: string, scope: string | null): Hit[] {
  let idx = indexCache.get(db)
  if (!idx) indexCache.set(db, (idx = buildIndex(db)))
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (!terms.length) return []
  const allowed: EntityType[] | null = scope === "#" ? ["order"] : scope === "@" ? ["driver", "client", "supplier"] : null
  const perType = new Map<EntityType, number>()
  const out: Array<Hit & { score: number }> = []
  for (const h of idx) {
    if (allowed && !allowed.includes(h.type)) continue
    if (!terms.every((t) => h.key.includes(t))) continue
    const n = perType.get(h.type) ?? 0
    const limit = h.type === "vehicle" && terms.some((t) => /^(trk|van|rfr|bike)/.test(t)) ? 20 : 6
    if (n >= limit) continue
    perType.set(h.type, n + 1)
    const exact = h.id.toLowerCase() === terms[0] || h.title.toLowerCase() === q.toLowerCase()
    const starts = h.key.startsWith(terms[0])
    out.push({ ...h, score: exact ? 0 : starts ? 1 : 2 })
  }
  return out.sort((a, b) => a.score - b.score).slice(0, 40)
}

const RECENT_KEY = "wayline:recent"
function loadRecent(): Hit[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]")
  } catch {
    return []
  }
}
function pushRecent(h: Hit) {
  try {
    const list = [h, ...loadRecent().filter((x) => !(x.type === h.type && x.id === h.id))].slice(0, 6)
    localStorage.setItem(RECENT_KEY, JSON.stringify(list))
  } catch {}
}

export function CommandPalette() {
  const open = useShell((s) => s.palette)
  const initial = useShell((s) => s.paletteQuery)
  const setOpen = useShell((s) => s.setPalette)
  const setShortcuts = useShell((s) => s.setShortcuts)
  const router = useRouter()
  const db = useData((s) => s.db)
  const reset = useData((s) => s.reset)
  const paused = useClock((s) => s.paused)
  const setPaused = useClock((s) => s.setPaused)
  const setUi = useUi((s) => s.setUi)
  const mode = useUi((s) => s.mode)
  const dir = useUi((s) => s.dir)
  const exceptions = useExceptions()
  const [q, setQ] = useState("")
  const [active, setActive] = useState("")
  const [recent, setRecent] = useState<Hit[]>([])
  useEffect(() => {
    if (open) {
      setQ(initial)
      setRecent(loadRecent())
    }
  }, [open, initial])

  const scope = /^[>#@/!]/.test(q) ? q[0] : null
  const term = scope ? q.slice(1).trim() : q.trim()
  const hits = useMemo(() => (db && scope !== ">" && scope !== "/" && scope !== "!" ? search(db, term, scope) : []), [db, term, scope])
  const grouped = useMemo(() => {
    const m = new Map<EntityType, Hit[]>()
    for (const h of hits) m.set(h.type, [...(m.get(h.type) ?? []), h])
    return [...m]
  }, [hits])

  const go = (href: string, newTab = false, hit?: Hit) => {
    if (hit) pushRecent(hit)
    setOpen(false)
    if (newTab) window.open(href, "_blank")
    else router.push(href)
  }

  const actions = [
    { id: "a-order", label: "Create order", icon: Plus, run: () => go("/orders/new") },
    { id: "a-route", label: "Plan a route", icon: Route, run: () => go("/routes/new") },
    { id: "a-po", label: "Create purchase order", icon: FileInput, run: () => go("/purchase-orders/new") },
    { id: "a-mode", label: mode === "dark" ? "Switch to light mode" : "Switch to dark mode (Night Ops)", icon: Moon, run: () => (setUi({ mode: mode === "dark" ? "light" : "dark" }), setOpen(false)) },
    { id: "a-dir", label: dir === "rtl" ? "Switch to left-to-right" : "Switch to right-to-left", icon: Languages, run: () => (setUi({ dir: dir === "rtl" ? "ltr" : "rtl" }), setOpen(false)) },
    { id: "a-sim", label: paused ? "Resume simulation" : "Pause simulation", icon: paused ? Play : Pause, run: () => (setPaused(!paused), setOpen(false)) },
    { id: "a-reset", label: "Reset demo data", icon: RotateCcw, run: () => (reset(), setOpen(false)) },
    { id: "a-keys", label: "Keyboard shortcuts", icon: Keyboard, run: () => (setOpen(false), setShortcuts(true)) },
  ]
  const showActions = scope === ">" || (!scope && (!term || actions.some((a) => a.label.toLowerCase().includes(term.toLowerCase()))))
  const showPages = scope === "/" || !scope
  const showExceptions = scope === "!"
  const activeHit = hits.find((h) => `${h.type}:${h.id}` === active) ?? recent.find((h) => `${h.type}:${h.id}` === active) ?? null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="top-[12%] max-w-[calc(100%-24px)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[760px]">
        <DialogTitle className="sr-only">Search and commands</DialogTitle>
        <DialogDescription className="sr-only">Search records, run actions and jump to pages. Prefix with &gt; for actions, # orders, @ people, / pages, ! exceptions.</DialogDescription>
        <Cmdk shouldFilter={false} value={active} onValueChange={setActive} loop className="flex flex-col">
          <div className="flex items-center gap-2.5 border-b px-4">
            <Search className="size-4 text-muted-foreground" />
            <Cmdk.Input
              value={q}
              onValueChange={setQ}
              placeholder="Search records or type > for actions, # orders, @ people, / pages, ! exceptions"
              className="h-13 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint-foreground"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && activeHit) {
                  e.preventDefault()
                  go(entityHref(activeHit.type, activeHit.id), true, activeHit)
                }
              }}
            />
            {scope && <span className="micro rounded bg-surface-sunken px-1.5 py-0.5 text-muted-foreground">{{ ">": "Actions", "#": "Orders", "@": "People", "/": "Pages", "!": "Exceptions" }[scope]}</span>}
          </div>
          <div className="grid min-h-[360px] sm:grid-cols-[1fr_280px]">
            <Cmdk.List className="max-h-[min(460px,60vh)] overflow-y-auto p-2">
              <Cmdk.Empty className="px-3 py-10 text-center text-[13px] text-muted-foreground">No matches for “{term}”. Try an ID like 208 or a client name.</Cmdk.Empty>
              {!term && !scope && recent.length > 0 && (
                <Group heading="Recent">
                  {recent.map((h) => (
                    <HitItem key={`r-${h.type}:${h.id}`} hit={h} onSelect={() => go(entityHref(h.type, h.id), false, h)} />
                  ))}
                </Group>
              )}
              {grouped.map(([type, list]) => (
                <Group key={type} heading={TYPE_LABEL[type] ?? type}>
                  {list.map((h) => (
                    <HitItem key={`${h.type}:${h.id}`} hit={h} onSelect={() => go(entityHref(h.type, h.id), false, h)} />
                  ))}
                </Group>
              ))}
              {showExceptions && (
                <Group heading="Exceptions">
                  {exceptions
                    .filter((x) => x.state !== "resolved" && (!term || x.title.toLowerCase().includes(term.toLowerCase())))
                    .slice(0, 12)
                    .map((x) => (
                      <Item key={x.id} value={`x:${x.id}`} onSelect={() => go(`/exceptions?x=${encodeURIComponent(x.id)}`)}>
                        <Siren className={cn("size-4", x.severity === "critical" ? "text-critical-fg" : "text-warning-fg")} />
                        <span className="truncate">{x.title}</span>
                      </Item>
                    ))}
                </Group>
              )}
              {showActions && (
                <Group heading="Actions">
                  {actions
                    .filter((a) => !term || a.label.toLowerCase().includes(term.toLowerCase()))
                    .map((a) => (
                      <Item key={a.id} value={a.id} onSelect={a.run}>
                        <a.icon className="size-4 text-muted-foreground" />
                        {a.label}
                      </Item>
                    ))}
                </Group>
              )}
              {showPages && (
                <Group heading="Go to">
                  {ALL_NAV.filter((n) => !term || n.label.toLowerCase().includes(term.toLowerCase()))
                    .slice(0, term ? 8 : 6)
                    .map((n) => (
                      <Item key={n.href} value={`p:${n.href}`} onSelect={() => go(n.href)}>
                        <n.icon className="size-4 text-muted-foreground" />
                        {n.label}
                        {n.shortcut && <span className="num ms-auto text-[11px] text-faint-foreground">{n.shortcut}</span>}
                      </Item>
                    ))}
                </Group>
              )}
            </Cmdk.List>
            <aside className="hidden border-s bg-surface-sunken/60 p-4 sm:block" aria-label="Preview">
              {activeHit && db ? <Preview db={db} hit={activeHit} /> : <PaletteHelp />}
            </aside>
          </div>
          <div className="flex items-center gap-4 border-t px-4 py-2 text-[12px] text-faint-foreground">
            <span className="flex items-center gap-1">
              <CornerDownLeft className="size-3.5" /> open
            </span>
            <span className="flex items-center gap-1">
              <Kbd>⌘</Kbd>
              <CornerDownLeft className="size-3.5" /> new tab
            </span>
            <span className="flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> move
            </span>
            <span className="ms-auto">
              <Kbd>esc</Kbd> close
            </span>
          </div>
        </Cmdk>
      </DialogContent>
    </Dialog>
  )
}

function Group({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <Cmdk.Group heading={heading} className="mb-1 [&_[cmdk-group-heading]]:micro [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-faint-foreground">
      {children}
    </Cmdk.Group>
  )
}

function Item({ value, onSelect, children }: { value: string; onSelect: () => void; children: React.ReactNode }) {
  return (
    <Cmdk.Item value={value} onSelect={onSelect} className="flex h-10 cursor-default items-center gap-2.5 rounded-[10px] px-2.5 text-[13.5px] data-[selected=true]:bg-accent">
      {children}
    </Cmdk.Item>
  )
}

function HitItem({ hit, onSelect }: { hit: Hit; onSelect: () => void }) {
  const Icon = TYPE_ICON[hit.type]
  return (
    <Item value={`${hit.type}:${hit.id}`} onSelect={onSelect}>
      <span className="flex size-6 items-center justify-center rounded-md border bg-surface text-muted-foreground">
        {hit.type === "vehicle" ? <VehicleGlyph type={hit.id.startsWith("BIKE") ? "bike" : hit.id.startsWith("VAN") ? "van" : hit.id.startsWith("RFR") ? "reefer" : "truck"} className="size-3.5" /> : Icon ? <Icon className="size-3.5" /> : null}
      </span>
      <span className={cn("shrink-0 font-medium", /^[A-Z]+-\d/.test(hit.title) && "num")}>{hit.title}</span>
      <span className="truncate text-muted-foreground">{hit.sub}</span>
      <ArrowRight className="ms-auto size-3.5 shrink-0 text-faint-foreground opacity-0 [[data-selected=true]_&]:opacity-100 rtl:-scale-x-100" />
    </Item>
  )
}

function PaletteHelp() {
  return (
    <div className="space-y-3 text-[12.5px] text-muted-foreground">
      <p className="font-medium text-foreground">Find anything</p>
      <p>Type an ID (208, ORD-2040), a name, a SKU or a barcode.</p>
      <ul className="space-y-1.5">
        {[
          [">", "actions"],
          ["#", "orders only"],
          ["@", "people & companies"],
          ["/", "pages"],
          ["!", "exceptions"],
        ].map(([k, l]) => (
          <li key={k} className="flex items-center gap-2">
            <Kbd className="num w-5 justify-center">{k}</Kbd> {l}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Preview({ db, hit }: { db: DB; hit: Hit }) {
  const now = useNow(5000)
  const f = useFormat()
  const ix = ix_(db, now)
  const row = (k: string, v: React.ReactNode) => (
    <div className="flex items-center justify-between gap-3 py-1.5 text-[12.5px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="truncate text-end">{v}</span>
    </div>
  )
  let body: React.ReactNode = null
  if (hit.type === "vehicle") {
    const v = ix.vehicle.get(hit.id)
    if (v) {
      const l = vehicleLive(db, v, now)
      body = (
        <>
          <StatusBadge vocab="vehicle" status={l.status} />
          <p className="mt-2 text-[12.5px] text-muted-foreground">{l.reason}</p>
          <div className="mt-3 divide-y">
            {row("Driver", l.driver?.name ?? "—")}
            {row("Route", <span className="num">{l.route?.route.id ?? "—"}</span>)}
            {row("Stops", l.route ? <span className="num">{l.route.done}/{l.route.total}</span> : "—")}
            {row("Plate", <span className="num">{v.plate}</span>)}
          </div>
        </>
      )
    }
  } else if (hit.type === "order") {
    const o = ix.order.get(hit.id)
    if (o) {
      const st = orderStatus(db, o, now)
      body = (
        <>
          <StatusBadge vocab="order" status={st} />
          <div className="mt-3 divide-y">
            {row("Client", ix.client.get(o.client)?.name)}
            {row("Deliver to", SITE_BY_ID.get(o.site)?.area)}
            {row("Window", <span className="num">{f.window(o.windowFrom, o.windowTo)}</span>)}
            {row("Total", <span className="num">{f.money(orderTotal(o))}</span>)}
          </div>
        </>
      )
    }
  } else if (hit.type === "shipment") {
    const s = ix.shipment.get(hit.id)
    if (s) {
      const l = shipmentLive(db, s, now)
      body = (
        <>
          <StatusBadge vocab="shipment" status={l.status} />
          <div className="mt-3 divide-y">
            {row("Tracking", <span className="num">{s.tracking}</span>)}
            {row("Order", <span className="num">{s.order}</span>)}
            {row(l.deliveredAt ? "Delivered" : "ETA", <span className="num">{l.deliveredAt ? f.when(l.deliveredAt, now) : l.eta ? f.time(l.eta) : "—"}</span>)}
          </div>
        </>
      )
    }
  } else if (hit.type === "driver") {
    const d = ix.driver.get(hit.id)
    if (d) {
      const l = driverLive(db, d, now)
      body = (
        <>
          <StatusBadge vocab="driver" status={l.status} />
          <p className="mt-2 text-[12.5px] text-muted-foreground">{l.reason}</p>
          <div className="mt-3 divide-y">
            {row("Vehicle", <span className="num">{l.vehicle?.id ?? "—"}</span>)}
            {row("Phone", <span className="num">{d.phone}</span>)}
            {row("Rating", <span className="num">{d.rating.toFixed(2)}</span>)}
          </div>
        </>
      )
    }
  } else if (hit.type === "product") {
    const p = ix.product.get(hit.id)
    if (p) {
      const st = productStock(db, p.sku, now)
      body = (
        <>
          <StatusBadge vocab="stock" status={st.health} />
          <div className="mt-3 divide-y">
            {row("Available", <span className="num">{f.number(st.available)}</span>)}
            {row("On hand", <span className="num">{f.number(st.onHand)}</span>)}
            {row("Price", <span className="num">{f.money(p.price)}</span>)}
          </div>
        </>
      )
    }
  }
  return (
    <div>
      <p className="micro text-faint-foreground">{TYPE_LABEL[hit.type]?.replace(/s$/, "")}</p>
      <p className={cn("mt-1 text-[15px] font-semibold", /^[A-Z]+-\d/.test(hit.title) && "num")}>{hit.title}</p>
      <p className="mb-3 truncate text-[12.5px] text-muted-foreground">{hit.sub}</p>
      {body}
    </div>
  )
}
