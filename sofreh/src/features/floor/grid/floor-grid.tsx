"use client";

/** Grid view: a card per table (chair drawing on its floor, status, timer, server, check, next booking), by zone. */
import { CalendarClock, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { memo, useMemo } from "react";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { TableStatusChip } from "@/components/domain/status-chip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { DiningTable, Reservation, Zone } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { isOccupied, nextReservationByTable, sortedZones } from "../selectors";
import { ChairDiagram } from "./chair-diagram";

const TableCard = memo(function TableCard({ t, zone, rsv, onOpen, candidate }: { t: DiningTable; zone?: Zone; rsv?: Reservation; onOpen: (id: string) => void; candidate?: boolean }) {
  const tf = useTranslations("floor");
  const fmt = useFormat();
  const l = useL();
  const server = useDb((d) => (t.serverId ? d.staff[t.serverId] : undefined));
  const total = useDb((d) => (t.currentOrderId ? d.orders[t.currentOrderId]?.totals.total : undefined));
  const busy = isOccupied(t) && !t.mergedInto;
  return (
    <button
      type="button"
      onClick={() => onOpen(t.id)}
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border bg-card text-start shadow-xs transition-[box-shadow,border-color,transform] duration-200 ease-[var(--ease-soft)] hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring",
        t.status === "bill_requested" && "border-plum/50",
        candidate && "ring-2 ring-success",
      )}
    >
      <div className="relative border-b">
        <ChairDiagram t={t} status={t.status} floor={zone?.floor} className="h-24 w-full" />
        <span className="absolute start-2.5 top-2 rounded-md bg-card/90 px-1.5 py-0.5 text-sm font-semibold tabular-nums shadow-xs">{fmt.digits(t.code)}</span>
        {busy && t.guests ? (
          <span className="absolute end-2.5 top-2 flex items-center gap-1 rounded-full bg-foreground px-2 py-0.5 text-[11px] font-semibold text-background tabular-nums">
            <Users className="size-3" />
            {fmt.integer(t.guests)}
          </span>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center justify-between gap-2">
          <TableStatusChip status={t.status} size="sm" />
          {busy ? <ElapsedTimer since={t.seatedAt} warn={60} late={90} format="minutes" className="text-xs font-medium" /> : <span className="text-xs text-muted-foreground">{tf("seatsRange", { min: fmt.integer(t.minParty), max: fmt.integer(t.maxParty) })}</span>}
        </div>
        {busy ? (
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-1.5">
              {server ? <PersonAvatar name={server.name} seed={server.id} size="xs" /> : null}
              <span className="truncate text-muted-foreground">{server ? l.name(server) : "—"}</span>
            </span>
            {total ? <Money value={total} className="font-semibold" /> : null}
          </div>
        ) : null}
        {rsv ? (
          <span className="mt-auto flex items-center gap-1.5 self-start rounded-full bg-chip-info px-2 py-0.5 text-[11px] font-medium text-chip-info-foreground">
            <CalendarClock className="size-3" />
            <span className="truncate">{tf("grid.reservation", { time: fmt.time(rsv.startAt), name: l.fa ? rsv.guestNameFa ?? rsv.guestName : rsv.guestName, n: rsv.partySize })}</span>
          </span>
        ) : null}
      </div>
    </button>
  );
});

export function FloorGrid({ zone, onOpen, candidates }: { zone: string; onOpen: (id: string) => void; candidates?: Set<string> | null }) {
  const l = useL();
  const zones = useDb((d) => d.zones);
  const tables = useDb((d) => d.tables);
  const reservations = useDb((d) => d.reservations);
  const now = useNow(30_000);
  const soon = useMemo(() => (now ? nextReservationByTable({ reservations }, now, 180) : new Map<string, Reservation>()), [reservations, now]);
  const groups = sortedZones(zones)
    .filter((z) => zone === "all" || z.id === zone)
    .map((z) => ({ z, list: Object.values(tables).filter((t) => t.zoneId === z.id).sort((a, b) => a.code.localeCompare(b.code, "en", { numeric: true })) }))
    .filter((g) => g.list.length);
  return (
    <div className="space-y-6">
      {groups.map(({ z, list }) => (
        <section key={z.id} aria-labelledby={`zone-${z.id}`}>
          {zone === "all" ? (
            <h2 id={`zone-${z.id}`} className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <span className="size-2 rounded-full" style={{ background: z.color }} aria-hidden />
              {l.t(z.name)}
            </h2>
          ) : null}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {list.map((t) => (
              <TableCard key={t.id} t={t} zone={z} rsv={soon.get(t.id)} onOpen={onOpen} candidate={candidates?.has(t.id)} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
