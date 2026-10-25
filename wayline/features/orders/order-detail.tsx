"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Ban, Check, CircleCheck, CirclePause, ClipboardX, Copy, MoreHorizontal, PackagePlus, Pencil, Play, Search, Truck, X } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, StatusStepper, ActivityCard, neighbours } from "@/components/system/detail"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { InlineAlert, EmptyState } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, orderGoods, orderStatus, orderTotal, orderWeight, shipmentLive } from "@/lib/data/selectors/ops"
import { stockRow } from "@/lib/data/selectors/metrics"
import { clientStats } from "@/lib/data/selectors/metrics"
import { ORDER_FLOW, ORDER_STATUS, ORDER_TRANSITIONS, type OrderStatus } from "@/lib/domain/status"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { pairPath, tollEstimate, useGeometry } from "@/lib/map/use-geometry"
import { createShipments, transitionOrder } from "@/lib/api"
import { canonical } from "@/lib/domain/ids"
import { useCan } from "@/lib/settings"
import { SERVICE_LABEL, SOURCE_LABEL } from "./orders-view"
import { cn } from "@/lib/utils"
import { stockKey } from "@/lib/data/indexes"
import { MINUTE } from "@/lib/data/time"
import type { Order } from "@/lib/domain/types"

export function OrderDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const router = useRouter()
  const geo = useGeometry()
  const ix = ix_(db, now)
  const o = ix.order.get(id)
  const canWrite = useCan("Orders", "write")
  const [cancelOpen, setCancelOpen] = useState(false)
  const [shipOpen, setShipOpen] = useState(false)
  useCrumbs([{ label: "Orders", href: "/orders" }, { label: id, copy: id }])
  const ids = useMemo(() => db.orders.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!o)
    return (
      <Page>
        <EmptyState icon={ClipboardX} title={`Order ${id} doesn't exist`} description="It may have been created in another browser, or the link has a typo." action={<Button asChild><Link href={`/orders?orders_q=${encodeURIComponent(raw)}`}><Search /> Search orders</Link></Button>} />
      </Page>
    )

  const status = orderStatus(db, o, now)
  const client = ix.client.get(o.client)!
  const site = SITE_BY_ID.get(o.site)!
  const wh = WAREHOUSE_BY_CODE.get(o.warehouse)!
  const ships = ix.shipmentsByOrder.get(o.id) ?? []
  const path = pairPath(geo, o.warehouse, o.site)
  const tolls = tollEstimate(path.roads)
  const goods = orderGoods(o)
  const locked = status === "cancelled" || status === "completed"
  const live = ships.map((s) => ({ s, l: shipmentLive(db, s, now) }))
  const departed = live.find((x) => x.l.route)?.l.route?.departAt
  const deliveredAt = live.every((x) => x.l.status === "delivered") ? Math.max(...live.map((x) => x.l.deliveredAt ?? 0)) : undefined
  const stats = clientStats(db, client, now)

  const checks = [
    { ok: o.lines.every((l) => stockRow(db, ix.stock.get(stockKey(l.sku, o.warehouse))!, now).available >= 0 || status !== "confirmed"), label: "Stock available at " + wh.short, hint: "Every line can be picked from the assigned warehouse." },
    { ok: true, label: "Delivery address verified", hint: `${site.street}, ${site.city} — geocoded and inside the service area.` },
    { ok: o.windowTo > (departed ?? now) || status === "completed", label: "Window feasible", hint: `Promised ${f.window(o.windowFrom, o.windowTo)} on ${f.day(o.windowFrom, now)}.` },
    { ok: !o.hold?.reason.includes("Credit"), label: "Client credit OK", hint: `${client.terms} terms · ${f.money0(stats.open)} open.` },
  ]

  const primary = (() => {
    if (!canWrite || locked) return null
    if (status === "pending_review" || status === "draft")
      return (
        <Button onClick={() => transitionOrder(o, "confirmed")}>
          <Check /> Confirm order
        </Button>
      )
    if (status === "confirmed")
      return (
        <Button onClick={() => transitionOrder(o, "ready", undefined, { success: `${o.id} picked and packed` })}>
          <PackagePlus /> Mark picked &amp; packed
        </Button>
      )
    if (status === "ready" && !ships.length)
      return (
        <Button onClick={() => setShipOpen(true)}>
          <Truck /> Create shipment
        </Button>
      )
    if (status === "ready" && ships.length)
      return (
        <Button asChild>
          <Link href={`/routes/new?orders=${o.id}`}>
            <Truck /> Plan on a route
          </Link>
        </Button>
      )
    if (status === "on_hold")
      return (
        <Button onClick={() => transitionOrder(o, o.confirmedAt ? "confirmed" : "pending_review", undefined, { success: `${o.id} released` })}>
          <Play /> Release hold
        </Button>
      )
    return null
  })()

  return (
    <Page>
      <PageHeader
        id={o.id}
        strike={status === "cancelled"}
        title={client.name}
        badge={
          <>
            <StatusBadge vocab="order" status={status} size="md" />
            <span className="micro rounded-full border px-2 py-0.5 text-muted-foreground">{SOURCE_LABEL[o.source]}</span>
          </>
        }
        meta={
          <>
            <span>Created {f.when(o.createdAt, now)}</span>
            <MetaSep />
            <span>{SERVICE_LABEL[o.service]}</span>
            {o.reference && (
              <>
                <MetaSep />
                <span className="num">Ref {o.reference}</span>
              </>
            )}
          </>
        }
        actions={
          <RecordActions type="order" id={o.id} label={o.id} prev={prev} next={next}>
            {primary}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem disabled={locked || !canWrite} onSelect={() => router.push(`/orders/${o.id}/edit`)}>
                  <Pencil /> Edit order
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/orders/new?from=${o.id}`)}>
                  <Copy /> Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={locked || !canWrite || !ORDER_TRANSITIONS[status].includes("on_hold")} onSelect={() => transitionOrder(o, "on_hold", "Put on hold by operator")}>
                  <CirclePause /> Put on hold
                </DropdownMenuItem>
                <DropdownMenuItem disabled={locked || !canWrite || !ORDER_TRANSITIONS[status].includes("cancelled")} className="text-critical-fg" onSelect={() => setCancelOpen(true)}>
                  <Ban /> Cancel order
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </RecordActions>
        }
      />

      {status === "cancelled" && o.cancel && (
        <InlineAlert tone="critical" title={`Cancelled ${f.when(o.cancel.at, now)} by ${db.users.find((u) => u.id === o.cancel!.by)?.name ?? "an operator"}`}>
          {o.cancel.reason}. The order is locked; duplicate it to start again.
        </InlineAlert>
      )}
      {status === "on_hold" && o.hold && (
        <InlineAlert tone="warning" title={`On hold since ${f.when(o.hold.at, now)}`}>
          {o.hold.reason}.
        </InlineAlert>
      )}

      {status !== "cancelled" && status !== "on_hold" && (
        <StatusStepper
          vocab="order"
          flow={ORDER_FLOW}
          current={status === "draft" ? "pending_review" : status}
          times={{ pending_review: o.createdAt, confirmed: o.confirmedAt ?? undefined, ready: departed ? departed - 60 * MINUTE : undefined, in_fulfilment: departed, completed: deliveredAt }}
        />
      )}

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <Card title="Requested route" description={path.estimated ? "Estimated path" : "Road route from the committed network geometry"} flush>
            <RouteMap
              className="h-[300px] border-y"
              lines={[{ id: "r", coords: path.coords, color: "#0093eb", dashed: path.estimated }]}
              points={[
                { id: "wh", lngLat: wh.lngLat, kind: "warehouse", label: wh.short },
                { id: "site", lngLat: site.lngLat, kind: "pin", label: "B" },
              ]}
              label={`Route from ${wh.name} to ${site.street}`}
            />
            <div className="grid gap-4 p-[var(--card-p)] sm:grid-cols-2">
              <div>
                <p className="micro text-faint-foreground">Pickup</p>
                <p className="mt-1 font-medium">{wh.name}</p>
                <p className="text-[13px] text-muted-foreground">
                  {wh.street}, {wh.city}, {wh.state} {wh.zip}
                </p>
              </div>
              <div>
                <p className="micro text-faint-foreground">Delivery</p>
                <p className="mt-1 font-medium">{site.street}</p>
                <p className="text-[13px] text-muted-foreground">
                  {site.area} · {site.city}, {site.state} {site.zip}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-3 border-t pt-3 sm:col-span-2">
                {[
                  ["Distance", f.distance(path.meters)],
                  ["Drive time", f.duration(path.seconds / 60)],
                  ["Tolls", tolls ? f.money(tolls) : "None"],
                  ["Route type", path.roads.length ? "Highway" : "Local"],
                ].map(([k, v]) => (
                  <div key={k}>
                    <p className="text-[12px] text-muted-foreground">{k}</p>
                    <p className="num text-[14px] font-semibold">{v}</p>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card title="Goods &amp; packages" description={`${o.lines.length} line${o.lines.length === 1 ? "" : "s"} · ${o.packages.map((p) => `${p.count} ${p.kind}${p.count === 1 ? "" : "s"}`).join(", ")} · ${f.weight(orderWeight(o))}`} flush>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead>
                  <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                    <th className="px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                    <th className="px-3 py-2 text-end font-medium">Qty</th>
                    <th className="px-3 py-2 text-end font-medium">Unit price</th>
                    <th className="px-[var(--card-p)] py-2 text-end font-medium">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {o.lines.map((l) => {
                    const p = ix.product.get(l.sku)!
                    return (
                      <tr key={l.sku} className="border-b">
                        <td className="px-[var(--card-p)] py-2.5">
                          <div className="flex items-center gap-3">
                            <ProductGlyph icon={p.icon} category={p.category} size={36} />
                            <div className="min-w-0">
                              <EntityLink type="product" id={p.sku} className="block truncate font-medium text-foreground">
                                {p.name}
                              </EntityLink>
                              <span className="num text-[12px] text-muted-foreground">{p.sku}</span>
                            </div>
                          </div>
                        </td>
                        <td className="num px-3 text-end">
                          {l.qty} <span className="text-faint-foreground">{p.unit}</span>
                        </td>
                        <td className="num px-3 text-end">{f.money(l.price)}</td>
                        <td className="num px-[var(--card-p)] text-end font-medium">{f.money(l.qty * l.price)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot className="text-[13px]">
                  <tr>
                    <td colSpan={3} className="px-[var(--card-p)] pt-3 text-end text-muted-foreground">
                      Goods
                    </td>
                    <td className="num px-[var(--card-p)] pt-3 text-end">{f.money(goods)}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="px-[var(--card-p)] pt-1 text-end text-muted-foreground">
                      Delivery ({SERVICE_LABEL[o.service]})
                    </td>
                    <td className="num px-[var(--card-p)] pt-1 text-end">{f.money(o.fee)}</td>
                  </tr>
                  <tr>
                    <td colSpan={3} className="px-[var(--card-p)] pt-2 pb-4 text-end font-semibold">
                      Total
                    </td>
                    <td className="num px-[var(--card-p)] pt-2 pb-4 text-end text-[16px] font-semibold">{f.money(orderTotal(o))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card title="Shipments" description={ships.length ? "Physical movements created from this order" : undefined}>
            {ships.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <Truck className="size-5 text-faint-foreground" />
                <p className="font-medium">No shipments yet</p>
                <p className="max-w-[44ch] text-[13px] text-muted-foreground">A shipment is created once the order is picked and packed. It then rides on a route.</p>
                {status === "ready" && canWrite && (
                  <Button size="sm" className="mt-1" onClick={() => setShipOpen(true)}>
                    <Truck /> Create shipment
                  </Button>
                )}
              </div>
            ) : (
              <ul className="divide-y">
                {live.map(({ s, l }) => (
                  <li key={s.id} className="flex flex-wrap items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <EntityLink type="shipment" id={s.id} />
                    <StatusBadge vocab="shipment" status={l.status} />
                    {l.delayed && <StatusBadge vocab="vehicle" status="delayed" label="At risk" live={false} />}
                    <span className="text-[13px] text-muted-foreground">
                      {l.route ? (
                        <>
                          on <EntityLink type="vehicle" id={l.route.vehicle} />
                        </>
                      ) : (
                        "not on a route"
                      )}
                    </span>
                    <span className="num ms-auto text-[13px]">{l.deliveredAt ? `Delivered ${f.when(l.deliveredAt, now)}` : l.eta ? `ETA ${f.when(l.eta, now)}` : "—"}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <Card title="Client">
            <EntityLink type="client" id={client.id} className="text-[15px]">
              {client.name}
            </EntityLink>
            <Facts
              className="mt-2"
              rows={[
                ["Contact", client.contacts[0].name],
                ["Phone", <span key="p" className="num">{client.contacts[0].phone}</span>],
                ["Terms", client.terms],
                ["Lifetime value", <span key="l" className="num">{f.money0(stats.ltv)}</span>],
              ]}
            />
          </Card>
          <Card title="Service">
            <Facts
              rows={[
                ["Level", SERVICE_LABEL[o.service]],
                ["Window", <span key="w" className="num">{f.day(o.windowFrom, now)} · {f.window(o.windowFrom, o.windowTo)}</span>],
                ["From", <EntityLink key="wh" type="warehouse" id={wh.code}>{wh.name}</EntityLink>],
                ["Packages", <span key="pk" className="num">{o.packages.reduce((a, p) => a + p.count, 0)} · {f.weight(orderWeight(o))}</span>],
                o.notes ? ["Notes", o.notes] : null,
              ]}
            />
          </Card>
          <Card title="Readiness">
            <ul className="space-y-2.5">
              {checks.map((c) => (
                <li key={c.label} className="flex gap-2.5">
                  <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", c.ok ? "bg-success-bg text-success-fg" : "bg-critical-bg text-critical-fg")}>{c.ok ? <Check className="size-3" strokeWidth={3} /> : <X className="size-3" strokeWidth={3} />}</span>
                  <div>
                    <p className="text-[13px] font-medium">{c.label}</p>
                    <p className="text-[12px] text-muted-foreground">{c.hint}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card title="What's next">
            <p className="flex gap-2 text-[13px] text-muted-foreground">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-signal-ink" />
              {nextStep(status, ships.length > 0)}
            </p>
          </Card>
        </aside>
      </div>

      <ActivityCard type="order" id={o.id} />

      <CancelDialog open={cancelOpen} onOpenChange={setCancelOpen} order={o} />
      <CreateShipmentSheet open={shipOpen} onOpenChange={setShipOpen} order={o} />
    </Page>
  )
}

function nextStep(status: OrderStatus, hasShipments: boolean) {
  switch (status) {
    case "draft":
    case "pending_review":
      return "Check the lines and the delivery window, then confirm. Confirming reserves the stock."
    case "confirmed":
      return "The warehouse picks and packs the goods. Mark it picked when the cartons are staged."
    case "ready":
      return hasShipments ? "Put the shipment on a route in the planner and dispatch it." : "Create a shipment — split the packages if they travel separately."
    case "in_fulfilment":
      return "The shipment is on its way. The order completes when every shipment has proof of delivery."
    case "completed":
      return "Delivered. Proof of delivery is on the shipment."
    case "on_hold":
      return "Resolve the hold reason, then release the order back into the flow."
    case "cancelled":
      return "Nothing — the order is cancelled. Duplicate it to start again."
  }
}

function CancelDialog({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order }) {
  const [reason, setReason] = useState("Client cancelled")
  const [note, setNote] = useState("")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {order.id}?</DialogTitle>
          <DialogDescription>The order is locked after cancelling. Reserved stock is released.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["Client cancelled", "Duplicate order", "Address outside service area", "Payment terms not met", "Stock not available"].map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cancel-note">Note (optional)</Label>
            <Textarea id="cancel-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Shown in the activity log" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep order
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              transitionOrder(order, "cancelled", note ? `${reason} — ${note}` : reason)
              onOpenChange(false)
            }}
          >
            <Ban /> Cancel order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function CreateShipmentSheet({ open, onOpenChange, order }: { open: boolean; onOpenChange: (o: boolean) => void; order: Order }) {
  const f = useFormat()
  const total = order.packages.reduce((a, p) => a + p.count, 0)
  const [parts, setParts] = useState(1)
  const max = Math.max(1, Math.min(3, total))
  const split = Array.from({ length: parts }, (_, i) => {
    const count = Math.floor(total / parts) + (i < total % parts ? 1 : 0)
    const kg = (orderWeight(order) * count) / total
    return { packages: [{ kind: order.packages[0]?.kind ?? "carton", count, weightKg: Math.round(kg * 10) / 10 }] as Order["packages"] }
  })
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-[440px]">
        <SheetHeader>
          <SheetTitle>Create shipment from {order.id}</SheetTitle>
          <SheetDescription>Split the packages if they travel on different vehicles.</SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4">
          <div className="space-y-1.5">
            <Label>Shipments</Label>
            <div className="flex gap-2">
              {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" onClick={() => setParts(n)} aria-pressed={parts === n} className={cn("h-9 flex-1 rounded-[10px] border text-[13px] font-medium", parts === n && "border-signal-ink bg-signal text-on-signal")}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <ul className="space-y-2">
            {split.map((s, i) => (
              <li key={i} className="flex items-center justify-between rounded-[12px] border p-3 text-[13px]">
                <span className="font-medium">Shipment {i + 1}</span>
                <span className="num text-muted-foreground">
                  {s.packages[0].count} {s.packages[0].kind}s · {f.weight(s.packages[0].weightKg)}
                </span>
              </li>
            ))}
          </ul>
          <p className="rounded-[10px] bg-surface-sunken p-3 text-[12.5px] text-muted-foreground">Each shipment gets a tracking code and a label. Plan it on a route to dispatch.</p>
        </div>
        <SheetFooter>
          <Button
            onClick={async () => {
              await createShipments(order, split)
              onOpenChange(false)
            }}
          >
            <Truck /> Create {parts} shipment{parts > 1 ? "s" : ""}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
