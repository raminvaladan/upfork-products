/**
 * Generates one day of service: orders (realistic baskets, times, discounts, tips and statuses),
 * their payments and invoices, reviews and ingredient usage. Every day is independent (its own random
 * stream, its own blocks of payment codes, a planned number of invoices), so today can be built
 * instantly while the 120 days of history are generated in a background worker.
 */
import { currencies, fromUsdCents } from "@/config/currency";
import { createRng, type Rng } from "@/lib/rng";
import { WALK_IN_NAME } from "@/lib/invoice";
import { bestPromotions, type PromoLike } from "@/lib/pricing";
import { priceOrder, type PricingCtx } from "@/lib/order-math";
import { addMin, dayStart, hhmm, iso } from "@/lib/time";
import type { AppliedDiscount, Channel, Combo, DiningTable, Invoice, MenuItem, ModifierGroup, Order, OrderSource, Payment, PaymentMethod, Promotion, Review, Settings, StaffMember } from "@/mock/types";
import { makeBasket } from "./baskets";
import type { CustomerSeed } from "./catalog";
import { reviewTemplates } from "./reviews-data";
import { staffDefs } from "./people-data";

export const HISTORY_DAYS = 120;

export type GenCtx = {
  seed: number;
  anchor: string;
  settings: Settings;
  items: Record<string, MenuItem>;
  groups: Record<string, ModifierGroup>;
  combos: Record<string, Combo>;
  promotions: Promotion[];
  tables: DiningTable[];
  staff: StaffMember[];
  customers: CustomerSeed[];
  pricing: PricingCtx;
  nowMs: number;
};

export type DayResult = {
  orders: Order[];
  payments: Payment[];
  invoices: Invoice[];
  reviews: Review[];
  /** ingredient id → quantity used by the day's sales. */
  usage: Map<string, number>;
};

const weekdayFactor = [0.95, 0.86, 0.95, 0.97, 1.12, 1.35, 1.35];

/** How many invoices a day issues (business guests, some deliveries). Decided up front so numbering never has gaps. */
export const invoicesPlanned = (seed: number, offset: number) => createRng(seed).fork(`inv-plan:${offset}`).int(2, 5);

/** The first invoice number of a day: 1 + every invoice issued before it. */
export function firstInvoiceNumber(seed: number, offset: number): number {
  let n = 1;
  for (let o = -HISTORY_DAYS; o < offset; o++) n += invoicesPlanned(seed, o);
  return n;
}

/** Payments are numbered in blocks of 400 per day: PAY-48000… for 120 days ago, PAY-96000… today. */
export const paymentBlock = (offset: number) => (offset + 240) * 400;

const addresses = [
  "Apt 4, 22 Cedar Street",
  "Office 12, Riverside Tower",
  "7 Almond Alley",
  "Unit 3B, Orchard Court",
  "58 Pomegranate Avenue",
  "Floor 6, Atlas Building",
  "19 Willow Lane",
  "2 Saffron Square",
  "Block C, Garden Residences",
  "41 Market Road",
];
const riders = ["Mehran", "Javad", "Sam", "Ali", "Peyman", "Nima"];
const walkInNames = ["Sam", "Nima", "Lina", "Arya", "Dana", "Kim", "Roxy", "Yas"];

/** Minutes after midnight for an order: a lunch peak, a dinner peak and a flat afternoon. */
function sampleMinute(rng: Rng, open: number, close: number): number {
  const r = rng.next();
  let m: number;
  if (r < 0.37) m = rng.normal(13 * 60 + 15, 38);
  else if (r < 0.9) m = rng.normal(20 * 60 + 15, 55);
  else m = rng.float(15 * 60, 18 * 60);
  return Math.min(close - 10, Math.max(open, m));
}

const pickChannel = (rng: Rng, minute: number): Channel => {
  const lunch = minute < 15 * 60;
  const late = minute > 22 * 60;
  return rng.weighted<Channel>(["dine_in", "takeaway", "delivery", "qr"], lunch ? [0.5, 0.31, 0.13, 0.06] : late ? [0.45, 0.2, 0.3, 0.05] : [0.57, 0.23, 0.14, 0.06]);
};

const allMethods: PaymentMethod[] = ["card", "cash", "wallet", "qr", "gift_card", "points", "bank_transfer"];
const methodFor = (rng: Rng, channel: Channel, irr: boolean): PaymentMethod => {
  if (channel === "qr") return rng.weighted<PaymentMethod>(["qr", "wallet", "card"], [0.5, 0.3, 0.2]);
  if (channel === "delivery") return rng.weighted<PaymentMethod>(["card", "cash", "wallet"], [0.68, 0.2, 0.12]);
  return rng.weighted(allMethods, [0.58, 0.24, 0.08, 0.04, 0.02, 0.01, irr ? 0.06 : 0]);
};

