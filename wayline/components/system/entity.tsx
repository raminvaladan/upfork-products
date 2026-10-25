"use client"

import Link from "next/link"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { entityHref } from "@/lib/domain/ids"
import type { EntityType } from "@/lib/domain/types"
import { useData, useNow } from "@/lib/data/store"
import { cn } from "@/lib/utils"
import { driverLive, ix_, orderStatus, orderTotal, shipmentLive, vehicleLive, routeLive } from "@/lib/data/selectors/ops"
import { clientStats, productStock, supplierStats, warehouseLoad } from "@/lib/data/selectors/metrics"
import { StatusBadge } from "./status-badge"
import { useFormat } from "@/lib/format"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { VehicleGlyph } from "./vehicle-glyph"
import { ProductGlyph } from "./product-glyph"
import { UserAvatar } from "@/components/shell/user-menu"
import { Meter } from "./charts"

/**
 * Any reference to a record: a real link (middle-click / open in new tab work) with a hover preview of the
 * key fields and status.
 */
export function EntityLink({
  type,
  id,
  children,
  className,
  mono,
  preview = true,
}: {
  type: EntityType
  id: string
  children?: React.ReactNode
  className?: string
  mono?: boolean
  preview?: boolean
}) {
  const isId = mono ?? /^[A-Z]+-[\dA-Z-]+$/.test(String(children ?? id))
  const link = (
    <Link
      href={entityHref(type, id)}
      onClick={(e) => e.stopPropagation()}
      className={cn("relative z-[1] rounded-sm font-medium text-signal-ink decoration-signal-ink/40 underline-offset-[3px] hover:underline", isId && "num", className)}
    >
      {children ?? id}
    </Link>
  )
  if (!preview) return link
  return (
    <HoverCard openDelay={350} closeDelay={80}>
      <HoverCardTrigger asChild>{link}</HoverCardTrigger>
      <HoverCardContent className="w-72 p-3.5" sideOffset={6}>
        <EntityPreview type={type} id={id} />
      </HoverCardContent>
    </HoverCard>
  )
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-[12.5px]">
      <span className="text-muted-foreground">{k}</span>
      <span className="truncate text-end">{v}</span>
    </div>
  )
}

