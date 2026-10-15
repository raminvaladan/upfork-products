/**
 * The sales pulse, as plain data: half-hour slots of the service day for the range (an average day when it
 * spans several), the comparison, the projection to close and the lunch / dinner rush.
 */
import type { OrderFact } from "@/features/analytics/facts";
import { booked, coverCount, orderCount, peakWindows, projectRest, SERVICE, serviceMinute, slotCount, slotProfile, type PeakWindow } from "@/features/analytics/series";

export type PulseMetric = "sales" | "orders" | "covers";
export const pulseValue = { sales: booked, orders: orderCount, covers: coverCount } as const;

export type PulsePoint = { i: number; today?: number; compare?: number; projection?: number };

export type Pulse = {
  points: PulsePoint[];
  /** Slot of "now" (fractional), when the range is live. */
  nowSlot?: number;
  peaks: PeakWindow[];
  /** Today so far + projection, for the "projected close" figure. */
  projectedTotal?: number;
  total: number;
  hasCompare: boolean;
};

export function buildPulse(args: {
  facts: readonly OrderFact[];
  compare: readonly OrderFact[] | null;
  metric: PulseMetric;
  days: number;
  compareDays: number;
  /** Minutes after midnight of "now" when the range is today. */
  liveMinute?: number;
}): Pulse {
  const value = pulseValue[args.metric];
  const today = slotProfile(args.facts, value, args.days);
  const ref = args.compare ? slotProfile(args.compare, value, args.compareDays) : null;
  const n = slotCount();
  const total = today.reduce((a, b) => a + b, 0);
  let nowSlot: number | undefined;
  let lastFull = n;
  let projection: number[] = [];
  if (args.liveMinute !== undefined) {
    nowSlot = Math.max(0, Math.min(n - 0.001, (serviceMinute(args.liveMinute) - SERVICE.start) / SERVICE.slot));
    lastFull = Math.floor(nowSlot);
    if (ref) projection = projectRest(today, ref, lastFull);
  }
  const points: PulsePoint[] = [];
  for (let i = 0; i < n; i++) {
    const p: PulsePoint = { i };
    if (i < lastFull || args.liveMinute === undefined) p.today = today[i];
    if (ref) p.compare = ref[i];
    if (projection.length && i >= lastFull) p.projection = projection[i - lastFull];
    points.push(p);
  }
  // The projection starts where the actual line ends, so the two read as one line.
  if (projection.length && lastFull > 0) points[lastFull - 1].projection = today[lastFull - 1];
  const done = today.slice(0, lastFull).reduce((a, b) => a + b, 0);
  const projectedTotal = projection.length ? done + projection.reduce((a, b) => a + b, 0) : undefined;
  // Rushes: from the comparison when there is one (a full day), else from what we have.
  const shape = ref ?? (projection.length ? today.map((v, i) => (i < lastFull ? v : (projection[i - lastFull] ?? 0))) : today);
  return { points, nowSlot, peaks: peakWindows(shape), projectedTotal, total, hasCompare: !!ref };
}

/** "19:30" from minutes after midnight (24 h, wraps after midnight). */
export const slotTime = (minutes: number) => {
  const m = minutes % (24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
export const slotStart = (i: number) => SERVICE.start + i * SERVICE.slot;
