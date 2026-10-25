"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { useQueryState } from "nuqs"
import { ArrowLeft, Bell, Check, ExternalLink, MapPin, Package, PackageSearch, PenLine, Plus, Printer, Search, Share2, Truck, TriangleAlert, X } from "lucide-react"
import { Page, PageHeader, Card, Facts, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Timeline, type TimelineItem, CopyId } from "@/components/system/detail"
import { EmptyState } from "@/components/system/states"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { UserAvatar } from "@/components/shell/user-menu"
import { useDb, useNow, simTime } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, routeLive, shipmentLive, orderTotal, type ShipmentLive } from "@/lib/data/selectors/ops"
import { notifications, podFor, shipmentTimeline } from "@/lib/data/selectors/shipments"
import { SHIPMENT_STATUS, type Family } from "@/lib/domain/status"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { routeLegs, splitRoute } from "@/lib/map/paths"
import { useGeometry, pairPath } from "@/lib/map/use-geometry"
import { vehiclePositions } from "@/lib/map/position"
import { canonical } from "@/lib/domain/ids"
import { failAttempt, markDelivered } from "@/lib/api"
import { useCan } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/lib/use-media"
import { DAY, dayStart, MINUTE } from "@/lib/data/time"
import { toast } from "sonner"
import type { Shipment } from "@/lib/domain/types"

interface Row {
  s: Shipment
  live: ShipmentLive
  client: string
  area: string
  vehicle: string | null
}

type View = "active" | "scheduled" | "moving" | "delayed" | "delivered" | "failed" | "all"

const VIEWS: Array<{ id: View; label: string; test: (r: Row, today: number) => boolean }> = [
  { id: "active", label: "Active", test: (r) => ["scheduled", "picked_up", "out_for_delivery", "in_transit", "failed"].includes(r.live.status) },
  { id: "moving", label: "Out for delivery", test: (r) => r.live.status === "out_for_delivery" },
  { id: "delayed", label: "Delayed", test: (r) => r.live.delayed },
  { id: "scheduled", label: "Scheduled", test: (r) => r.live.status === "scheduled" || r.live.status === "picked_up" },
  { id: "delivered", label: "Delivered today", test: (r, today) => r.live.status === "delivered" && (r.live.deliveredAt ?? 0) >= today },
  { id: "failed", label: "Failed", test: (r) => r.live.status === "failed" },
  { id: "all", label: "Last 14 days", test: () => true },
]

