"use client"

import Link from "next/link"
import { useMemo } from "react"
import { ArrowRight, PackageCheck, Search, Send, Truck } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, StatusStepper, ActivityCard, Timeline, neighbours, type TimelineItem } from "@/components/system/detail"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert, Shimmer } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { allStockRows } from "@/lib/data/selectors/metrics"
import { transferEta, transferReceived, transferUnits } from "@/lib/data/selectors/inventory"
import { TRANSFER_FLOW, type Family } from "@/lib/domain/status"
import { canonical } from "@/lib/domain/ids"
import { dispatchTransfer, receiveTransfer } from "@/lib/api"
import { useGeometry } from "@/lib/map/use-geometry"
import { lanePath, splitAt } from "./lane"
import { USERS } from "@/lib/data/seed/catalog"
import { cn } from "@/lib/utils"
import { CanButton } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))

export function TransferDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const geo = useGeometry()
  const ix = ix_(db, now)
  const t = ix.transfer.get(id)
  const canWrite = useCan("Transfers", "write")
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Transfers", href: "/stock-transfers" }, { label: id, copy: id }])
  const ids = useMemo(() => db.transfers.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!t)
    return (
      <Page>
        <EmptyState icon={Search} title={`Transfer ${id} doesn't exist`} description="It may have been created in another browser, or the link has a typo." action={<Button asChild><Link href={`/stock-transfers?transfers_q=${encodeURIComponent(raw)}`}><Search /> Search transfers</Link></Button>} />
      </Page>
    )

  const from = ix.warehouse.get(t.from)!
  const to = ix.warehouse.get(t.to)!
  const path = lanePath(geo, t.from, t.to)
  const eta = t.dispatchedAt ? transferEta(t) : null
  const progress = t.status === "completed" ? 1 : t.status === "in_transit" && t.dispatchedAt && eta ? Math.min(0.97, Math.max(0.03, (now - t.dispatchedAt) / (eta - t.dispatchedAt))) : 0
  const split = splitAt(path.coords, progress)
  const units = transferUnits(t)
  const rows = allStockRows(db, now)
  const avail = (sku: string, wh: string) => rows.find((r) => r.level.sku === sku && r.level.warehouse === wh)
  const overdue = t.status === "in_transit" && eta !== null && eta < now

  const lines =
    t.status === "draft"
      ? [{ id: "plan", coords: path.coords, color: "#876fe4", dashed: true }]
      : t.status === "completed"
        ? [{ id: "done", coords: path.coords, color: "#43b966" }]
        : t.status === "cancelled"
          ? [{ id: "x", coords: path.coords, color: "#86909b", dashed: true }]
          : [
              { id: "done", coords: split.done, color: "#0093eb" },
              { id: "ahead", coords: split.ahead, color: "#0093eb", dashed: true },
            ]

  const timeline: TimelineItem[] = [
    { id: "c", at: t.createdAt, title: "Created", detail: `${t.lines.length} SKU${t.lines.length === 1 ? "" : "s"} · ${f.number(units)} units`, family: "planned" as Family, actor: t.createdBy },
    ...(t.dispatchedAt ? [{ id: "d", at: t.dispatchedAt, title: `Dispatched from ${from.name}`, detail: "Transfer-out rows written to the ledger", family: "info" as Family, icon: Truck }] : []),
    ...(t.receivedAt ? [{ id: "r", at: t.receivedAt, title: `Received at ${to.name}`, detail: `${f.number(transferReceived(t))} units booked in`, family: "success" as Family, icon: PackageCheck }] : eta ? [{ id: "e", at: eta, title: overdue ? `Overdue at ${to.name}` : `Arriving at ${to.name}`, detail: `Due ${f.when(eta, now)} · receive it when the truck is unloaded`, family: (overdue ? "critical" : "info") as Family, future: !overdue }] : []),
  ]

  const primary =
    t.status === "draft" ? (
      <CanButton allowed={canWrite} reason="Your role can't dispatch transfers" onClick={() => dispatchTransfer(t)}>
        <Send /> Dispatch
      </CanButton>
    ) : t.status === "in_transit" ? (
      <CanButton allowed={canWrite} reason="Your role can't receive transfers" onClick={() => receiveTransfer(t)}>
        <PackageCheck /> Receive at {to.short}
      </CanButton>
    ) : null

  return (
    <Page>
      <PageHeader
        id={t.id}
        strike={t.status === "cancelled"}
        title={
          <span className="inline-flex items-center gap-2">
            {from.short} <ArrowRight className="size-6 text-muted-foreground rtl:-scale-x-100" aria-label="to" /> {to.short}
          </span>
        }
        badge={<StatusBadge vocab="transfer" status={t.status} size="md" />}
        meta={
          <>
            <span className="num">{f.number(units)} units</span>
            <MetaSep />
            <span>
              Created {f.when(t.createdAt, now)} by {USER_NAME.get(t.createdBy) ?? t.createdBy}
            </span>
            {t.note && (
              <>
                <MetaSep />
                <span>{t.note}</span>
              </>
            )}
          </>
        }
        actions={
          <>
            {primary}
            <RecordActions type="transfer" id={t.id} label={t.id} prev={prev} next={next} />
          </>
        }
      />

      {overdue && (
        <InlineAlert tone="critical" title={`Expected at ${to.name} ${f.when(eta!, now)} — not received`}>
          Check with the driver, then receive it here so the destination&apos;s stock is right.
        </InlineAlert>
      )}
      {t.status === "draft" && (
        <InlineAlert tone="info" title="Not dispatched yet">
          Nothing has moved. Dispatching writes transfer-out rows at {from.name} and puts the units in transit.
        </InlineAlert>
      )}

      {t.status !== "cancelled" && <StatusStepper vocab="transfer" flow={TRANSFER_FLOW} current={t.status} times={{ draft: t.createdAt, in_transit: t.dispatchedAt ?? undefined, completed: t.receivedAt ?? undefined }} />}

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <Card title="Lane" description={path.estimated ? "Estimated path" : "Road route from the committed network geometry"} flush>
            {geo ? (
            <RouteMap
              className="h-[300px] border-y"
              lines={lines}
              points={[
                { id: "from", lngLat: from.lngLat, kind: "warehouse", label: from.short },
                { id: "to", lngLat: to.lngLat, kind: "warehouse", label: to.short },
              ]}
              vehicle={t.status === "in_transit" ? { id: t.id.replace(/^TRF-\d{4}-/, "TRF "), type: "truck", lngLat: split.point, heading: split.heading, color: "#0093eb" } : null}
              label={`Transfer lane from ${from.name} to ${to.name}`}
            />
            ) : (
              <Shimmer className="h-[300px] rounded-none border-y" />
            )}
            <div className="grid grid-cols-2 gap-3 p-[var(--card-p)] sm:grid-cols-4">
              {(
                [
                  ["Distance", f.distance(path.meters)],
                  ["Drive time", f.duration(path.seconds / 60)],
                  [t.status === "completed" ? "Received" : "ETA", t.receivedAt ? f.when(t.receivedAt, now) : eta ? f.when(eta, now) : "On dispatch"],
                  ["Progress", t.status === "in_transit" ? f.percent0(progress) : t.status === "completed" ? "Arrived" : "Not moving"],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <p className="text-[12px] text-muted-foreground">{k}</p>
                  <p className={cn("num text-[14px] font-semibold", k === "ETA" && overdue && "text-critical-fg")}>{v}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Lines" description="What moves, and stock at both ends right now" flush>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-[13px]">
                <thead>
                  <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                    <th className="px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                    <th className="px-3 py-2 text-end font-medium">Qty</th>
                    <th className="px-3 py-2 text-end font-medium">Received</th>
                    <th className="px-3 py-2 text-end font-medium">Available at {from.short}</th>
                    <th className="px-[var(--card-p)] py-2 text-end font-medium">Available at {to.short}</th>
                  </tr>
                </thead>
                <tbody>
                  {t.lines.map((l) => {
                    const p = ix.product.get(l.sku)
                    const a = avail(l.sku, t.from)
                    const b = avail(l.sku, t.to)
                    return (
                      <tr key={l.sku} className="border-b last:border-0">
                        <td className="px-[var(--card-p)] py-2.5">
                          <div className="flex items-center gap-3">
                            {p && <ProductGlyph icon={p.icon} category={p.category} size={34} />}
                            <div className="min-w-0">
                              <EntityLink type="product" id={l.sku} className="block truncate font-medium text-foreground">
                                {p?.name ?? l.sku}
                              </EntityLink>
                              <span className="num text-[12px] text-muted-foreground">{l.sku}</span>
                            </div>
                          </div>
                        </td>
                        <td className="num px-3 text-end font-medium">{f.number(l.qty)}</td>
                        <td className={cn("num px-3 text-end", l.received >= l.qty ? "text-success-fg" : "text-muted-foreground")}>{t.status === "completed" ? f.number(l.received) : "—"}</td>
                        <td className="px-3 text-end">
                          <span className={cn("num", (a?.available ?? 0) < (t.status === "draft" ? l.qty : 0) && "text-critical-fg")}>{f.number(a?.available ?? 0)}</span>
                          {a && <StatusBadge vocab="stock" status={a.health} className="ms-2" />}
                        </td>
                        <td className="px-[var(--card-p)] text-end">
                          <span className="num">{f.number(b?.available ?? 0)}</span>
                          {b && <StatusBadge vocab="stock" status={b.health} className="ms-2" />}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {t.status === "draft" && t.lines.some((l) => (avail(l.sku, t.from)?.available ?? 0) < l.qty) && <p className="border-t px-[var(--card-p)] py-2.5 text-[12.5px] text-critical-fg">Some lines need more than {from.short} has available. Dispatching would take reserved stock.</p>}
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <Card title="Summary">
            <Facts
              rows={[
                ["From", <EntityLink key="f" type="warehouse" id={from.code}>{from.name}</EntityLink>],
                ["To", <EntityLink key="t" type="warehouse" id={to.code}>{to.name}</EntityLink>],
                ["Dispatched units", <span key="d" className="num">{t.dispatchedAt ? f.number(units) : "0"}</span>],
                ["Received units", <span key="r" className="num">{f.number(transferReceived(t))}</span>],
                ["In transit units", <span key="i" className="num">{t.status === "in_transit" ? f.number(units) : "0"}</span>],
                ["Value at cost", <span key="v" className="num">{f.money(t.lines.reduce((a, l) => a + l.qty * (ix.product.get(l.sku)?.cost ?? 0), 0))}</span>],
                ["Created by", USER_NAME.get(t.createdBy) ?? t.createdBy],
              ]}
            />
          </Card>
          <Card title="Movement">
            <Timeline items={timeline} />
          </Card>
          <Card title="Ledger rows">
            {(() => {
              const entries = db.ledger.filter((e) => e.ref.type === "transfer" && e.ref.id === t.id)
              if (!entries.length) return <p className="text-[13px] text-muted-foreground">No ledger rows yet — they&apos;re written on dispatch and on receipt.</p>
              return (
                <ul className="space-y-1.5 text-[12.5px]">
                  {entries.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2">
                      <span className="num text-muted-foreground">{e.id}</span>
                      <span>{e.qty < 0 ? `Out of ${ix.warehouse.get(e.warehouse)?.short}` : `Into ${ix.warehouse.get(e.warehouse)?.short}`}</span>
                      <span className={cn("num font-medium", e.qty < 0 ? "text-critical-fg" : "text-success-fg")}>
                        {e.qty > 0 ? "+" : "−"}
                        {f.number(Math.abs(e.qty))} {e.sku}
                      </span>
                    </li>
                  ))}
                </ul>
              )
            })()}
          </Card>
        </aside>
      </div>
      <ActivityCard type="transfer" id={t.id} />
    </Page>
  )
}
