"use client";

/** Hover card for a table on the map: status, party, time seated, server, check and the next booking. */
import { CalendarClock, StickyNote, Users } from "lucide-react";
import { useTranslations } from "next-intl";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { Money } from "@/components/domain/money";
import { TableStatusChip } from "@/components/domain/status-chip";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb, useNow } from "@/store/hooks";
import { useFloorUi } from "../floor-ui";
import { isOccupied, nextReservationByTable } from "../selectors";

export function TableTooltip({ width, height }: { width: number; height: number }) {
  const hover = useFloorUi((s) => s.hover);
  const t = useDb((d) => (hover ? d.tables[hover.id] : undefined));
  if (!hover || !t) return null;
  const W = 248;
  const left = hover.x + 16 + W > width ? hover.x - W - 12 : hover.x + 16;
  const top = Math.min(hover.y + 16, Math.max(8, height - 190));
  return (
    <div className="pointer-events-none absolute z-20 w-[248px] animate-rise rounded-lg border bg-popover p-3 text-sm shadow-lg" style={{ left: Math.max(8, left), top }} role="tooltip">
      <TooltipBody id={t.id} />
    </div>
  );
}

function TooltipBody({ id }: { id: string }) {
  const tf = useTranslations("floor");
  const fmt = useFormat();
  const l = useL();
  const t = useDb((d) => d.tables[id]);
  const zone = useDb((d) => d.zones[t.zoneId]);
  const server = useDb((d) => (t.serverId ? d.staff[t.serverId] : undefined));
  const order = useDb((d) => (t.currentOrderId ? d.orders[t.currentOrderId] : undefined));
  const main = useDb((d) => (t.mergedInto ? d.tables[t.mergedInto] : undefined));
  const reservations = useDb((d) => d.reservations);
  const now = useNow(30_000);
  const rsv = now ? nextReservationByTable({ reservations }, now, 240).get(t.id) : undefined;
  const busy = isOccupied(t) && !t.mergedInto;
  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-semibold tabular-nums">{fmt.digits(t.code)}</div>
          <div className="truncate text-xs text-muted-foreground">
            {l.t(zone?.name)} · {tf("seatsRange", { min: fmt.integer(t.minParty), max: fmt.integer(t.maxParty) })}
          </div>
        </div>
        <TableStatusChip status={t.status} size="sm" />
      </div>
      {main ? <p className="text-xs text-muted-foreground">{tf("mergedWith", { table: fmt.digits(main.code) })}</p> : null}
      {busy ? (
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Users className="size-3.5" />
            {tf("panel.guests")}
          </dt>
          <dd className="text-end tabular-nums">{fmt.integer(t.guests ?? 0)}</dd>
          <dt className="text-muted-foreground">{tf("panel.seated")}</dt>
          <dd className="text-end">
            <ElapsedTimer since={t.seatedAt} warn={60} late={90} format="minutes" />
          </dd>
          {server ? (
            <>
              <dt className="text-muted-foreground">{tf("panel.server")}</dt>
              <dd className="truncate text-end">{l.name(server)}</dd>
            </>
          ) : null}
          {order ? (
            <>
              <dt className="text-muted-foreground">{tf("panel.check")}</dt>
              <dd className="text-end font-semibold">
                <Money value={order.totals.total} />
              </dd>
            </>
          ) : null}
        </dl>
      ) : null}
      {rsv ? (
        <p className="flex items-center gap-1.5 rounded-md bg-chip-info px-2 py-1 text-xs text-chip-info-foreground">
          <CalendarClock className="size-3.5 shrink-0" />
          <span className="truncate">
            {tf("tooltip.next", { time: fmt.time(rsv.startAt), name: l.fa ? rsv.guestNameFa ?? rsv.guestName : rsv.guestName, n: rsv.partySize })}
          </span>
        </p>
      ) : null}
      {t.note ? (
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <StickyNote className="mt-0.5 size-3.5 shrink-0" />
          <span className="line-clamp-2">{t.note}</span>
        </p>
      ) : null}
      <p className="text-[11px] text-muted-foreground">{tf("tooltip.hint")}</p>
    </div>
  );
}
