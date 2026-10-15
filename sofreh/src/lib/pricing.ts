/**
 * Sofreh's pricing engine. Pure, framework-free, integer-only (minor units). Every total on screen —
 * POS ticket, payment, receipt, invoice, report — comes from these functions.
 *
 * Order of operations:
 *   line total = (unit price + Σ modifier delta × modifier qty) × qty
 *   → line discounts → order discounts (manual, coupon, automatic promotions; percent with cap or amount)
 *   → service charge (dine-in, % of the discounted net) → taxes by class (inclusive or exclusive)
 *   → tip (pre- or post-tax base) → rounding to the currency step → payments, balance and change.
 */

export type Minor = number;

export type DiscountSpec = {
  kind: "percent" | "amount";
  value: number;
  /** Maximum amount for a percent discount. */
  cap?: Minor;
};

export type PricedModifier = { priceDelta: Minor; qty?: number };

export type PricedLine = {
  id: string;
  unitPrice: Minor;
  qty: number;
  modifiers: PricedModifier[];
  taxClassId: string;
  discount?: DiscountSpec;
  voided?: boolean;
  categoryId?: string;
  itemId?: string;
  seat?: number;
};

export type TaxRate = { id: string; rate: number };

export type TotalsInput = {
  lines: PricedLine[];
  orderDiscounts?: DiscountSpec[];
  /** Percent of the discounted net; 0 when the order is not dine-in. */
  serviceChargePct?: number;
  taxRates: TaxRate[];
  taxInclusive: boolean;
  tip?: { kind: "amount"; value: Minor } | { kind: "percent"; value: number; base: "pre_tax" | "post_tax" };
  /** Totals round to this step (1 = exact). */
  roundTo?: number;
  paid?: Minor;
};

export type TaxBreakdown = { taxClassId: string; rate: number; base: Minor; amount: Minor };

export type ComputedTotals = {
  subtotal: Minor;
  lineDiscounts: Minor;
  orderDiscounts: Minor;
  /** Each order discount's own amount, in input order. */
  orderDiscountAmounts: Minor[];
  net: Minor;
  serviceCharge: Minor;
  tax: Minor;
  taxes: TaxBreakdown[];
  tip: Minor;
  rounding: Minor;
  total: Minor;
  paid: Minor;
  balance: Minor;
  /** Every line's share of the net after all discounts (used by split by seat / by item). */
  lineNets: Record<string, Minor>;
};

/** Rounds half away from zero. */
export const roundHalf = (n: number): number => (n < 0 ? -Math.round(-n) : Math.round(n));

/** Rounds to the nearest multiple of `step` (half away from zero). */
export function roundToStep(amount: Minor, step = 1): Minor {
  if (step <= 1) return roundHalf(amount);
  return roundHalf(amount / step) * step;
}

export const percentOf = (base: Minor, pct: number): Minor => roundHalf((base * pct) / 100);

export function unitTotal(line: Pick<PricedLine, "unitPrice" | "modifiers">): Minor {
  return line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0);
}

export function lineGross(line: PricedLine): Minor {
  return line.voided ? 0 : unitTotal(line) * line.qty;
}

/** The amount a discount takes from `base`, never more than the base. */
export function discountAmount(spec: DiscountSpec, base: Minor): Minor {
  if (base <= 0) return 0;
  const raw = spec.kind === "percent" ? percentOf(base, spec.value) : spec.value;
  const capped = spec.kind === "percent" && spec.cap !== undefined ? Math.min(raw, spec.cap) : raw;
  return Math.max(0, Math.min(base, capped));
}

/**
 * Splits `total` across `weights` so the parts always sum exactly to `total` (largest remainder).
 * Parts are multiples of `step` where possible; any sub-step leftover goes to the first part.
 */
