"use client";

import { AlertTriangle, CalendarClock, ChevronLeft, ChevronRight, Copy, Megaphone, Plus, TrendingUp } from "lucide-react";
import { parseAsBoolean, parseAsString, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { toast } from "sonner";
import { Sparkline } from "@/components/charts/sparkline";
import { Guard, useCan } from "@/components/domain/can";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useOrderIndex } from "@/features/analytics/use-analytics";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { dateKey, dayStart, iso, MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { RoleKey, ScheduledShift, StaffMember } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { addDays, conflictsOf, dayOf, forecastWeek, LABOUR_TARGET, MAX_WEEK_HOURS, shiftHours, weekStartMs, type Conflict } from "./lib";
import { RoleBadge } from "./team-bits";

export function ScheduleView() {
  return (
    <Ready fallback={<Skeleton className="h-[34rem] w-full" />}>
      <Guard resource="schedule">
        <Body />
      </Guard>
    </Ready>
  );
}

const ROLE_ORDER: (RoleKey | "custom")[] = ["owner", "manager", "chef", "bartender", "cashier", "host", "waiter", "custom"];
/** Pixels of drag per 15 minutes when pulling a shift's edge. */
const PX_PER_STEP = 7;

type Drag = { id: string; mode: "move" | "start" | "end"; x: number; y: number; dx: number; dy: number; target?: string; steps: number };
type Edit = { id?: string; staffId: string; day: number; from: number; to: number; stationId?: string };

function Body() {
  const t = useTranslations("team.schedule");
  const tt = useTranslations("team");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const now = useNow(60_000);
  const history = useHistory(true);
  const idx = useOrderIndex();
  const weekStart = useDb((d) => d.settings.weekStart[fmt.locale]);
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const stations = useDb((d) => d.stations);
  const schedule = useDb((d) => d.schedule);
  const [q, set] = useQueryStates({ week: parseAsString, overlay: parseAsBoolean.withDefault(true) }, { history: "replace", scroll: false });
  const thisWeek = weekStartMs(now, weekStart);
  const from = q.week ? weekStartMs(dayStart(q.week).getTime(), weekStart) : thisWeek;
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(from, i)), [from]);
  const today = dayOf(now);
  const editable = can("schedule", "edit");

  const shifts = useMemo(() => Object.values(schedule).filter((s) => Date.parse(s.start) >= from && Date.parse(s.start) < addDays(from, 7)), [schedule, from]);
  const conflicts = useMemo(() => conflictsOf(shifts, staff), [shifts, staff]);
  const forecast = useMemo(() => (history === "ready" ? forecastWeek(idx, from, now, shifts, staff) : null), [history, idx, from, now, shifts, staff]);
  const drafts = shifts.filter((s) => !s.published).length;
  const conflictCount = conflicts.shifts.size + conflicts.overHours.size;

  const groups = useMemo(() => {
    const scheduled = new Set(shifts.map((s) => s.staffId));
    const people = Object.values(staff).filter((s) => s.status === "active" || scheduled.has(s.id));
    const byRole = new Map<string, StaffMember[]>();
    for (const p of people) byRole.set(p.roleId, [...(byRole.get(p.roleId) ?? []), p]);
    return [...byRole.entries()]
      .map(([roleId, list]) => ({ role: roles[roleId], list: list.sort((a, b) => a.name.localeCompare(b.name)) }))
      .filter((g) => g.role)
      .sort((a, b) => ROLE_ORDER.indexOf(a.role.key) - ROLE_ORDER.indexOf(b.role.key));
  }, [staff, roles, shifts]);

  const cell = useMemo(() => {
    const m = new Map<string, ScheduledShift[]>();
    for (const s of shifts) {
      const k = `${s.staffId}|${dayOf(s.start)}`;
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [shifts]);
  const hoursOf = (id: string) => shifts.filter((s) => s.staffId === id).reduce((a, s) => a + shiftHours(s), 0);

  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const [edit, setEdit] = useState<Edit | null>(null);
  const rtl = l.fa;

  const update = (d: Drag | null) => {
    dragRef.current = d;
    setDrag(d);
  };
  const live = (s: ScheduledShift) => {
    if (!drag || drag.id !== s.id || drag.mode === "move" || !drag.steps) return { start: s.start, end: s.end };
    const delta = drag.steps * 15 * MIN;
    const start = Date.parse(s.start) + (drag.mode === "start" ? delta : 0);
    const end = Date.parse(s.end) + (drag.mode === "end" ? delta : 0);
    return { start: iso(start), end: iso(end) };
  };

  const open = (s: ScheduledShift) => setEdit({ id: s.id, staffId: s.staffId, day: dayOf(s.start), from: minutesIn(s.start), to: minutesIn(s.end, dayOf(s.start)), stationId: s.stationId });

  const onDown = (e: RPointerEvent, s: ScheduledShift, mode: Drag["mode"]) => {
    if (!editable || e.button !== 0 || Date.parse(s.end) < now) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    update({ id: s.id, mode, x: e.clientX, y: e.clientY, dx: 0, dy: 0, steps: 0 });
  };
  const onMove = (e: RPointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (d.mode === "move") {
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => (el as HTMLElement).dataset?.cell) as HTMLElement | undefined;
      update({ ...d, dx, dy, target: hit?.dataset.cell });
    } else {
      const logical = rtl ? -dx : dx;
      update({ ...d, dx, dy, steps: Math.round(logical / PX_PER_STEP) });
    }
  };
  const onUp = async (s: ScheduledShift) => {
    const d = dragRef.current;
    update(null);
    if (!d) return;
    const moved = Math.abs(d.dx) + Math.abs(d.dy) > 4;
    if (!moved) {
      open(s);
      return;
    }
    try {
      if (d.mode === "move") {
        if (!d.target) return;
        const [staffId, dayStr] = d.target.split("|");
        const day = Number(dayStr);
        if (staffId === s.staffId && day === dayOf(s.start)) return;
        const delta = Math.round((day - dayOf(s.start)) / 86_400_000);
        const shiftDay = (at: string) => {
          const x = new Date(at);
          return iso(new Date(x.getFullYear(), x.getMonth(), x.getDate() + delta, x.getHours(), x.getMinutes()));
        };
        await api.schedule.update(s.id, { staffId, start: shiftDay(s.start), end: shiftDay(s.end), stationId: staffId === s.staffId ? s.stationId : staff[staffId]?.stationIds[0] });
        toast.success(t("moved"));
      } else if (d.steps) {
        const delta = d.steps * 15 * MIN;
        const start = Date.parse(s.start) + (d.mode === "start" ? delta : 0);
        const end = Date.parse(s.end) + (d.mode === "end" ? delta : 0);
        if (end - start < 2 * 60 * MIN || start < dayOf(s.start) + 6 * 60 * MIN || end > dayOf(s.start) + 26 * 60 * MIN) return;
        await api.schedule.update(s.id, { start: iso(start), end: iso(end) });
        toast.success(t("resized", { from: fmt.time(start), to: fmt.time(end) }));
      }
    } catch {
      toast.error(tt("failed"));
    }
  };

  const weekHours = shifts.reduce((a, s) => a + shiftHours(s), 0);
  const weekLabour = forecast?.reduce((a, d) => a + d.labour, 0) ?? 0;
  const weekSales = forecast?.reduce((a, d) => a + (d.actual !== null && d.day < today ? d.actual : d.forecast), 0) ?? 0;
  const pctTone = (p: number) => (p > LABOUR_TARGET ? "bg-chip-warning text-chip-warning-foreground" : "bg-chip-success text-chip-success-foreground");
  const cols = "grid-cols-[13rem_repeat(7,minmax(7.25rem,1fr))_5.5rem]";

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          editable ? (
            <>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    const n = await api.schedule.copyWeek(addDays(from, -7), from);
                    toast.success(t("copied", { count: n }));
                  } catch {
                    toast.error(tt("failed"));
                  }
                }}
              >
                <Copy />
                {t("copy")}
              </Button>
              <Button
                disabled={!drafts}
                onClick={async () => {
                  try {
                    const n = await api.schedule.publish(from);
                    toast.success(t("published", { count: n }));
                  } catch {
                    toast.error(tt("failed"));
                  }
                }}
              >
                <Megaphone />
                {drafts ? t("publishCount", { count: fmt.integer(drafts) }) : t("allPublished")}
              </Button>
            </>
          ) : null
        }
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label={t("prev")} onClick={() => void set({ week: dateKey(addDays(from, -7)) })}>
            <ChevronLeft className="rtl:-scale-x-100" />
          </Button>
          <Button variant="outline" size="icon" aria-label={t("next")} onClick={() => void set({ week: dateKey(addDays(from, 7)) })}>
            <ChevronRight className="rtl:-scale-x-100" />
          </Button>
          <p className="px-2 font-display text-lg font-semibold tabular-nums rtl:font-bold">
            {fmt.date(from, "monthDay")} – {fmt.date(addDays(from, 6), "medium")}
          </p>
          {from !== thisWeek ? (
            <Button variant="ghost" size="sm" onClick={() => void set({ week: null })}>
              {t("thisWeek")}
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {drafts ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2.5 py-1 text-xs font-medium">
              <CalendarClock className="size-3.5" />
              {t("unpublished", { count: drafts })}
            </span>
          ) : null}
          {conflictCount ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-chip-danger px-2.5 py-1 text-xs font-medium text-chip-danger-foreground">
              <AlertTriangle className="size-3.5" />
              {t("conflicts", { count: conflictCount })}
            </span>
          ) : null}
          <label className="flex items-center gap-2 rounded-full border px-3 py-1">
            <TrendingUp className="size-3.5 text-muted-foreground" />
            {t("overlay")}
            <Switch checked={q.overlay} onCheckedChange={(v) => void set({ overlay: v })} />
          </label>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs" onPointerMove={onMove}>
        <div className={cn("grid min-w-[69rem]", cols)} role="grid" aria-label={t("title")}>
          {/* Header */}
          <div className="sticky start-0 z-20 flex items-end border-e border-b bg-card px-4 py-3 text-xs font-semibold text-muted-foreground" role="columnheader">
            {t("staffCol")}
          </div>
          {days.map((d, i) => {
            const f = forecast?.[i];
            const pct = f && f.forecast ? f.labour / f.forecast : 0;
            return (
              <div key={d} role="columnheader" className={cn("border-e border-b px-2.5 py-2.5", d === today && "bg-accent/40")}>
                <p className="flex items-baseline justify-between gap-2">
                  <span className={cn("text-sm font-semibold", d === today && "text-primary-ink")}>{fmt.date(d, "weekdayShort")}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{fmt.date(d, "monthDay")}</span>
                </p>
                {q.overlay ? (
                  f ? (
                    <div className="mt-1.5 space-y-1">
                      <Sparkline values={f.hourly} height={22} color="var(--chart-1)" fill />
                      <p className="flex items-center justify-between gap-1 text-[11px]">
                        <span className="text-muted-foreground">{f.actual !== null && d < today ? t("actual") : t("forecast")}</span>
                        <span className="font-semibold tabular-nums">{fmt.money(f.actual !== null && d < today ? f.actual : f.forecast, { compact: true })}</span>
                      </p>
                      {f.forecast ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className={cn("rounded px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums", pctTone(pct))} tabIndex={0}>
                              {t("labourPct", { pct: fmt.percent(pct) })}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            {fmt.money(f.labour)} · {t("hours", { hours: fmt.number(f.hours, { maximumFractionDigits: 1 }) })} · {t("target", { pct: fmt.percent(LABOUR_TARGET) })}
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <p className="text-[11px] text-muted-foreground">{t("noForecast")}</p>
                      )}
                    </div>
                  ) : (
                    <Skeleton className="mt-1.5 h-[4.25rem] w-full" />
                  )
                ) : null}
              </div>
            );
          })}
          <div role="columnheader" className="border-b px-2.5 py-2.5 text-end">
            <p className="text-sm font-semibold">{t("week")}</p>
            {q.overlay && forecast && weekSales ? (
              <div className="mt-1.5 space-y-1 text-[11px]">
                <p className="font-semibold tabular-nums">{fmt.money(weekSales, { compact: true })}</p>
                <p className={cn("rounded px-1.5 py-0.5 text-center font-semibold tabular-nums", pctTone(weekLabour / weekSales))}>{fmt.percent(weekLabour / weekSales)}</p>
              </div>
            ) : null}
          </div>

          {/* Rows */}
          {groups.map((g) => (
            <div key={g.role.id} className="contents" role="rowgroup">
              <div className="sticky start-0 z-10 col-span-1 flex items-center gap-2 border-e border-b bg-muted/60 px-4 py-1.5 backdrop-blur-sm" role="rowheader">
                <span className="size-2 rounded-full" style={{ backgroundColor: g.role.color }} />
                <span className="text-xs font-semibold">{l.t(g.role.name)}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{fmt.integer(g.list.length)}</span>
              </div>
              <div className="col-span-8 border-b bg-muted/60" aria-hidden />
              {g.list.map((p) => {
                const hours = hoursOf(p.id);
                return (
                  <div key={p.id} className="contents" role="row">
                    <div className="sticky start-0 z-10 flex items-center gap-2.5 border-e border-b bg-card px-4 py-2" role="rowheader">
                      <PersonAvatar name={p.name} seed={p.id} size="sm" />
                      <Link href={`/team/staff/${p.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:underline">
                        {l.name(p)}
                      </Link>
                      {conflicts.overHours.has(p.id) ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex items-center gap-1 rounded bg-chip-danger px-1 text-xs font-semibold text-chip-danger-foreground tabular-nums" tabIndex={0}>
                              <AlertTriangle className="size-3" />
                              {t("hours", { hours: fmt.number(hours, { maximumFractionDigits: 1 }) })}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>{t("conflict.hours", { max: MAX_WEEK_HOURS })}</TooltipContent>
                        </Tooltip>
                      ) : (
                        <span className="text-xs text-muted-foreground tabular-nums">{t("hours", { hours: fmt.number(hours, { maximumFractionDigits: 1 }) })}</span>
                      )}
                    </div>
                    {days.map((d) => {
                      const key = `${p.id}|${d}`;
                      const list = cell.get(key) ?? [];
                      const target = drag?.mode === "move" && drag.target === key;
                      const past = addDays(d, 1) <= now;
                      return (
                        <div
                          key={d}
                          data-cell={key}
                          role="gridcell"
                          className={cn("group/cell relative min-h-16 border-e border-b p-1", d === today && "bg-accent/20", target && "bg-primary/10 ring-2 ring-primary/50 ring-inset", p.status !== "active" && "bg-muted/40")}
                        >
                          {list.map((s) => (
                            <ShiftBlock
                              key={s.id}
                              shift={s}
                              view={live(s)}
                              color={roles[s.roleId]?.color ?? g.role.color}
                              station={s.stationId ? stations[s.stationId]?.code : undefined}
                              conflicts={conflicts.shifts.get(s.id) ?? []}
                              dragging={drag?.id === s.id ? drag : null}
                              editable={editable && Date.parse(s.end) >= now}
                              onDown={onDown}
                              onUp={() => void onUp(s)}
                              onOpen={() => open(s)}
                            />
                          ))}
                          {!list.length && editable && !past && p.status === "active" ? (
                            <button
                              type="button"
                              aria-label={t("addHere", { day: fmt.date(d, "weekday") })}
                              onClick={() => {
                                const last = Object.values(schedule)
                                  .filter((x) => x.staffId === p.id)
                                  .sort((a, b) => Date.parse(b.start) - Date.parse(a.start))[0];
                                setEdit({ staffId: p.id, day: d, from: last ? minutesIn(last.start) : 17 * 60, to: last ? minutesIn(last.end, dayOf(last.start)) : 23 * 60, stationId: p.stationIds[0] });
                              }}
                              className="absolute inset-1 grid place-items-center rounded-md border border-dashed border-transparent text-muted-foreground opacity-0 transition-opacity group-hover/cell:border-border group-hover/cell:opacity-100 focus-visible:border-ring focus-visible:opacity-100"
                            >
                              <Plus className="size-4" />
                            </button>
                          ) : null}
                          {!list.length && (!editable || past) ? <span className="absolute inset-0 grid place-items-center text-[11px] text-muted-foreground/60">{t("off")}</span> : null}
                        </div>
                      );
                    })}
                    <div className="flex flex-col items-end justify-center border-b px-3 py-2 text-xs tabular-nums">
                      <span className={cn("font-semibold", hours > MAX_WEEK_HOURS && "text-destructive-ink")}>{t("hours", { hours: fmt.number(hours, { maximumFractionDigits: 1 }) })}</span>
                      {can("staff", "edit") ? <span className="text-muted-foreground">{fmt.money(Math.round((hours * p.hourlyRate) / 100) * 100, { compact: true })}</span> : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {/* Totals */}
          <div className="sticky start-0 z-10 border-e bg-muted/40 px-4 py-2.5 text-xs font-semibold" role="rowheader">
            {t("week")}
          </div>
          {days.map((d, i) => {
            const dayShifts = shifts.filter((s) => dayOf(s.start) === d);
            const hours = dayShifts.reduce((a, s) => a + shiftHours(s), 0);
            return (
              <div key={d} className="border-e bg-muted/40 px-2.5 py-2.5 text-xs tabular-nums">
                <p className="font-semibold">{t("hours", { hours: fmt.number(hours, { maximumFractionDigits: 1 }) })}</p>
                <p className="text-muted-foreground">
                  {fmt.integer(new Set(dayShifts.map((s) => s.staffId)).size)} · {forecast ? fmt.money(Math.round(forecast[i].labour / 100) * 100, { compact: true }) : "…"}
                </p>
              </div>
            );
          })}
          <div className="bg-muted/40 px-3 py-2.5 text-end text-xs tabular-nums">
            <p className="font-semibold">{t("hours", { hours: fmt.number(weekHours, { maximumFractionDigits: 1 }) })}</p>
            {forecast ? <p className="text-muted-foreground">{fmt.money(weekLabour, { compact: true })}</p> : null}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {groups.map((g) => (
          <RoleBadge key={g.role.id} role={g.role} />
        ))}
        <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed px-2 py-0.5 text-xs">{t("draft")}</span>
      </div>

      <ShiftDialog edit={edit} days={days} onClose={() => setEdit(null)} />
    </>
  );
}

/** Minutes after the local midnight of `day` (defaults to the shift's own day). Past midnight runs over 24 h. */
function minutesIn(at: string, day = dayOf(at)) {
  return Math.round((Date.parse(at) - day) / MIN);
}

function ShiftBlock({
  shift: s,
  view,
  color,
  station,
  conflicts,
  dragging,
  editable,
  onDown,
  onUp,
  onOpen,
}: {
  shift: ScheduledShift;
  view: { start: string; end: string };
  color: string;
  station?: string;
  conflicts: Conflict[];
  dragging: Drag | null;
  editable: boolean;
  onDown: (e: RPointerEvent, s: ScheduledShift, mode: Drag["mode"]) => void;
  onUp: () => void;
  onOpen: () => void;
}) {
  const t = useTranslations("team.schedule");
  const fmt = useFormat();
  const hours = shiftHours(view);
  const day = dayOf(s.start);
  // Where the shift sits in the day (06:00–26:00), drawn as a thin track under the times.
  const a = Math.max(0, (Date.parse(view.start) - day) / 3_600_000 - 6) / 20;
  const b = Math.min(1, ((Date.parse(view.end) - day) / 3_600_000 - 6) / 20);
  const moving = dragging?.mode === "move";
  const label = `${fmt.time(view.start)}–${fmt.time(view.end)}`;
  const block = (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${label}${conflicts.length ? ` · ${conflicts.map((c) => t(`conflict.${c}`, { max: MAX_WEEK_HOURS })).join(", ")}` : ""}`}
      onPointerDown={(e) => onDown(e, s, "move")}
      onPointerUp={onUp}
      onKeyDown={(e) => {
        if (editable && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onOpen();
        }
      }}
      className={cn(
        "group/shift relative flex h-full min-h-14 touch-none flex-col justify-center overflow-hidden rounded-md border px-2 py-1.5 text-start text-xs select-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        editable ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
        !s.published && "border-dashed",
        conflicts.length && "ring-2 ring-destructive/70",
        moving && "z-30 opacity-90 shadow-lg",
      )}
      style={{
        backgroundColor: `color-mix(in oklab, ${color} 14%, var(--card))`,
        borderColor: `color-mix(in oklab, ${color} 45%, transparent)`,
        transform: moving ? `translate(${dragging.dx}px, ${dragging.dy}px)` : undefined,
      }}
    >
      <span aria-hidden className="absolute inset-y-0 start-0 w-1" style={{ backgroundColor: color }} />
      <span className="flex items-center justify-between gap-1 ps-1">
        <span className="truncate font-semibold tabular-nums">{label}</span>
        {conflicts.length ? <AlertTriangle className="size-3.5 shrink-0 text-destructive-ink" /> : null}
      </span>
      <span className="flex items-center justify-between gap-1 ps-1 text-[10.5px] text-muted-foreground">
        <span className="tabular-nums">{t("hours", { hours: fmt.number(hours, { maximumFractionDigits: 2 }) })}</span>
        {station ? <span className="font-mono">{station}</span> : null}
        {!s.published ? <span className="font-medium">{t("draft")}</span> : null}
      </span>
      <span aria-hidden className="relative mx-1 mt-1 h-1 rounded-full bg-foreground/10">
        <span className="absolute inset-y-0 rounded-full" style={{ insetInlineStart: `${a * 100}%`, width: `${Math.max(0.04, b - a) * 100}%`, backgroundColor: color }} />
      </span>
      {editable ? (
        <>
          <span aria-hidden onPointerDown={(e) => onDown(e, s, "start")} onPointerUp={onUp} className="absolute inset-y-0 start-0 w-2 cursor-ew-resize opacity-0 group-hover/shift:opacity-100 hover:bg-foreground/10" />
          <span aria-hidden onPointerDown={(e) => onDown(e, s, "end")} onPointerUp={onUp} className="absolute inset-y-0 end-0 w-2 cursor-ew-resize opacity-0 group-hover/shift:opacity-100 hover:bg-foreground/10" />
        </>
      ) : null}
    </div>
  );
  if (!conflicts.length) return block;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{block}</TooltipTrigger>
      <TooltipContent>{conflicts.map((c) => t(`conflict.${c}`, { max: MAX_WEEK_HOURS })).join(" · ")}</TooltipContent>
    </Tooltip>
  );
}

const SLOTS = Array.from({ length: (26 - 6) * 2 + 1 }, (_, i) => 6 * 60 + i * 30);

function ShiftDialog({ edit, days, onClose }: { edit: Edit | null; days: number[]; onClose: () => void }) {
  return (
    <Dialog open={!!edit} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{edit ? <ShiftForm key={`${edit.id ?? "new"}-${edit.staffId}-${edit.day}`} edit={edit} days={days} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function ShiftForm({ edit, days, onClose }: { edit: Edit; days: number[]; onClose: () => void }) {
  const td = useTranslations("team.schedule.dialog");
  const tt = useTranslations("team");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const staff = useDb((d) => d.staff);
  const stations = useDb((d) => d.stations);
  const [v, setV] = useState(edit);
  const person = staff[v.staffId];
  const hours = (v.to - v.from) / 60;
  const bad = v.to <= v.from;
  const label = (m: number) => fmt.time(new Date(2026, 0, 1, 0, m));
  const people = Object.values(staff)
    .filter((s) => s.status === "active")
    .sort((a, b) => a.name.localeCompare(b.name));

  const save = async () => {
    if (bad) return;
    const at = (m: number) => iso(new Date(new Date(v.day).getFullYear(), new Date(v.day).getMonth(), new Date(v.day).getDate(), 0, m));
    try {
      const input = { staffId: v.staffId, start: at(v.from), end: at(v.to), stationId: v.stationId };
      if (v.id) await api.schedule.update(v.id, input);
      else await api.schedule.add(input);
      toast.success(td("saved"));
      onClose();
    } catch {
      toast.error(tt("failed"));
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{v.id ? td("edit") : td("new")}</DialogTitle>
        <DialogDescription>{td("draftNote")}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{td("staff")}</Label>
          <Select value={v.staffId} onValueChange={(x) => setV({ ...v, staffId: x, stationId: staff[x]?.stationIds[0] })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {people.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  <PersonAvatar name={p.name} seed={p.id} size="xs" />
                  {l.name(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{td("day")}</Label>
          <Select value={String(v.day)} onValueChange={(x) => setV({ ...v, day: Number(x) })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {days.map((d) => (
                <SelectItem key={d} value={String(d)}>
                  {fmt.date(d, "weekday")} · {fmt.date(d, "monthDay")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {(["from", "to"] as const).map((k) => (
          <div key={k} className="space-y-1.5">
            <Label>{td(k)}</Label>
            <Select value={String(v[k])} onValueChange={(x) => setV({ ...v, [k]: Number(x) })}>
              <SelectTrigger className="w-full tabular-nums" aria-invalid={k === "to" && bad}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {SLOTS.map((m) => (
                  <SelectItem key={m} value={String(m)} className="tabular-nums">
                    {label(m)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <Label>{td("station")}</Label>
          <Select value={v.stationId ?? "none"} onValueChange={(x) => setV({ ...v, stationId: x === "none" ? undefined : x })}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{td("noStation")}</SelectItem>
              {Object.values(stations).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  <span className="size-2 rounded-full" style={{ backgroundColor: s.color }} />
                  {l.t(s.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className={cn("text-sm", bad ? "text-destructive-ink" : "text-muted-foreground")}>{bad ? td("endBeforeStart") : td("length", { hours: fmt.number(hours, { maximumFractionDigits: 2 }), cost: can("staff", "edit") && person ? fmt.money(Math.round(hours * person.hourlyRate)) : "—" })}</p>
      <DialogFooter className="gap-2 sm:justify-between">
        {v.id ? (
          <Button
            variant="ghost"
            className="text-destructive-ink"
            onClick={async () => {
              try {
                await api.schedule.remove(v.id!);
                toast.success(td("deleted"));
                onClose();
              } catch {
                toast.error(tt("failed"));
              }
            }}
          >
            {td("delete")}
          </Button>
        ) : (
          <span />
        )}
        <Button onClick={() => void save()} disabled={bad}>
          {td("save")}
        </Button>
      </DialogFooter>
    </>
  );
}
