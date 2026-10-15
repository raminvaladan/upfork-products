/**
 * Kitchen-display actions. The order actions (`orders.ts`) work per order, per line or per station;
 * the kitchen screen also needs to act on exactly the lines a ticket shows (a station's lines plus the
 * combo lines that have an item at that station), to take back one struck line, and to edit station SLAs.
 */
import type { OrderStatus } from "@/mock/types";
import { audit, me, nowIso, type D } from "./util";

/** Queued lines → cooking; the order turns "preparing". */
export function startLines(d: D, orderId: string, lineIds: string[]) {
  const o = d.orders[orderId];
  if (!o) return;
  const ids = new Set(lineIds);
  let started = false;
  for (const l of o.lines) {
    if (!ids.has(l.id) || !l.sentAt || l.voided || l.kdsState !== "queued") continue;
    l.kdsState = "cooking";
    started = true;
  }
  if (started && (o.status === "accepted" || o.status === "new")) {
    o.status = "preparing";
    o.timeline.push({ at: nowIso(d), kind: "preparing", by: me() });
  }
}

/** Marks the given lines done; the order turns ready when nothing sent is left (same rule as bumpLines). */
export function finishLines(d: D, orderId: string, lineIds: string[]) {
  const o = d.orders[orderId];
  if (!o) return;
  const at = nowIso(d);
  const ids = new Set(lineIds);
  let changed = false;
  for (const l of o.lines) {
    if (!ids.has(l.id) || !l.sentAt || l.voided || l.kdsState === "done") continue;
    l.kdsState = "done";
    l.doneAt = at;
    changed = true;
  }
  if (!changed) return;
  if (o.status === "accepted" || o.status === "new") o.status = "preparing";
  const pending = o.lines.some((l) => l.sentAt && !l.voided && l.kdsState !== "done");
  const status = o.status as OrderStatus;
  if (!pending && status === "preparing") {
    o.status = "ready";
    o.readyAt = at;
    o.timeline.push({ at, kind: "ready", by: me() });
  } else o.timeline.push({ at, kind: "line_done", by: me() });
}

/** Takes back one struck line (a mis-tap): it goes back to cooking and a ready order to preparing. */
export function unstrikeLine(d: D, orderId: string, lineId: string) {
  const o = d.orders[orderId];
  const l = o?.lines.find((x) => x.id === lineId);
  if (!o || !l || l.kdsState !== "done") return;
  l.kdsState = "cooking";
  l.doneAt = undefined;
  if (o.status === "ready") {
    o.status = "preparing";
    o.readyAt = undefined;
    o.timeline.push({ at: nowIso(d), kind: "recalled", by: me() });
  }
}

/** Station SLA thresholds (minutes). Written to the station and to the kitchen settings, which `slaFor` reads. */
export function setStationSla(d: D, stationId: string, warn: number, late: number) {
  const st = d.stations[stationId];
  if (!st) return;
  const w = Math.max(1, Math.round(warn));
  const l = Math.max(w + 1, Math.round(late));
  const before = [st.slaWarnMin, st.slaLateMin];
  st.slaWarnMin = w;
  st.slaLateMin = l;
  d.settings.kitchenSla[stationId] = { warn: w, late: l };
  audit(
    d,
    me(),
    "kitchen.sla",
    { en: `set the ${st.name.en} SLA to ${w}/${l} min`, fa: `زمان هدف ${st.name.fa} را ${w}/${l} دقیقه گذاشت` },
    { type: "station", id: st.id, label: st.name.en },
    { slaWarnMin: [before[0], w], slaLateMin: [before[1], l] },
  );
}
