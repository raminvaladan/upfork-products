"use client"

import { useState } from "react"
import { useData } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { poProgress } from "@/lib/data/selectors/inventory"
import { canonical } from "@/lib/domain/ids"
import { PO_STATUS } from "@/lib/domain/status"
import { COMPANY, USERS } from "@/lib/data/seed/catalog"
import { LogoMark } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

type Paper = "a4" | "letter"

/** Print-optimised purchase order: company header, supplier, ship-to, lines, totals and signatures. */
export function PoPrint({ id }: { id: string }) {
  const db = useData((s) => s.db)
  const f = useFormat()
  const company = useSettings((s) => s.companyName)
  const legal = useSettings((s) => s.legalName)
  const [paper, setPaper] = useState<Paper>(() => (useSettings.getState().locale === "en-US" ? "letter" : "a4"))
  const width = paper === "a4" ? "w-[210mm]" : "w-[8.5in]"
  if (!db) return <div className={cn("h-[11in] animate-pulse bg-white", width)} aria-busy="true" aria-label="Loading purchase order" />
  const ix = ix_(db, db.anchor)
  const po = ix.po.get(canonical(id))
  if (!po)
    return (
      <div className="max-w-md rounded-[var(--radius)] border bg-surface p-6 text-center">
        <p className="font-semibold">Purchase order {canonical(id)} doesn&apos;t exist</p>
        <p className="mt-1 text-[13px] text-muted-foreground">Check the PO number, or open it from the purchase order list.</p>
      </div>
    )
  const sup = ix.supplier.get(po.supplier)
  const wh = ix.warehouse.get(po.warehouse)!
  const pr = poProgress(po)
  const buyer = USERS.find((u) => u[0] === po.createdBy)
  return (
    <div className="flex flex-col items-center gap-3">
      <style>{`@page { size: ${paper === "a4" ? "A4" : "letter"}; margin: ${paper === "a4" ? "14mm" : "0.5in"} } @media print { html, body { background: white } }`}</style>
      <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground print:hidden" role="radiogroup" aria-label="Paper size">
        Paper
        {(["letter", "a4"] as const).map((p) => (
          <button key={p} type="button" role="radio" aria-checked={paper === p} onClick={() => setPaper(p)} className={cn("h-7 rounded-full border px-3 font-medium", paper === p ? "border-signal-ink bg-signal text-on-signal" : "bg-surface hover:text-foreground")}>
            {p === "a4" ? "A4" : "US Letter"}
          </button>
        ))}
      </div>
      <article className={cn("bg-white p-[0.55in] text-[11px] leading-snug text-black shadow-float print:w-auto print:p-0 print:shadow-none", width)} style={{ colorScheme: "light" }}>
        <header className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
          <div className="flex items-start gap-2.5">
            <LogoMark size={34} />
            <div>
              <p className="text-[16px] font-bold">{company}</p>
              <p className="text-neutral-600">{legal}</p>
              <p className="text-neutral-600">{COMPANY.address}</p>
              <p className="text-neutral-600">
                {COMPANY.phone} · {COMPANY.email}
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-[9px] font-bold tracking-[0.14em] text-neutral-500 uppercase">Purchase order</p>
            <p className="font-mono text-[18px] font-bold">{po.id}</p>
            <p className="mt-1 font-mono">Issued {f.date(po.createdAt)}</p>
            <p className="font-mono">Deliver by {f.date(po.expectedAt)}</p>
            {po.status === "draft" || po.status === "cancelled" ? <p className="mt-1 inline-block border border-black px-1.5 py-0.5 text-[9px] font-bold tracking-widest uppercase">{PO_STATUS[po.status].label}</p> : null}
          </div>
        </header>

        <section className="grid grid-cols-2 gap-6 border-b py-4">
          <div>
            <p className="text-[8.5px] font-bold tracking-widest text-neutral-500 uppercase">Supplier</p>
            <p className="mt-1 text-[12.5px] font-semibold">{sup?.name ?? po.supplier}</p>
            {sup && (
              <>
                <p>
                  {sup.city}, {sup.state}
                </p>
                <p>Attn. {sup.contact.name}</p>
                <p className="font-mono">{sup.contact.email}</p>
                <p className="font-mono">{sup.contact.phone}</p>
                <p className="font-mono text-neutral-600">Supplier no. {sup.id}</p>
              </>
            )}
          </div>
          <div>
            <p className="text-[8.5px] font-bold tracking-widest text-neutral-500 uppercase">Ship to</p>
            <p className="mt-1 text-[12.5px] font-semibold">
              {company} — {wh.name}
            </p>
            <p>{wh.street}</p>
            <p>
              {wh.city}, {wh.state} {wh.zip}
            </p>
            <p>Receiving hours: {wh.hours}</p>
            <p className="font-mono">{wh.phone}</p>
          </div>
        </section>

        <section className="grid grid-cols-4 gap-4 border-b py-3">
          {[
            ["Buyer", buyer?.[1] ?? po.createdBy],
            ["Payment terms", sup?.terms ?? "—"],
            ["Carrier", po.carrier],
            ["Currency", f.settings.currency],
          ].map(([k, v]) => (
            <div key={k}>
              <p className="text-[8.5px] font-bold tracking-widest text-neutral-500 uppercase">{k}</p>
              <p className="font-semibold">{v}</p>
            </div>
          ))}
        </section>

        <table className="mt-4 w-full border-collapse">
          <thead>
            <tr className="border-b-2 border-black text-[9px] tracking-wider uppercase">
              <th className="py-1.5 pe-2 text-start">#</th>
              <th className="py-1.5 pe-2 text-start">SKU</th>
              <th className="py-1.5 pe-2 text-start">Description</th>
              <th className="py-1.5 pe-2 text-start">Barcode</th>
              <th className="py-1.5 pe-2 text-end">Qty</th>
              <th className="py-1.5 pe-2 text-end">Unit cost</th>
              <th className="py-1.5 text-end">Amount</th>
            </tr>
          </thead>
          <tbody>
            {po.lines.map((l, i) => {
              const p = ix.product.get(l.sku)
              return (
                <tr key={l.sku} className="border-b border-neutral-300 align-top" style={{ breakInside: "avoid" }}>
                  <td className="py-2 pe-2 font-mono">{i + 1}</td>
                  <td className="py-2 pe-2 font-mono font-semibold">{l.sku}</td>
                  <td className="py-2 pe-2">{p?.name ?? l.sku}</td>
                  <td className="py-2 pe-2 font-mono">{p?.barcode}</td>
                  <td className="py-2 pe-2 text-end font-mono">
                    {f.number(l.qty)} {p?.unit}
                  </td>
                  <td className="py-2 pe-2 text-end font-mono">{f.money(l.unitCost)}</td>
                  <td className="py-2 text-end font-mono font-semibold">{f.money(l.qty * l.unitCost)}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} />
              <td colSpan={2} className="pt-3 pe-2 text-end">
                Units
              </td>
              <td className="pt-3 text-end font-mono">{f.number(pr.ordered)}</td>
            </tr>
            <tr>
              <td colSpan={4} />
              <td colSpan={2} className="pt-1 pe-2 text-end">
                Subtotal
              </td>
              <td className="pt-1 text-end font-mono">{f.money(pr.value)}</td>
            </tr>
            <tr>
              <td colSpan={4} />
              <td colSpan={2} className="pt-1 pe-2 text-end">
                Freight
              </td>
              <td className="pt-1 text-end font-mono">Included</td>
            </tr>
            <tr>
              <td colSpan={4} />
              <td colSpan={2} className="border-t-2 border-black pt-2 pe-2 text-end text-[12.5px] font-bold">
                Total
              </td>
              <td className="border-t-2 border-black pt-2 text-end font-mono text-[12.5px] font-bold">{f.money(pr.value)}</td>
            </tr>
          </tfoot>
        </table>

        {po.notes && (
          <section className="mt-5 rounded border border-neutral-300 p-3">
            <p className="text-[8.5px] font-bold tracking-widest text-neutral-500 uppercase">Notes</p>
            <p className="mt-1">{po.notes}</p>
          </section>
        )}

        <section className="mt-5 text-[9.5px] text-neutral-600">
          <p>Quote {po.id} on the delivery note, every carton label and the invoice. Deliveries without the PO number may be refused at the dock. Short or substituted lines must be agreed with the buyer before shipping.</p>
        </section>

        <section className="mt-10 grid grid-cols-2 gap-10" style={{ breakInside: "avoid" }}>
          {["Authorised for " + company, "Accepted by " + (sup?.name ?? "supplier")].map((label) => (
            <div key={label}>
              <div className="h-12 border-b border-black" />
              <p className="mt-1 text-[9.5px]">{label}</p>
              <p className="text-[9.5px] text-neutral-500">Name, signature and date</p>
            </div>
          ))}
        </section>
      </article>
    </div>
  )
}