export function EntityPreview({ type, id }: { type: EntityType; id: string }) {
  const db = useData((s) => s.db)
  const now = useNow(5000)
  const f = useFormat()
  if (!db) return null
  const ix = ix_(db, now)
  switch (type) {
    case "vehicle": {
      const v = ix.vehicle.get(id)
      if (!v) return <Missing id={id} />
      const l = vehicleLive(db, v, now)
      return (
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-[10px] border bg-surface-sunken">
              <VehicleGlyph type={v.type} className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="num font-semibold">{v.id}</p>
              <p className="truncate text-[12px] text-muted-foreground">{v.model}</p>
            </div>
            <StatusBadge vocab="vehicle" status={l.status} className="ms-auto" />
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">{l.reason}</p>
          <div className="mt-1.5">
            <Row k="Driver" v={l.driver?.name ?? "—"} />
            <Row k="Stops" v={l.route ? <span className="num">{l.route.done} of {l.route.total}</span> : "—"} />
            <Row k="Plate" v={<span className="num">{v.plate}</span>} />
          </div>
        </div>
      )
    }
    case "driver": {
      const d = ix.driver.get(id)
      if (!d) return <Missing id={id} />
      const l = driverLive(db, d, now)
      return (
        <div>
          <div className="flex items-center gap-2.5">
            <UserAvatar name={d.name} hue={d.hue} size={36} />
            <div className="min-w-0">
              <p className="font-semibold">{d.name}</p>
              <p className="num text-[12px] text-muted-foreground">{d.id}</p>
            </div>
            <StatusBadge vocab="driver" status={l.status} className="ms-auto" />
          </div>
          <p className="mt-2 text-[12.5px] text-muted-foreground">{l.reason}</p>
          <Row k="Vehicle" v={<span className="num">{l.vehicle?.id ?? "—"}</span>} />
          <Row k="Phone" v={<span className="num">{d.phone}</span>} />
        </div>
      )
    }
    case "order": {
      const o = ix.order.get(id)
      if (!o) return <Missing id={id} />
      const st = orderStatus(db, o, now)
      return (
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="num font-semibold">{o.id}</p>
            <StatusBadge vocab="order" status={st} />
          </div>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">{ix.client.get(o.client)?.name}</p>
          <div className="mt-2">
            <Row k="Deliver to" v={SITE_BY_ID.get(o.site)?.area} />
            <Row k="Window" v={<span className="num">{f.day(o.windowFrom, now)} · {f.window(o.windowFrom, o.windowTo)}</span>} />
            <Row k="Total" v={<span className="num">{f.money(orderTotal(o))}</span>} />
          </div>
        </div>
      )
    }
    case "shipment": {
      const s = ix.shipment.get(id)
      if (!s) return <Missing id={id} />
      const l = shipmentLive(db, s, now)
      return (
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="num font-semibold">{s.id}</p>
            <StatusBadge vocab="shipment" status={l.status} />
          </div>
          <div className="mt-2">
            <Row k="Tracking" v={<span className="num">{s.tracking}</span>} />
            <Row k="Order" v={<span className="num">{s.order}</span>} />
            <Row k={l.deliveredAt ? "Delivered" : "ETA"} v={<span className="num">{l.deliveredAt ? f.when(l.deliveredAt, now) : l.eta ? f.when(l.eta, now) : "Not planned"}</span>} />
            {l.route && <Row k="Vehicle" v={<span className="num">{l.route.vehicle}</span>} />}
          </div>
        </div>
      )
    }
    case "route": {
      const r = ix.route.get(id)
      if (!r) return <Missing id={id} />
      const rl = routeLive(db, r, now)
      return (
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="num font-semibold">{r.id}</p>
            <StatusBadge vocab="route" status={rl.status} />
          </div>
          <div className="mt-2">
            <Row k="Vehicle" v={<span className="num">{r.vehicle}</span>} />
            <Row k="Driver" v={ix.driver.get(r.driver)?.name} />
            <Row k="Stops" v={<span className="num">{rl.done} of {rl.total}</span>} />
            <Row k="Departs" v={<span className="num">{f.when(r.departAt, now)}</span>} />
          </div>
        </div>
      )
    }
    case "client": {
      const c = ix.client.get(id)
      if (!c) return <Missing id={id} />
      const st = clientStats(db, c, now)
      return (
        <div>
          <div className="flex items-center gap-2.5">
            <UserAvatar name={c.name} hue={c.hue} size={34} className="rounded-[10px]" />
            <div className="min-w-0">
              <p className="truncate font-semibold">{c.name}</p>
              <p className="num text-[12px] text-muted-foreground">{c.id}</p>
            </div>
            <StatusBadge vocab="client" status={st.state} className="ms-auto" />
          </div>
          <div className="mt-2">
            <Row k="Lifetime value" v={<span className="num">{f.money0(st.ltv)}</span>} />
            <Row k="Open orders" v={<span className="num">{f.money0(st.open)}</span>} />
            <Row k="Last order" v={st.last ? f.relative(st.last, now) : "—"} />
          </div>
        </div>
      )
    }
    case "supplier": {
      const s = ix.supplier.get(id)
      if (!s) return <Missing id={id} />
      const st = supplierStats(db, s, now)
      return (
        <div>
          <p className="font-semibold">{s.name}</p>
          <p className="num text-[12px] text-muted-foreground">{s.id} · {s.category}</p>
          <div className="mt-2">
            <Row k="Spend" v={<span className="num">{f.money0(st.spend)}</span>} />
            <Row k="On-time" v={<span className="num">{f.percent0(st.onTimeRate)}</span>} />
            <Row k="Fill rate" v={<span className="num">{f.percent(st.fillRate)}</span>} />
          </div>
        </div>
      )
    }
    case "product": {
      const p = ix.product.get(id)
      if (!p) return <Missing id={id} />
      const st = productStock(db, p.sku, now)
      return (
        <div>
          <div className="flex items-center gap-2.5">
            <ProductGlyph icon={p.icon} category={p.category} size={40} />
            <div className="min-w-0">
              <p className="truncate font-semibold">{p.name}</p>
              <p className="num text-[12px] text-muted-foreground">{p.sku}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <StatusBadge vocab="stock" status={st.health} />
            <span className="num text-[12.5px]">{f.number(st.available)} available</span>
          </div>
          <Row k="Price" v={<span className="num">{f.money(p.price)}</span>} />
        </div>
      )
    }
    case "warehouse": {
      const w = ix.warehouse.get(id) ?? (WAREHOUSE_BY_CODE.get(id as never) ? db.warehouses.find((x) => x.code === id) : undefined)
      if (!w) return <Missing id={id} />
      const load = warehouseLoad(db, w)
      return (
        <div>
          <p className="font-semibold">{w.name}</p>
          <p className="num text-[12px] text-muted-foreground">{w.code} · {w.city}, {w.state}</p>
          <div className="mt-3 flex items-center justify-between text-[12.5px]">
            <span className="text-muted-foreground">Utilisation</span>
            <span className="num font-medium">{f.percent0(load.utilisation)}</span>
          </div>
          <Meter value={load.utilisation} className="mt-1.5" label="Utilisation" />
        </div>
      )
    }
    default:
      return <p className="num text-[13px]">{id}</p>
  }
}

function Missing({ id }: { id: string }) {
  return <p className="text-[13px] text-muted-foreground">{id} isn&apos;t in this workspace.</p>
}
