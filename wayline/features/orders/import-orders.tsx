"use client"

import { useMemo, useState } from "react"
import { Check, FileSpreadsheet, TriangleAlert, Upload } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb } from "@/lib/data/store"
import { createOrder, now as apiNow } from "@/lib/api"
import { cn } from "@/lib/utils"
import { HOUR } from "@/lib/data/time"
import type { Order } from "@/lib/domain/types"

const FIELDS = [
  { key: "client", label: "Client ID", required: true },
  { key: "site", label: "Delivery site", required: true },
  { key: "sku", label: "SKU", required: true },
  { key: "qty", label: "Quantity", required: true },
  { key: "service", label: "Service level", required: false },
  { key: "reference", label: "Client reference", required: false },
] as const

type FieldKey = (typeof FIELDS)[number]["key"]

const SAMPLE = `customer,ship_to,item,units,speed,po_number
CLI-1001,A12,GRC-1001,12,next_day,HG-55120
CLI-1006,A88,HOM-1005,4,standard,PAL-8812
CLI-1011,A09,ELC-1008,24,next_day,CSE-2201
CLI-1002,A16,HLT-1005,30,same_day,BRX-7731
CLI-9999,A50,GRC-1003,10,next_day,UNKNOWN-1
CLI-1014,A97,TLS-1002,-3,standard,LIB-4410`

function parseCsv(text: string): string[][] {
  return text
    .trim()
    .split(/\r?\n/)
    .map((l) => l.split(",").map((c) => c.trim().replace(/^"|"$/g, "")))
}

