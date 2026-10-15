"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { currencies } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useDb } from "@/store/hooks";
import { menuApi } from "../api";
import { ItemThumb } from "../components/item-thumb";
import { MoneyInput } from "@/components/domain/money-input";
import { useRun } from "../use-run";

/** New price for a bulk change: ± percent or amount, optionally rounded to the currency's price step. */
export function adjustedPrice(price: number, mode: "percent" | "amount", dir: 1 | -1, value: number, roundStep: number): number {
  const raw = mode === "percent" ? price * (1 + (dir * value) / 100) : price + dir * value;
  const rounded = roundStep > 1 ? Math.round(raw / roundStep) * roundStep : Math.round(raw);
  return Math.max(0, rounded);
}

/** Bulk reprice with a before/after table, applied in one go with Undo. */
export function PriceAdjustDialog({ open, onOpenChange, ids }: { open: boolean; onOpenChange: (o: boolean) => void; ids: string[] }) {
  const t = useTranslations("menu.bulk.adjust");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const l = useL();
  const run = useRun();
  const items = useDb((d) => d.items);
  const [mode, setMode] = useState<"percent" | "amount">("percent");
  const [dir, setDir] = useState<"up" | "down">("up");
  const [pct, setPct] = useState("5");
  const [amount, setAmount] = useState<number | undefined>(50);
  const [round, setRound] = useState(true);
  const step = currencies[fmt.currency].priceRoundTo;

  const value = mode === "percent" ? Math.max(0, Number(pct.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))) || 0) : (amount ?? 0);
  const rows = useMemo(
    () =>
      ids
        .map((id) => items[id])
        .filter(Boolean)
        .map((item) => ({ item, before: item.price.amount, after: adjustedPrice(item.price.amount, mode, dir === "up" ? 1 : -1, value, round ? step : 1) })),
    [ids, items, mode, dir, value, round, step],
  );
  const changed = rows.filter((r) => r.after !== r.before);

  const apply = async () => {
    const before = Object.fromEntries(rows.map((r) => [r.item.id, r.before]));
    const after = Object.fromEntries(changed.map((r) => [r.item.id, r.after]));
    onOpenChange(false);
    await run(menuApi.setPrices(after), t("applied", { count: changed.length, n: fmt.integer(changed.length) }), () => void menuApi.setPrices(before));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title", { count: ids.length, n: fmt.integer(ids.length) })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label={t("direction")} value={dir} onChange={setDir} options={[{ value: "up", label: t("increase") }, { value: "down", label: t("decrease") }]} />
          <Segmented label={t("by")} value={mode} onChange={setMode} options={[{ value: "percent", label: t("percent") }, { value: "amount", label: t("amount") }]} />
          {mode === "percent" ? (
            <div className="relative w-28">
              <Input value={pct} onChange={(e) => setPct(e.target.value)} inputMode="decimal" dir="ltr" className="h-8 pe-7 text-end tabular-nums" aria-label={t("percent")} />
              <span className="pointer-events-none absolute end-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">%</span>
            </div>
          ) : (
            <MoneyInput size="sm" value={amount} onChange={setAmount} className="w-36" aria-label={t("amount")} />
          )}
          <label className="flex items-center gap-2 text-sm">
            <Switch checked={round} onCheckedChange={setRound} />
            {t("round", { step: fmt.money(step) })}
          </label>
        </div>
        <div className="max-h-[46vh] overflow-y-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-muted/80 text-xs text-muted-foreground backdrop-blur">
              <tr>
                <th className="px-3 py-2 text-start font-semibold">{t("dish")}</th>
                <th className="px-3 py-2 text-end font-semibold">{t("before")}</th>
                <th className="w-6" />
                <th className="px-3 py-2 text-end font-semibold">{t("after")}</th>
                <th className="px-3 py-2 text-end font-semibold">{t("change")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const diff = r.after - r.before;
                return (
                  <tr key={r.item.id} className="border-t">
                    <td className="px-3 py-1.5">
                      <span className="flex items-center gap-2">
                        <ItemThumb itemId={r.item.id} size={32} />
                        <span className="truncate">{l.t(r.item.name)}</span>
                      </span>
                    </td>
                    <td className="px-3 text-end text-muted-foreground tabular-nums">{fmt.money(r.before)}</td>
                    <td className="text-center text-muted-foreground">
                      <ArrowRight className="inline size-3.5 rtl:-scale-x-100" />
                    </td>
                    <td className="px-3 text-end font-semibold tabular-nums">{fmt.money(r.after)}</td>
                    <td className={cn("px-3 text-end text-xs tabular-nums", diff > 0 ? "text-success-ink" : diff < 0 ? "text-destructive-ink" : "text-muted-foreground")}>
                      {fmt.money(diff, { sign: true })} · {fmt.signedPercent(r.before ? diff / r.before : 0, 1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {tc("cancel")}
          </Button>
          <Button onClick={() => void apply()} disabled={!changed.length}>
            {t("apply", { count: changed.length, n: fmt.integer(changed.length) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
