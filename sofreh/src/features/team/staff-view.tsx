"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Clock, Download, LayoutGrid, Phone, Rows3, Upload, UserPlus } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Money } from "@/components/domain/money";
import { PersonAvatar } from "@/components/domain/person-avatar";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFormat, useL } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { ScheduledShift, StaffMember, TimeclockEntry } from "@/mock/types";
import type { StaffInput } from "@/store/actions/team";
import { useDb, useNow } from "@/store/hooks";
import { csvCells, dayOf, freshPin } from "./lib";
import { StaffForm } from "./staff-form";
import { RoleBadge, StaffStatusChip, StationChips } from "./team-bits";

const STATUSES = ["all", "active", "on_leave", "inactive"] as const;
const SHIFTS = ["now", "today", "off"] as const;

export function StaffView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="staff">
        <Body />
      </Guard>
    </Ready>
  );
}

type Row = { s: StaffMember; shift?: ScheduledShift; entry?: TimeclockEntry };

function Body() {
  const t = useTranslations("team.staff");
  const tc = useTranslations("team.staff.columns");
  const ts = useTranslations("data.staffStatus");
  const fmt = useFormat();
  const l = useL();
  const router = useRouter();
  const { can } = useCan();
  const now = useNow(60_000);
  const [q, set] = useQueryStates(
    {
      view: parseAsStringLiteral(["cards", "table"] as const).withDefault("cards"),
      status: parseAsStringLiteral(STATUSES).withDefault("all"),
      q: parseAsString.withDefault(""),
      role: parseAsArrayOf(parseAsString).withDefault([]),
      shift: parseAsArrayOf(parseAsStringLiteral(SHIFTS)).withDefault([]),
      new: parseAsString,
    },
    { history: "replace", scroll: false },
  );
  const staff = useDb((d) => d.staff);
  const roles = useDb((d) => d.roles);
  const schedule = useDb((d) => d.schedule);
  const timeclock = useDb((d) => d.timeclock);
  const [importing, setImporting] = useState(false);
  const today = dayOf(now);

  const all = useMemo<Row[]>(() => {
    const shifts = new Map<string, ScheduledShift>();
    for (const sh of Object.values(schedule)) if (sh.published && dayOf(sh.start) === today) shifts.set(sh.staffId, sh);
    const open = new Map<string, TimeclockEntry>();
    for (const e of Object.values(timeclock)) if (!e.clockOut) open.set(e.staffId, e);
    return Object.values(staff).map((s) => ({ s, shift: shifts.get(s.id), entry: open.get(s.id) }));
  }, [staff, schedule, timeclock, today]);

  const shiftOf = (r: Row): (typeof SHIFTS)[number][] => [...(r.entry ? (["now"] as const) : []), r.shift ? "today" : "off"];
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((x) => [x, all.filter((r) => x === "all" || r.s.status === x).length])), [all]);
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase().replace(/\s/g, "");
    return all
      .filter(
        (r) =>
          (q.status === "all" || r.s.status === q.status) &&
          (!q.role.length || q.role.includes(r.s.roleId)) &&
          (!q.shift.length || q.shift.some((x) => shiftOf(r).includes(x))) &&
          (!needle || `${r.s.name} ${r.s.nameFa} ${r.s.phone} ${r.s.email}`.toLowerCase().replace(/\s/g, "").includes(needle)),
      )
      .sort((a, b) => Number(!!b.entry) - Number(!!a.entry) || Number(!!b.shift) - Number(!!a.shift) || a.s.name.localeCompare(b.s.name));
  }, [all, q.status, q.role, q.shift, q.q]);

  const todayLabel = (r: Row) =>
    r.entry ? (r.entry.breaks.some((b) => !b.end) ? t("onBreak") : t("inSince", { time: fmt.time(r.entry.clockIn) })) : r.shift ? `${fmt.time(r.shift.start)}–${fmt.time(r.shift.end)}` : t("off");

  const columns = useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "name",
        accessorFn: (r) => l.name(r.s),
        header: tc("name"),
        meta: { label: tc("name"), csv: (r) => (r as Row).s.name },
        cell: ({ row: { original: r } }) => (
          <span className="flex min-w-0 items-center gap-3">
            <span className="relative">
              <PersonAvatar name={r.s.name} seed={r.s.id} />
              {r.entry ? <span className="absolute -end-0.5 -bottom-0.5 size-3 rounded-full bg-success ring-2 ring-card" /> : null}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{l.name(r.s)}</span>
              <span className="block truncate text-[11px] text-muted-foreground" dir="ltr">
                {r.s.email}
              </span>
            </span>
          </span>
        ),
      },
      { id: "role", accessorFn: (r) => l.t(roles[r.s.roleId]?.name), header: tc("role"), meta: { label: tc("role") }, cell: ({ row: { original: r } }) => <RoleBadge role={roles[r.s.roleId]} /> },
      { id: "stations", enableSorting: false, header: tc("stations"), meta: { label: tc("stations"), csv: (r) => (r as Row).s.stationIds.join(" ") }, cell: ({ row: { original: r } }) => <StationChips ids={r.s.stationIds} /> },
      { id: "status", accessorFn: (r) => r.s.status, header: tc("status"), meta: { label: tc("status"), csv: (r) => ts((r as Row).s.status) }, cell: ({ row: { original: r } }) => <StaffStatusChip status={r.s.status} size="sm" /> },
      {
        id: "today",
        accessorFn: (r) => (r.entry ? 0 : r.shift ? 1 : 2),
        header: tc("today"),
        meta: { label: tc("today"), csv: (r) => todayLabel(r as Row) },
        cell: ({ row: { original: r } }) => <span className={cn("text-[0.8125rem] whitespace-nowrap tabular-nums", r.entry ? "font-medium text-success-ink" : !r.shift && "text-muted-foreground")}>{todayLabel(r)}</span>,
      },
      { id: "phone", accessorFn: (r) => r.s.phone, header: tc("phone"), meta: { label: tc("phone") }, cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap tabular-nums" dir="ltr">{fmt.digits(r.s.phone)}</span> },
      ...(can("staff", "edit")
        ? [{ id: "rate", accessorFn: (r: Row) => r.s.hourlyRate, header: tc("rate"), meta: { label: tc("rate"), align: "end" as const, csv: (r: unknown) => fmt.moneyNumber((r as Row).s.hourlyRate) }, cell: ({ row: { original: r } }: { row: { original: Row } }) => <Money value={r.s.hourlyRate} className="text-[0.8125rem]" /> }]
        : []),
      { id: "lastLogin", accessorFn: (r) => r.s.lastLoginAt ?? "", header: tc("lastLogin"), meta: { label: tc("lastLogin") }, cell: ({ row: { original: r } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground">{r.s.lastLoginAt ? fmt.relative(r.s.lastLoginAt, now) : t("never")}</span> },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- todayLabel reads fmt and t, both listed
    [tc, ts, t, l, fmt, roles, now, can],
  );

  const filters = (
    <div className="flex flex-wrap items-center gap-2">
      <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-64" />
      <FilterPopover
        label={t("filters.role")}
        value={q.role}
        onChange={(v) => void set({ role: v })}
        options={Object.values(roles).map((r) => ({ value: r.id, label: <RoleBadge role={r} />, count: all.filter((x) => x.s.roleId === r.id).length }))}
      />
      <FilterPopover
        label={t("filters.shift")}
        icon={<Clock className="size-3.5" />}
        value={q.shift}
        onChange={(v) => void set({ shift: v as (typeof SHIFTS)[number][] })}
        options={SHIFTS.map((x) => ({ value: x, label: t(`filters.${x}`), count: all.filter((r) => shiftOf(r).includes(x)).length }))}
      />
    </div>
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("staff", "create") ? (
            <>
              <Button variant="outline" onClick={() => setImporting(true)}>
                <Upload />
                {t("import")}
              </Button>
              <Button onClick={() => void set({ new: "1" })}>
                <UserPlus />
                {t("add")}
              </Button>
            </>
          ) : null
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs value={q.status} onValueChange={(v) => void set({ status: v as (typeof STATUSES)[number] })}>
            <TabsList>
              {STATUSES.map((s) => (
                <TabsTrigger key={s} value={s} className="gap-1.5 px-3">
                  {s === "all" ? t("all") : ts(s)}
                  <span className="text-muted-foreground tabular-nums">{fmt.integer(counts[s])}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <Segmented
            label={t("views.cards")}
            size="sm"
            value={q.view}
            onChange={(v) => void set({ view: v })}
            options={[
              { value: "cards", label: t("views.cards"), icon: <LayoutGrid className="size-3.5" /> },
              { value: "table", label: t("views.table"), icon: <Rows3 className="size-3.5" /> },
            ]}
          />
        </div>
      </PageHeader>

      {q.view === "table" ? (
        <DataTable
          data={rows}
          columns={columns}
          getRowId={(r) => r.s.id}
          onRowClick={(r) => router.push(`/team/staff/${r.s.id}`)}
          storageKey="staff"
          pageSizes={null}
          pageSize={50}
          empty={<NoResults onClear={() => void set({ q: "", role: [], shift: [], status: "all" })} />}
          toolbar={(table) => (
            <div className="flex flex-wrap items-start justify-between gap-2">
              {filters}
              <div className="flex items-center gap-2">
                <ColumnsMenu table={table} />
                <ExportButton table={table} name="staff" />
              </div>
            </div>
          )}
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            {filters}
            <Button variant="outline" size="sm" onClick={() => downloadCsv(rows.map((r) => r.s), (id) => roles[id]?.key ?? id, fmt.moneyNumber)}>
              <Download />
              <span className="hidden sm:inline">{t("count", { count: rows.length })} · CSV</span>
            </Button>
          </div>
          {rows.length ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {rows.map((r) => (
                <StaffCard key={r.s.id} row={r} todayLabel={todayLabel(r)} now={now} />
              ))}
            </div>
          ) : (
            <NoResults onClear={() => void set({ q: "", role: [], shift: [], status: "all" })} />
          )}
        </div>
      )}

      <ImportDialog open={importing} onClose={() => setImporting(false)} />
      <Sheet open={!!q.new} onOpenChange={(o) => !o && void set({ new: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-lg">
          {q.new ? (
            <StaffForm
              onDone={(id) => {
                void set({ new: null });
                if (id) router.push(`/team/staff/${id}`);
              }}
            />
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function StaffCard({ row: r, todayLabel, now }: { row: Row; todayLabel: string; now: number }) {
  const t = useTranslations("team.staff");
  const l = useL();
  const fmt = useFormat();
  const role = useDb((d) => d.roles[r.s.roleId]);
  return (
    <Link
      href={`/team/staff/${r.s.id}`}
      className={cn("group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-xs transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none", r.s.status !== "active" && "opacity-75")}
    >
      <span aria-hidden className="h-1.5" style={{ backgroundColor: role?.color }} />
      <div className="flex items-start gap-3 p-4 pb-3">
        <span className="relative">
          <PersonAvatar name={r.s.name} seed={r.s.id} size="xl" />
          {r.entry ? <span className="absolute end-0 bottom-0 size-4 rounded-full bg-success ring-[3px] ring-card" aria-hidden /> : null}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight font-semibold">{l.name(r.s)}</p>
          <p className="truncate text-xs text-muted-foreground" lang={l.fa ? "en" : "fa"}>
            {l.fa ? r.s.name : r.s.nameFa}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <RoleBadge role={role} />
            {r.s.status !== "active" ? <StaffStatusChip status={r.s.status} size="sm" /> : null}
          </div>
        </div>
      </div>
      <div className="px-4">
        <StationChips ids={r.s.stationIds} />
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-px border-t bg-border text-[0.8125rem]">
        <div className="bg-card px-4 py-2.5">
          <dt className="text-[11px] text-muted-foreground">{t("columns.today")}</dt>
          <dd className={cn("truncate font-medium tabular-nums", r.entry ? "text-success-ink" : !r.shift && "text-muted-foreground")}>{todayLabel}</dd>
        </div>
        <div className="bg-card px-4 py-2.5">
          <dt className="text-[11px] text-muted-foreground">{t("columns.lastLogin")}</dt>
          <dd className="truncate">{r.s.lastLoginAt ? fmt.relative(r.s.lastLoginAt, now) : t("never")}</dd>
        </div>
      </dl>
      <span className="flex items-center gap-1.5 border-t px-4 py-2 text-xs text-muted-foreground" dir="ltr">
        <Phone className="size-3" />
        <span className="tabular-nums">{fmt.digits(r.s.phone)}</span>
      </span>
    </Link>
  );
}

const CSV_HEAD = "name,name_fa,email,phone,role,rate,pin";

function downloadCsv(list: StaffMember[], roleKey: (id: string) => string, money: (v: number) => string) {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [CSV_HEAD, ...list.map((s) => [s.name, s.nameFa, s.email, s.phone, roleKey(s.roleId), money(s.hourlyRate), s.pin].map((x) => esc(String(x))).join(","))];
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" }));
  a.download = "staff.csv";
  a.click();
}

/** Reads a CSV in the browser, shows what will be added, then imports through the API. */
function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations("team.staff.importDialog");
  const tt = useTranslations("team");
  const l = useL();
  const fmt = useFormat();
  const roles = useDb((d) => d.roles);
  const staff = useDb((d) => d.staff);
  const file = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<{ ok: StaffInput[]; skipped: number; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const read = async (f: File) => {
    const text = (await f.text()).replace(/^﻿/, "");
    const [head, ...lines] = text.split(/\r?\n/).filter((x) => x.trim());
    const cols = csvCells(head ?? "").map((c) => c.toLowerCase());
    const at = (cells: string[], k: string) => cells[cols.indexOf(k)] ?? "";
    const known = new Set(Object.values(staff).map((s) => s.email.toLowerCase()));
    const pins = new Set(Object.values(staff).map((s) => s.pin));
    const byKey = (k: string) => Object.values(roles).find((r) => r.key === k.toLowerCase() || r.name.en.toLowerCase() === k.toLowerCase())?.id ?? "role-waiter";
    const ok: StaffInput[] = [];
    let skipped = 0;
    for (const line of lines) {
      const c = csvCells(line);
      const email = at(c, "email");
      if (!at(c, "name") || !email.includes("@") || known.has(email.toLowerCase())) {
        skipped++;
        continue;
      }
      known.add(email.toLowerCase());
      let pin = at(c, "pin");
      if (!/^\d{4}$/.test(pin) || pins.has(pin)) pin = freshPin(pins);
      pins.add(pin);
      ok.push({ name: at(c, "name"), nameFa: at(c, "name_fa") || at(c, "name"), email, phone: at(c, "phone"), roleId: byKey(at(c, "role")), stationIds: [], hourlyRate: Math.round(parseFloat(at(c, "rate") || "12") * 100), pin });
    }
    setParsed({ ok, skipped, name: f.name });
  };

  const template = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`${CSV_HEAD}\nNika Rad,نیکا راد,nika.rad@golnar.example,+98 912 555 0101,waiter,11.50,\nTheo Park,تئو پارک,theo.park@golnar.example,+98 912 555 0102,bartender,13,\n`], { type: "text/csv;charset=utf-8" }));
    a.download = "staff-template.csv";
    a.click();
  };

  const close = () => {
    setParsed(null);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <input ref={file} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => e.target.files?.[0] && void read(e.target.files[0])} />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => file.current?.click()}>
            <Upload />
            {parsed ? parsed.name : t("choose")}
          </Button>
          <Button variant="ghost" onClick={template}>
            <Download />
            {t("template")}
          </Button>
        </div>
        {parsed ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">{t("ready", { count: parsed.ok.length })}</p>
            <ul className="max-h-56 divide-y overflow-y-auto rounded-lg border">
              {parsed.ok.map((r) => (
                <li key={r.email} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <PersonAvatar name={r.name} seed={r.email} size="sm" />
                  <span className="min-w-0 flex-1 truncate">{l.fa ? r.nameFa : r.name}</span>
                  <RoleBadge role={roles[r.roleId]} />
                  <Money value={r.hourlyRate} className="text-xs text-muted-foreground" />
                </li>
              ))}
            </ul>
            {parsed.skipped ? <p className="text-xs text-muted-foreground">{t("skipped", { count: parsed.skipped })}</p> : null}
          </div>
        ) : null}
        <DialogFooter>
          <Button
            disabled={!parsed?.ok.length || busy}
            onClick={async () => {
              if (!parsed) return;
              setBusy(true);
              try {
                const n = await api.staff.import(parsed.ok);
                toast.success(t("done", { count: n }));
                close();
              } catch {
                toast.error(tt("failed"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {t("confirm", { count: fmt.integer(parsed?.ok.length ?? 0) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
