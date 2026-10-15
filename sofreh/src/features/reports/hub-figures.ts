/**
 * The report hub's headline figures: one number per report for the last 7 days, its change against the 7
 * days before, and a daily series for the card's sparkline. Pure, from the same analytics as the reports.
 */
import { byChannel, byItem, byStaff } from "@/features/analytics/breakdowns";
import { factsIn, type OrderIndex } from "@/features/analytics/facts";
import { firstVisits } from "@/features/analytics/customers";
import { inventoryReport } from "@/features/analytics/inventory";
import { byMethod } from "@/features/analytics/payments";
import { daysOf, orderCount, slotProfile } from "@/features/analytics/series";
import { change, dailySummaries, summarize } from "@/features/analytics/summary";
import type { Range } from "@/lib/ranges";
import { DAY, dateKey } from "@/lib/time";
import type { Db } from "@/mock/types";
import type { ReportSlug } from "./catalog";

export type HubFigure = { value: number; kind: "money" | "count" | "pct" | "minutes" | "hour" | "item" | "staff"; ref?: string; delta?: number; invert?: boolean; spark: number[] };

export function hubFigures(idx: OrderIndex, db: Pick<Db, "items" | "payments" | "movements" | "waste" | "ingredients">, today: number): Record<ReportSlug, HubFigure> {
  const range: Range = { from: today - 6 * DAY, to: today + DAY };
  const prev: Range = { from: range.from - 7 * DAY, to: range.from };
  const facts = factsIn(idx, range);
  const before = factsIn(idx, prev);
  const s = summarize(facts);
  const p = summarize(before);
  const days = dailySummaries(facts, daysOf(range), dateKey);
  const per = (fn: (x: (typeof days)[number]["s"]) => number) => days.map((d) => fn(d.s));

  const profile = slotProfile(facts, orderCount, 7);
  let peak = 0;
  profile.forEach((v, i) => (v > profile[peak] ? (peak = i) : null));
  const items = byItem(facts, db.items).sort((a, b) => b.revenue - a.revenue);
  const staff = byStaff(facts);
  const dine = byChannel(facts).find((c) => c.key === "dine_in")?.share ?? 0;
  const dineBefore = byChannel(before).find((c) => c.key === "dine_in")?.share;
  const card = byMethod(db.payments, range).find((m) => m.method === "card")?.share ?? 0;
  const cardBefore = byMethod(db.payments, prev).find((m) => m.method === "card")?.share;
  const turned = facts.filter((f) => f.turn !== undefined);
  const turnedBefore = before.filter((f) => f.turn !== undefined);
  const avg = (l: typeof facts) => (l.length ? l.reduce((a, f) => a + f.turn!, 0) / l.length : 0);
  const first = firstVisits(idx);
  const returningShare = (list: typeof facts, r: Range) => {
    const ids = new Set(list.filter((f) => f.o.customerId && f.kind !== "cancelled").map((f) => f.o.customerId!));
    let ret = 0;
    for (const id of ids) if ((first.get(id) ?? 0) < r.from) ret++;
    return ids.size ? ret / ids.size : 0;
  };
  const inv = inventoryReport(db.movements, db.waste, db.ingredients, range);
  const invBefore = inventoryReport(db.movements, db.waste, db.ingredients, prev);
  const cogs = s.net ? (inv.usedCost + inv.wasteCost) / s.net : 0;
  const cogsBefore = p.net ? (invBefore.usedCost + invBefore.wasteCost) / p.net : undefined;

  return {
    "sales-summary": { value: s.net, kind: "money", delta: change(s.net, p.net), spark: per((x) => x.net) },
    "sales-by-time": { value: 10 * 60 + peak * 30, kind: "hour", spark: profile },
    items: { value: items[0]?.qty ?? 0, kind: "item", ref: items[0]?.itemId, spark: per((x) => x.orders) },
    channels: { value: dine, kind: "pct", delta: dineBefore !== undefined ? dine - dineBefore : undefined, spark: per((x) => x.covers) },
    payments: { value: card, kind: "pct", delta: cardBefore !== undefined ? card - cardBefore : undefined, spark: per((x) => x.collected) },
    discounts: { value: s.gross ? s.discounts / s.gross : 0, kind: "pct", invert: true, delta: p.gross ? s.discounts / s.gross - p.discounts / p.gross : undefined, spark: per((x) => x.discounts) },
    taxes: { value: s.tax, kind: "money", delta: change(s.tax, p.tax), spark: per((x) => x.tax) },
    staff: { value: staff[0]?.net ?? 0, kind: "staff", ref: staff[0]?.staffId, spark: per((x) => x.tips) },
    kitchen: { value: s.avgPrep, kind: "minutes", invert: true, delta: change(s.avgPrep, p.avgPrep), spark: per((x) => x.avgPrep) },
    tables: { value: avg(turned), kind: "minutes", invert: true, delta: change(avg(turned), avg(turnedBefore)), spark: per((x) => x.covers) },
    customers: { value: returningShare(facts, range), kind: "pct", delta: returningShare(facts, range) - returningShare(before, prev), spark: per((x) => x.orders) },
    inventory: {
      value: cogs,
      kind: "pct",
      invert: true,
      delta: cogsBefore !== undefined ? cogs - cogsBefore : undefined,
      spark: days.map((d) => {
        const r = inventoryReport(db.movements, db.waste, db.ingredients, { from: d.t, to: d.t + DAY });
        return d.s.net ? (r.usedCost + r.wasteCost) / d.s.net : 0;
      }),
    },
  };
}
