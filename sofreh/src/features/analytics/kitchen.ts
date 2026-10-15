/**
 * Kitchen performance: how long dishes take, by station and by dish, how many run late, and the
 * distribution of ticket times. A line's time is sent → done when the kitchen screen recorded it, and
 * otherwise the order's accepted → ready.
 */
import type { OrderLine, Station } from "@/mock/types";
import type { OrderFact } from "./facts";

export type Sla = (stationId: string) => { warn: number; late: number };

const lineMinutes = (l: OrderLine, f: OrderFact): number | undefined => {
  if (l.sentAt && l.doneAt) {
    const m = (new Date(l.doneAt).getTime() - new Date(l.sentAt).getTime()) / 60_000;
    if (m > 0) return m;
  }
  return f.prep;
};

export type PrepStat = { key: string; lines: number; avg: number; late: number; lateShare: number; p90: number };

function finish(map: Map<string, number[]>, lateOf: (key: string, m: number) => boolean): PrepStat[] {
  return [...map.entries()].map(([key, list]) => {
    list.sort((a, b) => a - b);
    const late = list.filter((m) => lateOf(key, m)).length;
    return {
      key,
      lines: list.length,
      avg: list.reduce((s, m) => s + m, 0) / list.length,
      late,
      lateShare: late / list.length,
      p90: list[Math.min(list.length - 1, Math.floor(list.length * 0.9))],
    };
  });
}

/** Average time, late share and 90th percentile by station and by dish. */
export function prepStats(facts: readonly OrderFact[], sla: Sla, itemStation: (itemId: string) => string | undefined) {
  const stations = new Map<string, number[]>();
  const items = new Map<string, number[]>();
  for (const f of facts) {
    if (f.kind === "cancelled") continue;
    for (const l of f.o.lines) {
      if (l.voided || (!l.itemId && !l.comboId)) continue;
      const m = lineMinutes(l, f);
      if (m === undefined) continue;
      (stations.get(l.stationId) ?? stations.set(l.stationId, []).get(l.stationId)!).push(m);
      if (l.itemId) (items.get(l.itemId) ?? items.set(l.itemId, []).get(l.itemId)!).push(m);
    }
  }
  return {
    stations: finish(stations, (s, m) => m > sla(s).late).sort((a, b) => b.avg - a.avg),
    items: finish(items, (id, m) => m > sla(itemStation(id) ?? "default").late).sort((a, b) => b.avg - a.avg),
  };
}

export type Bin = { from: number; to: number; count: number };

/** Ticket times (accepted → ready) in `size`-minute bins up to `max` (the last bin holds everything above). */
export function prepHistogram(facts: readonly OrderFact[], size = 2, max = 40): Bin[] {
  const bins: Bin[] = [];
  for (let m = 0; m < max; m += size) bins.push({ from: m, to: m + size, count: 0 });
  bins.push({ from: max, to: Infinity, count: 0 });
  for (const f of facts) {
    if (f.prep === undefined || f.kind === "cancelled") continue;
    const i = Math.min(bins.length - 1, Math.floor(f.prep / size));
    bins[i].count++;
  }
  return bins;
}

/** Orders whose ticket time went over the late threshold of any of their stations. */
export function lateShare(facts: readonly OrderFact[], sla: Sla): { late: number; total: number } {
  let late = 0;
  let total = 0;
  for (const f of facts) {
    if (f.prep === undefined || f.kind === "cancelled") continue;
    total++;
    const limit = Math.min(...f.o.lines.filter((l) => !l.voided).map((l) => sla(l.stationId).late), Infinity);
    if (Number.isFinite(limit) && f.prep > limit) late++;
  }
  return { late, total };
}

export const stationOrder = (stations: Record<string, Station>) => Object.values(stations).map((s) => s.id);
