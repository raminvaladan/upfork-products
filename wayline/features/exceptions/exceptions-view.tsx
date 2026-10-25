"use client"

import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { useQueryState } from "nuqs"
import { ArrowLeft, BellOff, Check, CheckCheck, ChevronDown, CircleCheck, Lightbulb, Moon, Search, Siren, UserPlus } from "lucide-react"
import { Page, PageHeader, useCrumbs, Facts } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { FAMILY_CLASS, StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Linkify } from "@/components/system/detail"
import { EmptyState } from "@/components/system/states"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { UserAvatar } from "@/components/shell/user-menu"
import { useExceptions } from "@/lib/data/hooks"
import type { LiveException } from "@/lib/data/selectors/exceptions"
import { EXCEPTION_TYPE_LABEL } from "@/lib/data/selectors/exceptions"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { SEVERITY } from "@/lib/domain/status"
import { entityHref } from "@/lib/domain/ids"
import { USERS } from "@/lib/data/seed/catalog"
import { acknowledgeException, assignException, notifyCustomers, reassignStop, resolveException, shipmentNote, snoozeException } from "@/lib/api"
import { useSettings } from "@/lib/settings"
import { ix_, routeLive } from "@/lib/data/selectors/ops"
import { routeLegs, splitRoute } from "@/lib/map/paths"
import { useGeometry } from "@/lib/map/use-geometry"
import { vehiclePositions } from "@/lib/map/position"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/lib/use-media"
import { toast } from "sonner"
import { HOUR } from "@/lib/data/time"

type View = "open" | "critical" | "mine" | "fleet" | "orders" | "inventory" | "snoozed" | "resolved"

const VIEWS: Array<{ id: View; label: string; test: (x: LiveException, me: string) => boolean }> = [
  { id: "open", label: "All open", test: (x) => x.state === "open" || x.state === "acknowledged" },
  { id: "critical", label: "Critical", test: (x) => x.severity === "critical" && (x.state === "open" || x.state === "acknowledged") },
  { id: "mine", label: "Assigned to me", test: (x, me) => x.owner === me && x.state !== "resolved" },
  { id: "fleet", label: "Fleet", test: (x) => x.module === "fleet" && x.state !== "resolved" && x.state !== "snoozed" },
  { id: "orders", label: "Orders", test: (x) => x.module === "orders" && x.state !== "resolved" && x.state !== "snoozed" },
  { id: "inventory", label: "Inventory & docks", test: (x) => (x.module === "inventory" || x.module === "warehouses") && x.state !== "resolved" && x.state !== "snoozed" },
  { id: "snoozed", label: "Snoozed", test: (x) => x.state === "snoozed" },
  { id: "resolved", label: "Resolved", test: (x) => x.state === "resolved" },
]

