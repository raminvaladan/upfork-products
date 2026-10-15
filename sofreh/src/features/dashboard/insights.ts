/**
 * Insights: deterministic, rule-based observations about the last 7 days against the 7 before, computed
 * from the orders. Each rule returns a template id (its sentence lives in dashboard.json → insights.<id>),
 * typed parameters, a "Show me" link and a score; the dashboard shows the strongest 3–5.
 */
import { byItem, byTable, byZone } from "@/features/analytics/breakdowns";
import { factsIn, type OrderFact, type OrderIndex } from "@/features/analytics/facts";
import { prepStats, type Sla } from "@/features/analytics/kitchen";
import { summarize } from "@/features/analytics/summary";
import { DAY } from "@/lib/time";
import type { Db } from "@/mock/types";

export type InsightParam = { t: "min" | "pct" | "points" | "money" | "n"; v: number } | { t: "item" | "zone" | "station" | "channel"; id: string };
export type Insight = {
  id: "zoneTurn" | "friesAttach" | "riser" | "faller" | "slowStation" | "discounts" | "channelShift" | "weekendTicket";
  tone: "good" | "bad" | "neutral";
  params: Record<string, InsightParam>;
  href: string;
  score: number;
};

type Ctx = Pick<Db, "items" | "categories" | "tables" | "zones" | "combos"> & { sla: Sla };

const FRIES = (id: string) => id.includes("fries");

function attachRate(facts: readonly OrderFact[], items: Db["items"], categories: Db["categories"]): { rate: number; base: number } {
  let base = 0;
  let hit = 0;
  for (const f of facts) {
    if (f.kind !== "done") continue;
    const ids = f.o.lines.flatMap((l) => (l.comboChoices?.length ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : []));
    if (!ids.some((id) => categories[items[id]?.categoryId]?.key === "burgers")) continue;
    base++;
    if (ids.some(FRIES)) hit++;
  }
  return { rate: base ? hit / base : 0, base };
}

