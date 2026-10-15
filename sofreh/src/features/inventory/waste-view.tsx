"use client";

/* eslint-disable @next/next/no-img-element -- waste photos are small data URLs taken in the browser */
import type { ColumnDef } from "@tanstack/react-table";
import { Camera, Trash2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { Bar, BarChart, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { DataTable } from "@/components/data-table/data-table";
import { Guard, useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { StatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { axisTick, ChartTip, rtlAxis } from "@/features/reports/ui/chart-tip";
import { useFormat, useL } from "@/hooks/use-format";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { WasteEntry } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { IngredientIcon, useQty } from "./inv-bits";
import { PageSkeleton } from "./stock-view";

const REASONS: WasteEntry["reason"][] = ["expired", "spoiled", "dropped", "overcooked", "returned"];
const reasonTone = { expired: "warning", spoiled: "danger", dropped: "info", overcooked: "plum", returned: "neutral" } as const;
const reasonColor = { expired: "var(--chart-3)", spoiled: "var(--chart-5)", dropped: "var(--chart-2)", overcooked: "var(--chart-4)", returned: "var(--muted-foreground)" } as const;

export function WasteView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="inventory">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("inventory.waste");
  const tr = useTranslations("data.wasteReason");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const rtl = useLocale() === "fa";
  const { can, special } = useCan();
  const now = useNow(60_000);
  const history = useHistory(true);
  const waste = useDb((d) => d.waste);
  const ingredients = useDb((d) => d.ingredients);
  const items = useDb((d) => d.items);
  const staff = useDb((d) => d.staff);
  const list = useMemo(() => Object.values(waste).sort((a, b) => b.at.localeCompare(a.at)), [waste]);

  const kpi = useMemo(() => {
    const week = list.filter((w) => now - new Date(w.at).getTime() <= 7 * DAY).reduce((s, w) => s + w.cost, 0);
    const month = list.filter((w) => now - new Date(w.at).getTime() <= 30 * DAY);
    const byReason = REASONS.map((r) => ({ reason: r, cost: month.filter((w) => w.reason === r).reduce((s, w) => s + w.cost, 0) })).sort((a, b) => b.cost - a.cost);
    return { week, month: month.reduce((s, w) => s + w.cost, 0), byReason };
  }, [list, now]);
  const weekly = useMemo(() => {
    const weeks = 12;
    const start = now - weeks * 7 * DAY;
    const out = Array.from({ length: weeks }, (_, i) => ({ at: start + i * 7 * DAY, cost: 0 }));
    for (const w of list) {
      const i = Math.floor((new Date(w.at).getTime() - start) / (7 * DAY));
      if (i >= 0 && i < weeks) out[i].cost += w.cost;
    }
    return out;
  }, [list, now]);
  const axis = rtlAxis(rtl);
  const loading = history !== "ready";

  const what = (w: WasteEntry) => (w.itemId ? l.t(items[w.itemId]?.name) : l.t(ingredients[w.ingredientId ?? ""]?.name));
  const columns = useMemo<ColumnDef<WasteEntry, unknown>[]>(
    () => [
      { id: "when", accessorFn: (w) => w.at, header: t("columns.when"), meta: { label: t("columns.when") }, cell: ({ row: { original: w } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums">{fmt.date(w.at, "monthDay")} {fmt.time(w.at)}</span> },
      {
        id: "what",
        accessorFn: (w) => what(w),
        header: t("columns.what"),
        meta: { label: t("columns.what") },
        cell: ({ row: { original: w } }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            {w.photo ? <img src={w.photo} alt="" className="size-8 shrink-0 rounded-md object-cover" /> : w.itemId ? <DishImage itemId={w.itemId} size={32} /> : ingredients[w.ingredientId ?? ""] ? <IngredientIcon category={ingredients[w.ingredientId!].category} size="sm" /> : null}
            <span className="min-w-0">
              <span className="block truncate font-medium">{what(w)}</span>
              {w.note ? <span className="block truncate text-[11px] text-muted-foreground">{w.note}</span> : null}
            </span>
          </span>
        ),
      },
      {
        id: "qty",
        accessorFn: (w) => w.qty,
        header: t("columns.qty"),
        meta: { label: t("columns.qty"), align: "end" },
        cell: ({ row: { original: w } }) => <span className="tabular-nums">{w.itemId ? `${fmt.integer(w.qty)}×` : qty(w.qty, ingredients[w.ingredientId ?? ""]?.unit ?? "pc")}</span>,
      },
      { id: "reason", accessorFn: (w) => w.reason, header: t("columns.reason"), meta: { label: t("columns.reason"), csv: (w) => tr(w.reason) }, cell: ({ row: { original: w } }) => <StatusChip tone={reasonTone[w.reason]} size="sm">{tr(w.reason)}</StatusChip> },
      ...(special("view_costs") ? ([{ id: "cost", accessorFn: (w) => w.cost, header: t("columns.cost"), meta: { label: t("columns.cost"), align: "end", csv: (w) => fmt.moneyNumber(w.cost) }, cell: ({ row: { original: w } }) => <Money value={w.cost} className="font-medium" /> }] as ColumnDef<WasteEntry, unknown>[]) : []),
      { id: "by", accessorFn: (w) => w.by, header: t("columns.by"), meta: { label: t("columns.by") }, cell: ({ row: { original: w } }) => <span className="text-[0.8125rem] text-muted-foreground">{staff[w.by] ? l.name(staff[w.by]).split(" ")[0] : "—"}</span> },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, tr, fmt, l, qty, special, ingredients, items, staff],
  );

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start">
        {can("inventory", "create") ? <WasteForm /> : null}
        <div className="space-y-5">
          <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border shadow-xs">
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t("kpi.week")}</dt>
              <dd className="text-lg font-semibold">{loading ? "…" : <Money value={kpi.week} />}</dd>
            </div>
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t("kpi.month")}</dt>
              <dd className="text-lg font-semibold">{loading ? "…" : <Money value={kpi.month} />}</dd>
            </div>
            <div className="bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{t("kpi.top")}</dt>
              <dd className="truncate text-lg font-semibold">{loading || !kpi.byReason[0]?.cost ? "—" : tr(kpi.byReason[0].reason)}</dd>
            </div>
          </dl>
          <div className="grid gap-5 md:grid-cols-2">
            <section className="rounded-lg border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">{t("byReason")}</h3>
              {loading ? (
                <Skeleton className="h-44" />
              ) : (
                <ul className="space-y-2.5">
                  {kpi.byReason.map((r) => (
                    <li key={r.reason} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span>{tr(r.reason)}</span>
                        <Money value={r.cost} className="font-medium" />
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full" style={{ width: `${kpi.month ? (r.cost / kpi.month) * 100 : 0}%`, background: reasonColor[r.reason] }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-lg border bg-card p-4">
              <h3 className="mb-3 text-sm font-semibold">{t("weekly")}</h3>
              {loading ? (
                <Skeleton className="h-44" />
              ) : (
                <ChartContainer config={{ cost: { color: "var(--chart-1)" } }} className="aspect-auto h-44 w-full">
                  <BarChart data={weekly} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                    <XAxis dataKey="at" tickFormatter={(v: number) => fmt.date(v, "monthDay")} tickLine={false} axisLine={false} tick={axisTick} minTickGap={20} {...axis.x} />
                    <YAxis tickLine={false} axisLine={false} tick={axisTick} width={44} tickFormatter={(v: number) => fmt.money(v, { compact: true })} {...axis.y} />
                    <Tooltip cursor={{ fill: "var(--muted)", opacity: 0.5 }} content={(p) => <ChartTip {...p} title={(label) => fmt.date(Number(label), "medium")} rows={(pl) => (pl ?? []).map((x) => ({ key: "cost", name: t("columns.cost"), value: fmt.money(Number(x.value)), color: "var(--chart-1)" }))} />} />
                    <Bar dataKey="cost" fill="var(--chart-1)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ChartContainer>
              )}
            </section>
          </div>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-64 w-full" />
              <p className="text-xs text-muted-foreground">{t("loading")}</p>
            </div>
          ) : (
            <DataTable data={list} columns={columns} getRowId={(w) => w.id} storageKey="waste" initialSorting={[{ id: "when", desc: true }]} empty={<p className="py-8 text-center text-sm text-muted-foreground">{t("empty")}</p>} />
          )}
        </div>
      </div>
    </>
  );
}

/** Shrinks a picked photo to a small JPEG so it can live in the demo's local storage. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 320 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

function WasteForm() {
  const t = useTranslations("inventory.waste.form");
  const ti = useTranslations("inventory");
  const tr = useTranslations("data.wasteReason");
  const tu = useTranslations("common.units");
  const fmt = useFormat();
  const l = useL();
  const ingredients = useDb((d) => d.ingredients);
  const items = useDb((d) => d.items);
  const [kind, setKind] = useState<"ingredient" | "dish">("ingredient");
  const [id, setId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState<WasteEntry["reason"]>("spoiled");
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const ing = kind === "ingredient" ? ingredients[id] : undefined;
  const n = Number(amount.replace(",", "."));
  const valid = !!id && Number.isFinite(n) && n > 0 && (!ing || n <= ing.onHand);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    try {
      const wid = await api.inventory.waste({ ingredientId: kind === "ingredient" ? id : undefined, itemId: kind === "dish" ? id : undefined, qty: n, reason, note: note.trim() || undefined, photo });
      const cost = getDb().waste[wid]?.cost ?? 0;
      toast.success(t("logged", { what: kind === "dish" ? l.t(items[id]?.name) : l.t(ing?.name), cost: fmt.money(cost) }));
      setAmount("");
      setNote("");
      setPhoto(undefined);
    } catch {
      toast.error(ti("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border bg-card p-4 shadow-xs lg:sticky lg:top-20">
      <h3 className="flex items-center gap-2 font-semibold">
        <Trash2 className="size-4 text-muted-foreground" />
        {t("title")}
      </h3>
      <Segmented
        label={t("kind")}
        size="sm"
        fill
        value={kind}
        onChange={(k) => {
          setKind(k);
          setId("");
        }}
        options={[
          { value: "ingredient", label: t("ingredient") },
          { value: "dish", label: t("dish") },
        ]}
      />
      <Select value={id} onValueChange={setId}>
        <SelectTrigger className="w-full">
          <SelectValue placeholder={t("pick")} />
        </SelectTrigger>
        <SelectContent>
          {kind === "ingredient"
            ? Object.values(ingredients).map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  <IngredientIcon category={i.category} size="sm" className="size-5 rounded" />
                  {l.t(i.name)}
                </SelectItem>
              ))
            : Object.values(items).map((i) => (
                <SelectItem key={i.id} value={i.id}>
                  <DishImage itemId={i.id} size={20} />
                  {l.t(i.name)}
                </SelectItem>
              ))}
        </SelectContent>
      </Select>
      <div className="space-y-1.5">
        <Label htmlFor="waste-qty">
          {t("qty")} {ing ? `(${tu(ing.unit)})` : kind === "dish" ? "(×)" : ""}
        </Label>
        <Input id="waste-qty" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" dir="ltr" aria-invalid={amount !== "" && !valid} />
      </div>
      <div className="space-y-1.5">
        <Label>{t("reason")}</Label>
        <div className="flex flex-wrap gap-1.5">
          {REASONS.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r} className={cn("h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30", reason === r ? "border-primary-edge bg-accent text-accent-foreground" : "hover:bg-muted")}>
              {tr(r)}
            </button>
          ))}
        </div>
      </div>
      <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("note")} aria-label={t("note")} />
      <div className="flex items-center gap-3">
        <input
          ref={file}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setPhoto(await shrink(f));
            e.target.value = "";
          }}
        />
        {photo ? (
          <span className="relative">
            <img src={photo} alt="" className="size-14 rounded-lg object-cover" />
            <button type="button" onClick={() => setPhoto(undefined)} className="absolute -end-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-foreground text-background" aria-label="×">
              <X className="size-3" />
            </button>
          </span>
        ) : null}
        <Button type="button" variant="outline" size="sm" onClick={() => file.current?.click()}>
          <Camera />
          {t("addPhoto")}
        </Button>
      </div>
      <Button type="submit" className="w-full" disabled={!valid || busy}>
        {t("submit")}
      </Button>
    </form>
  );
}
