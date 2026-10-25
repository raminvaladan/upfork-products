"use client"

import { useMemo } from "react"
import { Check, CircleCheck, CalendarClock, CreditCard, Download, Gauge, Receipt, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Card, Facts } from "@/components/system/page"
import { Meter } from "@/components/system/charts"
import { EntityLink } from "@/components/system/entity"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { zoned } from "@/lib/data/time"
import { isRevokedInvite } from "@/lib/api-network"
import { Chip, useSettingsCrumbs } from "./shared"

interface Plan {
  id: "starter" | "network" | "enterprise"
  name: string
  price: number | null
  blurb: string
  limits: { vehicles: number; users: number; warehouses: number; api: number }
  features: string[]
}

const PLANS: Plan[] = [
  { id: "starter", name: "Starter", price: 490, blurb: "One depot finding its feet.", limits: { vehicles: 15, users: 8, warehouses: 1, api: 50_000 }, features: ["Live map and dispatch", "Orders and shipments", "Email support"] },
  { id: "network", name: "Network", price: 1490, blurb: "A regional operation across several sites.", limits: { vehicles: 50, users: 25, warehouses: 6, api: 250_000 }, features: ["Everything in Starter", "Inventory, transfers and docks", "Reports and scheduled exports", "Roles and audit log"] },
  { id: "enterprise", name: "Enterprise", price: null, blurb: "Multiple networks, custom terms.", limits: { vehicles: 1000, users: 500, warehouses: 50, api: 5_000_000 }, features: ["Everything in Network", "Single sign-on and SCIM", "Dedicated success manager", "99.9% uptime commitment"] },
]
const CURRENT = PLANS[1]

