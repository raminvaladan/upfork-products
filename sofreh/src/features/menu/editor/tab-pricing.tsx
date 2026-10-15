"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useQueryState } from "nuqs";
import { useMemo } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useCan } from "@/components/domain/can";
import { Sparkline } from "@/components/charts/sparkline";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { channelIcon } from "../components/channel-toggles";
import { Field, Panel } from "../components/field";
import { MoneyInput } from "@/components/domain/money-input";
import { marginOf, recipeCost } from "../lib/costing";
import { MarginMeter } from "./margin-meter";
import type { ItemForm } from "./schema";

export function TabPricing({ item }: { item: MenuItem }) {
  const t = useTranslations("menu.editor.pricing");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const l = useL();
  const { special } = useCan();
  const showCosts = special("view_costs");
  const [, setTab] = useQueryState("tab");
  const { control, formState } = useFormContext<ItemForm>();
  const [price, channelPrices, costSource, manualCost, recipe] = useWatch({ control, name: ["price", "channelPrices", "costSource", "manualCost", "recipe"] });
  const ingredients = useDb((d) => d.ingredients);
  const taxClasses = useDb((d) => d.settings.taxClasses);
  const taxInclusive = useDb((d) => d.settings.taxInclusive);

  const fromRecipe = useMemo(() => recipeCost(recipe, ingredients), [recipe, ingredients]);
  const cost = costSource === "recipe" ? fromRecipe : manualCost;
  const m = marginOf(price ?? 0, cost);
  const history = [...(item.priceHistory ?? [])];
  const series = [...history.map((h) => h.amount), ...(history.at(-1)?.amount !== price && price ? [price] : [])];

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <div className="space-y-5">
        <Panel title={t("price.title")} description={taxInclusive ? t("price.inclusive") : t("price.exclusive")}>
          <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
            <Field label={t("price.base")} error={formState.errors.price?.message}>
              <Controller control={control} name="price" render={({ field }) => <MoneyInput size="lg" value={field.value || undefined} onChange={(v) => field.onChange(v ?? 0)} onBlur={field.onBlur} aria-invalid={!!formState.errors.price} aria-label={t("price.base")} />} />
            </Field>
            <Field label={t("price.tax")}>
              <Controller
                control={control}
                name="taxClassId"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {taxClasses.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {l.t(c.name)} <span className="text-muted-foreground tabular-nums">{fmt.percent(c.rate / 100, 1)}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </Field>
          </div>
          <div className="mt-5">
            <p className="text-sm font-medium">{t("channels.title")}</p>
            <p className="mb-3 text-xs text-muted-foreground">{t("channels.body")}</p>
            <div className="divide-y rounded-lg border">
              {channelPrices.map((c, i) => {
                const Ico = channelIcon[c.channel];
                const diff = c.amount - (price ?? 0);
                return (
                  <div key={c.channel} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                    <Ico className="size-4 text-muted-foreground" />
                    <span className="w-28 text-sm font-medium">{tc(c.channel)}</span>
                    <Controller
                      control={control}
                      name={`channelPrices.${i}.on`}
                      render={({ field }) => (
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Switch checked={field.value} onCheckedChange={field.onChange} size="sm" />
                          {field.value ? t("channels.own") : t("channels.same")}
                        </label>
                      )}
                    />
                    <div className="ms-auto flex items-center gap-3">
                      {c.on && diff ? <span className={cn("text-xs tabular-nums", diff > 0 ? "text-success-ink" : "text-destructive-ink")}>{fmt.money(diff, { sign: true })}</span> : null}
                      <Controller control={control} name={`channelPrices.${i}.amount`} render={({ field }) => <MoneyInput size="sm" className="w-32" disabled={!c.on} value={c.on ? field.value : (price ?? 0)} onChange={(v) => field.onChange(v ?? 0)} aria-label={tc(c.channel)} />} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Panel>

        {showCosts ? (
          <Panel
            title={t("cost.title")}
            description={t("cost.body")}
            actions={<Controller control={control} name="costSource" render={({ field }) => <Segmented size="sm" label={t("cost.title")} value={field.value} onChange={field.onChange} options={[{ value: "recipe", label: t("cost.recipe") }, { value: "manual", label: t("cost.manual") }]} />} />}
          >
            {costSource === "recipe" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-muted/60 px-4 py-3">
                <div>
                  <p className="text-2xl font-semibold tabular-nums">{fmt.money(fromRecipe)}</p>
                  <p className="text-xs text-muted-foreground">{recipe.length ? t("cost.fromLines", { count: recipe.length, n: fmt.integer(recipe.length) }) : t("cost.noRecipe")}</p>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => void setTab("recipe")}>
                  {t("cost.editRecipe")}
                  <ArrowRight className="rtl:-scale-x-100" />
                </Button>
              </div>
            ) : (
              <Field label={t("cost.manualLabel")} hint={t("cost.manualHint", { recipe: fmt.money(fromRecipe) })}>
                <Controller control={control} name="manualCost" render={({ field }) => <MoneyInput value={field.value} onChange={(v) => field.onChange(v ?? 0)} className="max-w-56" aria-label={t("cost.manualLabel")} />} />
              </Field>
            )}
          </Panel>
        ) : null}
      </div>

      <div className="space-y-5">
        {showCosts ? (
          <Panel title={t("margin.title")}>
            <div className="mb-5 grid grid-cols-3 gap-3">
              <Stat label={t("margin.margin")} value={fmt.percent(m.marginPct, 1)} big />
              <Stat label={t("margin.perPortion")} value={fmt.money(m.margin)} />
              <Stat label={t("margin.foodCost")} value={fmt.percent(m.foodCostPct, 1)} />
            </div>
            <MarginMeter foodCostPct={m.foodCostPct} />
            {channelPrices.some((c) => c.on) ? (
              <div className="mt-4 space-y-1.5 border-t pt-3">
                {channelPrices
                  .filter((c) => c.on)
                  .map((c) => {
                    const cm = marginOf(c.amount, cost);
                    return (
                      <p key={c.channel} className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{tc(c.channel)}</span>
                        <span className="tabular-nums">
                          {fmt.money(cm.margin)} · {fmt.percent(cm.marginPct, 1)}
                        </span>
                      </p>
                    );
                  })}
              </div>
            ) : null}
          </Panel>
        ) : null}
        <Panel title={t("history.title")} description={history.length ? t("history.body", { count: history.length, n: fmt.integer(history.length) }) : t("history.none")}>
          {series.length >= 2 ? <Sparkline values={series} height={56} color="var(--chart-1)" className="mb-3" /> : null}
          <ol className="space-y-1.5 text-sm">
            {[...history].reverse().map((h, i, arr) => {
              const prev = arr[i + 1]?.amount;
              return (
                <li key={h.at + i} className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">{fmt.date(h.at, "medium")}</span>
                  <span className="flex items-center gap-2 tabular-nums">
                    {prev !== undefined ? <span className={cn("text-xs", h.amount >= prev ? "text-success-ink" : "text-destructive-ink")}>{fmt.signedPercent(prev ? (h.amount - prev) / prev : 0, 1)}</span> : null}
                    <span className="font-medium">{fmt.money(h.amount)}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="truncate text-xs text-muted-foreground">{label}</p>
      <p className={cn("font-semibold tabular-nums", big ? "font-display text-3xl" : "mt-1.5 text-lg")}>{value}</p>
    </div>
  );
}
