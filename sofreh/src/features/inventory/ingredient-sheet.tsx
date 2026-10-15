"use client";

import { CalendarClock, Mail, Pencil, Phone, ShoppingCart, Star } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Bar, ComposedChart, Line, Tooltip, XAxis, YAxis } from "recharts";
import { useCan } from "@/components/domain/can";
import { Money } from "@/components/domain/money";
import { StatusChip, StockStatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { ChartContainer } from "@/components/ui/chart";
import { SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { axisTick, ChartTip, rtlAxis } from "@/features/reports/ui/chart-tip";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { DAY } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Ingredient } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { IngredientIcon, LevelBar, useQty } from "./inv-bits";
import { coverDays, dailyFlow, dishesUsing, stockState, stockValue } from "./lib";

const config = { inQty: { color: "var(--chart-2)" }, outQty: { color: "var(--chart-1)" }, level: { color: "var(--foreground)" } };

export function IngredientSheet({ ing, onEdit }: { ing: Ingredient; onEdit: () => void }) {
  const t = useTranslations("inventory.detail");
  const td = useTranslations("data");
  const tu = useTranslations("common.units");
  const fmt = useFormat();
  const l = useL();
  const qty = useQty();
  const rtl = useLocale() === "fa";
  const { can, special } = useCan();
  const now = useNow(60_000);
  const history = useHistory(true);
  const items = useDb((d) => d.items);
  const supplier = useDb((d) => d.suppliers[ing.supplierId]);
  const movements = useDb((d) => d.movements);
  const staff = useDb((d) => d.staff);
  const mine = useMemo(() => Object.values(movements).filter((m) => m.ingredientId === ing.id).sort((a, b) => b.at.localeCompare(a.at)), [movements, ing.id]);
  const flow = useMemo(() => (now ? dailyFlow(ing, mine, now) : []), [ing, mine, now]);
  const dishes = useMemo(() => dishesUsing(items, ing.id), [items, ing.id]);
  const state = stockState(ing, now);
  const cover = coverDays(ing);
  const lastIn = mine.find((m) => m.reason === "receive");
  const axis = rtlAxis(rtl);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b pe-12">
        <div className="flex items-start gap-3">
          <IngredientIcon category={ing.category} size="lg" />
          <div className="min-w-0 flex-1">
            <SheetTitle className="font-display text-xl">{l.t(ing.name)}</SheetTitle>
            <SheetDescription className="flex flex-wrap items-center gap-2">
              <span>{td(`ingredientCategory.${ing.category}`)}</span>·<span>{td(`storage.${ing.storage}`)}</span>
              <StockStatusChip status={state} size="sm" />
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {special("view_costs") || can("purchasing", "create") ? (
            <Button size="sm" asChild>
              <Link href={`/inventory/purchase-orders?new=1&supplier=${ing.supplierId}&ingredient=${ing.id}`}>
                <ShoppingCart />
                {t("reorder")}
              </Link>
            </Button>
          ) : null}
          {can("inventory", "edit") ? (
            <Button size="sm" variant="outline" onClick={onEdit}>
              <Pencil />
              {t("edit")}
            </Button>
          ) : null}
        </div>
      </SheetHeader>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <section className="rounded-lg border p-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t("onHand")}</p>
              <p className="font-display text-3xl font-semibold tabular-nums">{qty(ing.onHand, ing.unit)}</p>
            </div>
            <div className="text-end text-xs text-muted-foreground">
              <p>{t("usage", { qty: qty(ing.dailyUsage, ing.unit) })}</p>
              <p className={cn("font-medium", cover < 1.5 ? "text-destructive" : cover < 3 ? "text-warning-ink" : "text-foreground")}>{Number.isFinite(cover) ? `≈ ${fmt.number(cover, { maximumFractionDigits: 1 })} d` : "—"}</p>
            </div>
          </div>
          <LevelBar ing={ing} className="mt-3 w-full" />
          <dl className="mt-3 grid grid-cols-4 gap-2 text-center text-xs">
            {(
              [
                ["min", ing.min],
                ["par", ing.par],
                ["max", ing.max],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="rounded-md bg-muted/60 px-1 py-1.5">
                <dt className="text-muted-foreground">{t(k)}</dt>
                <dd className="font-semibold tabular-nums">{qty(v, ing.unit)}</dd>
              </div>
            ))}
            {special("view_costs") ? (
              <div className="rounded-md bg-muted/60 px-1 py-1.5">
                <dt className="text-muted-foreground">Σ</dt>
                <dd className="font-semibold tabular-nums">
                  <Money value={stockValue(ing)} compact />
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("chart")}</h3>
          {history === "ready" && flow.length ? (
            <ChartContainer config={config} className="aspect-auto h-44 w-full">
              <ComposedChart data={flow} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="at" tickFormatter={(v: number) => fmt.date(v, "monthDay")} tickLine={false} axisLine={false} tick={axisTick} minTickGap={24} {...axis.x} />
                <YAxis tickLine={false} axisLine={false} tick={axisTick} width={36} tickFormatter={(v: number) => fmt.number(v, { maximumFractionDigits: 0 })} {...axis.y} />
                <Tooltip
                  cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                  content={(p) => (
                    <ChartTip
                      {...p}
                      title={(label) => fmt.date(Number(label), "medium")}
                      rows={(pl) =>
                        (pl ?? []).map((x) => ({ key: String(x.dataKey), name: t(x.dataKey === "inQty" ? "chartIn" : x.dataKey === "outQty" ? "chartOut" : "chartLevel"), value: qty(Number(x.value), ing.unit), color: x.dataKey === "level" ? "var(--foreground)" : (x.color as string) }))
                      }
                    />
                  )}
                />
                <Bar dataKey="inQty" fill="var(--chart-2)" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
                <Bar dataKey="outQty" fill="var(--chart-1)" radius={[3, 3, 0, 0]} maxBarSize={10} isAnimationActive={false} />
                <Line dataKey="level" type="monotone" stroke="var(--foreground)" strokeWidth={1.5} dot={false} isAnimationActive={false} />
              </ComposedChart>
            </ChartContainer>
          ) : (
            <div className="space-y-2">
              <Skeleton className="h-44 w-full" />
              <p className="text-xs text-muted-foreground">{t("loading")}</p>
            </div>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("batches")}</h3>
          {ing.batches.length ? (
            <ul className="divide-y rounded-lg border text-sm">
              {ing.batches.map((b) => {
                const left = (new Date(b.expiresAt).getTime() - now) / DAY;
                return (
                  <li key={b.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="font-medium tabular-nums">{qty(b.qty, ing.unit)}</span>
                    <span className="text-xs text-muted-foreground">{t("received", { date: fmt.date(b.receivedAt, "monthDay") })}</span>
                    <StatusChip tone={left < 0 ? "danger" : left <= 3 ? "warning" : "neutral"} size="sm" icon={CalendarClock}>
                      {left < 0 ? t("expired") : t("expires", { date: fmt.date(b.expiresAt, "monthDay") })}
                    </StatusChip>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">{t("noBatches")}</p>
          )}
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("usedIn", { count: dishes.length })}</h3>
          {dishes.length ? (
            <ul className="grid grid-cols-2 gap-2">
              {dishes.map((it) => {
                const line = it.recipe.find((r) => r.ingredientId === ing.id)!;
                return (
                  <li key={it.id}>
                    <Link href={`/menu/items/${it.id}?tab=recipe`} className="flex items-center gap-2 rounded-lg border p-1.5 text-sm hover:bg-muted">
                      <DishImage itemId={it.id} size={32} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{l.t(it.name)}</span>
                        <span className="block text-[11px] text-muted-foreground tabular-nums">{qty(line.qty, ing.unit)}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>

        {supplier ? (
          <section className="rounded-lg border p-3">
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">{t("supplier")}</h3>
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg text-sm font-bold text-white" style={{ background: supplier.color }}>
                {supplier.monogram}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/inventory/suppliers?supplier=${supplier.id}`} className="font-medium hover:underline">
                  {l.t(supplier.name)}
                </Link>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="size-3 fill-warning text-warning" />
                  {fmt.number(supplier.rating, { maximumFractionDigits: 1 })} · {supplier.contactName}
                </p>
              </div>
              <div className="flex gap-1">
                <Button asChild size="icon-sm" variant="ghost" aria-label={supplier.phone}>
                  <a href={`tel:${supplier.phone.replace(/\s/g, "")}`}>
                    <Phone />
                  </a>
                </Button>
                <Button asChild size="icon-sm" variant="ghost" aria-label={supplier.email}>
                  <a href={`mailto:${supplier.email}`}>
                    <Mail />
                  </a>
                </Button>
              </div>
            </div>
            {special("view_costs") ? (
              <p className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{t("lastPrice")}</span>
                <span className="font-medium">
                  <Money value={ing.costPerUnit} /> / {tu(ing.unit)}
                  {lastIn ? <span className="ms-2 text-xs text-muted-foreground">{fmt.date(lastIn.at, "monthDay")}</span> : null}
                </span>
              </p>
            ) : null}
          </section>
        ) : null}

        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("movements")}</h3>
          <ul className="divide-y rounded-lg border text-sm">
            {mine.slice(0, 8).map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-3 py-2">
                <span className={cn("w-20 shrink-0 font-semibold tabular-nums", m.delta >= 0 ? "text-success-ink" : "text-destructive")}>{qty(m.delta, ing.unit, { sign: true })}</span>
                <span className="min-w-0 flex-1 truncate">
                  {td(`movementReason.${m.reason}`)}
                  {m.note ? <span className="text-muted-foreground"> · {m.note}</span> : null}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                  {fmt.date(m.at, "monthDay")} {fmt.time(m.at)}
                  {staff[m.by] ? ` · ${l.name(staff[m.by]).split(" ")[0]}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
