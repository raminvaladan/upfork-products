"use client";

import { Check, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel, Promotion } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { CHANNELS } from "../components/channel-toggles";
import { ItemThumb } from "../components/item-thumb";
import { nextInSchedule, runExample, sampleCart, type ExampleLine } from "../lib/promo-example";

/** A small cart run through the pricing engine with this promotion — every step shown, live as you edit. */
export function ExampleOrder({ p }: { p: Promotion }) {
  const t = useTranslations("menu.promotions.example");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(60_000);
  const items = useDb((d) => d.items);
  const settings = useDb((d) => d.settings);
  const scopeKey = JSON.stringify([p.kind, p.scope, p.minOrder]);
  const [state, setState] = useState<{ key: string; cart: ExampleLine[] } | null>(null);
  const cart = state?.key === scopeKey ? state.cart : sampleCart(p, items);
  const setCart = (c: ExampleLine[]) => setState({ key: scopeKey, cart: c });
  const [channel, setChannel] = useState<Channel>(p.channels[0] ?? "dine_in");
  const at = useMemo(() => {
    const base = Math.max(now, p.startsAt ? new Date(p.startsAt).getTime() : 0);
    return nextInSchedule(p, base);
  }, [now, p]);
  const r = useMemo(() => runExample(p, cart, items, settings, channel, at), [p, cart, items, settings, channel, at]);

  const checks: { key: string; ok: boolean }[] = [
    { key: "active", ok: !(r.check.ok === false && r.check.reason === "inactive") },
    { key: "window", ok: !(r.check.ok === false && (r.check.reason === "not_started" || r.check.reason === "expired")) },
    { key: "channel", ok: !(r.check.ok === false && r.check.reason === "channel") },
    { key: "schedule", ok: !(r.check.ok === false && r.check.reason === "schedule") },
    { key: "minOrder", ok: !(r.check.ok === false && r.check.reason === "min_order") },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented size="sm" label={t("channel")} value={channel} onChange={setChannel} options={CHANNELS.map((c) => ({ value: c, label: tc(c) }))} className="max-w-full overflow-x-auto" />
        <Button type="button" variant="ghost" size="xs" onClick={() => setState(null)}>
          <RotateCcw />
          {t("reset")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("at", { when: fmt.dateTime(at) })}</p>
      <ul className="space-y-2">
        {r.lines.map((line, i) => (
          <li key={line.id} className="flex items-center gap-2.5">
            <ItemThumb itemId={line.itemId!} size={34} plate={false} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{l.t(line.item.name)}</p>
              <p className={cn("text-[11px]", line.inScope && p.kind !== "coupon" ? "text-success-ink" : "text-muted-foreground")}>
                {fmt.money(line.unitPrice)} {p.kind !== "coupon" ? (line.inScope ? `· ${t("inScope")}` : `· ${t("outOfScope")}`) : ""}
              </p>
            </div>
            <NumberStepper size="sm" value={line.qty} min={0} max={9} onChange={(v) => setCart(cart.map((c, k) => (k === i ? { ...c, qty: v } : c)).filter((c) => c.qty > 0))} label={t("qty")} />
          </li>
        ))}
      </ul>
      <dl className="space-y-1.5 rounded-lg border bg-card p-3 text-sm">
        <Row label={t("subtotal")} value={r.subtotal} />
        <div className="space-y-1 border-y border-dashed py-2 text-xs">
          {checks.map((c) => (
            <p key={c.key} className={cn("flex items-center gap-1.5", c.ok ? "text-muted-foreground" : "font-medium text-destructive-ink")}>
              {c.ok ? <Check className="size-3.5 text-success-ink" /> : <X className="size-3.5" />}
              {t(`checks.${c.key}`)}
            </p>
          ))}
        </div>
        {p.kind === "combo_price" ? (
          <p className="text-xs text-muted-foreground">{t("comboNote")}</p>
        ) : (
          <>
            <Row label={p.kind === "coupon" ? t("base") : t("baseScoped")} value={r.base} muted />
            <div className="flex justify-between gap-3 text-muted-foreground">
              <dt>{p.kind === "bogo" ? t("bogoStep") : p.discount.type === "percent" ? t("percentStep", { pct: fmt.number(p.discount.value) }) : t("amountStep")}</dt>
              <dd className="tabular-nums">{fmt.money(r.raw)}</dd>
            </div>
            {r.capped ? (
              <div className="flex justify-between gap-3 text-warning-ink">
                <dt>{t("capStep", { cap: fmt.money(p.discount.cap ?? 0) })}</dt>
                <dd className="tabular-nums">{fmt.money(r.discount)}</dd>
              </div>
            ) : null}
            <Row label={t("discount")} value={r.discount} neg />
          </>
        )}
        <Row label={t("net")} value={r.totals.net} />
        <Row label={settings.taxInclusive ? t("taxIncluded") : t("tax")} value={r.totals.tax} muted />
        <div className="border-t pt-1.5">
          <Row label={t("total")} value={r.totals.total} strong />
        </div>
        {r.discount > 0 ? <p className="text-end text-xs font-medium text-success-ink">{t("saves", { pct: fmt.percent(r.subtotal ? r.discount / r.subtotal : 0, 1) })}</p> : null}
      </dl>
    </div>
  );
}

function Row({ label, value, strong, muted, neg }: { label: string; value: number; strong?: boolean; muted?: boolean; neg?: boolean }) {
  const fmt = useFormat();
  return (
    <div className={cn("flex justify-between gap-3", strong && "text-base font-semibold", muted && "text-muted-foreground")}>
      <dt>{label}</dt>
      <dd className={cn("tabular-nums", neg && value > 0 && "text-success-ink")}>{neg && value > 0 ? `−${fmt.money(value)}` : fmt.money(value)}</dd>
    </div>
  );
}
