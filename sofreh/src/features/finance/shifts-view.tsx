"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowDownToLine, ArrowUpFromLine, FileText, Lock, Unlock } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { Guard, useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Ready } from "@/components/domain/ready";
import { StatusChip } from "@/components/domain/status-chip";
import { PrintPreview } from "@/components/print/print-preview";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { currencies, fromUsdCents } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Db, PaymentMethod, Shift } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { openShift, shiftSummary } from "@/store/selectors-finance";
import { ShiftReport } from "./shift-report";

export function ShiftsView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="shifts">
        <Body />
      </Guard>
    </Ready>
  );
}

function methodsOf(shift: Shift, payments: Db["payments"]) {
  const m = new Map<PaymentMethod, { amount: number; count: number }>();
  for (const p of Object.values(payments)) {
    if (p.shiftId !== shift.id || p.status === "failed" || p.status === "pending") continue;
    const x = m.get(p.method) ?? { amount: 0, count: 0 };
    x.amount += p.amount - p.refunds.reduce((s, r) => s + r.amount, 0);
    x.count++;
    m.set(p.method, x);
  }
  return [...m].map(([method, v]) => ({ method, ...v })).sort((a, b) => b.amount - a.amount);
}

type Report = { shiftId: string; kind: "x" | "z" };

