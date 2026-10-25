"use client"

import { useData } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, orderPackages, orderWeight, routeLive } from "@/lib/data/selectors/ops"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { canonical } from "@/lib/domain/ids"
import { LogoMark } from "@/components/brand/logo"
import { useSettings } from "@/lib/settings"
import { MINUTE } from "@/lib/data/time"

/** Driver manifest: stops in order with windows, planned times, packages and a signature column. */
export function Manifest({ id }: { id: string }) {
  const db = useData((s) => s.db)
  const f = useFormat()
  const company = useSettings((s) => s.companyName)
  if (!db) return <div className="h-[11in] w-[8.5in] animate-pulse bg-white" />
  const ix = ix_(db, db.anchor)
  const r = ix.route.get(canonical(id))
  if (!r) return <p className="text-muted-foreground">Route {canonical(id)} doesn&apos;t exist.</p>
  const rl = routeLive(db, r, db.anchor)
  const v = ix.vehicle.get(r.vehicle)!
  const d = ix.driver.get(r.driver)!
  const wh = WAREHOUSE_BY_CODE.get(r.warehouse)!
  const kg = r.stops.reduce((a, s) => a + orderWeight(ix.order.get(s.order)!), 0)
  const pkgs = r.stops.reduce((a, s) => a + orderPackages(ix.order.get(s.order)!), 0)
  return (
    <>
      <style>{`@page { size: letter; margin: 0.5in } @media print { html, body { background: white } }`}</style>
      <article className="w-[8.5in] bg-white p-[0.5in] text-[11px] leading-snug text-black shadow-float print:w-auto print:p-0 print:shadow-none" style={{ colorScheme: "light" }}>
        <header className="flex items-start justify-between border-b-2 border-black pb-3">
          <div className="flex items-center gap-2">
            <LogoMark size={28} />
            <div>
              <p className="text-[15px] font-bold">{company}</p>
              <p>Driver manifest</p>
            </div>
          </div>
          <div className="text-end font-mono">
            <p className="text-[16px] font-bold">{r.id}</p>
            <p>{f.date(r.date)}</p>
          </div>
        </header>
        <section className="grid grid-cols-4 gap-3 border-b py-3">
          {[
            ["Vehicle", `${v.id} · ${v.plate}`],
            ["Driver", d.name],
            ["Departs", `${wh.name}, ${f.time(r.departAt)}`],
            ["Back by", f.time(r.endAt)],
            ["Stops", String(r.stops.length)],
            ["Packages", String(pkgs)],
            ["Load", `${f.weight(kg)} of ${f.weight(v.capacityKg)}`],
            ["Distance", f.distance(r.distanceM)],
          ].map(([k, val]) => (
            <div key={k}>
              <p className="text-[8.5px] font-bold tracking-widest text-neutral-500 uppercase">{k}</p>
              <p className="font-mono font-semibold">{val}</p>
            </div>
          ))}
        </section>
        <table className="mt-3 w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-black text-start text-[9px] tracking-wider uppercase">
              <th className="py-1.5 pe-2 text-start">#</th>
              <th className="py-1.5 pe-2 text-start">Client · address</th>
              <th className="py-1.5 pe-2 text-start">Window</th>
              <th className="py-1.5 pe-2 text-start">Planned</th>
              <th className="py-1.5 pe-2 text-start">Pkgs</th>
              <th className="py-1.5 pe-2 text-start">Shipment</th>
              <th className="w-[1.6in] py-1.5 text-start">Signature / time</th>
            </tr>
          </thead>
          <tbody>
            {rl.stops.map((s, i) => {
              const o = ix.order.get(s.order)!
              const site = SITE_BY_ID.get(s.site)!
              return (
                <tr key={i} className="border-b align-top" style={{ breakInside: "avoid" }}>
                  <td className="py-2 pe-2 font-mono font-bold">{i + 1}</td>
                  <td className="py-2 pe-2">
                    <p className="font-semibold">{ix.client.get(o.client)?.name}</p>
                    <p>
                      {site.street}, {site.city} {site.zip}
                    </p>
                    {o.notes && <p className="italic text-neutral-600">{o.notes}</p>}
                  </td>
                  <td className="py-2 pe-2 font-mono">{f.window(s.windowFrom, s.windowTo)}</td>
                  <td className="py-2 pe-2 font-mono">{f.time(s.plannedAt)}</td>
                  <td className="py-2 pe-2 font-mono">{orderPackages(o)}</td>
                  <td className="py-2 pe-2 font-mono">{s.shipment || "—"}</td>
                  <td className="py-2">
                    <div className="h-8 border-b border-dashed border-neutral-400" />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <footer className="mt-6 grid grid-cols-2 gap-8 text-[10px]">
          <div>
            <div className="h-10 border-b border-black" />
            <p className="mt-1">Driver signature at departure</p>
          </div>
          <div>
            <div className="h-10 border-b border-black" />
            <p className="mt-1">Dispatcher · checked {f.time(r.departAt - 15 * MINUTE)}</p>
          </div>
        </footer>
      </article>
    </>
  )
}
