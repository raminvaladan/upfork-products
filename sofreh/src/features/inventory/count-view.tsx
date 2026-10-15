"use client";

import { ArrowLeft, Check, ClipboardCheck, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Ready } from "@/components/domain/ready";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { Ingredient, Unit } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { IngredientIcon, useQty } from "./inv-bits";
import { PageSkeleton } from "./stock-view";

const AREAS = ["walk_in", "freezer", "dry", "bar"] as const;
const STEP: Record<Unit, number> = { kg: 0.1, g: 10, l: 0.1, ml: 10, pc: 1 };
const round = (n: number, unit: Unit) => +n.toFixed(unit === "pc" || unit === "g" || unit === "ml" ? 0 : 2);

export function CountView() {
  return (
    <Ready fallback={<PageSkeleton />}>
      <Guard resource="inventory">
        <Body />
      </Guard>
    </Ready>
  );
}

function Body() {
  const t = useTranslations("inventory.count");
  const ti = useTranslations("inventory");
  const td = useTranslations("data.storage");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const { can, special } = useCan();
  const ingredients = useDb((d) => d.ingredients);
  const [area, setArea] = useState<(typeof AREAS)[number]>("walk_in");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);

  const byArea = useMemo(() => {
    const m = new Map<string, Ingredient[]>();
    for (const i of Object.values(ingredients)) m.set(i.storage, [...(m.get(i.storage) ?? []), i]);
    for (const list of m.values()) list.sort((a, b) => l.t(a.name).localeCompare(l.t(b.name), l.locale));
    return m;
  }, [ingredients, l]);
  const list = byArea.get(area) ?? [];
  const done = list.filter((i) => counts[i.id] !== undefined).length;
  const variances = list
    .filter((i) => counts[i.id] !== undefined && Math.abs(counts[i.id] - i.onHand) > 1e-9)
    .map((i) => ({ ing: i, delta: round(counts[i.id] - i.onHand, i.unit), value: Math.round((counts[i.id] - i.onHand) * i.costPerUnit) }));
  const net = variances.reduce((s, v) => s + v.value, 0);
  const editable = can("inventory", "edit");

  const commit = async () => {
    setBusy(true);
    try {
      const touched = Object.fromEntries(list.filter((i) => counts[i.id] !== undefined).map((i) => [i.id, counts[i.id]]));
      const changed = await api.inventory.count(touched, td(area));
      toast.success(t("committed", { count: changed }));
      setCounts((c) => Object.fromEntries(Object.entries(c).filter(([id]) => !list.some((i) => i.id === id))));
      setReview(false);
    } catch {
      toast.error(ti("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t("title")} description={t("description")} />
      <div className="sticky top-14 z-10 -mx-4 mb-4 space-y-3 border-b bg-background/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        <Segmented
          label={t("title")}
          fill
          value={area}
          onChange={(a) => {
            setArea(a);
            setReview(false);
          }}
          options={AREAS.map((a) => {
            const items = byArea.get(a) ?? [];
            const c = items.filter((i) => counts[i.id] !== undefined).length;
            return { value: a, label: td(a), count: c ? `${fmt.integer(c)}/${fmt.integer(items.length)}` : fmt.integer(items.length) };
          })}
        />
        <div className="flex items-center gap-3">
          <Progress value={list.length ? (done / list.length) * 100 : 0} className="h-2 flex-1" />
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{t("progress", { done: fmt.integer(done), total: fmt.integer(list.length) })}</span>
        </div>
      </div>

      {!review ? (
        <>
          <ul className="space-y-2">
            {list.map((i) => {
              const counted = counts[i.id];
              const touched = counted !== undefined;
              const diff = touched ? round(counted - i.onHand, i.unit) : 0;
              return (
                <li key={i.id} className={cn("flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3 shadow-xs transition-colors", touched && "border-success/40 bg-chip-success/20")}>
                  <IngredientIcon category={i.category} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{l.t(i.name)}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("expected", { qty: qty(i.onHand, i.unit) })}
                      {touched && diff !== 0 ? <span className={cn("ms-2 font-semibold", diff > 0 ? "text-success-ink" : "text-destructive")}>{qty(diff, i.unit, { sign: true })}</span> : null}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <NumberStepper
                      size="lg"
                      value={touched ? counted : round(i.onHand, i.unit)}
                      onChange={(v) => setCounts((c) => ({ ...c, [i.id]: round(Math.max(0, v), i.unit) }))}
                      min={0}
                      max={999999}
                      step={STEP[i.unit]}
                      label={l.t(i.name)}
                      format={(v) => fmt.number(v, { maximumFractionDigits: i.unit === "pc" || i.unit === "g" || i.unit === "ml" ? 0 : 2 })}
                    />
                    <Button size="icon" variant={touched ? "default" : "outline"} className={cn("size-11", touched && "bg-success text-success-foreground hover:bg-success/90")} aria-label={t("skip")} title={t("skip")} onClick={() => setCounts((c) => ({ ...c, [i.id]: touched ? c[i.id] : round(i.onHand, i.unit) }))}>
                      <Check />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="sticky bottom-3 mt-4 flex items-center justify-between gap-3 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur">
            <Button variant="ghost" size="sm" onClick={() => setCounts((c) => Object.fromEntries(Object.entries(c).filter(([id]) => !list.some((i) => i.id === id))))} disabled={!done}>
              <RotateCcw />
              {t("reset")}
            </Button>
            <Button onClick={() => setReview(true)} disabled={!done || !editable}>
              <ClipboardCheck />
              {t("review")}
            </Button>
          </div>
        </>
      ) : (
        <section className="space-y-4">
          {variances.length ? (
            <div className="overflow-hidden rounded-xl border bg-card">
              <table className="w-full text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2 text-start font-medium">{ti("stock.columns.ingredient")}</th>
                    <th className="px-3 py-2 text-end font-medium">{t("variance")}</th>
                    {special("view_costs") ? <th className="px-4 py-2 text-end font-medium">{t("value")}</th> : null}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {variances.map((v) => (
                    <tr key={v.ing.id}>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2.5">
                          <IngredientIcon category={v.ing.category} size="sm" />
                          <span className="min-w-0">
                            <span className="block font-medium">{l.t(v.ing.name)}</span>
                            <span className="text-[11px] text-muted-foreground tabular-nums">
                              {qty(v.ing.onHand, v.ing.unit)} → {qty(counts[v.ing.id], v.ing.unit)}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className={cn("px-3 py-2.5 text-end font-semibold tabular-nums", v.delta > 0 ? "text-success-ink" : "text-destructive")}>{qty(v.delta, v.ing.unit, { sign: true })}</td>
                      {special("view_costs") ? (
                        <td className="px-4 py-2.5 text-end">
                          <Money value={v.value} sign />
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
                {special("view_costs") ? (
                  <tfoot className="border-t bg-muted/30">
                    <tr>
                      <td colSpan={2} className="px-4 py-3 text-end font-semibold">
                        {t("total")}
                      </td>
                      <td className="px-4 py-3 text-end font-semibold">
                        <Money value={net} sign />
                      </td>
                    </tr>
                  </tfoot>
                ) : null}
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-chip-success px-4 py-6 text-center text-sm font-medium text-chip-success-foreground">{t("none")}</p>
          )}
          {list.length - done > 0 ? <p className="text-xs text-muted-foreground">{t("uncounted", { count: list.length - done })}</p> : null}
          <div className="flex items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setReview(false)}>
              <ArrowLeft className="rtl:-scale-x-100" />
              {t("back")}
            </Button>
            <Button onClick={() => void commit()} disabled={busy}>
              <Check />
              {t("commit", { count: variances.length })}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
