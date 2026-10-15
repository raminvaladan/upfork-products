"use client";

import { Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useCan } from "@/components/domain/can";
import { useFormat, useL } from "@/hooks/use-format";
import { conflictsFor, endMs, holds, startMs } from "@/lib/reservations";
import { iso, MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { DiningTable, Reservation } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb } from "@/store/hooks";
import { blockStyle, RsvIcons, useRsvName } from "./rsv-bits";

const SLOT = 15 * MIN;
const SLOT_W = 28;
const ROW_H = 46;
const COL_W = 132;

type Drag = { id: string; mode: "move" | "resize"; start: number; durationMin: number; tableIds: string[]; clash: Reservation | null; moved: boolean };

/**
 * The day as a Gantt chart: a row per table (grouped by zone), 15-minute columns across opening hours. Drag a
 * booking to move it (time, or table for single-table bookings), drag its end to change the length; a move that
 * would overlap another booking turns red and is refused. Arrow keys do the same for a focused booking.
 */
export function Timeline({ list, window: win, now, onOpen, onNew }: { list: Reservation[]; window: { open: number; close: number }; now: number; onOpen: (r: Reservation) => void; onNew: (at: number, tableId: string) => void }) {
  const t = useTranslations("reservations");
  const fmt = useFormat();
  const l = useL();
  const rtl = useLocale() === "fa";
  const name = useRsvName();
  const { can } = useCan();
  const editable = can("reservations", "edit");
  const tables = useDb((d) => d.tables);
  const zones = useDb((d) => d.zones);
  const buffer = useDb((d) => d.settings.reservations.bufferMin);
  const scroller = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<{ drag: Drag; x0: number; r: Reservation } | null>(null);

  const slots = Math.ceil((win.close - win.open) / SLOT);
  const width = slots * SLOT_W;
  const rows = useMemo(() => {
    const byZone = new Map<string, DiningTable[]>();
    for (const tb of Object.values(tables)) {
      if (tb.shape === "bar") continue;
      byZone.set(tb.zoneId, [...(byZone.get(tb.zoneId) ?? []), tb]);
    }
    return Object.values(zones)
      .filter((z) => byZone.has(z.id))
      .map((z) => ({ zone: z, tables: byZone.get(z.id)!.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true })) }));
  }, [tables, zones]);
  const byTable = useMemo(() => {
    const m = new Map<string, Reservation[]>();
    for (const r of list) for (const id of r.tableIds) m.set(id, [...(m.get(id) ?? []), r]);
    return m;
  }, [list]);

  const x = (ms: number) => ((ms - win.open) / SLOT) * SLOT_W;
  const showNow = now >= win.open && now <= win.close;

  // Open at "now" (today) or at the start of dinner service.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const at = showNow ? x(now) - 220 : x(win.open + (18 * 60 - new Date(win.open).getHours() * 60 - new Date(win.open).getMinutes()) * MIN) - 40;
    el.scrollLeft = (rtl ? -1 : 1) * Math.max(0, at);
    // Only when the day changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [win.open, rtl]);

  const clashOf = (id: string, start: number, durationMin: number, tableIds: string[]) => conflictsFor(getDb().reservations, { tableIds, start, durationMin, excludeId: id }, buffer)[0] ?? null;

  const commit = async (r: Reservation, d: Drag) => {
    if (d.clash) {
      toast.error(t("timeline.blocked", { name: name(d.clash), time: fmt.time(d.clash.startAt) }));
      return;
    }
    const to: { startAt?: string; tableIds?: string[]; durationMin?: number } = {};
    if (d.start !== startMs(r)) to.startAt = iso(d.start);
    if (d.tableIds.join() !== r.tableIds.join()) to.tableIds = d.tableIds;
    if (d.durationMin !== r.durationMin) to.durationMin = d.durationMin;
    if (!Object.keys(to).length) return;
    try {
      await api.reservations.move(r.id, to);
      const codes = d.tableIds.map((id) => tables[id]?.code).join(" + ");
      toast.success(to.durationMin && !to.startAt && !to.tableIds ? t("timeline.resized", { code: r.code, minutes: fmt.integer(d.durationMin) }) : t("timeline.moved", { code: r.code, table: codes, time: fmt.time(d.start) }));
    } catch {
      toast.error(t("toast.conflict"));
    }
  };

  const canMove = (r: Reservation) => editable && ["pending", "confirmed", "arrived"].includes(r.status);
  const canResize = (r: Reservation) => editable && ["pending", "confirmed", "arrived", "seated"].includes(r.status);

  const onDown = (e: React.PointerEvent, r: Reservation, mode: Drag["mode"]) => {
    if (e.button !== 0 || (mode === "move" ? !canMove(r) : !canResize(r))) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const d: Drag = { id: r.id, mode, start: startMs(r), durationMin: r.durationMin, tableIds: r.tableIds, clash: null, moved: false };
    dragRef.current = { drag: d, x0: e.clientX, r };
  };
  const onMove = (e: React.PointerEvent) => {
    const cur = dragRef.current;
    if (!cur) return;
    const { r } = cur;
    const dx = (e.clientX - cur.x0) * (rtl ? -1 : 1);
    const steps = Math.round(dx / SLOT_W);
    let { start, durationMin, tableIds } = { start: startMs(r), durationMin: r.durationMin, tableIds: r.tableIds };
    if (cur.drag.mode === "resize") durationMin = Math.max(30, r.durationMin + steps * 15);
    else {
      start = Math.min(Math.max(win.open, startMs(r) + steps * SLOT), win.close - SLOT * 2);
      if (r.tableIds.length === 1) {
        const row = document.elementsFromPoint(e.clientX, e.clientY).map((el) => (el as HTMLElement).closest?.("[data-row]") as HTMLElement | null).find(Boolean);
        const tid = row?.dataset.row;
        if (tid && tables[tid] && tables[tid].maxParty >= r.partySize) tableIds = [tid];
      }
    }
    const moved = Math.abs(e.clientX - cur.x0) > 3 || tableIds[0] !== r.tableIds[0];
    if (!moved && !cur.drag.moved) return;
    const next: Drag = { ...cur.drag, start, durationMin, tableIds, moved: true, clash: clashOf(r.id, start, durationMin, tableIds) };
    cur.drag = next;
    setDrag(next);
  };
  const onUp = (r: Reservation) => {
    const cur = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    if (!cur || !cur.drag.moved) return onOpen(r);
    void commit(r, cur.drag);
  };
  const onKey = (e: React.KeyboardEvent, r: Reservation) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return onOpen(r);
    }
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (dir && canMove(r)) {
      e.preventDefault();
      const start = startMs(r) + dir * (rtl ? -1 : 1) * SLOT;
      void commit(r, { id: r.id, mode: "move", start, durationMin: r.durationMin, tableIds: r.tableIds, moved: true, clash: clashOf(r.id, start, r.durationMin, r.tableIds) });
    }
    const vert = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (vert && canMove(r) && r.tableIds.length === 1) {
      e.preventDefault();
      const flat = rows.flatMap((g) => g.tables);
      const i = flat.findIndex((x) => x.id === r.tableIds[0]);
      const ahead = vert > 0 ? flat.slice(i + 1) : flat.slice(0, i).reverse();
      const target = ahead.find((x) => x.maxParty >= r.partySize);
      if (target) void commit(r, { id: r.id, mode: "move", start: startMs(r), durationMin: r.durationMin, tableIds: [target.id], moved: true, clash: clashOf(r.id, startMs(r), r.durationMin, [target.id]) });
    }
  };

  const hourMarks = useMemo(() => {
    const out: { at: number; label: boolean }[] = [];
    const first = Math.ceil(win.open / (30 * MIN)) * 30 * MIN;
    for (let at = first; at <= win.close; at += 30 * MIN) out.push({ at, label: new Date(at).getMinutes() === 0 });
    return out;
  }, [win.open, win.close]);

  const emptyClick = (e: React.MouseEvent<HTMLDivElement>, tableId: string) => {
    if (!can("reservations", "create")) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const off = rtl ? rect.right - e.clientX : e.clientX - rect.left;
    const slot = Math.floor(off / SLOT_W);
    onNew(win.open + slot * SLOT, tableId);
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div ref={scroller} className="relative max-h-[calc(100svh-16.5rem)] min-h-80 overflow-auto overscroll-contain" onPointerMove={onMove}>
        <div className="relative" style={{ width: width + COL_W }}>
          {/* Time ruler */}
          <div className="sticky top-0 z-20 flex h-9 border-b bg-card/95 backdrop-blur">
            <div className="sticky start-0 z-10 flex shrink-0 items-center border-e bg-card px-3 text-xs font-medium text-muted-foreground" style={{ width: COL_W }}>
              {t("timeline.table")}
            </div>
            <div className="relative" style={{ width }}>
              {hourMarks.map((m) =>
                m.label && !(showNow && Math.abs(x(m.at) - x(now)) < 40) ? (
                  <span key={m.at} className="absolute top-2 -translate-x-1/2 text-[11px] font-medium text-muted-foreground tabular-nums rtl:translate-x-1/2" style={{ insetInlineStart: x(m.at) }}>
                    {fmt.time(m.at)}
                  </span>
                ) : null,
              )}
              {showNow ? (
                <span className="absolute top-1.5 z-10 -translate-x-1/2 rounded-full bg-destructive px-1.5 py-px text-[10px] font-bold text-destructive-foreground tabular-nums rtl:translate-x-1/2" style={{ insetInlineStart: x(now) }}>
                  {fmt.time(now)}
                </span>
              ) : null}
            </div>
          </div>

          {/* Grid lines and the now-line, behind the rows */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 z-0" style={{ insetInlineStart: COL_W, width }}>
            {hourMarks.map((m) => (
              <span key={m.at} className={cn("absolute inset-y-0 w-px", m.label ? "bg-border" : "bg-border/45")} style={{ insetInlineStart: x(m.at) }} />
            ))}
            {showNow ? <span className="absolute inset-y-0 z-10 w-0.5 bg-destructive/80 shadow-[0_0_0_3px_color-mix(in_oklch,var(--destructive)_15%,transparent)]" style={{ insetInlineStart: x(now) }} /> : null}
          </div>

          {rows.map(({ zone, tables: list }) => (
            <section key={zone.id} aria-label={l.t(zone.name)}>
              <div className="relative z-10 flex h-7 items-center border-b bg-muted" style={{ width: COL_W + width }}>
                <span className="sticky start-0 flex items-center gap-2 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  <span className="size-2 rounded-full" style={{ background: zone.color }} />
                  {l.t(zone.name)}
                </span>
              </div>
              {list.map((tb) => (
                <div key={tb.id} className="flex border-b last:border-b-0" style={{ height: ROW_H }}>
                  <div className="sticky start-0 z-10 flex shrink-0 items-center justify-between gap-2 border-e bg-card px-3" style={{ width: COL_W }}>
                    <span className="font-mono text-sm font-semibold" dir="ltr">
                      {tb.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                      <Users className="size-3" />
                      {fmt.integer(tb.seats)}
                    </span>
                  </div>
                  <div data-row={tb.id} className={cn("relative cursor-cell", drag?.mode === "move" && drag.tableIds.includes(tb.id) && "bg-accent/40")} style={{ width }} onClick={(e) => e.target === e.currentTarget && emptyClick(e, tb.id)}>
                    {(byTable.get(tb.id) ?? []).map((r) => {
                      const ghosting = drag?.id === r.id;
                      return (
                        <Block
                          key={r.id}
                          r={r}
                          left={x(startMs(r))}
                          w={(r.durationMin / 15) * SLOT_W}
                          faded={ghosting || !holds(r)}
                          movable={canMove(r)}
                          resizable={canResize(r)}
                          label={name(r)}
                          onDown={onDown}
                          onUp={onUp}
                          onKey={onKey}
                          time={fmt.time(r.startAt)}
                          end={fmt.time(endMs(r))}
                        />
                      );
                    })}
                    {drag && drag.tableIds.includes(tb.id) ? <Ghost drag={drag} left={x(drag.start)} w={(drag.durationMin / 15) * SLOT_W} /> : null}
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
      <p className="border-t bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{t("timeline.hint")}</p>
    </div>
  );
}

function Block({
  r,
  left,
  w,
  faded,
  movable,
  resizable,
  label,
  time,
  end,
  onDown,
  onUp,
  onKey,
}: {
  r: Reservation;
  left: number;
  w: number;
  faded: boolean;
  movable: boolean;
  resizable: boolean;
  label: string;
  time: string;
  end: string;
  onDown: (e: React.PointerEvent, r: Reservation, mode: "move" | "resize") => void;
  onUp: (r: Reservation) => void;
  onKey: (e: React.KeyboardEvent, r: Reservation) => void;
}) {
  const t = useTranslations("reservations");
  const ts = useTranslations("data.reservationStatus");
  const fmt = useFormat();
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${label}, ${t("party", { count: r.partySize })}, ${time}–${end}, ${ts(r.status)}`}
      onPointerDown={(e) => onDown(e, r, "move")}
      onPointerUp={() => onUp(r)}
      onKeyDown={(e) => onKey(e, r)}
      className={cn(
        "group/block absolute top-1 bottom-1 z-[1] flex min-w-0 items-center gap-1.5 overflow-hidden rounded-md border px-2 text-start text-xs shadow-xs outline-none select-none focus-visible:ring-2 focus-visible:ring-ring",
        blockStyle[r.status],
        movable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        faded && "opacity-45",
      )}
      style={{ insetInlineStart: left + 1, width: Math.max(w - 2, 18), touchAction: movable ? "none" : undefined }}
      title={`${label} · ${time}–${end}`}
    >
      <span className="min-w-0 flex-1 truncate font-semibold">{label}</span>
      <span className="shrink-0 font-semibold tabular-nums opacity-80">{fmt.integer(r.partySize)}</span>
      <RsvIcons r={r} max={2} className="shrink-0 opacity-90" />
      {resizable ? (
        <span
          aria-hidden
          onPointerDown={(e) => onDown(e, r, "resize")}
          className="absolute inset-y-0 end-0 w-2 cursor-ew-resize rounded-e-md opacity-0 transition-opacity group-hover/block:bg-foreground/15 group-hover/block:opacity-100"
        />
      ) : null}
    </div>
  );
}

function Ghost({ drag, left, w }: { drag: Drag; left: number; w: number }) {
  const fmt = useFormat();
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-1 bottom-1 z-[2] flex items-center rounded-md border-2 px-2 text-xs font-semibold shadow-lg",
        drag.clash ? "border-destructive bg-chip-danger text-chip-danger-foreground" : "border-primary bg-accent text-accent-foreground",
      )}
      style={{ insetInlineStart: left + 1, width: Math.max(w - 2, 18) }}
    >
      <span className="truncate tabular-nums">
        {fmt.time(drag.start)}–{fmt.time(drag.start + drag.durationMin * MIN)}
      </span>
    </div>
  );
}