/** CSV import: upload → map columns → validate with row errors → import into the mock DB. */
export function ImportOrders({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const db = useDb()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [table, setTable] = useState<string[][]>([])
  const [name, setName] = useState("")
  const [map, setMap] = useState<Partial<Record<FieldKey, number>>>({})
  const [busy, setBusy] = useState(false)
  const head = table[0] ?? []
  const body = table.slice(1)

  const load = (text: string, file: string) => {
    const t = parseCsv(text)
    setTable(t)
    setName(file)
    // Guess the mapping from header names.
    const guess: Partial<Record<FieldKey, number>> = {}
    const h = t[0]?.map((x) => x.toLowerCase()) ?? []
    const find = (...words: string[]) => h.findIndex((x) => words.some((w) => x.includes(w)))
    guess.client = find("customer", "client")
    guess.site = find("ship", "site", "address")
    guess.sku = find("sku", "item", "product")
    guess.qty = find("qty", "units", "quantity")
    guess.service = find("speed", "service")
    guess.reference = find("po", "ref")
    for (const k of Object.keys(guess) as FieldKey[]) if ((guess[k] ?? -1) < 0) delete guess[k]
    setMap(guess)
    setStep(2)
  }

  const validated = useMemo(() => {
    return body.map((r, i) => {
      const get = (k: FieldKey) => (map[k] !== undefined ? r[map[k]!] ?? "" : "")
      const errors: string[] = []
      const client = db.clients.find((c) => c.id === get("client"))
      if (!client) errors.push(`Unknown client “${get("client")}”`)
      else if (!client.sites.includes(get("site"))) errors.push(`Site ${get("site")} isn't one of ${client.name}'s addresses`)
      const product = db.products.find((p) => p.sku === get("sku"))
      if (!product) errors.push(`Unknown SKU “${get("sku")}”`)
      const qty = Number(get("qty"))
      if (!Number.isInteger(qty) || qty <= 0) errors.push("Quantity must be a whole number above 0")
      const service = (get("service") || "next_day") as Order["service"]
      if (!["same_day", "next_day", "standard", "scheduled"].includes(service)) errors.push(`Unknown service “${get("service")}”`)
      return { line: i + 2, errors, client, product, qty, service, reference: get("reference"), site: get("site") }
    })
  }, [body, map, db])
  const ok = validated.filter((v) => !v.errors.length)

  const run = async () => {
    setBusy(true)
    const t = apiNow()
    for (const v of ok) {
      const site = db.clients.find((c) => c.id === v.client!.id)!.sites.includes(v.site) ? v.site : v.client!.sites[0]
      await createOrder({
        client: v.client!.id,
        site,
        warehouse: (db.warehouses.find((w) => w.code === (siteWarehouse(site) ?? ""))?.code ?? "WH-NY-B") as Order["warehouse"],
        createdAt: t,
        windowFrom: t + 20 * HOUR,
        windowTo: t + 24 * HOUR,
        service: v.service,
        source: "csv",
        status: "pending_review",
        lines: [{ sku: v.product!.sku, qty: v.qty, price: v.product!.price }],
        packages: [{ kind: "carton", count: Math.max(1, Math.ceil((v.qty * v.product!.weightKg) / 18)), weightKg: Math.round(v.qty * v.product!.weightKg * 10) / 10 }],
        fee: 45,
        reference: v.reference,
        notes: `Imported from ${name}`,
        cancel: null,
        hold: null,
        createdBy: "USR-01",
        confirmedAt: null,
      })
    }
    setBusy(false)
    setStep(3)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setTimeout(() => (setStep(1), setTable([])), 200)
      }}
    >
      <DialogContent className="sm:max-w-[760px]">
        <DialogHeader>
          <DialogTitle>Import orders</DialogTitle>
          <DialogDescription>
            Step {step} of 3 · {step === 1 ? "Upload a CSV" : step === 2 ? "Map columns and check rows" : "Done"}
          </DialogDescription>
        </DialogHeader>
        {step === 1 && (
          <div className="space-y-3">
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-[var(--radius)] border-2 border-dashed bg-surface-sunken px-6 py-10 text-center hover:border-signal-ink">
              <Upload className="size-6 text-muted-foreground" />
              <span className="font-medium">Drop a CSV here or click to choose</span>
              <span className="text-[12.5px] text-muted-foreground">One row per order line. Headers in the first row.</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (file) load(await file.text(), file.name)
                }}
              />
            </label>
            <Button variant="outline" className="w-full" onClick={() => load(SAMPLE, "sample-orders.csv")}>
              <FileSpreadsheet /> Use the sample file (6 rows, 2 with errors)
            </Button>
          </div>
        )}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {FIELDS.map((fd) => (
                <label key={fd.key} className="space-y-1 text-[12.5px]">
                  <span className="font-medium">
                    {fd.label}
                    {fd.required && <span className="text-critical-fg"> (required)</span>}
                  </span>
                  <Select value={map[fd.key] !== undefined ? String(map[fd.key]) : "none"} onValueChange={(v) => setMap((m) => ({ ...m, [fd.key]: v === "none" ? undefined : Number(v) }))}>
                    <SelectTrigger className="h-9 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">— Not mapped —</SelectItem>
                      {head.map((h, i) => (
                        <SelectItem key={i} value={String(i)}>
                          {h}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
              ))}
            </div>
            <div className="max-h-64 overflow-auto rounded-[12px] border">
              <table className="w-full text-[12.5px]">
                <thead className="sticky top-0 bg-surface-sunken text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">Line</th>
                    <th className="px-3 py-2 text-start font-medium">Client</th>
                    <th className="px-3 py-2 text-start font-medium">SKU</th>
                    <th className="px-3 py-2 text-end font-medium">Qty</th>
                    <th className="px-3 py-2 text-start font-medium">Check</th>
                  </tr>
                </thead>
                <tbody>
                  {validated.map((v) => (
                    <tr key={v.line} className={cn("border-t", v.errors.length && "bg-critical-bg")}>
                      <td className="num px-3 py-2">{v.line}</td>
                      <td className="px-3 py-2">{v.client?.name ?? "—"}</td>
                      <td className="num px-3 py-2">{v.product?.sku ?? "—"}</td>
                      <td className="num px-3 py-2 text-end">{v.qty}</td>
                      <td className="px-3 py-2">
                        {v.errors.length ? (
                          <span className="flex items-start gap-1.5 text-critical-fg">
                            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {v.errors.join(" · ")}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-success-fg">
                            <Check className="size-3.5" /> Ready
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-success-bg text-success-fg">
              <Check className="size-6" />
            </span>
            <p className="font-semibold">
              {ok.length} order{ok.length === 1 ? "" : "s"} imported
            </p>
            <p className="text-[13px] text-muted-foreground">They&apos;re in the Needs review view. {validated.length - ok.length} rows were skipped.</p>
          </div>
        )}
        <DialogFooter>
          {step === 2 && (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button disabled={!ok.length || busy} onClick={run}>
                Import {ok.length} of {validated.length}
              </Button>
            </>
          )}
          {step === 3 && <Button onClick={() => onOpenChange(false)}>Done</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

import { SITE_BY_ID } from "@/lib/data/network"
function siteWarehouse(site: string) {
  return SITE_BY_ID.get(site)?.wh
}