const userName = (id: string) => USERS.find((u) => u[0] === id)?.[1] ?? id
const userHue = (id: string) => [...userName(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360

export function ExceptionsView() {
  useCrumbs([{ label: "Command" }, { label: "Exceptions" }])
  const all = useExceptions()
  const now = useNow(15_000)
  const f = useFormat()
  const me = useSettings((s) => s.userId)
  const [view, setView] = useQueryState("view", { defaultValue: "open", history: "replace" })
  const [selected, setSelected] = useQueryState("x", { history: "replace" })
  const [q, setQ] = useState("")
  const isMobile = useMediaQuery("(max-width: 1023px)")
  const viewDef = VIEWS.find((v) => v.id === view) ?? VIEWS[0]
  const list = useMemo(() => all.filter((x) => viewDef.test(x, me) && (!q || `${x.title} ${x.detail} ${x.entity.id}`.toLowerCase().includes(q.toLowerCase()))), [all, viewDef, me, q])
  const current = all.find((x) => x.id === selected) ?? (isMobile ? null : list[0] ?? null)
  const open = all.filter((x) => x.state === "open" || x.state === "acknowledged")
  const critical = open.filter((x) => x.severity === "critical")
  const unowned = open.filter((x) => x.state === "open")
  const dueSoon = open.filter((x) => x.dueAt && x.dueAt - now < HOUR)

  const listPane = (
    <div className="flex min-h-0 flex-col rounded-[var(--radius)] border bg-surface shadow-card">
      <div className="flex items-center gap-2 border-b p-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exceptions" className="h-9 ps-8" aria-label="Search exceptions" />
        </div>
      </div>
      <ul className="min-h-0 flex-1 divide-y overflow-y-auto" role="listbox" aria-label="Exceptions">
        {list.length === 0 && (
          <li>
            <EmptyState icon={CircleCheck} title="Nothing in this view" description="When the rules engine spots something that needs a person, it lands here with a suggested fix." />
          </li>
        )}
        {list.map((x) => {
          const fam = SEVERITY[x.severity].family
          const isSel = current?.id === x.id
          const due = x.dueAt ? Math.round((x.dueAt - now) / 60000) : null
          return (
            <li key={x.id} role="option" aria-selected={isSel}>
              <button type="button" onClick={() => setSelected(x.id)} className={cn("relative flex w-full gap-3 px-4 py-3 text-start transition-colors hover:bg-accent", isSel && "bg-accent")}>
                {isSel && <span aria-hidden className="absolute inset-y-2 start-0 w-[3px] rounded-e-full bg-signal" />}
                <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", FAMILY_CLASS[fam].dot, x.state === "open" && x.severity === "critical" && "motion-safe:animate-pulse")} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cn("micro", FAMILY_CLASS[fam].text)}>{EXCEPTION_TYPE_LABEL[x.type]}</span>
                    <span className="num ms-auto shrink-0 text-[11.5px] text-faint-foreground">{f.relative(x.at, now)}</span>
                  </span>
                  <span className={cn("mt-0.5 block text-[13.5px] leading-snug", x.state === "open" ? "font-semibold" : "font-medium text-muted-foreground")}>{x.title}</span>
                  <span className="mt-1.5 flex items-center gap-2 text-[12px] text-muted-foreground">
                    <UserAvatar name={userName(x.owner)} hue={userHue(x.owner)} size={18} />
                    <span className="truncate">{userName(x.owner)}</span>
                    {x.state !== "open" && <StatusBadge vocab="exception" status={x.state} className="h-5 text-[11px]" />}
                    {due !== null && x.state !== "resolved" && (
                      <span className={cn("num ms-auto shrink-0 rounded-full px-1.5 text-[11px] font-medium", due < 0 ? "bg-critical-bg text-critical-fg" : due < 60 ? "bg-warning-bg text-warning-fg" : "bg-neutral-bg text-neutral-fg")}>
                        {due < 0 ? `${f.duration(-due)} over` : `${f.duration(due)} left`}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )

  return (
    <Page className="lg:h-full">
      <PageHeader title="Exceptions" description="Everything that needs a person, ranked by severity, with a suggested fix." />
      <KpiRow>
        <KpiTile label="Open" value={open.length} format={(v) => f.number(Math.round(v))} definition="Exceptions open or acknowledged. Info-level items included." onClick={() => setView("open")} active={view === "open"} />
        <KpiTile label="Critical" value={critical.length} format={(v) => f.number(Math.round(v))} tone={critical.length ? "critical" : "default"} definition="Blocking work or breaking a promise right now." onClick={() => setView("critical")} active={view === "critical"} />
        <KpiTile label="Nobody on it" value={unowned.length} format={(v) => f.number(Math.round(v))} tone={unowned.length ? "warning" : "default"} definition="Open exceptions nobody has acknowledged yet." />
        <KpiTile label="Due within the hour" value={dueSoon.length} format={(v) => f.number(Math.round(v))} definition="Exceptions whose resolve-by time (a promised window or a dock slot) is less than an hour away." />
      </KpiRow>
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1" role="tablist" aria-label="Views">
        {VIEWS.map((v) => (
          <button key={v.id} role="tab" type="button" aria-selected={view === v.id} onClick={() => setView(v.id)} className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground hover:text-foreground", view === v.id && "bg-surface text-foreground shadow-card hairline")}>
            {v.label}
            <span className="num text-[11.5px] text-faint-foreground">{all.filter((x) => v.test(x, me)).length}</span>
          </button>
        ))}
      </div>
      {isMobile ? (
        current ? (
          <div>
            <Button variant="ghost" size="sm" className="mb-2" onClick={() => setSelected(null)}>
              <ArrowLeft className="rtl:-scale-x-100" /> All exceptions
            </Button>
            <Detail x={current} />
          </div>
        ) : (
          listPane
        )
      ) : (
        <div className="grid min-h-[560px] gap-4 lg:h-[calc(100dvh-390px)] lg:grid-cols-[minmax(320px,400px)_minmax(0,1fr)]">
          {listPane}
          <div className="min-h-0 overflow-y-auto rounded-[var(--radius)] border bg-surface shadow-card">{current ? <Detail x={current} /> : <EmptyState icon={Siren} title="Pick an exception" description="Its context, the records involved and a suggested resolution appear here." />}</div>
        </div>
      )}
    </Page>
  )
}

function Detail({ x }: { x: LiveException }) {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const router = useRouter()
  const geo = useGeometry()
  const [resolveOpen, setResolveOpen] = useState(false)
  const [note, setNote] = useState("")
  const fam = SEVERITY[x.severity].family
  const ix = ix_(db, now)

  // Context map: the route or the location involved.
  const map = useMemo(() => {
    const routeId = x.entity.type === "route" ? x.entity.id : x.related.find((r) => r.type === "route")?.id
    const r = routeId ? ix.route.get(routeId) : x.entity.type === "vehicle" ? ix.todayRouteByVehicle.get(x.entity.id) : undefined
    if (r && geo) {
      const legs = routeLegs(db, r)
      const pos = vehiclePositions(db, now).get(r.vehicle)
      const split = splitRoute(legs, pos?.leg ?? 0, pos?.at ?? null)
      const rl = routeLive(db, r, now)
      const v = ix.vehicle.get(r.vehicle)!
      return {
        lines: [
          { id: "done", coords: split.done, color: "#86909b" },
          { id: "ahead", coords: split.ahead, color: x.severity === "critical" ? "#ea3d38" : "#f09c17", dashed: true },
        ],
        points: [
          { id: "wh", lngLat: WAREHOUSE_BY_CODE.get(r.warehouse)!.lngLat, kind: "warehouse" as const, label: WAREHOUSE_BY_CODE.get(r.warehouse)!.short },
          ...rl.stops.map((s, i) => ({ id: `s${i}`, lngLat: legs[i]?.pts.at(-1) ?? SITE_BY_ID.get(s.site)!.lngLat, kind: (s.state === "done" ? "done" : s.state === "failed" ? "failed" : s.atRisk ? "pin" : s.state === "next" ? "next" : "stop") as "done" | "failed" | "pin" | "next" | "stop", label: String(i + 1) })),
        ],
        vehicle: pos ? { id: v.id, type: v.type, lngLat: pos.lngLat, heading: pos.heading, color: x.severity === "critical" ? "var(--critical-line)" : "var(--warning-line)" } : null,
      }
    }
    if (x.lngLat) return { lines: [], points: [{ id: "p", lngLat: x.lngLat, kind: "pin" as const, label: "!" }], vehicle: null }
    return null
  }, [x, db, now, geo, ix])

  const runSuggestion = async () => {
    const s = x.suggestion
    if (!s) return
    switch (s.action) {
      case "reassign": {
        const r = ix.route.get(x.entity.id)
        const target = s.label.match(/(TRK|VAN|RFR|BIKE)-\d+/)?.[0]
        const to = target ? ix.todayRouteByVehicle.get(target) : undefined
        if (r && to) {
          const rl = routeLive(db, r, now)
          const idx = rl.stops.findIndex((st) => st.atRisk)
          if (idx >= 0) {
            await reassignStop(r, to, idx)
            await resolveException(x.id, `Reassigned ${rl.stops[idx].order} to ${target}`)
          }
        }
        break
      }
      case "notify": {
        const v = x.entity.type === "vehicle" ? x.entity.id : x.related.find((r) => r.type === "vehicle")?.id
        const r = v ? ix.todayRouteByVehicle.get(v) : undefined
        await notifyCustomers(v ?? "fleet", r ? routeLive(db, r, now).total - routeLive(db, r, now).done : 1)
        await acknowledgeException(x.id)
        break
      }
      case "reattempt": {
        const sh = ix.shipment.get(x.entity.id)
        if (sh) await shipmentNote(sh, "Re-attempt booked for tomorrow 10:00–14:00 — customer notified by SMS", "rescheduled")
        await resolveException(x.id, "Re-attempt scheduled for tomorrow")
        break
      }
      case "transfer": {
        const sku = x.entity.id
        router.push(`/stock-transfers/new?sku=${sku}`)
        break
      }
      case "rebalance":
        router.push(`/stock-transfers/new?from=${x.entity.id}`)
        break
      case "renew":
        router.push(entityHref(x.entity.type, x.entity.id))
        break
      case "approve":
        router.push(entityHref(x.entity.type, x.entity.id))
        break
      case "review":
        router.push("/orders?view=review")
        break
      case "call_driver":
        toast(`Calling the driver…`, { description: "Demo — no call is placed." })
        await acknowledgeException(x.id)
        break
      case "chase":
        toast.success("Message drafted", { description: "A templated email to the supplier or carrier is in your outbox (demo)." })
        await acknowledgeException(x.id)
        break
    }
  }

  return (
    <article className="flex flex-col">
      <header className="border-b p-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge vocab="severity" status={x.severity} size="md" />
          <span className={cn("micro", FAMILY_CLASS[fam].text)}>{EXCEPTION_TYPE_LABEL[x.type]}</span>
          <StatusBadge vocab="exception" status={x.state} className="ms-auto" />
        </div>
        <h2 className="mt-2 text-[20px] leading-7 font-semibold tracking-[-0.01em]">{x.title}</h2>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          <Linkify text={x.detail} />
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {x.state === "open" && (
            <Button size="sm" onClick={() => acknowledgeException(x.id)}>
              <Check /> Acknowledge
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <UserPlus /> Assign <ChevronDown className="opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuLabel className="micro text-faint-foreground">Assign to</DropdownMenuLabel>
              {USERS.filter((u) => u[5] === "active").map((u) => (
                <DropdownMenuItem key={u[0]} onSelect={() => assignException(x.id, u[0], u[1])}>
                  <UserAvatar name={u[1]} hue={userHue(u[0])} size={20} /> {u[1]}
                  {x.owner === u[0] && <Check className="ms-auto size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                <Moon /> Snooze <ChevronDown className="opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {[1, 4, 24].map((h) => (
                <DropdownMenuItem key={h} onSelect={() => snoozeException(x.id, h)}>
                  <BellOff /> {h === 24 ? "Until tomorrow" : `${h} hour${h > 1 ? "s" : ""}`}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {x.state !== "resolved" && (
            <Button size="sm" variant="outline" onClick={() => setResolveOpen(true)}>
              <CheckCheck /> Resolve
            </Button>
          )}
        </div>
      </header>

      {x.suggestion && x.state !== "resolved" && (
        <section className="mx-5 mt-5 rounded-[14px] border border-signal-ink/30 bg-[color-mix(in_oklch,var(--signal)_8%,var(--surface))] p-4">
          <p className="flex items-center gap-2 text-[13px] font-semibold">
            <Lightbulb className="size-4 text-signal-ink" /> Suggested resolution
          </p>
          <p className="mt-1 text-[13.5px]">
            <Linkify text={x.suggestion.text} />
          </p>
          <Button size="sm" className="mt-3" onClick={runSuggestion}>
            {x.suggestion.label}
          </Button>
        </section>
      )}
      {x.state === "resolved" && x.override?.note && (
        <section className="mx-5 mt-5 rounded-[14px] border border-success-line/30 bg-success-bg p-4 text-[13px]">
          <p className="font-semibold text-success-fg">Resolved {f.relative(x.override.at, now)}</p>
          <p className="mt-0.5">{x.override.note}</p>
        </section>
      )}

      <div className="grid gap-5 p-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        {map ? (
          <RouteMap className="h-[280px] rounded-[14px] border" lines={map.lines} points={map.points} vehicle={map.vehicle} label="Exception context map" />
        ) : (
          <div className="flex h-[200px] items-center justify-center rounded-[14px] border border-dashed text-[13px] text-muted-foreground">No location for this exception</div>
        )}
        <div>
          <Facts
            rows={[
              ["Raised", <span key="r" className="num">{f.when(x.at, now)}</span>],
              ["Owner", <span key="o" className="inline-flex items-center gap-1.5"><UserAvatar name={userName(x.owner)} hue={userHue(x.owner)} size={18} /> {userName(x.owner)}</span>],
              x.dueAt ? ["Resolve by", <span key="d" className={cn("num", x.dueAt < now && "text-critical-fg")}>{f.when(x.dueAt, now)}</span>] : null,
              ["Record", <EntityLink key="e" type={x.entity.type} id={x.entity.id} />],
            ]}
          />
          {x.related.length > 0 && (
            <div className="mt-4">
              <p className="micro mb-1.5 text-faint-foreground">Related</p>
              <div className="flex flex-wrap gap-1.5">
                {x.related.slice(0, 10).map((r) => (
                  <span key={`${r.type}:${r.id}`} className="rounded-full border px-2 py-0.5 text-[12.5px]">
                    <EntityLink type={r.type} id={r.id} />
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Dialog open={resolveOpen} onOpenChange={setResolveOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resolve exception</DialogTitle>
            <DialogDescription>Add a note so the team knows what was done.</DialogDescription>
          </DialogHeader>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Called the receiving manager, slot moved to 14:00" aria-label="Resolution note" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setResolveOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                resolveException(x.id, note)
                setResolveOpen(false)
                setNote("")
              }}
            >
              <CheckCheck /> Resolve
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p className="px-5 pb-5 text-[12px] text-faint-foreground">
        Exceptions are raised automatically from live data and close themselves when the condition clears.
      </p>
    </article>
  )
}