export function allocate(total: Minor, weights: number[], step = 1): Minor[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((s, w) => s + Math.max(0, w), 0);
  const safe = sum > 0 ? weights.map((w) => Math.max(0, w)) : weights.map(() => 1);
  const wsum = sum > 0 ? sum : weights.length;
  const units = Math.floor(total / step);
  const leftover = total - units * step;
  const exact = safe.map((w) => (units * w) / wsum);
  const floors = exact.map(Math.floor);
  let rest = units - floors.reduce((s, f) => s + f, 0);
  const order = exact
    .map((e, i) => ({ i, frac: e - Math.floor(e) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (rest <= 0) break;
    floors[i] += 1;
    rest -= 1;
  }
  const parts = floors.map((f) => f * step);
  parts[0] += leftover;
  return parts;
}

export function computeTotals(input: TotalsInput): ComputedTotals {
  const roundTo = input.roundTo ?? 1;
  const active: PricedLine[] = [];
  for (const l of input.lines) if (!l.voided && l.qty > 0) active.push(l);

  // 1–2. Gross and line discounts (plain loops: this runs for every order in the sample history).
  const n = active.length;
  const lineNet = new Array<Minor>(n);
  let subtotal = 0;
  let lineDiscounts = 0;
  for (let i = 0; i < n; i++) {
    const l = active[i];
    const gross = lineGross(l);
    const disc = l.discount ? discountAmount(l.discount, gross) : 0;
    subtotal += gross;
    lineDiscounts += disc;
    lineNet[i] = gross - disc;
  }

  // 3. Order discounts, one after another on what is left, spread over lines in proportion.
  let remaining = subtotal - lineDiscounts;
  const orderDiscountAmounts: Minor[] = [];
  let orderDiscounts = 0;
  for (const spec of input.orderDiscounts ?? []) {
    const amount = discountAmount(spec, remaining);
    orderDiscountAmounts.push(amount);
    if (amount > 0) {
      const shares = allocate(amount, lineNet);
      for (let i = 0; i < n; i++) lineNet[i] -= shares[i];
      remaining -= amount;
      orderDiscounts += amount;
    }
  }
  const net = remaining;

  // 4. Service charge on the discounted net.
  const serviceCharge = input.serviceChargePct ? percentOf(net, input.serviceChargePct) : 0;

  // 5. Taxes by class, in the order classes first appear.
  const classIds: string[] = [];
  const bases: Minor[] = [];
  for (let i = 0; i < n; i++) {
    const k = classIds.indexOf(active[i].taxClassId);
    if (k < 0) {
      classIds.push(active[i].taxClassId);
      bases.push(lineNet[i]);
    } else bases[k] += lineNet[i];
  }
  const taxes: TaxBreakdown[] = [];
  let tax = 0;
  for (let k = 0; k < classIds.length; k++) {
    const taxClassId = classIds[k];
    const base = bases[k];
    const rate = input.taxRates.find((r) => r.id === taxClassId)?.rate ?? 0;
    const amount = input.taxInclusive ? base - roundHalf(base / (1 + rate / 100)) : percentOf(base, rate);
    taxes.push({ taxClassId, rate, base, amount });
    tax += amount;
  }

  // 6. Tip.
  const preTaxBase = input.taxInclusive ? net - tax : net;
  const postTaxBase = input.taxInclusive ? net : net + tax;
  let tip = 0;
  if (input.tip?.kind === "amount") tip = Math.max(0, input.tip.value);
  else if (input.tip?.kind === "percent")
    tip = percentOf(input.tip.base === "pre_tax" ? preTaxBase : postTaxBase, input.tip.value);

  // 7. Rounding.
  const raw = postTaxBase + serviceCharge + tip;
  const total = roundToStep(raw, roundTo);
  const paid = input.paid ?? 0;
  const lineNets: Record<string, Minor> = {};
  for (let i = 0; i < n; i++) lineNets[active[i].id] = lineNet[i];

  return {
    subtotal,
    lineDiscounts,
    orderDiscounts,
    orderDiscountAmounts,
    net,
    serviceCharge,
    tax,
    taxes,
    tip,
    rounding: total - raw,
    total,
    paid,
    balance: total - paid,
    lineNets,
  };
}

/* ───────────── Splitting ───────────── */

export function splitEqual(total: Minor, parts: number, step = 1): Minor[] {
  const n = Math.max(1, Math.floor(parts));
  return allocate(total, Array.from({ length: n }, () => 1), step);
}

/** Each seat pays its own lines' share of the total; lines with no seat are shared equally. */
export function splitBySeat(total: Minor, lineNets: Record<string, Minor>, lines: Pick<PricedLine, "id" | "seat">[], seats: number[], step = 1): Record<number, Minor> {
  const weights = seats.map(() => 0);
  for (const line of lines) {
    const net = lineNets[line.id] ?? 0;
    const idx = line.seat === undefined ? -1 : seats.indexOf(line.seat);
    if (idx >= 0) weights[idx] += net;
    else seats.forEach((_, i) => (weights[i] += net / seats.length));
  }
  const parts = allocate(total, weights, step);
  return Object.fromEntries(seats.map((s, i) => [s, parts[i]]));
}

/** `assignments[lineId]` lists the payer indexes sharing that line. Unassigned lines are shared by everyone. */
export function splitByItem(total: Minor, lineNets: Record<string, Minor>, assignments: Record<string, number[]>, payers: number, step = 1): Minor[] {
  const weights = Array.from({ length: payers }, () => 0);
  for (const [lineId, net] of Object.entries(lineNets)) {
    const who = assignments[lineId]?.length ? assignments[lineId] : weights.map((_, i) => i);
    for (const p of who) weights[p] += net / who.length;
  }
  return allocate(total, weights, step);
}

/** Custom amounts: the last part absorbs the difference so the split always sums to the total. */
export function splitCustom(total: Minor, amounts: Minor[]): { parts: Minor[]; valid: boolean } {
  if (amounts.length === 0) return { parts: [total], valid: true };
  const head = amounts.slice(0, -1).map((a) => Math.max(0, a));
  const used = head.reduce((s, a) => s + a, 0);
  const last = total - used;
  return { parts: [...head, last], valid: last >= 0 };
}

/* ───────────── Payments ───────────── */

export function changeDue(due: Minor, tendered: Minor): Minor {
  return Math.max(0, tendered - due);
}

/** What is left to pay after a list of payments. */
export function balanceDue(total: Minor, payments: Minor[]): Minor {
  return Math.max(0, total - payments.reduce((s, p) => s + p, 0));
}

/** Quick-cash suggestions: the exact amount, then the next round amounts made of the currency's notes. */
export function quickCash(due: Minor, denominations: number[], count = 4): Minor[] {
  const out = new Set<number>([due]);
  const notes = [...denominations].sort((a, b) => a - b);
  for (const d of notes) {
    const next = Math.ceil(due / d) * d;
    if (next > due) out.add(next);
    if (out.size >= count) break;
  }
  return [...out].sort((a, b) => a - b).slice(0, count);
}

/* ───────────── Promotions & coupons ───────────── */

export type ScheduleRange = { days: number[]; from: string; to: string };

const minuteCache = new Map<string, number>();
const toMinutes = (hhmm: string) => {
  let v = minuteCache.get(hhmm);
  if (v === undefined) {
    v = Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
    minuteCache.set(hhmm, v);
  }
  return v;
};

/** True when `weekday` + "HH:mm" falls in one of the ranges (ranges may cross midnight). Empty = always. */
export function inSchedule(schedule: ScheduleRange[] | undefined, weekday: number, time: string): boolean {
  if (!schedule || schedule.length === 0) return true;
  const t = toMinutes(time);
  return schedule.some((r) => {
    const from = toMinutes(r.from);
    const to = toMinutes(r.to);
    if (from <= to) return r.days.includes(weekday) && t >= from && t < to;
    const prev = (weekday + 6) % 7;
    return (r.days.includes(weekday) && t >= from) || (r.days.includes(prev) && t < to);
  });
}

export type PromoLike = {
  id: string;
  kind: "coupon" | "happy_hour" | "bogo" | "combo_price" | "item_discount";
  code?: string;
  discount: { type: "percent" | "amount"; value: number; cap?: Minor };
  minOrder?: Minor;
  scope?: { categoryIds?: string[]; itemIds?: string[] };
  schedule?: ScheduleRange[];
  channels: string[];
  usageLimit?: number;
  perCustomerLimit?: number;
  used: number;
  startsAt?: string;
  endsAt?: string;
  active: boolean;
  stackable?: boolean;
};

export type PromoContext = {
  channel: string;
  /** ISO time of the order. */
  at: string;
  weekday: number;
  time: string;
  subtotal: Minor;
  customerUses?: number;
};

export type CouponCheck =
  | { ok: true }
  | { ok: false; reason: "inactive" | "not_started" | "expired" | "channel" | "schedule" | "min_order" | "usage_limit" | "customer_limit" };

export function validatePromotion(p: PromoLike, ctx: PromoContext): CouponCheck {
  if (!p.active) return { ok: false, reason: "inactive" };
  if (p.startsAt && ctx.at < p.startsAt) return { ok: false, reason: "not_started" };
  if (p.endsAt && ctx.at > p.endsAt) return { ok: false, reason: "expired" };
  if (!p.channels.includes(ctx.channel)) return { ok: false, reason: "channel" };
  if (!inSchedule(p.schedule, ctx.weekday, ctx.time)) return { ok: false, reason: "schedule" };
  if (p.minOrder !== undefined && ctx.subtotal < p.minOrder) return { ok: false, reason: "min_order" };
  if (p.usageLimit !== undefined && p.used >= p.usageLimit) return { ok: false, reason: "usage_limit" };
  if (p.perCustomerLimit !== undefined && (ctx.customerUses ?? 0) >= p.perCustomerLimit)
    return { ok: false, reason: "customer_limit" };
  return { ok: true };
}

const inScope = (p: PromoLike, l: PricedLine) => {
  if (!p.scope || (!p.scope.categoryIds?.length && !p.scope.itemIds?.length)) return true;
  return (!!l.categoryId && !!p.scope.categoryIds?.includes(l.categoryId)) || (!!l.itemId && !!p.scope.itemIds?.includes(l.itemId));
};

/** The value of one automatic promotion for a cart (0 when it does not apply). */
export function promotionValue(p: PromoLike, lines: PricedLine[]): Minor {
  const scoped = lines.filter((l) => !l.voided && l.qty > 0 && inScope(p, l));
  if (scoped.length === 0) return 0;
  if (p.kind === "bogo") {
    // Buy one, get one: every second unit in scope is free, cheapest units first.
    const units = scoped.flatMap((l) => Array.from({ length: l.qty }, () => unitTotal(l))).sort((a, b) => a - b);
    const free = Math.floor(units.length / 2);
    return units.slice(0, free).reduce((s, u) => s + u, 0);
  }
  const base = scoped.reduce((s, l) => s + lineGross(l), 0);
  return discountAmount({ kind: p.discount.type, value: p.discount.value, cap: p.discount.cap }, base);
}

/**
 * Picks the automatic promotions for a cart: the single best non-stacking promotion (best for the guest)
 * plus every stackable one. Coupons are not automatic and are skipped here.
 */
export function bestPromotions(promos: PromoLike[], lines: PricedLine[], ctx: PromoContext): { promotion: PromoLike; amount: Minor }[] {
  const eligible = promos
    .filter((p) => p.kind !== "coupon" && p.kind !== "combo_price" && validatePromotion(p, ctx).ok)
    .map((p) => ({ promotion: p, amount: promotionValue(p, lines) }))
    .filter((x) => x.amount > 0);
  const stackable = eligible.filter((x) => x.promotion.stackable);
  const best = eligible.filter((x) => !x.promotion.stackable).sort((a, b) => b.amount - a.amount || a.promotion.id.localeCompare(b.promotion.id))[0];
  return best ? [best, ...stackable] : stackable;
}
