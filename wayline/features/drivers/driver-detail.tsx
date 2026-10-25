"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useQueryState } from "nuqs"
import { Smartphone, CalendarRange, Check, CircleAlert, Gauge, MessageSquare, MoreHorizontal, Pencil, PhoneCall, Route as RouteIcon, Search, ShieldAlert, Star, Timer, UserX, Plane } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, ActivityCard, neighbours } from "@/components/system/detail"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { InlineAlert, EmptyState } from "@/components/system/states"
import { Meter, Sparkline } from "@/components/system/charts"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { DOC_LABEL, docsState, driverLive, ix_ } from "@/lib/data/selectors/ops"
import { addDays, driverScorecard, driverWeek, hosFamily, hosState, trips, weekStartOf, type RosterDay } from "@/lib/data/selectors/fleet"
import { ON_TIME_TARGET, docStatus } from "@/lib/domain/thresholds"
import { DRIVER_STATUS } from "@/lib/domain/status"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { replaceDriverDoc } from "@/lib/api-fleet"
import { canonical } from "@/lib/domain/ids"
import { DAY, HOUR, atLocal, dayStart, zoned } from "@/lib/data/time"
import type { ComplianceDocument, Driver } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { DocItem, ReplaceDocDialog, expiryText } from "@/features/fleet/shared"
import { TripTable } from "@/features/fleet/vehicle-detail"
import { Rating } from "./driver-cells"
import { MessagesPanel } from "./messages"

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export function DriverDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(15_000)
  const minute = Math.floor(now / 60_000) * 60_000
  const f = useFormat()
  const router = useRouter()
  const ix = ix_(db, now)
  const d = ix.driver.get(id)
  const canWrite = useCan("Drivers", "write")
  const canPlan = useCan("Routes", "create")
  const [tab, setTab] = useQueryState("tab", { defaultValue: "overview", history: "replace" })
  const [replace, setReplace] = useState<ComplianceDocument | null>(null)
  useCrumbs([{ label: "Drivers", href: "/drivers" }, { label: id, copy: id }])
  const ids = useMemo(() => db.drivers.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!d)
    return (
      <Page>
        <EmptyState
          icon={UserX}
          title={`Driver ${id} doesn't exist`}
          description="They may have been added in another browser, or the link has a typo. Search drivers by name or ID."
          action={
            <Button asChild>
              <Link href={`/drivers?drivers_q=${encodeURIComponent(raw)}`}>
                <Search /> Search drivers
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const live = driverLive(db, d, now)
  const docs = docsState(d.docs, now)
  const blocked = live.status === "blocked"
  const onLeave = live.status === "on_leave"
  const tripRows = trips(db, minute, "driver", d.id, 30)
  const first = d.name.split(" ")[0]
  const assignBlocked = blocked ? `Blocked: ${live.reason.toLowerCase()}. Replace the document first.` : onLeave ? `On leave until ${f.date(d.leave!.to)}.` : !canPlan ? "Your role can't plan routes." : null
  const tenure = Math.max(0, Math.floor((now - d.hiredAt) / (365.25 * DAY)))

  return (
    <Page>
      <PageHeader
        id={d.id}
        title={
          <span className="flex items-center gap-3">
            <UserAvatar name={d.name} hue={d.hue} size={40} className="hidden sm:inline-flex" />
            {d.name}
          </span>
        }
        badge={<StatusBadge vocab="driver" status={live.status} size="md" />}
        meta={
          <>
            <span>{d.licenseClass}</span>
            <MetaSep />
            <span>
              Based at <EntityLink type="warehouse" id={d.home}>{WAREHOUSE_BY_CODE.get(d.home)?.name}</EntityLink>
            </span>
            <MetaSep />
            <span className="num">{d.phone}</span>
            <MetaSep />
            <span>{tenure ? `${tenure} year${tenure === 1 ? "" : "s"} with Wayline` : `Joined ${f.date(d.hiredAt)}`}</span>
          </>
        }
        actions={
          <RecordActions type="driver" id={d.id} label={d.name} prev={prev} next={next}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button asChild={!assignBlocked} disabled={!!assignBlocked}>
                    {assignBlocked ? (
                      <>
                        <RouteIcon /> Assign route
                      </>
                    ) : (
                      <Link href={`/routes/new?driver=${d.id}`}>
                        <RouteIcon /> Assign route
                      </Link>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {assignBlocked && <TooltipContent className="max-w-64">{assignBlocked}</TooltipContent>}
            </Tooltip>
            <Button variant="outline" className="hidden sm:inline-flex" onClick={() => setTab("messages")}>
              <MessageSquare /> Message
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem className="sm:hidden" onSelect={() => setTab("messages")}>
                  <MessageSquare /> Message {first}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => toast(`Calling ${d.name}…`, { description: `${d.phone} (demo — no call is placed)` })}>
                  <PhoneCall /> Call {first}
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!canWrite} onSelect={() => router.push(`/drivers/${d.id}/edit`)}>
                  <Pencil /> Edit driver
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/driver?d=${d.id}`)}>
                  <Smartphone /> Open driver app view
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </RecordActions>
        }
      />

      {blocked && (
        <InlineAlert
          tone="critical"
          title={`${d.name} is blocked — ${docs.expired.map((x) => DOC_LABEL[x.kind].toLowerCase()).join(" and ")} expired`}
          action={
            canWrite && docs.expired[0] ? (
              <Button size="sm" variant="outline" onClick={() => setReplace(docs.expired[0])}>
                Replace document
              </Button>
            ) : undefined
          }
        >
          {docs.expired.map((x) => expiryText(f, x.expiresAt, now)).join(" · ")}. {first} can&apos;t be dispatched from the planner or the dispatch board until a valid document is on file.
        </InlineAlert>
      )}
      {onLeave && d.leave && (
        <InlineAlert tone="info" title={`On leave until ${f.date(d.leave.to)}`}>
          {d.leave.reason}. Routes for {first} need cover until then.
        </InlineAlert>
      )}
      {!blocked && docs.expiring.length > 0 && (
        <InlineAlert
          tone="warning"
          title={`${docs.expiring.map((x) => DOC_LABEL[x.kind]).join(" and ")} ${docs.expiring.length === 1 ? "expires" : "expire"} soon`}
          action={
            canWrite ? (
              <Button size="sm" variant="outline" onClick={() => setReplace(docs.expiring[0])}>
                Replace document
              </Button>
            ) : undefined
          }
        >
          {docs.expiring.map((x) => `${DOC_LABEL[x.kind]}: ${expiryText(f, x.expiresAt, now).toLowerCase()}`).join(" · ")}. After that {first} is blocked from dispatch.
        </InlineAlert>
      )}

      <div className="flex items-center gap-1 overflow-x-auto border-b" role="tablist" aria-label="Sections">
        {(
          [
            ["overview", "Overview", null],
            ["trips", "Trip history", tripRows.length],
            ["messages", "Messages", null],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k === "overview" ? null : k)}
            className={cn("relative -mb-px flex h-10 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", tab === k && "border-signal-ink text-foreground")}
          >
            {label}
            {n !== null && <span className="num rounded-full bg-surface-sunken px-1.5 text-[11.5px] text-muted-foreground">{n}</span>}
          </button>
        ))}
      </div>

      {tab === "messages" ? (
        <MessagesPanel driver={d} />
      ) : tab === "trips" ? (
        <Card title="Trip history" description="The last 30 routes, newest first" flush>
          {tripRows.length ? (
            <TripTable rows={tripRows} who="vehicle" now={minute} f={f} />
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 pb-8 pt-2 text-center">
              <RouteIcon className="size-5 text-faint-foreground" />
              <p className="font-medium">No trips yet</p>
              <p className="max-w-[44ch] text-[13px] text-muted-foreground">Routes {first} drives appear here with stops, on-time rate and distance.</p>
            </div>
          )}
        </Card>
      ) : (
        <>
          <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
            <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
              <ScorecardCard d={d} minute={minute} />
              <AssignmentCard d={d} />
              <ShiftCard d={d} />
            </div>
            <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
              <HosCard d={d} />
              <Card title="Documents" description={docs.worst === "expired" ? "An expired document blocks dispatch" : docs.worst === "expiring" ? "Renew before expiry to avoid a block" : "Everything on file is valid"}>
                <DocTimeline docs={d.docs} now={now} />
                <ul className="mt-4 space-y-2">
                  {d.docs
                    .slice()
                    .sort((a, b) => a.expiresAt - b.expiresAt)
                    .map((x) => (
                      <DocItem key={x.id} doc={x} now={now} onReplace={() => setReplace(x)} disabled={!canWrite} disabledReason="Your role can't edit drivers" />
                    ))}
                </ul>
              </Card>
              <Card title="Contact">
                <Facts
                  rows={[
                    ["Phone", <a key="p" href={`tel:${d.phone.replace(/[^\d+]/g, "")}`} className="num text-signal-ink hover:underline">{d.phone}</a>],
                    ["Email", <a key="e" href={`mailto:${d.email}`} className="break-all text-signal-ink hover:underline">{d.email}</a>],
                    ["Languages", d.languages.join(", ")],
                    ["Licence", d.licenseClass],
                    ["Hired", <span key="h" className="num">{f.date(d.hiredAt)}</span>],
                  ]}
                />
              </Card>
            </aside>
          </div>
          <ActivityCard type="driver" id={d.id} />
        </>
      )}

      <ReplaceDocDialog open={!!replace} onOpenChange={(o) => !o && setReplace(null)} doc={replace} owner={`${d.name} · ${d.id}`} now={now} onConfirm={(doc) => replaceDriverDoc(d, doc)} />
    </Page>
  )
}

// ── Scorecard ──────────────────────────────────────────────────────────────────────────────────────────────
function ScorecardCard({ d, minute }: { d: Driver; minute: number }) {
  const db = useDb()
  const f = useFormat()
  const s = useMemo(() => driverScorecard(db, minute, d, 30), [db, minute, d])
  const onTimeFam = s.delivered === 0 ? "neutral" : s.onTime >= ON_TIME_TARGET ? "success" : s.onTime >= 0.85 ? "warning" : "critical"
  const tiles: Array<{ label: string; value: React.ReactNode; sub: React.ReactNode; tip: string; tone?: string; icon: React.ComponentType<{ className?: string }> }> = [
    { label: "On-time", value: s.delivered ? f.percent0(s.onTime) : "—", sub: `Target ${f.percent0(ON_TIME_TARGET)}`, tip: "Deliveries within the promised window ÷ deliveries, last 30 days.", tone: FAMILY_CLASS[onTimeFam].text, icon: Check },
    { label: "Failed attempts", value: f.number(s.failed), sub: `${f.percent(s.failedRate)} of attempts`, tip: "Delivery attempts that failed (customer absent, access, refused) ÷ attempts.", tone: s.failedRate > 0.04 ? "text-warning-fg" : undefined, icon: CircleAlert },
    { label: "Stops per hour", value: s.hours ? f.number1(Math.round(s.stopsPerHour * 10) / 10) : "—", sub: `${f.duration(s.hours * 60)} on route`, tip: "Completed stops (delivered or failed) ÷ hours on route.", icon: Gauge },
    { label: "Safety events", value: f.number(s.safety.total), sub: `${f.number1(Math.round(s.safety.per1000km * 10) / 10)} per 1,000 km`, tip: `Hard braking ${s.safety.hardBraking} · speeding ${s.safety.speeding} · harsh cornering ${s.safety.harshCornering} · phone use ${s.safety.phoneUse}. Simulated telematics.`, tone: s.safety.per1000km > 3 ? "text-warning-fg" : undefined, icon: ShieldAlert },
    { label: "Customer rating", value: <Rating value={s.rating} className="gap-1.5 [&_svg]:size-4" />, sub: "Proof-of-delivery surveys", tip: "Average rating customers gave at proof of delivery.", icon: Star },
  ]
  return (
    <Card
      title="Scorecard"
      description={`Last 30 days · ${f.number(s.routes)} routes · ${f.number(s.delivered)} deliveries · ${f.distance(s.meters, 0)}`}
      actions={s.daily.some((x) => x > 0) ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <span tabIndex={0} className="hidden sm:block" aria-label="Deliveries per day, last 30 days">
              <Sparkline data={s.daily} className="h-8 w-28" />
            </span>
          </TooltipTrigger>
          <TooltipContent>Deliveries per day, last 30 days</TooltipContent>
        </Tooltip>
      ) : undefined}
    >
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border bg-border sm:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => (
          <Tooltip key={t.label}>
            <TooltipTrigger asChild>
              <div tabIndex={0} className="flex min-w-0 flex-col gap-1 bg-surface p-3.5 outline-none focus-visible:bg-accent">
                <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                  <t.icon className="size-3.5" /> {t.label}
                </p>
                <p className={cn("num text-[22px] leading-7 font-semibold", t.tone)}>{t.value}</p>
                <p className="truncate text-[11.5px] text-muted-foreground">{t.sub}</p>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{t.tip}</TooltipContent>
          </Tooltip>
        ))}
      </div>
      {s.routes === 0 && <p className="mt-3 text-[12.5px] text-muted-foreground">No routes in the last 30 days, so there&apos;s nothing to score yet. The rating comes from earlier deliveries.</p>}
      {s.delivered > 0 && (
        <div className="mt-4">
          <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
            <span className="text-muted-foreground">On-time against target</span>
            <span className="num">
              <span className={cn("font-semibold", FAMILY_CLASS[onTimeFam].text)}>{f.percent(s.onTime)}</span>
              <span className="text-faint-foreground"> · {s.late} late of {s.delivered}</span>
            </span>
          </div>
          <div className="relative h-2.5 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`On-time ${f.percent(s.onTime)} against a ${f.percent0(ON_TIME_TARGET)} target`}>
            <div className={cn("absolute inset-y-0 start-0 rounded-full", FAMILY_CLASS[onTimeFam].dot)} style={{ width: `${s.onTime * 100}%` }} />
            <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ insetInlineStart: `${ON_TIME_TARGET * 100}%` }} />
          </div>
        </div>
      )}
    </Card>
  )
}

// ── Assignment ─────────────────────────────────────────────────────────────────────────────────────────────
function AssignmentCard({ d }: { d: Driver }) {
  const db = useDb()
  const now = useNow(5_000)
  const f = useFormat()
  const live = driverLive(db, d, now)
  const ix = ix_(db, now)
  const rt = ix.todayRouteByDriver.get(d.id)
  const rl = live.route
  const v = live.vehicle ?? (rt ? ix.vehicle.get(rt.vehicle) : undefined)
  const first = d.name.split(" ")[0]
  if (live.status === "blocked" || live.status === "on_leave" || !rl || !v) {
    const Icon = live.status === "blocked" ? ShieldAlert : live.status === "on_leave" ? Plane : RouteIcon
    return (
      <Card title="Current assignment">
        <div className="flex items-start gap-3 rounded-[12px] border border-dashed p-4">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px]", FAMILY_CLASS[DRIVER_STATUS[live.status].family].bg, FAMILY_CLASS[DRIVER_STATUS[live.status].family].text)}>
            <Icon className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="font-medium">{live.status === "blocked" ? "Can't be dispatched" : live.status === "on_leave" ? "On leave" : "No route today"}</p>
            <p className="text-[13px] text-muted-foreground">
              {live.status === "blocked" ? `${live.reason}. ${rt ? `${rt.id} needs another driver.` : "No route is assigned."}` : live.status === "on_leave" ? `${live.reason}.` : `${live.reason}. ${first} can take a route in the planner.`}
            </p>
            {live.status === "blocked" && rt && (
              <Button size="sm" variant="outline" className="mt-2" asChild>
                <Link href={`/routes/${rt.id}`}>Reassign {rt.id}</Link>
              </Button>
            )}
          </div>
        </div>
      </Card>
    )
  }
  const next = rl.next
  const site = next ? SITE_BY_ID.get(next.site) : undefined
  const client = next ? ix.client.get(ix.order.get(next.order)?.client ?? "") : undefined
  return (
    <Card title="Current assignment" description={`Today · ${f.window(rl.route.departAt, rl.endEta)}`} actions={<StatusBadge vocab="route" status={rl.status} />}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-[11px] border bg-surface-sunken">
          <VehicleGlyph type={v.type} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-[14px] font-semibold">
            <EntityLink type="route" id={rl.route.id} /> <span className="text-muted-foreground">on</span> <EntityLink type="vehicle" id={v.id} />
          </p>
          <p className="truncate text-[12.5px] text-muted-foreground">
            {v.model} · <span className="num">{v.plate}</span> · from {WAREHOUSE_BY_CODE.get(rl.route.warehouse)?.name}
          </p>
        </div>
        {rl.delayMin >= 5 && rl.status === "dispatched" && (
          <span className="num inline-flex items-center gap-1 rounded-full bg-warning-bg px-2 py-0.5 text-[12px] font-semibold text-warning-fg">
            <Timer className="size-3.5" /> +{rl.delayMin} min
          </span>
        )}
      </div>
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
          <span className="text-muted-foreground">Stops</span>
          <span className="num font-medium">
            {rl.done} of {rl.total}
            {rl.atRisk > 0 && <span className="text-critical-fg"> · {rl.atRisk} at risk</span>}
          </span>
        </div>
        <Meter value={rl.done} max={Math.max(1, rl.total)} thresholds={[1.01, 1.02]} label={`${rl.done} of ${rl.total} stops done`} />
      </div>
      {next && site && rl.status === "dispatched" && (
        <div className={cn("mt-4 rounded-[12px] border p-3", next.atRisk && "border-critical-line/35 bg-critical-bg")}>
          <p className="micro text-faint-foreground">
            Next stop · {next.index + 1} of {rl.total}
          </p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold">{client ? <EntityLink type="client" id={client.id} className="text-foreground">{client.name}</EntityLink> : site.area}</p>
              <p className="truncate text-[12.5px] text-muted-foreground">
                {site.street}, {site.area}
              </p>
            </div>
            <div className="text-end">
              <p className={cn("num text-[20px] leading-6 font-semibold", next.atRisk && "text-critical-fg")}>{f.time(next.arriveAt)}</p>
              <p className="num text-[11.5px] text-muted-foreground">window {f.window(next.windowFrom, next.windowTo)}</p>
            </div>
          </div>
        </div>
      )}
      {rl.status === "completed" && <p className="mt-3 text-[13px] text-muted-foreground">Route completed — {first} is back at base.</p>}
      {!rl.departed && <p className="mt-3 text-[13px] text-muted-foreground">Departs {f.when(rl.route.departAt, now)}. Loading at the dock.</p>}
    </Card>
  )
}

// ── Shift & leave ──────────────────────────────────────────────────────────────────────────────────────────
function ShiftCard({ d }: { d: Driver }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const start = weekStartOf(now, db.tz)
  const days: RosterDay[] = [...driverWeek(db, d, now, start), ...driverWeek(db, d, now, addDays(start, 7, db.tz))]
  const order = [1, 2, 3, 4, 5, 6, 0]
  const base = dayStart(now, db.tz)
  return (
    <Card title="Shift & leave" description={`${f.duration(d.shift.end - d.shift.start)} shifts · ${d.shift.days.length} days a week`}>
      <div className="grid grid-cols-7 gap-1.5" aria-label="Weekly pattern">
        {order.map((wd) => {
          const on = d.shift.days.includes(wd)
          return (
            <div key={wd} className={cn("flex flex-col items-center gap-0.5 rounded-[10px] border px-1 py-2 text-center", on ? "bg-surface" : "border-dashed bg-transparent")}>
              <span className={cn("text-[12px] font-medium", !on && "text-faint-foreground")}>{WEEKDAY[wd]}</span>
              <span className={cn("num text-[10.5px] leading-tight", on ? "text-muted-foreground" : "text-faint-foreground")}>{on ? f.timeShort(atLocal(base, d.shift.start, db.tz)) : "Off"}</span>
              {on && <span className="num text-[10.5px] leading-tight text-muted-foreground">{f.timeShort(atLocal(base, d.shift.end, db.tz))}</span>}
            </div>
          )
        })}
      </div>
      <p className="mt-1.5 text-[12px] text-faint-foreground">Shift times are network time ({db.tz.replace("_", " ")}).</p>
      <div className="mt-4">
        <p className="micro mb-1.5 text-faint-foreground">Next 14 days</p>
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <ol className="grid min-w-[560px] gap-1" style={{ gridTemplateColumns: "repeat(14, minmax(0, 1fr))" }}>
            {days.map((x) => (
              <li
                key={x.day}
                title={`${f.day(x.day, now)}: ${x.kind === "shift" ? (x.start !== null && x.end !== null ? f.window(x.start, x.end) : "Shift") : x.kind === "leave" ? x.reason : x.kind === "blocked" ? "Blocked — document expired" : "Day off"}${x.route ? ` · ${x.route.vehicle}` : ""}`}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 rounded-[8px] text-center",
                  x.kind === "shift" && (x.route ? "bg-info-bg text-info-fg" : "border bg-surface"),
                  x.kind === "leave" && "text-neutral-fg",
                  x.kind === "blocked" && "bg-critical-bg text-critical-fg",
                  x.kind === "off" && "text-faint-foreground",
                  x.today && "ring-2 ring-signal-ink",
                  x.end !== null && x.end < now && !x.today && "opacity-55",
                )}
                style={x.kind === "leave" ? { background: "repeating-linear-gradient(135deg, var(--color-neutral-bg) 0 5px, transparent 5px 10px)" } : undefined}
              >
                <span className="text-[10.5px] font-medium">{f.weekday(x.day)}</span>
                <span className="num text-[10.5px]">{zoned(x.day + 12 * HOUR, db.tz).day}</span>
                <span className="text-[10px]">{x.kind === "shift" ? (x.route ? x.route.vehicle.replace(/-.*/, "") : "Shift") : x.kind === "leave" ? "Leave" : x.kind === "blocked" ? "Block" : "Off"}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      {d.leave && d.leave.to > now && (
        <div className="mt-4 flex items-start gap-3 rounded-[12px] bg-surface-sunken p-3 text-[13px]">
          <CalendarRange className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">{d.leave.from > now ? "Upcoming leave" : "On leave"}</p>
            <p className="text-muted-foreground">
              <span className="num">
                {f.date(d.leave.from)} – {f.date(d.leave.to)}
              </span>{" "}
              · {d.leave.reason}
            </p>
          </div>
        </div>
      )}
    </Card>
  )
}

// ── Hours of service ───────────────────────────────────────────────────────────────────────────────────────
function HosCard({ d }: { d: Driver }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const h = hosState(db, d, now)
  const rows = [
    { label: "Today", value: h.today, limit: h.dayLimit, ratio: h.dayRatio, left: `${f.duration(Math.max(0, h.dayLimit - h.today) * 60)} left today` },
    { label: "Last 7 days", value: h.week, limit: h.weekLimit, ratio: h.weekRatio, left: `${f.duration(Math.max(0, h.weekLimit - h.week) * 60)} left this week` },
  ]
  return (
    <Card title="Hours of service" description="Route time against the local-delivery limits">
      <div className="space-y-4">
        {rows.map((r) => {
          const fam = hosFamily(r.ratio)
          return (
            <div key={r.label}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="text-[13px] text-muted-foreground">{r.label}</span>
                <span className="num">
                  <span className={cn("text-[20px] font-semibold", FAMILY_CLASS[fam].text)}>{f.number1(Math.round(r.value * 10) / 10)}</span>
                  <span className="text-[13px] text-muted-foreground"> / {r.limit} h</span>
                </span>
              </div>
              <Meter value={r.value} max={r.limit} thresholds={[0.75, 0.9]} label={`${r.label}: ${f.duration(r.value * 60)} of ${r.limit} hours`} />
              <p className={cn("mt-1 text-[12px]", fam === "success" ? "text-muted-foreground" : FAMILY_CLASS[fam].text)}>{r.ratio >= 1 ? "Limit reached — can't take more driving" : r.left}</p>
            </div>
          )
        })}
      </div>
    </Card>
  )
}

// ── Document expiry timeline ───────────────────────────────────────────────────────────────────────────────
function DocTimeline({ docs, now }: { docs: ComplianceDocument[]; now: number }) {
  const f = useFormat()
  const span = 365 * DAY
  const sorted = docs.slice().sort((a, b) => a.expiresAt - b.expiresAt)
  return (
    <div className="relative pt-1" role="img" aria-label={`Document expiries over the next 12 months: ${sorted.map((x) => `${DOC_LABEL[x.kind]} ${expiryText(f, x.expiresAt, now).toLowerCase()}`).join(", ")}`}>
      <div className="relative h-16">
        <div className="absolute inset-x-0 top-7 h-1 rounded-full bg-surface-sunken" />
        <div className="absolute top-7 h-1 rounded-s-full bg-warning-line/40" style={{ insetInlineStart: 0, width: `${(30 / 365) * 100}%` }} />
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <span key={t} className="absolute top-6 h-3 w-px bg-border-strong" style={{ insetInlineStart: `${t * 100}%` }} />
        ))}
        {sorted.map((x, i) => {
          const st = docStatus(x.expiresAt, now)
          const p = Math.max(0, Math.min(1, (x.expiresAt - now) / span))
          const fam = st === "expired" ? "critical" : st === "expiring" ? "warning" : "success"
          const up = i % 2 === 0
          // Keep labels inside the card at both ends of the track.
          const edge = p < 0.12 ? "start" : p > 0.88 ? "end" : "mid"
          return (
            <span
              key={x.id}
              className={cn("absolute flex flex-col", edge === "start" ? "items-start" : edge === "end" ? "items-end -translate-x-full rtl:translate-x-full" : "items-center -translate-x-1/2 rtl:translate-x-1/2")}
              style={{ insetInlineStart: `${p * 100}%`, top: up ? 0 : 22 }}
            >
              {up && <span className={cn("mb-0.5 whitespace-nowrap text-[10.5px] font-medium", FAMILY_CLASS[fam].text)}>{DOC_LABEL[x.kind]}</span>}
              <span className={cn("size-3 rounded-full ring-2 ring-surface", FAMILY_CLASS[fam].dot, !up && "mt-[3px]")} />
              {!up && <span className={cn("mt-0.5 whitespace-nowrap text-[10.5px] font-medium", FAMILY_CLASS[fam].text)}>{DOC_LABEL[x.kind]}</span>}
              {p >= 1 && <span className="sr-only">beyond 12 months</span>}
            </span>
          )
        })}
      </div>
      <div className="num flex justify-between text-[10.5px] text-faint-foreground">
        <span>Now</span>
        <span>3 mo</span>
        <span>6 mo</span>
        <span>9 mo</span>
        <span>12 mo+</span>
      </div>
    </div>
  )
}
