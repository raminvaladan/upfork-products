"use client";

/**
 * One table on the live map: shape and chairs (filled for seated guests), status colours that cross-fade,
 * the bill-requested plum pulse, the "reserved soon" lapis badge, a centre label (code, seated timer,
 * server initials and check total as zoom allows) and the party token you can drag to another table.
 * It is a keyboard button: Tab reaches it, Enter opens the table panel.
 */
import { useTranslations } from "next-intl";
import { memo, useState, type PointerEvent as ReactPointerEvent } from "react";
import { initials } from "@/components/domain/person-avatar";
import { useFormat, useL } from "@/hooks/use-format";
import type { DiningTable, Reservation, TableStatus } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { aabb } from "../geometry";
import { isOccupied } from "../selectors";
import { PulseRing, TableBody, TableRing, tableCenter } from "./table-node";

export type LiveTableProps = {
  t: DiningTable;
  status: TableStatus;
  detail: 1 | 2 | 3;
  rsv?: Reservation;
  preview?: boolean;
  projected?: boolean;
  dimmed?: boolean;
  candidate?: boolean;
  picked?: boolean;
  dropTarget?: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null, e?: ReactPointerEvent) => void;
  onFocusTable: (t: DiningTable) => void;
  onTokenDown?: (id: string, e: ReactPointerEvent) => void;
};

function SeatedClock({ since, x, y, size }: { since: string; x: number; y: number; size: number }) {
  const now = useNow(1000);
  const fmt = useFormat();
  const mins = now ? (now - new Date(since).getTime()) / 60_000 : 0;
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight={500} className="tabular-nums" fill={mins > 90 ? "var(--destructive-ink)" : "var(--muted-foreground)"}>
      {now ? fmt.clock(Math.max(0, mins * 60)) : ""}
    </text>
  );
}

export const LiveTable = memo(function LiveTable(p: LiveTableProps) {
  const { t, status, detail } = p;
  const ts = useTranslations("data.tableStatus");
  const tf = useTranslations("floor");
  const fmt = useFormat();
  const l = useL();
  const server = useDb((d) => (t.serverId ? d.staff[t.serverId] : undefined));
  const total = useDb((d) => (t.currentOrderId ? d.orders[t.currentOrderId]?.totals.total : undefined));
  const [focused, setFocused] = useState(false);
  const live = !p.preview;
  const busy = live && isOccupied(t) && !t.mergedInto;
  const c = tableCenter(t);
  const box = aabb(t);
  const small = Math.min(t.w, t.h) < 80;
  const bar = t.shape === "bar";
  const showClock = busy && !!t.seatedAt && !bar;
  const showMeta = busy && !bar && (detail === 3 || (detail === 2 && !small));
  const lines = 1 + (showClock ? 1 : 0) + (showMeta ? 1 : 0);
  const top = -((15 + 12.5 * (lines - 1)) / 2) + 7.5;
  const meta = [server ? initials(server.name) : null, total ? fmt.money(total, { compact: total >= 100_000 }) : null].filter(Boolean).join(" · ");
  const name = [
    fmt.digits(t.code),
    ts(status),
    busy && t.guests ? tf("guestsShort", { n: t.guests }) : null,
    busy && t.seatedAt ? tf("seatedAt", { time: fmt.time(t.seatedAt) }) : null,
    busy && server ? l.name(server) : null,
    p.rsv ? tf("reservedAt", { time: fmt.time(p.rsv.startAt) }) : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={name}
      data-table={t.id}
      className="cursor-pointer outline-none"
      onClick={() => p.onOpen(t.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          p.onOpen(t.id);
        }
      }}
      onFocus={() => {
        setFocused(true);
        p.onFocusTable(t);
      }}
      onBlur={() => setFocused(false)}
      onPointerEnter={(e) => e.pointerType === "mouse" && p.onHover(t.id, e)}
      onPointerMove={(e) => e.pointerType === "mouse" && p.onHover(t.id, e)}
      onPointerLeave={() => p.onHover(null)}
    >
      <TableBody t={t} status={status} guests={busy || (p.projected && isOccupied(t)) ? t.guests : 0} dimmed={p.dimmed || p.projected} selected={p.picked} pulse={live && status === "bill_requested"}>
        {p.candidate ? <PulseRing t={t} /> : null}
        {p.dropTarget ? <PulseRing t={t} color="var(--primary-ink)" /> : null}
        {focused ? <TableRing t={t} gap={p.picked ? 11 : 7} stroke="var(--ring)" width={3} /> : null}
      </TableBody>

      <g transform={`translate(${c.x} ${c.y})`} pointerEvents="none" opacity={p.dimmed ? 0.45 : 1}>
        <g style={{ transform: "scale(var(--ls, 1))" }}>
          <text y={top} textAnchor="middle" dominantBaseline="central" fontSize={bar ? 9.5 : 14} fontWeight={700} fill="var(--foreground)" className="tabular-nums">
            {fmt.digits(t.code)}
          </text>
          {showClock ? <SeatedClock since={t.seatedAt!} x={0} y={top + 14} size={11.5} /> : null}
          {showMeta && meta ? (
            <text y={top + 14 + (showClock ? 12.5 : 0)} textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight={600} fill="var(--foreground)" opacity="0.75" className="tabular-nums">
              {fmt.digits(meta)}
            </text>
          ) : null}
        </g>
      </g>

      {p.rsv && (status === "reserved" || p.preview) ? (
        <g transform={`translate(${c.x} ${box.minY})`} pointerEvents="none">
          <g style={{ transform: "scale(var(--ls, 1))" }}>
            <rect x={-22} y={-8.5} width={44} height={17} rx={8.5} fill="var(--chip-info)" stroke="var(--info)" strokeWidth={1} />
            <text textAnchor="middle" dominantBaseline="central" fontSize={10.5} fontWeight={650} fill="var(--info-ink)" className="tabular-nums">
              {fmt.time(p.rsv.startAt)}
            </text>
          </g>
        </g>
      ) : null}

      {busy && t.guests && p.onTokenDown ? (
        <g
          transform={`translate(${box.maxX - 3} ${box.minY + 3})`}
          data-nopan
          className="cursor-grab active:cursor-grabbing"
          onPointerDown={(e) => {
            e.stopPropagation();
            p.onTokenDown?.(t.id, e);
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <g style={{ transform: "scale(var(--ls, 1))" }}>
            <circle r={10.5} fill="var(--foreground)" stroke="var(--card)" strokeWidth={2} />
            <text textAnchor="middle" dominantBaseline="central" fontSize={10.5} fontWeight={700} fill="var(--background)" className="tabular-nums">
              {fmt.digits(t.guests)}
            </text>
          </g>
          <title>{tf("map.dragParty")}</title>
        </g>
      ) : null}
    </g>
  );
});
