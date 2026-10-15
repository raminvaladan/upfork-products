"use client";

import { ChevronLeft, ChevronRight, Coffee, LogIn, LogOut, MoreHorizontal, PenLine, TabletSmartphone, TriangleAlert } from "lucide-react";
import { parseAsString, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { dateKey, dayStart, iso, MIN } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { TimeclockEntry } from "@/mock/types";
import type { PunchKind } from "@/store/actions/team";
import { getDb } from "@/store/db";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { addDays, dayOf, dayRows, workedMs, type DayRow } from "./lib";
import { PunchChip, RoleBadge, useHours } from "./team-bits";

export function TimeclockView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="schedule">
        <Body />
      </Guard>
    </Ready>
  );
}

/** Clocks someone in or out, with a toast that says what happened. */
export function usePunch() {
  const t = useTranslations("team.timeclock.punched");
  const tt = useTranslations("team");
  const l = useL();
  const fmt = useFormat();
  const hours = useHours();
  return async (staffId: string, kind: PunchKind) => {
    const name = l.name(getDb().staff[staffId]);
    try {
      await api.timeclock.punch(staffId, kind);
      const e = Object.values(getDb().timeclock)
        .filter((x) => x.staffId === staffId)
        .sort((a, b) => Date.parse(b.clockIn) - Date.parse(a.clockIn))[0];
      if (kind === "in") toast.success(t("in", { name, time: fmt.time(e.clockIn) }));
      else if (kind === "out") toast.success(t("out", { name, hours: hours(workedMs(e, Date.parse(e.clockOut ?? e.clockIn))) }));
      else toast.success(t(kind, { name }));
    } catch {
      toast.error(tt("failed"));
    }
  };
}