type Rostered = { staff: StaffMember; from: number; to: number };

/** Staff working a weekday in the given roles, with their shift in minutes. */
function roster(staff: StaffMember[], weekday: number, roles: string[]): Rostered[] {
  const out: Rostered[] = [];
  for (const s of staff) {
    const def = staffDefs.find((d) => d.id === s.id);
    if (!def || !roles.includes(def.role) || s.status !== "active" || !def.days.includes(weekday)) continue;
    out.push({ staff: s, from: def.shift[0] * 60 - 30, to: def.shift[1] * 60 + 30 });
  }
  return out;
}

const onShift = (list: Rostered[], minute: number) => list.filter((r) => minute >= r.from && minute <= r.to).map((r) => r.staff);

function pickTable(rng: Rng, tables: DiningTable[], guests: number, rainy: boolean): DiningTable {
  const fits = tables.filter((t) => t.maxParty >= guests && t.minParty <= guests && !(rainy && t.zoneId === "terrace"));
  const pool = fits.length ? fits : tables.filter((t) => t.maxParty >= guests);
  const weights = pool.map((t) => (t.zoneId === "private" ? (guests >= 6 ? 3 : 0.2) : t.shape === "bar" ? (guests === 1 ? 3 : 0) : 1 + (t.seats === guests ? 1.5 : 0)));
  return rng.weighted(pool, weights);
}

const reviewShare = { 5: 66, 4: 22, 3: 7, 2: 3.5, 1: 1.5 } as const;
const reviewWeights = reviewTemplates.map((t) => reviewShare[t.rating] / reviewTemplates.filter((x) => x.rating === t.rating).length);