export function computeInsights(idx: OrderIndex, now: number, ctx: Ctx): Insight[] {
  const week = factsIn(idx, { from: now - 7 * DAY, to: now });
  const prev = factsIn(idx, { from: now - 14 * DAY, to: now - 7 * DAY });
  const out: Insight[] = [];
  if (week.length < 20) return out;

  // 1. Table turn time by zone, against the Main Hall.
  const zones = byZone(byTable(week), ctx.tables, ctx.zones, 1).filter((z) => z.orders >= 15);
  const main = zones.find((z) => z.zoneId === "main") ?? zones[0];
  const slow = zones.filter((z) => z !== main && z.zoneId !== "bar").sort((a, b) => b.turnAvg - a.turnAvg)[0];
  if (main && slow && Math.abs(slow.turnAvg - main.turnAvg) >= 4)
    out.push({ id: "zoneTurn", tone: slow.turnAvg > main.turnAvg ? "bad" : "good", params: { zone: { t: "zone", id: slow.zoneId }, base: { t: "zone", id: main.zoneId }, diff: { t: "min", v: Math.abs(slow.turnAvg - main.turnAvg) }, slower: { t: "n", v: slow.turnAvg > main.turnAvg ? 1 : 0 } }, href: "/reports/tables", score: Math.abs(slow.turnAvg - main.turnAvg) / 4 });

  // 2. Fries with burgers.
  const a = attachRate(week, ctx.items, ctx.categories);
  const b = attachRate(prev, ctx.items, ctx.categories);
  if (a.base >= 15 && b.base >= 15) {
    const d = a.rate - b.rate;
    const combo = ctx.combos["burger-meal"]?.active;
    out.push({ id: "friesAttach", tone: d < -0.02 ? "bad" : d > 0.02 ? "good" : "neutral", params: { rate: { t: "pct", v: a.rate }, change: { t: "points", v: d }, up: { t: "n", v: d >= 0 ? 1 : 0 }, combo: { t: "n", v: combo && d < 0 ? 1 : 0 } }, href: "/menu/insights", score: Math.abs(d) * 25 + 0.5 });
  }

  // 3–4. The dish rising fastest and the one falling fastest (quantity, at least 12 sold in either week).
  const nowItems = new Map(byItem(week, ctx.items).map((s) => [s.itemId, s.qty]));
  const prevItems = new Map(byItem(prev, ctx.items).map((s) => [s.itemId, s.qty]));
  const moves = [...new Set([...nowItems.keys(), ...prevItems.keys()])]
    .map((id) => ({ id, a: nowItems.get(id) ?? 0, b: prevItems.get(id) ?? 0 }))
    .filter((m) => Math.max(m.a, m.b) >= 12 && m.b > 0 && ctx.items[m.id]?.availability.status !== "86")
    .map((m) => ({ ...m, r: (m.a - m.b) / m.b }));
  const up = [...moves].sort((x, y) => y.r - x.r)[0];
  const down = [...moves].sort((x, y) => x.r - y.r)[0];
  if (up && up.r >= 0.12) out.push({ id: "riser", tone: "good", params: { item: { t: "item", id: up.id }, change: { t: "pct", v: up.r }, qty: { t: "n", v: up.a } }, href: `/reports/items`, score: up.r * 3 });
  if (down && down.r <= -0.12) out.push({ id: "faller", tone: "bad", params: { item: { t: "item", id: down.id }, change: { t: "pct", v: -down.r }, qty: { t: "n", v: down.a } }, href: `/menu/items/${down.id}`, score: -down.r * 3 });

  // 5. Slowest station.
  const st = prepStats(week, ctx.sla, (id) => ctx.items[id]?.stationId).stations.filter((s) => s.lines >= 20)[0];
  if (st) out.push({ id: "slowStation", tone: st.lateShare > 0.1 ? "bad" : "neutral", params: { station: { t: "station", id: st.key }, avg: { t: "min", v: st.avg }, late: { t: "pct", v: st.lateShare } }, href: "/reports/kitchen", score: 0.6 + st.lateShare * 4 });

  // 6. Discounts as a share of gross sales.
  const sw = summarize(week);
  const sp = summarize(prev);
  const dw = sw.gross ? sw.discounts / sw.gross : 0;
  const dp = sp.gross ? sp.discounts / sp.gross : 0;
  if (sw.gross && Math.abs(dw - dp) >= 0.005) out.push({ id: "discounts", tone: dw > dp ? "bad" : "good", params: { rate: { t: "pct", v: dw }, prev: { t: "pct", v: dp } }, href: "/reports/discounts", score: Math.abs(dw - dp) * 60 });

  // 7. Delivery share moving.
  const share = (facts: readonly OrderFact[]) => {
    const s = summarize(facts);
    const d = facts.filter((f) => f.kind === "done" && f.channel === "delivery").reduce((x, f) => x + f.net, 0);
    return s.net ? d / s.net : 0;
  };
  const delW = share(week);
  const delP = share(prev);
  if (Math.abs(delW - delP) >= 0.015) out.push({ id: "channelShift", tone: "neutral", params: { channel: { t: "channel", id: "delivery" }, share: { t: "pct", v: delW }, change: { t: "points", v: delW - delP }, up: { t: "n", v: delW >= delP ? 1 : 0 } }, href: "/reports/channels", score: Math.abs(delW - delP) * 25 });

  // 8. Weekend vs weekday average ticket (always available as a fallback).
  const weekend = (f: OrderFact) => f.weekday === 5 || f.weekday === 6;
  const two = factsIn(idx, { from: now - 28 * DAY, to: now });
  const we = summarize(two.filter(weekend));
  const wd = summarize(two.filter((f) => !weekend(f)));
  if (we.completed && wd.completed) out.push({ id: "weekendTicket", tone: "neutral", params: { diff: { t: "money", v: Math.abs(we.avgTicket - wd.avgTicket) }, higher: { t: "n", v: we.avgTicket >= wd.avgTicket ? 1 : 0 }, weekend: { t: "money", v: we.avgTicket } }, href: "/reports/sales-by-time", score: 0.3 });

  return out.sort((x, y) => y.score - x.score).slice(0, 5);
}