function Body() {
  const t = useTranslations("team.timeclock");
  const fmt = useFormat();
  const l = useL();
  const { can, special } = useCan();
  const now = useNow(30_000);
  const history = useHistory(true);
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const schedule = useDb((d) => d.schedule);
  const timeclock = useDb((d) => d.timeclock);
  const stations = useDb((d) => d.stations);
  const [q, set] = useQueryStates({ date: parseAsString }, { history: "replace", scroll: false });
  const today = dayOf(now);
  const day = q.date ? dayStart(q.date).getTime() : today;
  const isToday = day === today;
  const rows = useMemo(() => dayRows(staff, schedule, timeclock, day, now), [staff, schedule, timeclock, day, now]);
  const hours = useHours();
  const punch = usePunch();
  const [editing, setEditing] = useState<TimeclockEntry | null>(null);
  const canPunch = isToday && can("schedule", "edit");
  const canEdit = special("edit_timeclock");
  const past = !isToday && history !== "ready";

  const kpis = [
    { k: "in", v: rows.filter((r) => r.state === "working").length },
    { k: "break", v: rows.filter((r) => r.state === "on_break").length },
    { k: "late", v: rows.filter((r) => r.lateMin > 0).length, tone: "text-warning-ink" },
    { k: "missing", v: rows.filter((r) => r.state === "missing").length, tone: "text-destructive-ink" },
  ] as const;

  const edits = useMemo(
    () =>
      Object.values(timeclock)
        .filter((e) => e.edited && Date.parse(e.edited.at) > now - 30 * 24 * 60 * MIN)
        .sort((a, b) => Date.parse(b.edited!.at) - Date.parse(a.edited!.at))
        .slice(0, 12),
    [timeclock, now],
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button asChild variant="outline">
            <Link href="/kiosk">
              <TabletSmartphone />
              {t("kiosk")}
            </Link>
          </Button>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        <Button variant="outline" size="icon" aria-label="prev" onClick={() => void set({ date: dateKey(addDays(day, -1)) })}>
          <ChevronLeft className="rtl:-scale-x-100" />
        </Button>
        <Button variant="outline" size="icon" aria-label="next" disabled={isToday} onClick={() => void set({ date: addDays(day, 1) === today ? null : dateKey(addDays(day, 1)) })}>
          <ChevronRight className="rtl:-scale-x-100" />
        </Button>
        <p className="px-2 font-display text-lg font-semibold rtl:font-bold">{fmt.date(day, "full")}</p>
        {!isToday ? (
          <Button variant="ghost" size="sm" onClick={() => void set({ date: null })}>
            {t("today")}
          </Button>
        ) : null}
      </div>

      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-xs md:grid-cols-5">
        {kpis.map((x) => (
          <div key={x.k} className="bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{t(`kpi.${x.k}`)}</dt>
            <dd className={cn("text-xl font-semibold tabular-nums", x.v > 0 && "tone" in x && x.tone)}>{fmt.integer(x.v)}</dd>
          </div>
        ))}
        <div className="col-span-2 bg-card px-4 py-3 md:col-span-1">
          <dt className="text-xs text-muted-foreground">{t("kpi.hours")}</dt>
          <dd className="text-xl font-semibold tabular-nums">{hours(rows.reduce((a, r) => a + r.workedMs, 0))}</dd>
        </div>
      </dl>

      <div className="grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 overflow-x-auto rounded-xl border bg-card shadow-xs">
          {past ? (
            <div className="p-5">
              <Skeleton className="h-72 w-full" />
            </div>
          ) : rows.length ? (
            <table className="w-full min-w-[52rem] text-sm">
              <thead>
                <tr className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 text-start font-medium">{t("columns.staff")}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{t("columns.scheduled")}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{t("columns.in")}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{t("columns.breaks")}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{t("columns.out")}</th>
                  <th className="px-3 py-2.5 text-end font-medium">{t("columns.worked")}</th>
                  <th className="px-3 py-2.5 text-start font-medium">{t("columns.status")}</th>
                  <th className="w-px px-3 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((r) => (
                  <PunchRow key={r.staff.id} row={r} role={roles[r.staff.roleId]} station={r.shift?.stationId ? stations[r.shift.stationId]?.code : undefined} canPunch={canPunch} canEdit={canEdit} now={now} onPunch={(k) => void punch(r.staff.id, k)} onEdit={() => r.entry && setEditing(r.entry)} />
                ))}
              </tbody>
            </table>
          ) : (
            <p className="p-10 text-center text-sm text-muted-foreground">{t("empty")}</p>
          )}
        </div>

        <SectionCard title={t("edits")} description={t("editsHint")} flush>
          {history !== "ready" ? (
            <div className="px-5 pb-5">
              <Skeleton className="h-40 w-full" />
            </div>
          ) : edits.length ? (
            <ul className="divide-y border-t">
              {edits.map((e) => (
                <li key={e.id} className="flex gap-3 px-5 py-3 text-sm">
                  <PersonAvatar name={staff[e.staffId]?.name ?? "?"} seed={e.staffId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.name(staff[e.staffId])}</p>
                    <p className="text-xs text-muted-foreground">
                      {`${fmt.date(e.clockIn, "monthDay")} · ${fmt.time(e.clockIn)}–${e.clockOut ? fmt.time(e.clockOut) : "…"}`}
                    </p>
                    <p className="mt-1 text-xs">
                      <PenLine className="me-1 inline size-3 text-muted-foreground" />
                      {t("editedBy", { name: l.name(staff[e.edited!.by]) || e.edited!.by, reason: e.edited!.reason })}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-muted-foreground">{fmt.relative(e.edited!.at, now)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="border-t px-5 py-6 text-sm text-muted-foreground">{t("noEdits")}</p>
          )}
        </SectionCard>
      </div>
      <EditPunchDialog entry={editing} onClose={() => setEditing(null)} />
    </>
  );
}

function PunchRow({ row: r, role, station, canPunch, canEdit, now, onPunch, onEdit }: { row: DayRow; role?: Parameters<typeof RoleBadge>[0]["role"]; station?: string; canPunch: boolean; canEdit: boolean; now: number; onPunch: (k: PunchKind) => void; onEdit: () => void }) {
  const t = useTranslations("team.timeclock");
  const fmt = useFormat();
  const l = useL();
  const hours = useHours();
  const staff = useDb((d) => d.staff);
  const e = r.entry;
  const breakMin = e ? Math.round(e.breaks.reduce((a, b) => a + ((b.end ? Date.parse(b.end) : now) - Date.parse(b.start)), 0) / MIN) : 0;
  return (
    <tr className={cn(r.state === "missing" && "bg-chip-danger/25")}>
      <td className="px-4 py-2.5">
        <Link href={`/team/staff/${r.staff.id}`} className="flex items-center gap-2.5">
          <PersonAvatar name={r.staff.name} seed={r.staff.id} size="sm" />
          <span className="min-w-0">
            <span className="block truncate font-medium hover:underline">{l.name(r.staff)}</span>
            <RoleBadge role={role} className="mt-0.5 py-0 text-[10.5px]" />
          </span>
        </Link>
      </td>
      <td className="px-3 py-2.5 text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums">
        {r.shift ? <bdi>{`${fmt.time(r.shift.start)}–${fmt.time(r.shift.end)}`}</bdi> : "—"}
        {station ? <bdi className="ms-1.5 font-mono text-[11px]">{station}</bdi> : null}
      </td>
      <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
        {e ? fmt.time(e.clockIn) : "—"}
        {r.lateMin ? (
          <span className="ms-2 inline-flex items-center gap-1 text-xs font-medium text-warning-ink">
            <TriangleAlert className="size-3" />
            {r.lateMin >= 60 ? t("lateLong", { time: hours(r.lateMin * MIN) }) : t("late", { min: fmt.integer(r.lateMin) })}
          </span>
        ) : null}
      </td>
      <td className="px-3 py-2.5 text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums">{e?.breaks.length ? t("breakCount", { count: e.breaks.length, min: fmt.integer(breakMin) }) : t("noBreaks")}</td>
      <td className="px-3 py-2.5 whitespace-nowrap tabular-nums">
        {e?.clockOut ? fmt.time(e.clockOut) : "—"}
        {e?.edited ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="ms-2 rounded bg-chip-info px-1.5 py-0.5 text-[10px] font-semibold text-chip-info-foreground" tabIndex={0}>
                {t("edited")}
              </span>
            </TooltipTrigger>
            <TooltipContent>{t("editedBy", { name: l.name(staff[e.edited.by]) || e.edited.by, reason: e.edited.reason })}</TooltipContent>
          </Tooltip>
        ) : null}
      </td>
      <td className="px-3 py-2.5 text-end font-medium whitespace-nowrap tabular-nums">{e ? hours(r.workedMs) : "—"}</td>
      <td className="px-3 py-2.5">
        <PunchChip state={r.state} at={r.shift?.start} size="sm" />
      </td>
      <td className="px-3 py-2.5">
        <div className="flex items-center justify-end gap-1">
          {canPunch && (r.state === "missing" || r.state === "upcoming") && r.staff.status === "active" ? (
            <Button size="sm" variant="outline" onClick={() => onPunch("in")}>
              <LogIn />
              {t("actions.in")}
            </Button>
          ) : null}
          {canPunch && r.state === "on_break" ? (
            <Button size="sm" variant="outline" onClick={() => onPunch("resume")}>
              <Coffee />
              {t("actions.resume")}
            </Button>
          ) : null}
          {(canPunch && (r.state === "working" || r.state === "on_break")) || (canEdit && e) ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="icon-sm" variant="ghost" aria-label={l.name(r.staff)}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canPunch && r.state === "working" ? (
                  <DropdownMenuItem onSelect={() => onPunch("break")}>
                    <Coffee />
                    {t("actions.break")}
                  </DropdownMenuItem>
                ) : null}
                {canPunch && (r.state === "working" || r.state === "on_break") ? (
                  <DropdownMenuItem onSelect={() => onPunch("out")}>
                    <LogOut />
                    {t("actions.out")}
                  </DropdownMenuItem>
                ) : null}
                {canEdit && e ? (
                  <DropdownMenuItem onSelect={onEdit}>
                    <PenLine />
                    {t("actions.edit")}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </td>
    </tr>
  );
}

const STEPS = Array.from({ length: (27 - 5) * 12 + 1 }, (_, i) => 5 * 60 + i * 5);
const PRESETS = ["forgot", "kiosk", "buddy", "prep"] as const;

function EditPunchDialog({ entry, onClose }: { entry: TimeclockEntry | null; onClose: () => void }) {
  return (
    <Dialog open={!!entry} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">{entry ? <EditPunchForm key={entry.id} entry={entry} onClose={onClose} /> : null}</DialogContent>
    </Dialog>
  );
}

function EditPunchForm({ entry, onClose }: { entry: TimeclockEntry; onClose: () => void }) {
  const t = useTranslations("team.timeclock.editDialog");
  const tt = useTranslations("team");
  const fmt = useFormat();
  const l = useL();
  const person = useDb((d) => d.staff[entry.staffId]);
  const day = dayOf(entry.clockIn);
  const mins = (at: string) => Math.round((Date.parse(at) - day) / MIN / 5) * 5;
  const [inAt, setIn] = useState(mins(entry.clockIn));
  const [open, setOpen] = useState(!entry.clockOut);
  const [outAt, setOut] = useState(entry.clockOut ? mins(entry.clockOut) : Math.min(mins(entry.clockIn) + 8 * 60, 26 * 60));
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const bad = !open && outAt <= inAt;
  const label = (m: number) => fmt.time(new Date(2026, 0, 1, 0, m));
  const at = (m: number) => {
    const d = new Date(day);
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, m));
  };

  const save = async () => {
    setTried(true);
    if (!reason.trim() || bad) return;
    try {
      await api.timeclock.edit(entry.id, { clockIn: at(inAt), clockOut: open ? null : at(outAt) }, reason.trim());
      toast.success(t("saved"));
      onClose();
    } catch {
      toast.error(tt("failed"));
    }
  };

  const timeSelect = (value: number, onChange: (v: number) => void, id: string, invalid?: boolean) => (
    <Select value={String(value)} onValueChange={(v) => onChange(Number(v))}>
      <SelectTrigger id={id} className="w-full tabular-nums" aria-invalid={invalid}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {STEPS.map((m) => (
          <SelectItem key={m} value={String(m)} className="tabular-nums">
            {label(m)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("title", { name: l.name(person) })}</DialogTitle>
        <DialogDescription>
          {fmt.date(entry.clockIn, "full")} · {t("description")}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="tc-in">{t("in")}</Label>
          {timeSelect(inAt, setIn, "tc-in")}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="tc-out">{t("out")}</Label>
          {open ? <p className="flex h-9 items-center rounded-md border border-dashed px-3 text-sm text-muted-foreground">{t("stillIn")}</p> : timeSelect(outAt, setOut, "tc-out", bad)}
        </div>
        {!entry.clockOut ? (
          <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm sm:col-span-2">
            {t("stillIn")}
            <Switch checked={open} onCheckedChange={setOpen} />
          </label>
        ) : null}
      </div>
      {bad ? <p className="text-xs text-destructive-ink">{t("outBeforeIn")}</p> : null}
      <div className="space-y-1.5">
        <Label htmlFor="tc-reason">{t("reason")}</Label>
        <Input id="tc-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reasonPlaceholder")} aria-invalid={tried && !reason.trim()} />
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setReason(t(`presets.${p}`))} className="rounded-full border px-2.5 py-1 text-xs transition-colors hover:bg-muted">
              {t(`presets.${p}`)}
            </button>
          ))}
        </div>
        {tried && !reason.trim() ? <p className="text-xs text-destructive-ink">{t("needReason")}</p> : null}
      </div>
      <DialogFooter>
        <Button onClick={() => void save()}>{t("save")}</Button>
      </DialogFooter>
    </>
  );
}
