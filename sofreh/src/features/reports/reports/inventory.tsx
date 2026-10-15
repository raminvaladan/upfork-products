"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { SectionCard } from "@/components/domain/section-card";
import { byItem } from "@/features/analytics/breakdowns";
import { inventoryReport, type IngredientStat } from "@/features/analytics/inventory";
import { useL } from "@/hooks/use-format";
import { useRouter } from "@/i18n/navigation";
import type { WasteEntry } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useRegisterExport, useReport } from "../report-data";
import { ChartCard } from "../ui/chart-card";
import { RankChart } from "../ui/charts";
import { SimpleTable, tableCsv, type Col } from "../ui/simple-table";
import { StatStrip } from "../ui/stat-strip";
import { useFigures } from "../ui/use-figures";

const REASONS: WasteEntry["reason"][] = ["expired", "spoiled", "dropped", "overcooked", "returned"];

/** Usage, variance, waste and food cost (COGS %) from the stock trail, the waste log and ingredient costs. */
export function InventoryReport() {
  const t = useTranslations("reports");
  const tw = useTranslations("data.wasteReason");
  const tu = useTranslations("common.units");
  const f = useFigures();
  const l = useL();
  const router = useRouter();
  const { rs, facts, sum } = useReport();
  const movements = useDb((d) => d.movements);
  const waste = useDb((d) => d.waste);
  const ingredients = useDb((d) => d.ingredients);
  const items = useDb((d) => d.items);
  const rep = useMemo(() => inventoryReport(movements, waste, ingredients, rs.range), [movements, waste, ingredients, rs.range]);
  const theoretical = useMemo(() => byItem(facts, items).reduce((a, s) => a + s.cost, 0), [facts, items]);
  const actual = rep.usedCost + rep.wasteCost + Math.max(0, -rep.varianceCost);
  const qty = (n: number, id: string) => `${f.fmt.number(n, { maximumFractionDigits: n < 10 ? 2 : 0 })} ${tu(ingredients[id]?.unit ?? "pc")}`;

  const cols: Col<IngredientStat>[] = [
    { key: "name", label: t("col.ingredient"), render: (r) => <span className="font-medium">{l.t(ingredients[r.ingredientId]?.name)}</span>, value: (r) => l.t(ingredients[r.ingredientId]?.name) },
    { key: "used", label: t("col.used"), align: "end", render: (r) => qty(r.used, r.ingredientId), value: (r) => r.used },
    { key: "usedCost", label: t("col.usageCost"), align: "end", render: (r) => <span className="font-semibold">{f.money(r.usedCost)}</span>, value: (r) => f.csvMoney(r.usedCost) },
    { key: "received", label: t("col.received"), align: "end", render: (r) => (r.received ? qty(r.received, r.ingredientId) : "—"), value: (r) => r.received },
    { key: "variance", label: t("col.variance"), align: "end", render: (r) => (r.variance ? <span className={r.variance < 0 ? "text-destructive-ink" : "text-success-ink dark:text-success"}>{qty(r.variance, r.ingredientId)}</span> : "—"), value: (r) => r.variance },
    { key: "varianceCost", label: t("col.varianceCost"), align: "end", render: (r) => (r.varianceCost ? f.money(r.varianceCost) : "—"), value: (r) => f.csvMoney(r.varianceCost) },
    { key: "wasted", label: t("col.wasted"), align: "end", render: (r) => (r.wasted ? qty(r.wasted, r.ingredientId) : "—"), value: (r) => r.wasted },
  ];
  useRegisterExport(() => tableCsv(cols, rep.rows));
  const reasons = REASONS.map((r) => ({ key: r, value: rep.wasteByReason[r] })).filter((r) => r.value > 0);

  return (
    <div className="space-y-4">
      <StatStrip
        stats={[
          { key: "cogs", label: t("inventory.stats.cogs"), value: f.pct(sum.net ? actual / sum.net : 0, 1), hint: t("inventory.stats.cogsHint", { theoretical: f.pct(sum.net ? theoretical / sum.net : 0, 1) }) },
          { key: "usage", label: t("inventory.stats.usage"), value: f.short(rep.usedCost), hint: t("inventory.stats.usageHint") },
          { key: "waste", label: t("inventory.stats.waste"), value: f.short(rep.wasteCost), hint: t("inventory.stats.wasteHint", { share: f.pct(sum.net ? rep.wasteCost / sum.net : 0, 1) }) },
          { key: "variance", label: t("inventory.stats.variance"), value: f.short(rep.varianceCost), hint: rep.varianceCost < 0 ? t("inventory.stats.shrink") : t("inventory.stats.over") },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <ChartCard
          id="usage"
          title={t("inventory.usage")}
          description={t("inventory.usageHint")}
          summary={t("inventory.usageSummary", { top: rep.rows[0] ? l.t(ingredients[rep.rows[0].ingredientId]?.name) : "—" })}
          height={320}
          chart={<RankChart data={rep.rows.slice(0, 10)} label={(r) => l.t(ingredients[r.ingredientId]?.name)} value={(r) => r.usedCost} color={(_, i) => `color-mix(in oklch, var(--chart-1) ${100 - i * 6}%, var(--muted))`} format={f.axisMoney} nameWidth={130} />}
          table={<SimpleTable cols={[cols[0], cols[1], cols[2]]} rows={rep.rows.slice(0, 10)} rowKey={(r) => r.ingredientId} />}
        />
        <ChartCard
          id="waste"
          title={t("inventory.waste")}
          description={t("inventory.wasteHint")}
          summary={t("inventory.wasteSummary", { list: reasons.map((r) => `${tw(r.key)} ${f.money(r.value)}`).join(", ") })}
          height={320}
          chart={reasons.length ? <RankChart data={reasons} label={(r) => tw(r.key)} value={(r) => r.value} color={() => "var(--chart-4)"} format={f.axisMoney} nameWidth={90} /> : <p className="grid h-full place-items-center text-sm text-muted-foreground">{t("inventory.noWaste")}</p>}
          table={<SimpleTable cols={[{ key: "r", label: t("col.reason"), render: (r: (typeof reasons)[number]) => tw(r.key) }, { key: "v", label: t("col.cost"), align: "end", render: (r) => f.money(r.value) }]} rows={reasons} rowKey={(r) => r.key} />}
        />
      </div>
      <SectionCard title={t("inventory.table")} description={t("inventory.tableHint")} flush bodyClassName="px-5 pb-5">
        <SimpleTable cols={cols} rows={rep.rows} rowKey={(r) => r.ingredientId} maxHeight={520} onRowClick={() => router.push("/inventory")} total={{ name: t("col.total"), usedCost: f.money(rep.usedCost), varianceCost: f.money(rep.varianceCost) }} />
      </SectionCard>
    </div>
  );
}
