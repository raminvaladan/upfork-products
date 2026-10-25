"use client"

import { useEffect, useRef, useState } from "react"
import JsBarcode from "jsbarcode"
import QRCode from "qrcode"
import { useData } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_ } from "@/lib/data/selectors/ops"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { canonical } from "@/lib/domain/ids"
import { LogoMark } from "@/components/brand/logo"
import { useSettings } from "@/lib/settings"
import { SERVICE_LABEL } from "@/features/orders/orders-view"

/** 4×6 in shipping label: Code 128 tracking barcode, QR to the tracking page, from/to, service, route and stop. */
export function ShippingLabel({ id }: { id: string }) {
  const db = useData((s) => s.db)
  const f = useFormat()
  const company = useSettings((s) => s.companyName)
  const bar = useRef<SVGSVGElement>(null)
  const [qr, setQr] = useState<string>("")
  const sid = canonical(id)
  const ix = db ? ix_(db, db.anchor) : null
  const s = ix?.shipment.get(sid)
  useEffect(() => {
    if (!s || !bar.current) return
    JsBarcode(bar.current, s.tracking.replace(/-/g, ""), { format: "CODE128", displayValue: false, margin: 0, height: 70, width: 2.1, background: "transparent", lineColor: "#000" })
    QRCode.toDataURL(`${location.origin}/track/${s.tracking}`, { margin: 0, width: 220, color: { dark: "#000000", light: "#ffffff" } }).then(setQr)
  }, [s])
  if (!db || !ix) return <div className="h-[6in] w-[4in] animate-pulse rounded bg-white" />
  if (!s) return <p className="text-muted-foreground">Shipment {sid} doesn&apos;t exist.</p>
  const o = ix.order.get(s.order)!
  const client = ix.client.get(o.client)!
  const site = SITE_BY_ID.get(o.site)!
  const wh = WAREHOUSE_BY_CODE.get(o.warehouse)!
  const loc = ix.stopOf.get(s.id)
  const pkgs = s.packages.reduce((a, p) => a + p.count, 0)
  return (
    <>
      <style>{`@page { size: 4in 6in; margin: 0 } @media print { html, body { background: white } }`}</style>
      <article className="flex h-[6in] w-[4in] flex-col overflow-hidden bg-white p-[0.18in] font-sans text-[10.5px] leading-tight text-black shadow-float print:shadow-none" style={{ colorScheme: "light" }}>
        <header className="flex items-center justify-between border-b-2 border-black pb-1.5">
          <span className="flex items-center gap-1.5 text-[13px] font-bold">
            <LogoMark size={20} /> {company}
          </span>
          <span className="rounded bg-black px-1.5 py-0.5 text-[11px] font-bold text-white uppercase">{SERVICE_LABEL[o.service]}</span>
        </header>
        <section className="grid grid-cols-2 gap-2 border-b border-black py-2">
          <div>
            <p className="text-[8px] font-bold tracking-widest uppercase">From</p>
            <p className="font-semibold">{wh.name}</p>
            <p>{wh.street}</p>
            <p>
              {wh.city}, {wh.state} {wh.zip}
            </p>
          </div>
          <div className="text-end">
            <p className="text-[8px] font-bold tracking-widest uppercase">Packages</p>
            <p className="text-[18px] font-bold">1 of {pkgs}</p>
            <p>{f.weight(s.weightKg)}</p>
          </div>
        </section>
        <section className="border-b-2 border-black py-2.5">
          <p className="text-[8px] font-bold tracking-widest uppercase">Ship to</p>
          <p className="mt-0.5 text-[15px] font-bold">{client.name}</p>
          <p className="text-[13px]">{site.street}</p>
          <p className="text-[13px] font-semibold">
            {site.city}, {site.state} {site.zip}
          </p>
          <p className="mt-1">Attn: {client.contacts[1]?.name ?? client.contacts[0].name} · {client.contacts[0].phone}</p>
        </section>
        <section className="flex items-stretch gap-2 border-b border-black py-2">
          <div className="flex flex-1 flex-col justify-between">
            <div>
              <p className="text-[8px] font-bold tracking-widest uppercase">Deliver</p>
              <p className="font-mono text-[12px] font-bold">{f.date(o.windowFrom)}</p>
              <p className="font-mono text-[12px]">{f.window(o.windowFrom, o.windowTo)}</p>
            </div>
            <div>
              <p className="text-[8px] font-bold tracking-widest uppercase">Route · stop</p>
              <p className="font-mono text-[12px] font-bold">{loc ? `${loc.route.id} · ${loc.index + 1}` : "Unassigned"}</p>
              <p className="font-mono">{loc ? loc.route.vehicle : ""}</p>
            </div>
          </div>
          {/* A generated data: URL — next/image has nothing to optimise. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr && <img src={qr} alt={`QR code for tracking ${s.tracking}`} className="size-[1.25in]" />}
        </section>
        <section className="flex flex-1 flex-col items-center justify-center pt-2">
          <svg ref={bar} className="h-[0.8in] w-full" aria-label={`Barcode ${s.tracking}`} />
          <p className="mt-1 font-mono text-[14px] font-bold tracking-[0.12em]">{s.tracking}</p>
          <p className="font-mono text-[9px]">
            {s.id} · {o.id} {o.reference ? `· ref ${o.reference}` : ""}
          </p>
        </section>
      </article>
    </>
  )
}