function Body() {
  const t = useTranslations("finance.shifts");
  const tf = useTranslations("finance");
  const fmt = useFormat();
  const l = useL();
  const { can, special } = useCan();
  const now = useNow(30_000);
  const history = useHistory(true);
  const shifts = useDb((d) => d.shifts);
  const payments = useDb((d) => d.payments);
  const staff = useDb((d) => d.staff);
  const registers = useDb((d) => d.registers);
  const settings = useDb((d) => d.settings);
  const current = openShift(shifts, "reg-1");
  const summary = useMemo(() => (current ? shiftSummary(current, payments) : null), [current, payments]);
  const [move, setMove] = useState<"pay_in" | "pay_out" | null>(null);
  const [closing, setClosing] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [paper, setPaper] = useState<"80mm" | "a4">("80mm");
  const closed = useMemo(() => Object.values(shifts).filter((s) => s.closedAt).sort((a, b) => b.openedAt.localeCompare(a.openedAt)), [shifts]);
  const edit = can("shifts", "edit") || special("open_cash_drawer");

  const columns = useMemo<ColumnDef<Shift, unknown>[]>(
    () => [
      { id: "date", accessorFn: (s) => s.openedAt, header: t("columns.date"), meta: { label: t("columns.date") }, cell: ({ row: { original: s } }) => <span className="whitespace-nowrap">{fmt.date(s.openedAt, "medium")}</span> },
      { id: "openedBy", accessorFn: (s) => s.openedBy, header: t("columns.openedBy"), meta: { label: t("columns.openedBy") }, cell: ({ row: { original: s } }) => <span className="text-[0.8125rem]">{staff[s.openedBy] ? l.name(staff[s.openedBy]) : "—"}</span> },
      { id: "closedBy", accessorFn: (s) => s.closedBy, header: t("columns.closedBy"), meta: { label: t("columns.closedBy") }, cell: ({ row: { original: s } }) => <span className="text-[0.8125rem] text-muted-foreground">{s.closedBy && staff[s.closedBy] ? `${l.name(staff[s.closedBy])} · ${fmt.time(s.closedAt!)}` : "—"}</span> },
      { id: "expected", accessorFn: (s) => s.expectedCash ?? 0, header: t("columns.expected"), meta: { label: t("columns.expected"), align: "end" }, cell: ({ row: { original: s } }) => <Money value={s.expectedCash ?? 0} /> },
      { id: "counted", accessorFn: (s) => s.countedTotal ?? 0, header: t("columns.counted"), meta: { label: t("columns.counted"), align: "end" }, cell: ({ row: { original: s } }) => <Money value={s.countedTotal ?? 0} className="font-medium" /> },
      {
        id: "variance",
        accessorFn: (s) => (s.countedTotal ?? 0) - (s.expectedCash ?? 0),
        header: t("columns.variance"),
        meta: { label: t("columns.variance"), align: "end" },
        cell: ({ row: { original: s } }) => {
          const v = (s.countedTotal ?? 0) - (s.expectedCash ?? 0);
          return v === 0 ? (
            <StatusChip tone="success" size="sm">
              {t("count.exact")}
            </StatusChip>
          ) : (
            <span className={cn("font-semibold tabular-nums", Math.abs(v) >= fromUsdCents(500, settings.currency) ? "text-destructive" : "text-warning-ink")}>
              {v > 0 ? "+" : "−"}
              {fmt.money(Math.abs(v))}
            </span>
          );
        },
      },
    ],
    [t, fmt, l, staff, settings.currency],
  );

  const reportShift = report ? shifts[report.shiftId] : undefined;
  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      {current && summary ? (
        <section className="mb-8 overflow-hidden rounded-2xl border bg-card shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b bg-muted/30 px-5 py-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold">
                <span className="size-2 animate-pulse rounded-full bg-success" />
                {t("current")} · {l.t(registers[current.registerId]?.name)}
              </p>
              <p className="text-xs text-muted-foreground">{t("openedBy", { name: staff[current.openedBy] ? l.name(staff[current.openedBy]) : "—", time: fmt.time(current.openedAt) })}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {edit ? (
                <>
                  <Button size="sm" variant="outline" onClick={() => setMove("pay_in")}>
                    <ArrowDownToLine />
                    {t("payIn")}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setMove("pay_out")}>
                    <ArrowUpFromLine />
                    {t("payOut")}
                  </Button>
                </>
              ) : null}
              <Button size="sm" variant="outline" onClick={() => setReport({ shiftId: current.id, kind: "x" })}>
                <FileText />
                {t("xReport")}
              </Button>
              {edit ? (
                <Button size="sm" onClick={() => setClosing(true)}>
                  <Lock />
                  {t("close")}
                </Button>
              ) : null}
            </div>
          </div>
          <div className="grid gap-px bg-border sm:grid-cols-[1.3fr_repeat(4,1fr)]">
            <div className="bg-card px-5 py-4">
              <p className="text-xs text-muted-foreground">{t("expected")}</p>
              <p className="font-display text-4xl font-semibold tabular-nums">
                <Money value={summary.expected} />
              </p>
            </div>
            {(
              [
                ["float", summary.float],
                ["cashSales", summary.cashSales],
                ["payIns", summary.payIns - summary.payOuts],
                ["cardSales", summary.cardSales + summary.otherSales],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="bg-card px-5 py-4">
                <p className="text-xs text-muted-foreground">{k === "payIns" ? `${t("payIns")} − ${t("payOuts")}` : k === "cardSales" ? `${t("cardSales")} + ${t("otherSales")}` : t(k)}</p>
                <p className="text-lg font-semibold tabular-nums">
                  <Money value={v} sign={k === "payIns" && v !== 0} />
                </p>
              </div>
            ))}
          </div>
          {current.movements.length ? (
            <ul className="divide-y border-t text-sm">
              {current.movements.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-2">
                  {m.type === "pay_in" ? <ArrowDownToLine className="size-4 text-success-ink" /> : <ArrowUpFromLine className="size-4 text-destructive" />}
                  <span className="flex-1">{m.reason}</span>
                  <span className="text-xs text-muted-foreground">{fmt.time(m.at)}</span>
                  <Money value={m.type === "pay_in" ? m.amount : -m.amount} className="w-24 text-end font-medium" />
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : (
        <OpenShift />
      )}

      <h2 className="mb-3 font-display text-lg font-semibold rtl:font-bold">{t("history")}</h2>
      {history === "ready" ? <DataTable data={closed} columns={columns} getRowId={(s) => s.id} onRowClick={(s) => setReport({ shiftId: s.id, kind: "z" })} storageKey="shifts" initialSorting={[{ id: "date", desc: true }]} /> : <Skeleton className="h-64" />}
      {history !== "ready" ? <p className="mt-2 text-xs text-muted-foreground">{tf("loading")}</p> : null}

      <MoveDialog type={move} shiftId={current?.id} onClose={() => setMove(null)} />
      {current && summary ? <CloseDialog open={closing} onOpenChange={setClosing} shift={current} expected={summary.expected} onClosed={() => setReport({ shiftId: current.id, kind: "z" })} /> : null}
      {reportShift ? (
        <PrintPreview
          open
          onOpenChange={(o) => !o && setReport(null)}
          title={report!.kind === "z" ? t("report.z") : t("report.x")}
          paper={paper}
          actions={
            <Segmented
              label="paper"
              size="sm"
              value={paper}
              onChange={setPaper}
              options={[
                { value: "80mm", label: t("report.paper80") },
                { value: "a4", label: t("report.a4") },
              ]}
            />
          }
        >
          <ShiftReport shift={reportShift} summary={shiftSummary(reportShift, payments)} kind={report!.kind} paper={paper} byMethod={methodsOf(reportShift, payments)} now={now} />
        </PrintPreview>
      ) : null}
    </>
  );
}

function OpenShift() {
  const t = useTranslations("finance.shifts");
  const tf = useTranslations("finance");
  const currency = useDb((d) => d.settings.currency);
  const [float, setFloat] = useState<number | undefined>(fromUsdCents(20000, currency));
  return (
    <EmptyState
      illustration="closed-sign"
      title={t("none")}
      description={t("noneBody")}
      action={
        <div className="flex flex-wrap items-center justify-center gap-2">
          <MoneyInput value={float} onChange={setFloat} aria-label={t("float")} className="w-40" />
          <Button
            onClick={async () => {
              try {
                await api.shifts.start("reg-1", float ?? 0);
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            <Unlock />
            {t("open")}
          </Button>
        </div>
      }
    />
  );
}

function MoveDialog({ type, shiftId, onClose }: { type: "pay_in" | "pay_out" | null; shiftId?: string; onClose: () => void }) {
  const t = useTranslations("finance.shifts");
  const tf = useTranslations("finance");
  const fmt = useFormat();
  const [amount, setAmount] = useState<number | undefined>();
  const [reason, setReason] = useState("");
  return (
    <Dialog open={!!type} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{type ? t(`moveTitle.${type}`) : ""}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <MoneyInput value={amount} onChange={setAmount} size="lg" autoFocus />
          <div className="space-y-1.5">
            <Label htmlFor="mv-reason">{t("moveReason")}</Label>
            <Input id="mv-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("moveReasonPlaceholder")} />
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={!amount || !reason.trim() || !shiftId}
            onClick={async () => {
              try {
                await api.shifts.move(shiftId!, type!, amount!, reason.trim());
                toast.success(t("moved", { type: type === "pay_in" ? t("payIn") : t("payOut"), amount: fmt.money(amount!) }));
                setAmount(undefined);
                setReason("");
                onClose();
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            {type === "pay_in" ? t("payIn") : t("payOut")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CloseDialog({ open, onOpenChange, shift, expected, onClosed }: { open: boolean; onOpenChange: (o: boolean) => void; shift: Shift; expected: number; onClosed: () => void }) {
  const t = useTranslations("finance.shifts.count");
  const tf = useTranslations("finance");
  const fmt = useFormat();
  const currency = useDb((d) => d.settings.currency);
  const spec = currencies[currency];
  const [counts, setCounts] = useState<Record<string, number>>({});
  const total = spec.denominations.reduce((s, dn) => s + dn * (counts[String(dn)] ?? 0), 0);
  const variance = total - expected;
  const unit = 10 ** spec.decimals;
  const notes = spec.denominations.filter((dn) => dn >= unit);
  const coins = spec.denominations.filter((dn) => dn < unit);
  const group = (title: string, list: number[]) =>
    list.length ? (
      <div>
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {list.map((dn) => (
            <li key={dn} className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2">
              <span className="font-semibold tabular-nums">{fmt.money(dn)}</span>
              <NumberStepper value={counts[String(dn)] ?? 0} onChange={(v) => setCounts((c) => ({ ...c, [String(dn)]: v }))} min={0} max={999} size="sm" label={fmt.money(dn)} />
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {group(t("notes"), notes)}
          {group(t("coins"), coins)}
          <dl className="grid grid-cols-3 gap-2 rounded-xl bg-muted/50 p-3 text-center">
            <div>
              <dt className="text-xs text-muted-foreground">{t("expected")}</dt>
              <dd className="font-semibold">
                <Money value={expected} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("counted")}</dt>
              <dd className="text-lg font-bold">
                <Money value={total} />
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t("variance")}</dt>
              <dd className={cn("font-semibold", variance === 0 ? "text-success-ink" : variance > 0 ? "text-warning-ink" : "text-destructive")}>
                {variance === 0 ? t("exact") : `${variance > 0 ? t("over") : t("short")} ${fmt.money(Math.abs(variance))}`}
              </dd>
            </div>
          </dl>
        </div>
        <DialogFooter>
          <Button
            disabled={total === 0}
            onClick={async () => {
              try {
                await api.shifts.close(shift.id, counts, expected);
                const v = (getDb().shifts[shift.id]?.countedTotal ?? total) - expected;
                toast.success(t("closed", { variance: v === 0 ? t("exact") : `${v > 0 ? t("over") : t("short")} ${fmt.money(Math.abs(v))}` }));
                onOpenChange(false);
                setCounts({});
                onClosed();
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            <Lock />
            {t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
