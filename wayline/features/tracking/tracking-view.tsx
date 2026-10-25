"use client"

import { useEffect, useMemo, useState } from "react"
import { Check, ChevronDown, Clock, HelpCircle, MapPin, MessageSquareText, Moon, Package, Phone, ShieldCheck, Sun, Truck } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { useData, useNow, simTime } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, routeLive, shipmentLive } from "@/lib/data/selectors/ops"
import { podFor, shipmentTimeline } from "@/lib/data/selectors/shipments"
import { SITE_BY_ID } from "@/lib/data/network"
import { routeLegs } from "@/lib/map/paths"
import { vehiclePositions } from "@/lib/map/position"
import { useGeometry } from "@/lib/map/use-geometry"
import { distance } from "@/lib/geo/geo"
import { useSettings } from "@/lib/settings"
import { useIsDark, useUi } from "@/lib/ui-store"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { PhotoTile, SignatureTile } from "@/features/shipments/shipments-view"
import type { LngLat } from "@/lib/data/network"

const STEPS = ["Order confirmed", "Packed", "Out for delivery", "Delivered"] as const

/** The customer-facing tracking page: no admin chrome, privacy-safe live map (last 3 km only). */
export function TrackingView({ code }: { code: string }) {
  const db = useData((s) => s.db)
  const status = useData((s) => s.status)
  const boot = useData((s) => s.boot)
  const now = useNow(2_000)
  const f = useFormat()
  const geo = useGeometry()
  const company = useSettings((s) => s.companyName)
  const logo = useSettings((s) => s.logo)
  const dark = useIsDark()
  const setUi = useUi((s) => s.setUi)
  const [instructions, setInstructions] = useState("")
  useEffect(() => boot(), [boot])

  const s = useMemo(() => db?.shipments.find((x) => x.tracking.toUpperCase() === decodeURIComponent(code).toUpperCase()) ?? null, [db, code])
  if (status !== "ready" || !db) return <TrackSkeleton />
  if (!s)
    return (
      <Shell company={company} logo={logo} dark={dark} toggle={() => setUi({ mode: dark ? "light" : "dark" })}>
        <div className="rounded-[20px] border bg-surface p-8 text-center shadow-card">
          <Package className="mx-auto size-8 text-faint-foreground" />
          <h1 className="mt-3 text-[22px] font-semibold">We can&apos;t find that tracking code</h1>
          <p className="mt-1 text-[14px] text-muted-foreground">Check the code in your confirmation email. It looks like WYL-7K4P-92QD.</p>
        </div>
      </Shell>
    )

  const ix = ix_(db, now)
  const live = shipmentLive(db, s, now)
  const o = ix.order.get(s.order)!
  const client = ix.client.get(o.client)!
  const site = SITE_BY_ID.get(o.site)!
  const pod = podFor(db, s, now)
  const r = live.route
  const rl = r ? routeLive(db, r, now) : null
  const stopIdx = ix.stopOf.get(s.id)?.index ?? 0
  const stopsAway = rl && live.status === "out_for_delivery" ? rl.stops.slice(0, stopIdx).filter((x) => x.state !== "done" && x.state !== "failed").length : 0
  const step = live.status === "delivered" ? 3 : live.status === "out_for_delivery" ? 2 : live.status === "picked_up" || o.status === "ready" ? 1 : 0
  // Customers get a round half-hour window around the ETA, not a to-the-minute promise.
  const windowFrom = live.eta ? Math.floor((live.eta - 15 * 60_000) / 300_000) * 300_000 : o.windowFrom
  const windowTo = live.eta ? windowFrom + 30 * 60_000 : o.windowTo
  const lateBy = live.eta && live.status === "out_for_delivery" ? Math.round((live.eta - o.windowTo) / 60_000) : 0
  const headline =
    live.status === "delivered"
      ? `Delivered ${f.when(live.deliveredAt ?? pod?.at ?? now, now).toLowerCase()}`
      : live.status === "failed"
        ? "We missed you today"
        : live.status === "out_for_delivery"
          ? `Arriving ${f.day(windowFrom, now).toLowerCase()} between ${f.time(windowFrom)}–${f.time(windowTo)}`
          : `Arriving ${f.day(o.windowFrom, now).toLowerCase()}, ${f.window(o.windowFrom, o.windowTo)}`

  // Privacy: the vehicle only shows once it's within 3 km of the customer.
  let vehicle: { id: string; type: "truck" | "van" | "reefer" | "bike"; lngLat: LngLat; heading: number; color: string } | null = null
  let lines: Array<{ id: string; coords: LngLat[]; color: string; dashed?: boolean }> = []
  if (r && rl && live.status === "out_for_delivery" && geo) {
    const pos = vehiclePositions(db, simTime()).get(r.vehicle)
    const legs = routeLegs(db, r)
    const dest = legs[stopIdx]?.pts.at(-1) ?? site.lngLat
    if (pos && distance(pos.lngLat, dest) < 3000 && pos.leg === stopIdx) {
      const v = ix.vehicle.get(r.vehicle)!
      vehicle = { id: "Your driver", type: v.type, lngLat: pos.lngLat, heading: pos.heading, color: "var(--signal-ink)" }
      const leg = legs[stopIdx]
      lines = [{ id: "approach", coords: [pos.lngLat, ...leg.pts.slice((pos.at?.i ?? 0) + 1)], color: "#0093eb", dashed: true }]
    }
  }
  const driver = r ? ix.driver.get(r.driver) : null
  const timeline = shipmentTimeline(db, s, now).filter((e) => !e.future && e.type !== "note")

  return (
    <Shell company={company} logo={logo} dark={dark} toggle={() => setUi({ mode: dark ? "light" : "dark" })}>
      <section className="overflow-hidden rounded-[22px] border bg-surface shadow-card">
        <div className="p-6 sm:p-8">
          <p className="micro text-faint-foreground">
            {client.name} · tracking <span className="num">{s.tracking}</span>
          </p>
          <h1 className="mt-2 text-[26px] leading-[32px] font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-[38px]">{headline}</h1>
          {live.status === "out_for_delivery" && (
            <p className="mt-2 flex items-start gap-2 text-[14px] text-muted-foreground">
              <span className="relative mt-[7px] flex size-2 shrink-0">
                <span className="absolute inset-0 rounded-full bg-signal motion-safe:animate-[live-ping_2.4s_var(--ease)_infinite]" />
                <span className="relative size-2 rounded-full bg-signal" />
              </span>
              {stopsAway > 0 ? `Your driver has ${stopsAway} stop${stopsAway === 1 ? "" : "s"} before you.` : "You're the next stop."}
              {lateBy >= 5 && ` Running about ${lateBy} min behind the promised time — sorry.`}
            </p>
          )}
          {live.status === "failed" && <p className="mt-2 text-[14px] text-muted-foreground">{s.failReason}. We&apos;ll try again tomorrow between 10:00 and 14:00 — or change the instructions below.</p>}
          <ol className="mt-6 grid grid-cols-4 gap-2" aria-label="Progress">
            {STEPS.map((label, i) => (
              <li key={label} className="flex flex-col gap-2" aria-current={i === step ? "step" : undefined}>
                <span className={cn("h-1.5 rounded-full transition-colors duration-700", i < step ? "bg-success-line" : i === step ? (live.status === "failed" ? "bg-critical-line" : "bg-signal") : "bg-surface-sunken")} />
                <span className={cn("text-[12px] leading-tight", i <= step ? "font-medium" : "text-muted-foreground")}>{label}</span>
              </li>
            ))}
          </ol>
        </div>
        {live.status === "out_for_delivery" && (
          <div className="relative border-t">
            <RouteMap
              className="h-[300px]"
              lines={lines}
              points={[{ id: "home", lngLat: site.lngLat, kind: "home", label: "You" }]}
              vehicle={vehicle}
              padding={60}
              label="Delivery map"
            />
            {!vehicle && (
              <p className="glass absolute inset-x-4 top-4 rounded-[12px] border px-3 py-2 text-center text-[13px] text-muted-foreground shadow-float">
                The live map appears when your driver is within 3 km. Until then we show only your address.
              </p>
            )}
          </div>
        )}
        {live.status === "delivered" && pod && (
          <div className="grid grid-cols-3 gap-2 border-t p-6 sm:p-8">
            {Array.from({ length: Math.min(2, pod.photos) }, (_, i) => (
              <PhotoTile key={i} seed={`${s.id}-${i}`} />
            ))}
            {pod.signed && <SignatureTile name={pod.recipient} />}
            <p className="col-span-3 mt-1 flex items-center gap-2 text-[13px] text-muted-foreground">
              <ShieldCheck className="size-4 text-success-fg" /> Signed by {pod.recipient} at {f.time(pod.at)}
            </p>
          </div>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[18px] border bg-surface p-5 shadow-card">
          <p className="micro text-faint-foreground">Delivering to</p>
          <p className="mt-1.5 flex items-start gap-2 font-medium">
            <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              {site.street}
              <span className="block text-[13px] font-normal text-muted-foreground">
                {site.city}, {site.state} {site.zip}
              </span>
            </span>
          </p>
          <p className="mt-3 flex items-center gap-2 text-[13px] text-muted-foreground">
            <Package className="size-4" /> {s.packages.map((p) => `${p.count} ${p.kind}${p.count > 1 ? "s" : ""}`).join(", ")}
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-[13px] text-muted-foreground">
            <Clock className="size-4" /> Promised {f.day(o.windowFrom, now).toLowerCase()}, {f.time(o.windowFrom)}–{f.time(o.windowTo)}
          </p>
        </div>
        <div className="rounded-[18px] border bg-surface p-5 shadow-card">
          <p className="micro text-faint-foreground">Your driver</p>
          {driver && live.status === "out_for_delivery" ? (
            <div className="mt-2 flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-surface-sunken text-[14px] font-semibold">{driver.name.split(" ")[0][0]}</span>
              <div>
                <p className="font-medium">{driver.name.split(" ")[0]}</p>
                <p className="text-[12.5px] text-muted-foreground">{ix.vehicle.get(r!.vehicle)?.model}</p>
              </div>
              <Button size="icon" variant="outline" className="ms-auto" aria-label="Message the driver" onClick={() => toast("Message sent", { description: "Your driver will see it at the next stop (demo)." })}>
                <MessageSquareText />
              </Button>
            </div>
          ) : (
            <p className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
              <Truck className="size-4" /> Assigned when your delivery leaves the warehouse.
            </p>
          )}
        </div>
      </section>

      {live.status !== "delivered" && (
        <section className="rounded-[18px] border bg-surface p-5 shadow-card">
          <Collapsible>
            <CollapsibleTrigger className="group flex w-full items-center justify-between text-start font-medium">
              Change delivery instructions
              <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">
              <Textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Leave with the doorman, use the loading dock on 39th St" aria-label="Delivery instructions" />
              <Button
                className="mt-3"
                disabled={!instructions.trim()}
                onClick={() => {
                  toast.success("Instructions sent to your driver")
                  setInstructions("")
                }}
              >
                Save instructions
              </Button>
            </CollapsibleContent>
          </Collapsible>
        </section>
      )}

      <section className="rounded-[18px] border bg-surface p-5 shadow-card">
        <p className="mb-3 font-medium">History</p>
        <ol className="space-y-3">
          {[...timeline].reverse().map((e, i) => (
            <li key={i} className="flex gap-3 text-[13px]">
              <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full", i === 0 ? "bg-signal text-on-signal" : "bg-surface-sunken text-muted-foreground")}>
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span className="flex-1">{e.label.replace(/ on (TRK|VAN|RFR|BIKE)-\d+/, "")}</span>
              <span className="num text-faint-foreground">{f.when(e.at, now)}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-center gap-3 rounded-[18px] border border-dashed p-5 text-center sm:flex-row sm:text-start">
        <HelpCircle className="size-5 text-muted-foreground" />
        <p className="flex-1 text-[13px] text-muted-foreground">Questions about this delivery? We&apos;re here 7 days a week.</p>
        <Button variant="outline" size="sm" onClick={() => toast("Calling support…", { description: "+1 (718) 555-0140 (demo)" })}>
          <Phone /> Call support
        </Button>
      </section>
    </Shell>
  )
}

function Shell({ company, logo, dark, toggle, children }: { company: string; logo: string | null; dark: boolean; toggle: () => void; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 dot-grid [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden />
      <header className="relative mx-auto flex max-w-[680px] items-center gap-2.5 px-4 pt-6 pb-4">
        {/* The uploaded logo is a data: URL from Settings — next/image has nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {logo ? <img src={logo} alt="" className="size-8 rounded-[9px] object-cover" /> : <LogoMark size={32} />}
        <span className="text-[15px] font-semibold tracking-[-0.01em]">{company}</span>
        <Button variant="ghost" size="icon-sm" className="ms-auto" onClick={toggle} aria-label={dark ? "Light mode" : "Dark mode"}>
          {dark ? <Sun /> : <Moon />}
        </Button>
      </header>
      <main className="relative mx-auto flex max-w-[680px] flex-col gap-4 px-4 pb-12">{children}</main>
      <footer className="pb-8 text-center text-[12px] text-faint-foreground">Live tracking by {company}</footer>
    </div>
  )
}

function TrackSkeleton() {
  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-4 px-4 pt-20" aria-busy="true">
      <div className="h-56 rounded-[22px] skeleton-shimmer" />
      <div className="grid grid-cols-2 gap-4">
        <div className="h-32 rounded-[18px] skeleton-shimmer" />
        <div className="h-32 rounded-[18px] skeleton-shimmer" />
      </div>
    </div>
  )
}