/** Generates every order of a day (offset ≤ 0). `untilMinute` stops at "now" for today. */
export function generateDay(ctx: GenCtx, offset: number, untilMinute?: number): DayResult {
  const rng = createRng(ctx.seed).fork(`day:${offset}`);
  const date = dayStart(ctx.anchor, offset);
  const weekday = date.getDay();
  const rainy = rng.chance(0.13);
  const trend = 1 + 0.12 * ((offset + HISTORY_DAYS) / HISTORY_DAYS);
  const count = Math.max(90, Math.min(260, Math.round(156 * weekdayFactor[weekday] * (rainy ? 0.8 : 1) * trend * rng.normal(1, 0.07))));
  const open = 11 * 60 + 30;
  const close = weekday === 4 || weekday === 5 ? 24 * 60 + 30 : 23 * 60 + 30;
  const minutes = Array.from({ length: count }, () => sampleMinute(rng, open, close)).sort((a, b) => a - b);
  const irr = ctx.pricing.currency === "IRT" || ctx.pricing.currency === "IRR";
  const cur = currencies[ctx.pricing.currency];
  const dayBase = date.getTime();
  const waiterRoster = roster(ctx.staff, weekday, ["waiter"]);
  const cashierRoster = roster(ctx.staff, weekday, ["cashier", "manager"]);
  const fallbackWaiters = ctx.staff.filter((s) => s.roleId === "role-waiter");
  const fallbackCashier = ctx.staff.find((s) => s.roleId === "role-cashier")!;
  const pool = ctx.customers.filter((c) => !(c.lapsedAfterDay !== undefined && offset > c.lapsedAfterDay) && !(c.joinedAfterDay !== undefined && offset < c.joinedAfterDay));
  const poolWeights = pool.map((c) => c.weight);
  const promos: PromoLike[] = ctx.promotions.filter((p) => p.kind !== "coupon" && p.kind !== "combo_price");
  const coupons = ctx.promotions.filter((p) => p.kind === "coupon");
  const sellable = Object.values(ctx.items).filter((i) => i.active && i.availability.status === "available");
  const availableOn = Object.fromEntries((["dine_in", "takeaway", "delivery", "qr"] as Channel[]).map((c) => [c, new Set(sellable.filter((i) => i.visibility.includes(c)).map((i) => i.id))])) as Record<Channel, Set<string>>;

  const res: DayResult = { orders: [], payments: [], invoices: [], reviews: [], usage: new Map() };
  let payN = paymentBlock(offset);
  // Which orders get an invoice is decided up front (and those are never cancelled), so numbers have no gaps.
  const planned = invoicesPlanned(ctx.seed, offset);
  const invoiceTargets = new Set(createRng(ctx.seed).fork(`inv-targets:${offset}`).sample(Array.from({ length: count }, (_, i) => i), planned));
  let invoiceNo = firstInvoiceNumber(ctx.seed, offset);
  let reviewN = 0;

  minutes.forEach((minute, idx) => {
    if (untilMinute !== undefined && minute > untilMinute) return;
    const createdAt = new Date(dayBase + minute * 60_000);
    const channel = pickChannel(rng, minute);
    const guests =
      channel === "dine_in"
        ? rng.weighted([1, 2, 3, 4, 5, 6, 8], [0.12, 0.38, 0.15, 0.2, 0.06, 0.06, 0.03])
        : channel === "qr"
          ? rng.weighted([1, 2, 3, 4], [0.3, 0.4, 0.15, 0.15])
          : rng.weighted([1, 2, 3, 4], [0.45, 0.35, 0.12, 0.08]);
    const id = `o-${offset < 0 ? "h" : "t"}${Math.abs(offset)}-${idx}`;
    const table = channel === "dine_in" || channel === "qr" ? pickTable(rng, ctx.tables, guests, rainy) : undefined;
    const linkChance = channel === "delivery" ? 0.25 : channel === "takeaway" ? 0.12 : 0.085;
    const customer = rng.chance(linkChance) ? rng.weighted(pool, poolWeights) : undefined;
    const waiters = onShift(waiterRoster, minute);
    const cashiers = onShift(cashierRoster, minute);
    const server =
      channel === "dine_in" || channel === "qr"
        ? waiters.length
          ? rng.pick(waiters)
          : rng.pick(fallbackWaiters)
        : cashiers.length
          ? rng.pick(cashiers)
          : fallbackCashier;
    const lines = makeBasket({ rng, channel, guests, items: ctx.items, groups: ctx.groups, combos: ctx.combos, prefix: id, minutesOfDay: minute, weekday, available: availableOn[channel] });
    if (table?.shape === "bar") lines.forEach((l) => (l.seat = undefined));
    const source: OrderSource = channel === "qr" ? "qr" : channel === "delivery" ? (rng.chance(0.7) ? "platform" : "phone") : channel === "takeaway" && rng.chance(0.15) ? "phone" : "pos";

    // Discounts: automatic promotions, then sometimes a coupon or a manager comp.
    const discounts: AppliedDiscount[] = [];
    const time = hhmm(createdAt);
    let subtotalGuess = 0;
    const priced = lines.map((l) => {
      const unit = l.unitPrice + l.modifiers.reduce((a, m) => a + m.priceDelta * (m.qty ?? 1), 0);
      subtotalGuess += unit * l.qty;
      return { id: l.id, unitPrice: l.unitPrice, qty: l.qty, modifiers: l.modifiers, taxClassId: "standard", categoryId: l.itemId ? ctx.items[l.itemId]?.categoryId : undefined, itemId: l.itemId };
    });
    const at = iso(createdAt);
    for (const { promotion, amount } of bestPromotions(promos, priced, { channel, at, weekday, time, subtotal: subtotalGuess })) {
      discounts.push({ id: `${id}-p${discounts.length}`, kind: "amount", value: amount, source: "promotion", promotionId: promotion.id, label: (promotion as Promotion).name, amount });
    }
    if (rng.chance(0.045)) {
      const coupon = rng.pick(coupons);
      const valid = (!coupon.minOrder || subtotalGuess >= coupon.minOrder) && coupon.channels.includes(channel) && (!coupon.startsAt || at >= coupon.startsAt);
      if (valid) discounts.push({ id: `${id}-c`, kind: coupon.discount.type, value: coupon.discount.value, cap: coupon.discount.cap, source: "coupon", promotionId: coupon.id, code: coupon.code, label: coupon.name, amount: 0 });
    } else if (rng.chance(0.015)) {
      discounts.push({ id: `${id}-m`, kind: "percent", value: 10, source: "manual", label: { en: "Manager comp", fa: "تخفیف مدیر" }, amount: 0, approvedBy: "st-sara" });
    }

    const serviceChargePct = channel === "dine_in" && ctx.settings.serviceCharge.enabled && guests >= ctx.settings.serviceCharge.minParty ? ctx.settings.serviceCharge.pct : 0;
    const first = priceOrder({ lines, discounts, serviceChargePct, tipAmount: 0 }, ctx.pricing);

    // Payment method and tip (the tip sits on top of everything else, already rounded to the currency step).
    const method = methodFor(rng, channel, irr);
    let tipAmount = 0;
    if ((channel === "dine_in" || channel === "qr") && (method === "card" || method === "wallet" || method === "qr") && rng.chance(0.55)) {
      const pct = rng.pick([10, 10, 12.5, 15]);
      const raw = Math.round(((first.totals.subtotal - first.totals.lineDiscounts - first.totals.orderDiscounts) * pct) / 100);
      tipAmount = Math.round(raw / cur.roundTo) * cur.roundTo;
    }
    const totals = { ...first.totals, tip: tipAmount, total: first.totals.total + tipAmount, balance: first.totals.balance + tipAmount };

    // Times.
    let prepBase = 0;
    for (const l of lines) prepBase = Math.max(prepBase, l.itemId ? ctx.items[l.itemId].prepMinutes : 12);
    const late = rng.chance(0.08);
    const prep = Math.max(2, prepBase * (late ? rng.float(1.6, 2.2) : rng.normal(1, 0.16)));
    const acceptedAt = addMin(createdAt, channel === "delivery" ? rng.float(1, 3) : rng.float(0.2, 1));
    const readyAt = addMin(acceptedAt, prep);
    let servedAt: Date;
    let closedAt: Date;
    if (channel === "dine_in" || channel === "qr") {
      servedAt = addMin(readyAt, rng.float(1, 4));
      closedAt = addMin(createdAt, Math.max(prep + 18, rng.normal(guests >= 5 ? 88 : guests >= 3 ? 70 : 52, 12)));
    } else if (channel === "takeaway") {
      servedAt = addMin(readyAt, rng.float(2, 10));
      closedAt = servedAt;
    } else {
      servedAt = addMin(readyAt, rng.float(15, 35));
      closedAt = servedAt;
    }
    const invoiced = invoiceTargets.has(idx);
    const cancelled = rng.chance(0.022) && !invoiced;
    const refunded = !cancelled && rng.chance(0.008);

    const order: Order = {
      id,
      number: 1001 + idx,
      currency: ctx.pricing.currency,
      branchId: "riverside",
      channel,
      source,
      tableIds: table ? [table.id] : undefined,
      guests,
      customerId: customer?.id,
      guestName: customer ? undefined : channel === "takeaway" || channel === "delivery" ? rng.pick(walkInNames) : undefined,
      guestPhone: channel === "delivery" && !customer ? `+98 912 ${rng.int(100, 999)} ${rng.int(1000, 9999)}` : undefined,
      serverId: server.id,
      registerId: "reg-1",
      status: cancelled ? "cancelled" : refunded ? "refunded" : "completed",
      lines,
      firedCourses: ["starter", "main", "dessert", "drink"],
      discounts: first.discounts,
      couponCode: first.discounts.find((d) => d.source === "coupon")?.code,
      serviceChargePct,
      tipAmount,
      totals,
      paymentIds: [],
      flags: [],
      delivery:
        channel === "delivery"
          ? {
              address: rng.pick(addresses),
              zoneId: rng.weighted(["dz-1", "dz-2", "dz-3"], [0.5, 0.35, 0.15]),
              fee: fromUsdCents(rng.pick([150, 300, 500]), ctx.pricing.currency),
              etaMin: rng.int(25, 45),
              riderName: rng.pick(riders),
              platform: source === "platform" ? rng.pick(["Delivery platform A", "Delivery platform B"]) : undefined,
            }
          : undefined,
      createdAt: at,
      acceptedAt: iso(acceptedAt),
      readyAt: cancelled ? undefined : iso(readyAt),
      servedAt: cancelled ? undefined : iso(servedAt),
      closedAt: iso(cancelled ? addMin(createdAt, rng.float(2, 9)) : closedAt),
      timeline: [],
    };
    // Every line went to the kitchen when the order was accepted and was done by the time it was ready.
    if (!cancelled) for (const l of lines) Object.assign(l, { sentAt: order.acceptedAt, doneAt: order.readyAt });
    if (customer?.allergies.length && lines.length) {
      order.flags.push("allergy");
      lines[0].allergy = true;
      lines[0].note = `ALLERGY: ${customer.allergies.map((a) => a.allergen).join(", ")}`;
    }
    if (customer && (customer.tier === "saffron" || customer.tags.includes("VIP"))) order.flags.push("vip");

    if (!cancelled) {
      // Payments: sometimes split in two.
      const split = channel === "dine_in" && guests >= 2 && rng.chance(0.08);
      const parts = split ? [Math.ceil(totals.total / 2 / cur.roundTo) * cur.roundTo] : [totals.total];
      if (split) parts.push(totals.total - parts[0]);
      const paidAt = order.closedAt!;
      parts.forEach((amount, pi) => {
        const m = pi === 0 ? method : methodFor(rng, channel, irr);
        const pay: Payment = {
          id: `pay-${id}-${pi}`,
          code: `PAY-${payN++}`,
          orderId: id,
          currency: ctx.pricing.currency,
          method: m,
          amount,
          tip: pi === 0 ? tipAmount : 0,
          status: refunded ? "refunded" : "completed",
          at: paidAt,
          shiftId: `sh-${offset}-reg-1`,
          by: server.id,
          refunds: refunded ? [{ id: `rf-${id}-${pi}`, amount, reason: rng.pick(["Wrong order", "Guest complaint", "Duplicate charge"]), method: "original", at: iso(addMin(closedAt, 12)), by: "st-sara", approvedBy: "st-sara" }] : [],
          tendered: m === "cash" ? Math.ceil(amount / (cur.denominations[3] ?? 1)) * (cur.denominations[3] ?? 1) : undefined,
        };
        order.paymentIds.push(pay.id);
        res.payments.push(pay);
      });
      order.totals = { ...totals, paid: refunded ? 0 : totals.total, balance: 0 };

      // Invoices: exactly the planned number per day.
      if (invoiced) {
        const inv: Invoice = {
          id: `inv-${id}`,
          code: `INV-${createdAt.getFullYear()}-${String(invoiceNo++).padStart(4, "0")}`,
          orderId: id,
          currency: ctx.pricing.currency,
          customer: customer
            ? { name: customer.company ?? customer.name, phone: customer.phone, email: customer.email, taxId: customer.taxId, customerId: customer.id }
            : { name: order.guestName ?? WALK_IN_NAME, phone: order.guestPhone },
          lines: lines.map((l) => ({
            id: `${l.id}-i`,
            itemId: l.itemId,
            description: l.nameSnapshot,
            qty: l.qty,
            unitPrice: l.unitPrice + l.modifiers.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0),
            taxClassId: l.itemId ? ctx.items[l.itemId].taxClassId : "standard",
          })),
          totals: order.totals,
          status: refunded ? "refunded" : "paid",
          issuedAt: order.closedAt!,
          paymentIds: [...order.paymentIds],
        };
        order.invoiceId = inv.id;
        res.invoices.push(inv);
      }

      // Ingredient usage.
      for (const l of lines) {
        if (l.comboChoices) {
          for (const c of l.comboChoices) for (const r of ctx.items[c.itemId].recipe) res.usage.set(r.ingredientId, (res.usage.get(r.ingredientId) ?? 0) + r.qty * l.qty);
        } else if (l.itemId) {
          for (const r of ctx.items[l.itemId].recipe) res.usage.set(r.ingredientId, (res.usage.get(r.ingredientId) ?? 0) + r.qty * l.qty);
        }
      }

      // Reviews.
      if (rng.chance(0.031)) {
        const tpl = rng.weighted(reviewTemplates, reviewWeights);
        const reviewAt = addMin(closedAt, rng.float(30, 26 * 60));
        if (reviewAt.getTime() < ctx.nowMs) {
          const persian = customer ? rng.chance(0.6) : rng.chance(0.5);
          res.reviews.push({
            id: `rv-${offset}-${reviewN++}`,
            orderId: id,
            customerId: customer?.id,
            authorName: customer ? (persian ? customer.nameFa : customer.name) : persian ? rng.pick(["مهمان", "نیما", "سارا", "مریم"]) : rng.pick(["Guest", "Alex", "Sam", "Dana"]),
            rating: tpl.rating,
            tags: tpl.tags,
            comment: persian ? tpl.fa : tpl.en,
            locale: persian ? "fa" : "en",
            at: iso(reviewAt),
            source: channel === "qr" ? "qr" : channel === "delivery" ? "platform" : rng.pick(["receipt", "website"]),
            reply: rng.chance(0.45)
              ? {
                  text: tpl.rating >= 4 ? (persian ? "از لطف شما سپاسگزاریم؛ به امید دیدار دوباره!" : "Thank you — see you again soon!") : persian ? "پوزش می‌خواهیم؛ موضوع را با تیم در میان گذاشتیم." : "We're sorry — we've shared this with the team.",
                  by: "st-sara",
                  at: iso(addMin(reviewAt, rng.float(60, 900))),
                }
              : undefined,
          });
        }
      }
    }
    res.orders.push(order);
  });
  return res;
}
