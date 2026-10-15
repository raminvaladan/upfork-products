"use client";

import { ArrowLeft, ChevronDown, Clock, Eye, EyeOff, Mail, Pencil, Phone, TriangleAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Bar, BarChart, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { SectionCard } from "@/components/domain/section-card";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrderIndex } from "@/features/analytics/use-analytics";
import { factsIn } from "@/features/analytics/facts";
import { axisTick, ChartTip, rtlAxis } from "@/features/reports/ui/chart-tip";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { StaffMember } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { addDays, dayOf, LATE_GRACE_MIN, shiftHours, weekStartMs, workedMs } from "./lib";
import { RolePreview, StaffForm } from "./staff-form";
import { RoleBadge, StaffStatusChip, StationChips, useHours } from "./team-bits";

export function StaffPage({ id }: { id: string }) {
  return (
    <Ready fallback={<Skeleton className="h-[34rem] w-full" />}>
      <Guard resource="staff">
        <Body id={id} />
      </Guard>
    </Ready>
  );
}

const STATUSES: StaffMember["status"][] = ["active", "on_leave", "inactive"];

function Body({ id }: { id: string }) {
  const t = useTranslations("team.profile");
  const tt = useTranslations("team");
  const ts = useTranslations("data.staffStatus");
  const l = useL();
  const fmt = useFormat();
  const { can } = useCan();
  const s = useDb((d) => d.staff[id]);
  const role = useDb((d) => (s ? d.roles[s.roleId] : undefined));
  const open = useDb((d) => Object.values(d.timeclock).find((e) => e.staffId === id && !e.clockOut));
  const [editing, setEditing] = useState(false);
  usePageCrumb(s ? l.name(s) : null);

  if (!s)
    return (
      <EmptyState
        illustration="empty-plate"
        title={t("notFound")}
        action={
          <Button asChild variant="outline">
            <Link href="/team/staff">{t("back")}</Link>
          </Button>
        }
      />
    );

  return (
    <div className="space-y-6">
      <Link href="/team/staff" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4 rtl:-scale-x-100" />
        {t("back")}
      </Link>
      <header className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs md:p-6">
        <span aria-hidden className="absolute inset-x-0 top-0 h-24 opacity-[0.12]" style={{ background: `linear-gradient(180deg, ${role?.color ?? "var(--primary)"}, transparent)` }} />
        <div className="relative flex flex-wrap items-center gap-5">
          <span className="relative">
            <PersonAvatar name={s.name} seed={s.id} size="xl" className="size-20 text-2xl" />
            {open ? <span className="absolute end-1 bottom-1 size-4 rounded-full bg-success ring-[3px] ring-card" aria-hidden /> : null}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl leading-tight font-semibold rtl:font-bold">{l.name(s)}</h1>
            <p className="text-sm text-muted-foreground" lang={l.fa ? "en" : "fa"}>
              {l.fa ? s.name : s.nameFa}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <RoleBadge role={role} />
              <StaffStatusChip status={s.status} size="sm" />
              {open ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-success-ink">
                  <Clock className="size-3.5" />
                  {open.breaks.some((b) => !b.end) ? tt("staff.onBreak") : tt("staff.inSince", { time: fmt.time(open.clockIn) })}
                </span>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild>
              <a href={`tel:${s.phone.replace(/\s/g, "")}`}>
                <Phone />
                <span className="sr-only sm:not-sr-only">{fmt.digits(s.phone)}</span>
              </a>
            </Button>
            <Button variant="outline" size="icon" asChild>
              <a href={`mailto:${s.email}`} aria-label={s.email}>
                <Mail />
              </a>
            </Button>
            {can("staff", "edit") ? (
              <>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline">
                      {t("status")}
                      <ChevronDown />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuRadioGroup
                      value={s.status}
                      onValueChange={async (v) => {
                        try {
                          await api.staff.status(s.id, v as StaffMember["status"]);
                          toast.success(t("statusChanged", { name: l.name(s), status: ts(v as StaffMember["status"]) }));
                        } catch {
                          toast.error(tt("failed"));
                        }
                      }}
                    >
                      {STATUSES.map((x) => (
                        <DropdownMenuRadioItem key={x} value={x} disabled={s.roleId === "role-owner" && x !== "active"}>
                          {ts(x)}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button onClick={() => setEditing(true)}>
                  <Pencil />
                  {t("edit")}
                </Button>
              </>
            ) : null}
          </div>
        </div>
      </header>

      <Stats staff={s} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <WeekStrip staff={s} />
          <Performance staff={s} />
          <Punches staff={s} />
        </div>
        <aside className="space-y-6">
          <Details staff={s} />
          <SectionCard title={t("can")}>
            <RolePreview roleId={s.roleId} compact />
          </SectionCard>
        </aside>
      </div>

      <Sheet open={editing} onOpenChange={setEditing}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">{editing ? <StaffForm staff={s} onDone={() => setEditing(false)} /> : null}</SheetContent>
      </Sheet>
    </div>
  );
}

function Stats({ staff: s }: { staff: StaffMember }) {
  const t = useTranslations("team.profile.stats");
  const fmt = useFormat();
  const hours = useHours();
  const now = useNow(60_000);
  const history = useHistory(true);
  const idx = useOrderIndex();
  const weekStart = useDb((d) => d.settings.weekStart[fmt.locale]);
  const schedule = useDb((d) => d.schedule);
  const timeclock = useDb((d) => d.timeclock);
  const stats = useMemo(() => {
    const from = weekStartMs(now, weekStart);
    const scheduled = Object.values(schedule)
      .filter((x) => x.staffId === s.id && x.published && Date.parse(x.start) >= from && Date.parse(x.start) < addDays(from, 7))
      .reduce((a, x) => a + shiftHours(x), 0);
    const entries = Object.values(timeclock).filter((e) => e.staffId === s.id);
    const worked = entries.filter((e) => Date.parse(e.clockIn) >= from).reduce((a, e) => a + workedMs(e, now), 0);
    const month = addDays(dayOf(now), -30);
    const shifts = Object.values(schedule).filter((x) => x.staffId === s.id && x.published && Date.parse(x.start) >= month && Date.parse(x.start) < now);
    const recent = entries.filter((e) => Date.parse(e.clockIn) >= month);
    const late = recent.filter((e) => {
      const sh = shifts.find((x) => dayOf(x.start) === dayOf(e.clockIn));
      return sh && Date.parse(e.clockIn) - Date.parse(sh.start) > LATE_GRACE_MIN * 60_000;
    }).length;
    const facts = factsIn(idx, { from: month, to: now }).filter((f) => f.o.serverId === s.id && f.kind !== "cancelled");
    const net = facts.reduce((a, f) => a + f.net, 0);
    const tips = facts.reduce((a, f) => a + f.tip, 0);
    return { scheduled, worked, late, punches: recent.length, orders: facts.length, net, tips };
  }, [schedule, timeclock, idx, s.id, now, weekStart]);
  const loading = history !== "ready";
  const items: { k: string; v: React.ReactNode; hint?: React.ReactNode; tone?: string }[] = [
    { k: "hours", v: hours(stats.worked), hint: t("scheduled", { hours: fmt.number(stats.scheduled, { maximumFractionDigits: 1 }) }) },
    { k: "sales", v: loading ? <Skeleton className="h-6 w-24" /> : stats.orders ? <Money value={stats.net} /> : "—", hint: loading ? null : stats.orders ? t("orders", { count: stats.orders }) : t("noOrders") },
    { k: "tips", v: loading ? <Skeleton className="h-6 w-20" /> : stats.orders ? <Money value={stats.tips} /> : "—", hint: loading || !stats.tips || !stats.net ? null : t("tipRate", { pct: fmt.percent(stats.tips / stats.net, 1) }) },
    { k: "late", v: loading ? <Skeleton className="h-6 w-10" /> : fmt.integer(stats.late), hint: loading ? null : stats.late ? t("lateDays", { count: fmt.integer(stats.punches) }) : t("punctual"), tone: stats.late > 2 ? "text-warning-ink" : undefined },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-xs lg:grid-cols-4">
      {items.map((x) => (
        <div key={x.k} className="bg-card px-4 py-3.5">
          <dt className="text-xs text-muted-foreground">{t(x.k as "hours")}</dt>
          <dd className={cn("mt-0.5 text-xl font-semibold tabular-nums", x.tone)}>{x.v}</dd>
          {x.hint ? <dd className="text-xs text-muted-foreground">{x.hint}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

function WeekStrip({ staff: s }: { staff: StaffMember }) {
  const t = useTranslations("team.profile");
  const ts = useTranslations("team.schedule");
  const fmt = useFormat();
  const now = useNow(60_000);
  const weekStart = useDb((d) => d.settings.weekStart[fmt.locale]);
  const schedule = useDb((d) => d.schedule);
  const stations = useDb((d) => d.stations);
  const role = useDb((d) => d.roles[s.roleId]);
  const from = weekStartMs(now, weekStart);
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const mine = Object.values(schedule).filter((x) => x.staffId === s.id && x.published);
  const today = dayOf(now);
  return (
    <SectionCard
      title={t("week")}
      description={t("weekHint")}
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link href="/team/schedule">
            {ts("title")}
            <ArrowLeft className="rotate-180 rtl:rotate-0" />
          </Link>
        </Button>
      }
    >
      <ol className="grid grid-cols-7 gap-1.5">
        {days.map((d) => {
          const sh = mine.find((x) => dayOf(x.start) === d);
          return (
            <li key={d} className={cn("flex min-h-24 flex-col rounded-lg border p-1.5 text-center", d === today && "border-primary/60 ring-1 ring-primary/30", d < today && "opacity-60")}>
              <span className="text-[11px] font-medium text-muted-foreground">{fmt.date(d, "weekdayShort")}</span>
              <span className="text-sm font-semibold tabular-nums">{fmt.date(d, "dayNum")}</span>
              {sh ? (
                <span className="mt-auto rounded-md px-1 py-1.5 text-[11px] leading-tight font-medium tabular-nums" style={{ backgroundColor: `color-mix(in oklab, ${role?.color ?? "var(--primary)"} 16%, transparent)` }}>
                  {fmt.time(sh.start)}
                  <br />
                  {fmt.time(sh.end)}
                  {sh.stationId && stations[sh.stationId] ? <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{stations[sh.stationId].code}</span> : null}
                </span>
              ) : (
                <span className="mt-auto pb-1.5 text-[11px] text-muted-foreground">{ts("off")}</span>
              )}
            </li>
          );
        })}
      </ol>
    </SectionCard>
  );
}

function Performance({ staff: s }: { staff: StaffMember }) {
  const t = useTranslations("team.profile");
  const fmt = useFormat();
  const rtl = useLocale() === "fa";
  const history = useHistory(true);
  const idx = useOrderIndex();
  const now = useNow(60_000);
  const data = useMemo(() => {
    const start = addDays(dayOf(now), -29);
    const out = Array.from({ length: 30 }, (_, i) => ({ at: addDays(start, i), net: 0, orders: 0 }));
    for (const f of factsIn(idx, { from: start, to: now })) {
      if (f.o.serverId !== s.id || f.kind === "cancelled") continue;
      const i = Math.round((dayOf(f.t) - start) / 86_400_000);
      if (!out[i]) continue;
      out[i].net += f.net;
      out[i].orders++;
    }
    return out;
  }, [idx, s.id, now]);
  const any = data.some((d) => d.orders);
  const axis = rtlAxis(rtl);
  return (
    <SectionCard title={t("performance")} description={t("performanceHint")}>
      {history !== "ready" ? (
        <Skeleton className="h-48 w-full" />
      ) : any ? (
        <ChartContainer config={{ net: { color: "var(--chart-1)" } }} className="aspect-auto h-48 w-full">
          <BarChart data={data} margin={{ top: 6, right: 6, left: 6, bottom: 0 }}>
            <XAxis dataKey="at" tickFormatter={(v: number) => fmt.date(v, "monthDay")} tickLine={false} axisLine={false} tick={axisTick} minTickGap={28} {...axis.x} />
            <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} tickFormatter={(v: number) => fmt.money(v, { compact: true })} {...axis.y} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.5 }}
              content={(p) => (
                <ChartTip
                  {...p}
                  title={(label) => fmt.date(Number(label), "medium")}
                  rows={(pl) => {
                    const row = pl?.[0]?.payload as (typeof data)[number] | undefined;
                    return row ? [{ key: "net", name: t("performance"), value: `${fmt.money(row.net)} · ${fmt.integer(row.orders)}`, color: "var(--chart-1)" }] : [];
                  }}
                />
              )}
            />
            <Bar dataKey="net" fill="var(--chart-1)" radius={[3, 3, 0, 0]} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      ) : (
        <p className="py-10 text-center text-sm text-muted-foreground">{t("noSales")}</p>
      )}
    </SectionCard>
  );
}

function Punches({ staff: s }: { staff: StaffMember }) {
  const t = useTranslations("team.profile");
  const tc = useTranslations("team.timeclock");
  const fmt = useFormat();
  const l = useL();
  const hours = useHours();
  const now = useNow(60_000);
  const history = useHistory(true);
  const timeclock = useDb((d) => d.timeclock);
  const schedule = useDb((d) => d.schedule);
  const staff = useDb((d) => d.staff);
  const rows = useMemo(() => {
    const from = addDays(dayOf(now), -13);
    return Object.values(timeclock)
      .filter((e) => e.staffId === s.id && Date.parse(e.clockIn) >= from)
      .sort((a, b) => Date.parse(b.clockIn) - Date.parse(a.clockIn))
      .map((e) => {
        const sh = Object.values(schedule).find((x) => x.staffId === s.id && dayOf(x.start) === dayOf(e.clockIn));
        const late = sh ? Math.round((Date.parse(e.clockIn) - Date.parse(sh.start)) / 60_000) : 0;
        return { e, sh, late: late > LATE_GRACE_MIN ? late : 0 };
      });
  }, [timeclock, schedule, s.id, now]);
  return (
    <SectionCard title={t("timeclock")} description={t("timeclockHint")} flush>
      {history !== "ready" ? (
        <div className="p-5">
          <Skeleton className="h-40 w-full" />
        </div>
      ) : rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-[0.8125rem]">
            <thead>
              <tr className="border-y bg-muted/40 text-xs text-muted-foreground">
                <th className="px-5 py-2 text-start font-medium">{tc("columns.scheduled")}</th>
                <th className="px-3 py-2 text-start font-medium">{tc("columns.in")}</th>
                <th className="px-3 py-2 text-start font-medium">{tc("columns.out")}</th>
                <th className="px-3 py-2 text-start font-medium">{tc("columns.breaks")}</th>
                <th className="px-5 py-2 text-end font-medium">{tc("columns.worked")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map(({ e, sh, late }) => (
                <tr key={e.id}>
                  <td className="px-5 py-2.5">
                    <span className="font-medium">{`${fmt.date(e.clockIn, "weekdayShort")} ${fmt.date(e.clockIn, "monthDay")}`}</span>
                    {sh ? <bdi className="ms-2 text-muted-foreground tabular-nums">{`${fmt.time(sh.start)}–${fmt.time(sh.end)}`}</bdi> : null}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {fmt.time(e.clockIn)}
                    {late ? (
                      <span className="ms-2 inline-flex items-center gap-1 text-xs font-medium text-warning-ink">
                        <TriangleAlert className="size-3" />
                        {tc("late", { min: fmt.integer(late) })}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums">
                    {e.clockOut ? fmt.time(e.clockOut) : <span className="text-success-ink">{tc("state.working")}</span>}
                    {e.edited ? (
                      <span className="ms-2 rounded bg-chip-info px-1.5 py-0.5 text-[10px] font-semibold text-chip-info-foreground" title={tc("editedBy", { name: l.name(staff[e.edited.by]) || e.edited.by, reason: e.edited.reason })}>
                        {tc("edited")}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{e.breaks.length ? tc("breakCount", { count: e.breaks.length, min: fmt.integer(Math.round(e.breaks.reduce((a, b) => a + ((b.end ? Date.parse(b.end) : now) - Date.parse(b.start)), 0) / 60_000)) }) : tc("noBreaks")}</td>
                  <td className="px-5 py-2.5 text-end font-medium tabular-nums">{hours(workedMs(e, now))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="px-5 pb-6 text-sm text-muted-foreground">{t("noPunches")}</p>
      )}
    </SectionCard>
  );
}

function Details({ staff: s }: { staff: StaffMember }) {
  const t = useTranslations("team.profile");
  const tt = useTranslations("team.staff");
  const fmt = useFormat();
  const { can } = useCan();
  const now = useNow(60_000);
  const [pin, setPin] = useState(false);
  const pay = can("staff", "edit");
  const rows: [string, React.ReactNode][] = [
    ["email", <span key="e" dir="ltr" className="break-all">{s.email}</span>],
    ["phone", <span key="p" dir="ltr" className="tabular-nums">{fmt.digits(s.phone)}</span>],
    ["hired", fmt.date(s.hiredAt, "long")],
    ["stations", <StationChips key="s" ids={s.stationIds} max={6} />],
    ["rate", pay ? <Money key="r" value={s.hourlyRate} /> : <span key="r" className="text-muted-foreground">{t("hidden")}</span>],
    [
      "pin",
      pay ? (
        <button key="pin" type="button" onClick={() => setPin((x) => !x)} className="inline-flex items-center gap-2 font-mono tracking-[0.3em]">
          {pin ? fmt.digits(s.pin) : "••••"}
          {pin ? <EyeOff className="size-3.5 text-muted-foreground" /> : <Eye className="size-3.5 text-muted-foreground" />}
        </button>
      ) : (
        <span key="pin" className="text-muted-foreground">{t("hidden")}</span>
      ),
    ],
    ["lastLogin", s.lastLoginAt ? fmt.relative(s.lastLoginAt, now) : tt("never")],
  ];
  return (
    <SectionCard title={t("details")}>
      <dl className="divide-y text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
            <dt className="shrink-0 text-muted-foreground">{t(`fields.${k as "email"}`)}</dt>
            <dd className="min-w-0 text-end">{v}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
}
