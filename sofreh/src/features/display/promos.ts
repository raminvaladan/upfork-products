/**
 * What the guest-facing screens promote: promotions running now or starting soon (with the moment they
 * end or start, for the live countdown) and the kitchen's bestsellers. Pure: unit-testable.
 */
import { hhmmToMinutes, MIN } from "@/lib/time";
import type { Db, MenuItem, Promotion } from "@/mock/types";

export type PromoWindow = { state: "on"; until: number | null } | { state: "soon"; from: number };

const DAY = 24 * 60 * MIN;

function localDayStart(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

/** When the promotion runs relative to `now` (restaurant time), or null when it is off for the next day. */
export function promoWindow(p: Promotion, now: number, horizonMs = DAY): PromoWindow | null {
  if (!p.active) return null;
  const starts = p.startsAt ? new Date(p.startsAt).getTime() : -Infinity;
  const ends = p.endsAt ? new Date(p.endsAt).getTime() : Infinity;
  if (ends <= now || starts - now > horizonMs) return null;
  if (p.usageLimit && p.used >= p.usageLimit) return null;
  if (!p.schedule?.length) {
    if (starts > now) return { state: "soon", from: starts };
    return { state: "on", until: Number.isFinite(ends) ? ends : null };
  }
  let next = Infinity;
  const today = localDayStart(now);
  for (let offset = -1; offset <= 7; offset++) {
    const day = today + offset * DAY;
    const weekday = new Date(day + 12 * 60 * MIN).getDay();
    for (const r of p.schedule) {
      if (!r.days.includes(weekday as never)) continue;
      const from = day + hhmmToMinutes(r.from) * MIN;
      let to = day + hhmmToMinutes(r.to) * MIN;
      if (to <= from) to += DAY;
      const a = Math.max(from, starts);
      const b = Math.min(to, ends);
      if (a >= b) continue;
      if (a <= now && now < b) return { state: "on", until: b };
      if (a > now) next = Math.min(next, a);
    }
  }
  return next - now <= horizonMs ? { state: "soon", from: next } : null;
}

export type Slide =
  | { kind: "promo"; id: string; promo: Promotion; window: PromoWindow; itemId?: string }
  | { kind: "dish"; id: string; item: MenuItem };

/** Running and upcoming promotions first, then up to `dishes` bestsellers (one per category). */
export function buildSlides(db: Pick<Db, "promotions" | "items" | "categories">, now: number, dishes = 4): Slide[] {
  const out: Slide[] = [];
  const promos = Object.values(db.promotions)
    .map((p) => ({ p, w: promoWindow(p, now) }))
    .filter((x): x is { p: Promotion; w: PromoWindow } => !!x.w)
    .sort((a, b) => Number(b.w.state === "on") - Number(a.w.state === "on") || Number(!!b.p.schedule?.length) - Number(!!a.p.schedule?.length));
  for (const { p, w } of promos.slice(0, 5)) {
    const itemId = p.imageId && db.items[p.imageId] ? p.imageId : undefined;
    out.push({ kind: "promo", id: `promo-${p.id}`, promo: p, window: w, itemId });
  }
  const seen = new Set<string>();
  const best = Object.values(db.items)
    .filter((i) => i.active && i.availability.status === "available" && i.badges.includes("bestseller"))
    .sort((a, b) => a.sortOrder - b.sortOrder);
  for (const i of best) {
    if (seen.has(i.categoryId)) continue;
    seen.add(i.categoryId);
    out.push({ kind: "dish", id: `dish-${i.id}`, item: i });
    if (seen.size >= dishes) break;
  }
  return out;
}