export function BillingSettings() {
  useSettingsCrumbs("billing")
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const z = zoned(now, db.tz)
  const seats = db.users.filter((u) => !isRevokedInvite(u) && u.status !== "suspended").length
  const daysInMonth = new Date(Date.UTC(z.year, z.month, 0)).getUTCDate()
  // Mock API traffic: steady weekday volume from the portal and integrations, up to now this month.
  const apiCalls = Math.round((z.day - 1 + (z.hour + z.minute / 60) / 24) * 7_350)
  const apiForecast = Math.round(daysInMonth * 7_350)
  const renews = Date.UTC(z.month === 12 ? z.year + 1 : z.year, z.month === 12 ? 0 : z.month, 1, 14)
  const finance = db.users.find((u) => u.role === "finance" && u.status === "active")

  const invoices = useMemo(() => {
    return Array.from({ length: 6 }, (_, i) => {
      const m = z.month - 2 - i
      const year = z.year + Math.floor(m / 12)
      const month = ((m % 12) + 12) % 12
      const issued = Date.UTC(year, month, 1, 14)
      const sms = [36.4, 0, 52.1, 18.75, 0, 41.2][i]
      const amount = CURRENT.price! + sms
      const end = Date.UTC(year, month + 1, 0, 14)
      return { id: `INV-${year}-${String(month + 1).padStart(2, "0")}`, issued: Date.UTC(year, month + 1, 1, 14), start: issued, end, amount, sms }
    })
  }, [z.month, z.year])

  const usage = [
    { label: "Vehicles", used: db.vehicles.length, limit: CURRENT.limits.vehicles, note: "Every vehicle in the fleet, active or not." },
    { label: "Seats", used: seats, limit: CURRENT.limits.users, note: "Active and invited teammates." },
    { label: "Warehouses", used: db.warehouses.length, limit: CURRENT.limits.warehouses, note: "Sites with docks and stock." },
    { label: "API calls this month", used: apiCalls, limit: CURRENT.limits.api, note: `On pace for ${f.compact(apiForecast)} by month end.` },
  ]

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card title="Current plan" description="Billed monthly. Prices exclude tax." actions={<Chip family="success" icon={CircleCheck} label="Active" />}>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-[22px] font-semibold tracking-[-0.02em]">
                <Sparkles className="size-5 text-signal-ink" /> {CURRENT.name}
              </p>
              <p className="text-[13px] text-muted-foreground">{CURRENT.blurb}</p>
            </div>
            <p className="num text-[28px] leading-none font-semibold">
              {f.money0(CURRENT.price!)}
              <span className="text-[14px] font-normal text-muted-foreground"> / month</span>
            </p>
          </div>
          <Facts
            className="mt-4"
            rows={[
              ["Renews", <span key="r" className="num">{f.date(renews)}</span>],
              ["Next invoice", <span key="n" className="num">{f.money(CURRENT.price!)} + usage</span>],
              ["Billing contact", finance ? <EntityLink key="b" type="user" id={finance.id} preview={false}>{finance.name}</EntityLink> : "—"],
            ]}
          />
        </Card>
        <Card title="Usage" description="Against your plan's limits. Going over doesn't stop anything; we'll suggest a plan." actions={<Gauge className="size-4 text-faint-foreground" />}>
          <ul className="space-y-4">
            {usage.map((u) => {
              const r = u.used / u.limit
              return (
                <li key={u.label}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
                    <span className="font-medium">{u.label}</span>
                    <span className="num">
                      <span className={cn("font-semibold", r >= 0.9 ? "text-critical-fg" : r >= 0.8 ? "text-warning-fg" : "")}>{u.used >= 10_000 ? f.compact(u.used) : f.number(u.used)}</span>
                      <span className="text-faint-foreground"> / {u.limit >= 10_000 ? f.compact(u.limit) : f.number(u.limit)}</span>
                    </span>
                  </div>
                  <Meter value={r} label={`${u.label}: ${f.percent0(r)} of the plan limit`} />
                  <p className="mt-1 text-[12px] text-muted-foreground">{u.note}</p>
                </li>
              )
            })}
          </ul>
        </Card>
      </div>

      <Card title="Plans" description="Plan changes take effect on the next invoice. Switching is turned off in the demo.">
        <div className="grid gap-3 md:grid-cols-3">
          {PLANS.map((p) => {
            const current = p.id === CURRENT.id
            return (
              <div key={p.id} className={cn("flex flex-col gap-3 rounded-[12px] border p-4", current && "border-signal-ink ring-1 ring-signal-ink")}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[15px] font-semibold">{p.name}</p>
                  {current && <span className="micro rounded-full bg-signal px-2 py-0.5 text-on-signal">Current</span>}
                </div>
                <p className="num text-[20px] font-semibold">{p.price ? <>{f.money0(p.price)}<span className="text-[13px] font-normal text-muted-foreground"> / month</span></> : <span className="text-[16px]">Custom pricing</span>}</p>
                <p className="text-[12.5px] text-muted-foreground">{p.blurb}</p>
                <ul className="space-y-1 text-[12.5px]">
                  <li className="num text-muted-foreground">
                    {f.number(p.limits.vehicles)} vehicles · {f.number(p.limits.users)} seats · {f.compact(p.limits.api)} API calls
                  </li>
                  {p.features.map((x) => (
                    <li key={x} className="flex gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-signal-ink" /> {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-1">
                  {current ? (
                    <Button variant="outline" size="sm" className="w-full max-sm:h-10" disabled>
                      Your plan
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" className="w-full max-sm:h-10" onClick={() => toast.info(p.price ? `Switching to ${p.name} is off in the demo` : "Enterprise is arranged with sales", { description: "Template buyers connect their own billing provider to enable plan changes." })}>
                      {p.price ? (p.price > CURRENT.price! ? "Upgrade" : "Downgrade") : "Talk to sales"}
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card title="Invoices" description="The last six months." flush actions={<Receipt className="size-4 text-faint-foreground" />}>
          <div className="relative overflow-x-auto border-t">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead>
                <tr className="bg-surface-sunken text-[12px] text-muted-foreground">
                  <th scope="col" className="px-[var(--card-p)] py-2 text-start font-medium">Invoice</th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">Period</th>
                  <th scope="col" className="px-3 py-2 text-end font-medium">Amount</th>
                  <th scope="col" className="px-3 py-2 text-start font-medium">Status</th>
                  <th scope="col" className="px-[var(--card-p)] py-2 text-end font-medium">
                    <span className="sr-only">Download</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t">
                    <td className="num px-[var(--card-p)] py-2.5 font-medium">{inv.id}</td>
                    <td className="px-3 py-2.5">
                      <span className="num">
                        {f.date(inv.start, false)} – {f.date(inv.end)}
                      </span>
                      {inv.sms > 0 && <span className="block text-[12px] text-muted-foreground">Includes {f.money(inv.sms)} SMS usage</span>}
                    </td>
                    <td className="num px-3 py-2.5 text-end font-medium">{f.money(inv.amount)}</td>
                    <td className="px-3 py-2.5">
                      <Chip family="success" icon={CircleCheck} label="Paid" hint={`Paid ${f.date(inv.issued + 86_400_000)}`} />
                    </td>
                    <td className="px-[var(--card-p)] py-2.5 text-end">
                      <Button variant="ghost" size="icon-sm" aria-label={`Download ${inv.id}`} className="max-sm:size-10" onClick={() => toast.success(`${inv.id}.pdf downloaded`, { description: "Demo invoice — generated in this browser." })}>
                        <Download />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Payment method" actions={<CreditCard className="size-4 text-faint-foreground" />}>
          <div className="flex flex-col items-center gap-3 rounded-[12px] border border-dashed px-4 py-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-[12px] border bg-surface-sunken text-muted-foreground">
              <CreditCard className="size-5" />
            </span>
            <div>
              <p className="text-[14px] font-semibold">No card on file in the demo</p>
              <p className="mx-auto mt-1 max-w-[36ch] text-[12.5px] text-muted-foreground">Payments are switched off in this template. Connect your billing provider to collect card or bank details on its own secure page.</p>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0}>
                  <Button variant="outline" disabled>
                    <CreditCard /> Add payment method
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>Billing is disabled in the demo</TooltipContent>
            </Tooltip>
          </div>
          <p className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <CalendarClock className="size-4" /> Invoices are emailed to the billing contact on the 1st of each month.
          </p>
        </Card>
      </div>
    </div>
  )
}