export function ShipmentsView({ id: rawId }: { id?: string }) {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const isMobile = useMediaQuery("(max-width: 1023px)")
  const [view, setView] = useQueryState("view", { defaultValue: "active", history: "replace" })
  const [create, setCreate] = useQueryState("create", { history: "replace" })
  const [q, setQ] = useState("")
  const today = dayStart(now, db.tz)
  const selectedId = rawId ? canonical(rawId) : null
  useCrumbs(selectedId ? [{ label: "Shipments", href: "/shipments" }, { label: selectedId, copy: selectedId }] : [{ label: "Orders" }, { label: "Shipments" }])

  const rows = useMemo(() => {
    const ix = ix_(db, now)
    const from = now - 14 * DAY
    const out: Row[] = []
    for (let i = db.shipments.length - 1; i >= 0; i--) {
      const s = db.shipments[i]
      if (s.createdAt < from) break
      const live = shipmentLive(db, s, now)
      const o = ix.order.get(s.order)
      out.push({ s, live, client: ix.client.get(o?.client ?? "")?.name ?? "", area: SITE_BY_ID.get(o?.site ?? "")?.area ?? "", vehicle: live.route?.vehicle ?? null })
    }
    return out
  }, [db, now])
  const viewDef = VIEWS.find((v) => v.id === view) ?? VIEWS[0]
  const list = rows.filter((r) => viewDef.test(r, today) && (!q || `${r.s.id} ${r.s.tracking} ${r.client} ${r.s.order}`.toLowerCase().includes(q.toLowerCase())))
  const sorted = list.sort((a, b) => Number(b.live.delayed) - Number(a.live.delayed) || (a.live.eta ?? a.live.deliveredAt ?? 0) - (b.live.eta ?? b.live.deliveredAt ?? 0))
  // Desktop shows the first shipment of the view until one is picked; phones show the list first.
  const current = selectedId ? ix_(db, now).shipment.get(selectedId) ?? null : isMobile ? null : sorted[0]?.s ?? null
  const moving = rows.filter((r) => r.live.status === "out_for_delivery").length
  const delayed = rows.filter((r) => r.live.delayed).length
  const deliveredToday = rows.filter((r) => r.live.status === "delivered" && (r.live.deliveredAt ?? 0) >= today).length
  const failedToday = rows.filter((r) => r.live.status === "failed").length

  const listPane = (
    <div className="flex min-h-0 flex-col rounded-[var(--radius)] border bg-surface shadow-card">
      <div className="border-b p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Shipment, tracking code, client" className="h-9 ps-8" aria-label="Search shipments" />
        </div>
      </div>
      <ul className="min-h-0 flex-1 divide-y overflow-y-auto">
        {sorted.length === 0 && (
          <li>
            <EmptyState icon={PackageSearch} title="No shipments here" description="Shipments appear once an order is picked and packed. Try another view." />
          </li>
        )}
        {sorted.slice(0, 200).map((r) => {
          const def = SHIPMENT_STATUS[r.live.status]
          const isSel = current?.id === r.s.id
          return (
            <li key={r.s.id}>
              <Link href={`/shipments/${r.s.id}${view !== "active" ? `?view=${view}` : ""}`} scroll={false} className={cn("relative flex gap-3 px-4 py-3 transition-colors hover:bg-accent", isSel && "bg-accent")}>
                {isSel && <span aria-hidden className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-signal" />}
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", r.live.delayed ? FAMILY_CLASS.warning.dot : FAMILY_CLASS[def.family].dot)} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="num text-[13px] font-semibold">{r.s.id}</span>
                    <span className={cn("truncate text-[12px]", r.live.delayed ? "text-warning-fg" : FAMILY_CLASS[def.family].text)}>{r.live.delayed ? "At risk" : def.label}</span>
                    <span className="num ms-auto shrink-0 text-[12px] text-muted-foreground">{r.live.deliveredAt ? f.time(r.live.deliveredAt) : r.live.eta ? f.time(r.live.eta) : "—"}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                    <span className="truncate">{r.client}</span>
                    <span className="text-faint-foreground">·</span>
                    <span className="truncate">{r.area}</span>
                    {r.vehicle && <span className="num ms-auto shrink-0">{r.vehicle}</span>}
                  </span>
                </span>
              </Link>
            </li>
          )
        })}
        {sorted.length > 200 && <li className="px-4 py-3 text-center text-[12.5px] text-muted-foreground">Showing 200 of {sorted.length}. Narrow with search.</li>}
      </ul>
    </div>
  )

  return (
    <Page>
      <PageHeader
        title="Shipments"
        description="Physical movements created from orders, tracked scan by scan."
        actions={
          <Button onClick={() => setCreate("1")}>
            <Plus /> Create shipment
          </Button>
        }
      />
      <KpiRow>
        <KpiTile label="Out for delivery" value={moving} format={(v) => f.number(Math.round(v))} definition="Shipments on a dispatched route that hasn't reached them yet." onClick={() => setView("moving")} active={view === "moving"} />
        <KpiTile label="At risk" value={delayed} format={(v) => f.number(Math.round(v))} tone={delayed ? "warning" : "default"} definition="ETA past the promised window." onClick={() => setView("delayed")} active={view === "delayed"} />
        <KpiTile label="Delivered today" value={deliveredToday} format={(v) => f.number(Math.round(v))} tone="success" definition="Shipments with proof of delivery since midnight." onClick={() => setView("delivered")} active={view === "delivered"} />
        <KpiTile label="Failed attempts" value={failedToday} format={(v) => f.number(Math.round(v))} tone={failedToday ? "critical" : "default"} definition="Attempted and failed; a re-attempt is scheduled." onClick={() => setView("failed")} active={view === "failed"} />
      </KpiRow>
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1" role="tablist" aria-label="Views">
        {VIEWS.map((v) => (
          <button key={v.id} role="tab" type="button" aria-selected={view === v.id} onClick={() => setView(v.id)} className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground", view === v.id && "bg-surface text-foreground shadow-card hairline")}>
            {v.label}
            <span className="num text-[11.5px] text-faint-foreground">{rows.filter((r) => v.test(r, today)).length}</span>
          </button>
        ))}
      </div>
      {isMobile ? (
        current ? (
          <div>
            <Button variant="ghost" size="sm" className="mb-2" asChild>
              <Link href="/shipments">
                <ArrowLeft className="rtl:-scale-x-100" /> All shipments
              </Link>
            </Button>
            <ShipmentPanel s={current} />
          </div>
        ) : (
          listPane
        )
      ) : (
        <div className="grid min-h-[620px] gap-4 lg:h-[calc(100dvh-350px)] lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)]">
          {listPane}
          <div className="min-h-0 overflow-y-auto rounded-[var(--radius)] border bg-surface shadow-card">
            {current ? (
              <ShipmentPanel s={current} />
            ) : selectedId ? (
              <EmptyState icon={PackageSearch} title={`Shipment ${selectedId} doesn't exist`} description="Search by shipment ID or tracking code." />
            ) : (
              <EmptyState icon={Package} title="No shipments in this view" description="Pick another view or search by shipment ID or tracking code." />
            )}
          </div>
        </div>
      )}
      <CreateFromOrder open={create === "1"} onOpenChange={(o) => setCreate(o ? "1" : null)} />
    </Page>
  )
}

const EVENT_FAMILY: Record<string, Family> = { created: "neutral", picked_up: "planned", departed: "info", arrived: "info", delivered: "success", failed: "critical", rescheduled: "warning", returned: "critical", note: "neutral", notified: "neutral", delay: "warning" }

export function ShipmentPanel({ s }: { s: Shipment }) {
  const db = useDb()
  const now = useNow(3_000)
  const f = useFormat()
  const geo = useGeometry()
  const canWrite = useCan("Shipments", "write")
  const [deliverOpen, setDeliverOpen] = useState(false)
  const [failOpen, setFailOpen] = useState(false)
  const ix = ix_(db, now)
  const live = shipmentLive(db, s, now)
  const o = ix.order.get(s.order)!
  const client = ix.client.get(o.client)!
  const site = SITE_BY_ID.get(o.site)!
  const r = live.route
  const driver = r ? ix.driver.get(r.driver) : null
  const vehicle = r ? ix.vehicle.get(r.vehicle) : null
  const pod = podFor(db, s, now)
  const timeline = shipmentTimeline(db, s, now)
  const notices = notifications(db, s, now)
  const trackHref = `/track/${s.tracking}`

  const map = useMemo(() => {
    if (r && geo && r.date >= dayStart(now, db.tz) - DAY) {
      const legs = routeLegs(db, r)
      const pos = vehiclePositions(db, simTime()).get(r.vehicle)
      const rl = routeLive(db, r, now)
      const idx = ix.stopOf.get(s.id)?.index ?? 0
      const moving = rl.departed && rl.status === "dispatched" && live.status === "out_for_delivery"
      const split = moving ? splitRoute(legs, pos?.leg ?? 0, pos?.at ?? null) : { done: [], ahead: [] }
      const toStop = legs.slice(0, idx + 1).flatMap((l) => l.pts)
      return {
        lines: moving ? [{ id: "done", coords: split.done, color: "#86909b" }, { id: "ahead", coords: split.ahead, color: live.delayed ? "#f09c17" : "#0093eb", dashed: true }] : [{ id: "r", coords: toStop, color: live.status === "delivered" ? "#43b966" : "#876fe4", dashed: live.status !== "delivered" }],
        points: [{ id: "wh", lngLat: WAREHOUSE_BY_CODE.get(r.warehouse)!.lngLat, kind: "warehouse" as const, label: WAREHOUSE_BY_CODE.get(r.warehouse)!.short }, { id: "dest", lngLat: legs[idx]?.pts.at(-1) ?? site.lngLat, kind: (live.status === "delivered" ? "done" : live.status === "failed" ? "failed" : "next") as "done" | "failed" | "next", label: String(idx + 1) }],
        vehicle: moving && pos && vehicle ? { id: vehicle.id, type: vehicle.type, lngLat: pos.lngLat, heading: pos.heading, color: live.delayed ? "var(--warning-line)" : "var(--info-line)" } : null,
      }
    }
    const path = pairPath(geo, o.warehouse, o.site)
    return { lines: [{ id: "p", coords: path.coords, color: live.status === "delivered" ? "#43b966" : "#876fe4", dashed: live.status !== "delivered" }], points: [{ id: "wh", lngLat: WAREHOUSE_BY_CODE.get(o.warehouse)!.lngLat, kind: "warehouse" as const, label: WAREHOUSE_BY_CODE.get(o.warehouse)!.short }, { id: "dest", lngLat: site.lngLat, kind: (live.status === "delivered" ? "done" : "pin") as "done" | "pin", label: "B" }], vehicle: null }
  }, [r, geo, db, now, ix, s.id, live.status, live.delayed, vehicle, site.lngLat, o.warehouse, o.site])

  const items: TimelineItem[] = timeline.map((e, i) => ({ id: `${e.type}-${i}`, at: e.at, title: e.label, family: EVENT_FAMILY[e.type] ?? "neutral", future: e.future, detail: e.lngLat && !e.future ? <span className="num inline-flex items-center gap-1"><MapPin className="size-3" /> {e.lngLat[1].toFixed(4)}, {e.lngLat[0].toFixed(4)}</span> : undefined }))
  const band = live.eta ? Math.max(3, Math.round((live.eta - now) / MINUTE / 8)) : 0

  return (
    <article>
      <header className="flex flex-col gap-3 border-b p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="num text-[20px] font-semibold">{s.id}</h2>
            <StatusBadge vocab="shipment" status={live.status} size="md" />
            {live.delayed && <StatusBadge vocab="vehicle" status="delayed" label="At risk" live={false} size="md" />}
          </div>
          <p className="mt-1 text-[13px] text-muted-foreground">
            <EntityLink type="client" id={client.id}>{client.name}</EntityLink> · {site.street}, {site.area} · order <EntityLink type="order" id={o.id} />
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canWrite && live.status === "out_for_delivery" && (
            <>
              <Button size="sm" onClick={() => setDeliverOpen(true)}>
                <Check /> Mark delivered
              </Button>
              <Button size="sm" variant="outline" onClick={() => setFailOpen(true)}>
                <TriangleAlert /> Failed attempt
              </Button>
            </>
          )}
          <Button size="sm" variant="outline" asChild>
            <Link href={`/print/label/${s.id}`}>
              <Printer /> Print label
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              navigator.clipboard?.writeText(`${location.origin}${trackHref}`)
              toast.success("Tracking link copied", { description: `${location.origin}${trackHref}`, action: { label: "Open", onClick: () => window.open(trackHref, "_blank") } })
            }}
          >
            <Share2 /> Share tracking
          </Button>
        </div>
      </header>

      <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <div className="relative">
            <RouteMap className="h-[300px] rounded-[14px] border" lines={map.lines} points={map.points} vehicle={map.vehicle} label="Shipment map" />
            {live.eta && live.status !== "delivered" && (
              <div className="glass absolute start-3 top-3 rounded-[12px] border px-3 py-2 shadow-float">
                <p className="micro text-faint-foreground">ETA</p>
                <p className={cn("num text-[20px] leading-6 font-semibold", live.delayed && "text-warning-fg")}>{f.time(live.eta)}</p>
                <p className="num text-[11.5px] text-muted-foreground">
                  ±{band} min · promised by {f.time(o.windowTo)}
                </p>
              </div>
            )}
          </div>
          <Card title="Delivery timeline">
            <Timeline items={items} />
          </Card>
        </div>
        <div className="space-y-5">
          {pod && (
            <Card title="Proof of delivery" description={`${f.when(pod.at, now)} · geostamped`}>
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: pod.photos }, (_, i) => (
                  <PhotoTile key={i} seed={`${s.id}-${i}`} />
                ))}
                {pod.signed && <SignatureTile name={pod.recipient} />}
              </div>
              <Facts className="mt-3" rows={[["Recipient", pod.recipient], ["Signed", pod.signed ? "Yes" : "No — photo only"], ["Location", <span key="l" className="num">{pod.lngLat[1].toFixed(5)}, {pod.lngLat[0].toFixed(5)}</span>], pod.note ? ["Note", pod.note] : null]} />
            </Card>
          )}
          {s.failReason && live.status === "failed" && (
            <div className="rounded-[var(--radius)] border border-critical-line/35 bg-critical-bg p-4 text-[13px]">
              <p className="font-semibold text-critical-fg">Failed attempt — {s.failReason.toLowerCase()}</p>
              <p className="mt-1 text-muted-foreground">Re-attempt scheduled for tomorrow, 10:00–14:00. The customer was notified by SMS.</p>
            </div>
          )}
          <Card title="Shipment">
            <Facts
              rows={[
                ["Tracking", <CopyId key="t" id={s.tracking} />],
                ["Packages", <span key="p" className="num">{s.packages.map((p) => `${p.count} ${p.kind}${p.count > 1 ? "s" : ""}`).join(", ")} · {f.weight(s.weightKg)}</span>],
                ["Window", <span key="w" className="num">{f.day(o.windowFrom, now)} · {f.window(o.windowFrom, o.windowTo)}</span>],
                ["Value", <span key="v" className="num">{f.money(orderTotal(o))}</span>],
                ["Attempts", <span key="a" className="num">{Math.max(1, s.attempts)}</span>],
              ]}
            />
          </Card>
          <Card title="Assigned">
            {r ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-[10px] border bg-surface-sunken">
                    <Truck className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <EntityLink type="vehicle" id={r.vehicle} />
                    <p className="text-[12px] text-muted-foreground">
                      Route <EntityLink type="route" id={r.id} className="text-[12px]" /> · stop {(ix.stopOf.get(s.id)?.index ?? 0) + 1} of {r.stops.length}
                    </p>
                  </div>
                </div>
                {driver && (
                  <div className="flex items-center gap-3">
                    <UserAvatar name={driver.name} hue={driver.hue} size={36} />
                    <div className="min-w-0 flex-1">
                      <EntityLink type="driver" id={driver.id}>{driver.name}</EntityLink>
                      <p className="num text-[12px] text-muted-foreground">{driver.phone}</p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-[13px] text-muted-foreground">
                Not on a route yet. <Link href={`/routes/new?orders=${o.id}`} className="font-medium text-signal-ink hover:underline">Plan it on a route</Link>.
              </p>
            )}
          </Card>
          <Card title="Customer notifications" description="What the recipient was sent">
            {notices.length ? (
              <ul className="space-y-2">
                {notices.map((n, i) => (
                  <li key={i} className="flex items-center gap-2.5 text-[13px]">
                    <Bell className="size-3.5 text-muted-foreground" />
                    <span className="micro w-10 shrink-0 text-faint-foreground">{n.channel}</span>
                    <span className="min-w-0 flex-1 truncate">{n.label}</span>
                    <span className="num shrink-0 text-[12px] text-faint-foreground">{f.time(n.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted-foreground">Nothing sent yet.</p>
            )}
            <Button variant="link" size="sm" className="mt-2 h-auto px-0" asChild>
              <Link href={trackHref} target="_blank">
                <ExternalLink /> Open the customer tracking page
              </Link>
            </Button>
          </Card>
        </div>
      </div>
      <DeliverDialog open={deliverOpen} onOpenChange={setDeliverOpen} s={s} lngLat={site.lngLat} />
      <FailDialog open={failOpen} onOpenChange={setFailOpen} s={s} />
    </article>
  )
}

/** Delivery photo placeholder: a drawn doorway with parcels, unique per shipment. */
export function PhotoTile({ seed }: { seed: string }) {
  const h = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const hue = h % 360
  return (
    <div className="relative aspect-square overflow-hidden rounded-[10px] border" role="img" aria-label="Delivery photo">
      <svg viewBox="0 0 100 100" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <rect width="100" height="100" fill={`oklch(0.86 0.02 ${hue})`} />
        <rect x="22" y="12" width="40" height="70" rx="2" fill={`oklch(0.62 0.05 ${(hue + 40) % 360})`} />
        <circle cx="55" cy="48" r="2" fill="oklch(0.9 0.02 90)" />
        <rect x="0" y="80" width="100" height="20" fill={`oklch(0.74 0.02 ${hue})`} />
        <rect x={52 + (h % 8)} y="62" width="26" height="20" rx="1.5" fill="oklch(0.72 0.08 70)" />
        <rect x={60 + (h % 6)} y="50" width="18" height="13" rx="1.5" fill="oklch(0.78 0.07 75)" />
        <path d={`M${52 + (h % 8)} 70h26`} stroke="oklch(0.6 0.08 70)" strokeWidth="1.2" />
      </svg>
      <span className="num absolute end-1 bottom-1 rounded bg-black/55 px-1 text-[9px] text-white">POD</span>
    </div>
  )
}

export function SignatureTile({ name }: { name: string }) {
  const h = [...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  const pts = Array.from({ length: 9 }, (_, i) => `${10 + i * 10},${50 + Math.sin(i * 1.3 + (h % 7)) * (14 + (h % 9))}`)
  return (
    <div className="flex aspect-square items-center justify-center rounded-[10px] border bg-surface" role="img" aria-label={`Signature of ${name}`}>
      <svg viewBox="0 0 100 100" className="h-3/4 w-3/4 text-foreground">
        <polyline points={pts.join(" ")} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="8" y1="78" x2="92" y2="78" stroke="currentColor" strokeOpacity="0.25" />
      </svg>
    </div>
  )
}

function DeliverDialog({ open, onOpenChange, s, lngLat }: { open: boolean; onOpenChange: (o: boolean) => void; s: Shipment; lngLat: [number, number] }) {
  const [name, setName] = useState("")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mark {s.id} delivered</DialogTitle>
          <DialogDescription>Records proof of delivery now, at the delivery address.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="recipient">Recipient name (required)</Label>
          <Input id="recipient" value={name} onChange={(e) => setName(e.target.value)} placeholder="Who signed for it" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!name.trim()}
            onClick={() => {
              markDelivered(s, { recipient: name.trim(), photos: 1, signed: true, lngLat, note: "Recorded from the office" })
              onOpenChange(false)
            }}
          >
            <PenLine /> Confirm delivery
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function FailDialog({ open, onOpenChange, s }: { open: boolean; onOpenChange: (o: boolean) => void; s: Shipment }) {
  const [reason, setReason] = useState("Customer not available")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record a failed attempt</DialogTitle>
          <DialogDescription>We&apos;ll notify the customer and book a re-attempt for tomorrow.</DialogDescription>
        </DialogHeader>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger className="w-full" aria-label="Reason">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["Customer not available", "Business closed", "Access restricted", "Address incomplete", "Refused by recipient"].map((x) => (
              <SelectItem key={x} value={x}>
                {x}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              failAttempt(s, reason)
              onOpenChange(false)
            }}
          >
            <X /> Record failed attempt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CreateFromOrder({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const ix = ix_(db, now)
  const ready = db.orders.filter((o) => (o.status === "ready" || o.status === "confirmed") && !(ix.shipmentsByOrder.get(o.id)?.length)).slice(-30).reverse()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>Create a shipment from an order</DialogTitle>
          <DialogDescription>Shipments always come from an order. Pick one that&apos;s picked and packed (or confirmed).</DialogDescription>
        </DialogHeader>
        <ul className="max-h-[380px] divide-y overflow-y-auto rounded-[12px] border">
          {ready.length === 0 && <li className="p-6 text-center text-[13px] text-muted-foreground">No orders are waiting for a shipment.</li>}
          {ready.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => (onOpenChange(false), router.push(`/orders/${o.id}`))} className="flex w-full items-center gap-3 px-3 py-2.5 text-start hover:bg-accent">
                <span className="num text-[13px] font-semibold">{o.id}</span>
                <StatusBadge vocab="order" status={o.status} />
                <span className="truncate text-[13px] text-muted-foreground">{ix.client.get(o.client)?.name}</span>
                <span className="num ms-auto shrink-0 text-[12px] text-muted-foreground">{f.day(o.windowFrom, now)}</span>
              </button>
            </li>
          ))}
        </ul>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


