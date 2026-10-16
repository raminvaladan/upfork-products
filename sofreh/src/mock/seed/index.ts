/**
 * The seeded restaurant. The same seed, anchor date and currency always produce the same data, in every tab.
 *
 * - createCore()    — everything every screen needs, instantly: menu, floor, team, guests, reservations,
 *                     tonight's service (open checks, kitchen tickets, the waitlist), stock levels,
 *                     notifications. The guest menu, POS, KDS and the displays only ever need this.
 * - createHistory() — the 120 days before today: orders, payments, invoices, reviews, the stock trail,
 *                     past cash shifts and timeclock punches. Heavy, so the store builds it in a Web Worker
 *                     the first time a page asks for it (dashboard, reports, order history…).
 *
 * Nothing here touches the store or the browser.
 */
import { fromUsdCents } from "@/config/currency";
import { priceOrder, type PricingCtx } from "@/lib/order-math";
import { createRng } from "@/lib/rng";
import { atMinutes, iso, MIN } from "@/lib/time";
import type { CurrencyCode, Customer, Db, Invoice, Order, Payment, PurchaseOrder, Review, Shift, StockMovement, TimeclockEntry, WasteEntry } from "@/mock/types";
import { makeLine, resetLineSeq } from "./baskets";
import {
  branchesFor,
  buildCategories,
  buildCombos,
  buildCustomers,
  buildIngredients,
  buildItems,
  buildModifierGroups,
  buildPromotions,
  buildRoles,
  buildStaff,
  indexBy,
  registerDefs,
  stationDefs,
} from "./catalog";
import { buildTables, floorElementDefs, zoneDefs } from "./floor-data";
import { firstInvoiceNumber, generateDay, HISTORY_DAYS, type GenCtx } from "./history";
import { lowToday, supplierDefs } from "./inventory-data";
import { buildCateringInvoices } from "./catering";
import { buildReservations, buildSchedule, buildShifts, buildTimeclock, coreInventory, corePurchaseOrders, historyInventory, lastLogins } from "./operations";
import { defaultSettings } from "./settings-data";
import { buildAudit, buildNotifications, buildToday, deriveTimeline, heldDraft, idleDrafts } from "./today";

export { HISTORY_DAYS };

export type SeedOptions = {
  seed: number;
  /** "YYYY-MM-DD" of "today" in local time. */
  anchorDate: string;
  currency: CurrencyCode;
  /** Minutes after midnight when the demo starts (20:12 = 1212). */
  startMinutes: number;
  timezone: string;
};

/** Collections that the history worker fills in. */
export const historyCollections = ["orders", "payments", "invoices", "reviews", "movements", "waste", "purchaseOrders", "shifts", "timeclock"] as const;

export type HistoryChunk = {
  orders: Order[];
  payments: Payment[];
  invoices: Invoice[];
  reviews: Review[];
  movements: StockMovement[];
  waste: WasteEntry[];
  purchaseOrders: PurchaseOrder[];
  shifts: Shift[];
  timeclock: TimeclockEntry[];
  /** Recent points-ledger lines per customer (merged into Customer.pointsLedger). */
  ledgers: Record<string, Customer["pointsLedger"]>;
};

/** The deterministic catalogue both halves rebuild from the seed. */
function catalog(opts: SeedOptions) {
  const { seed, anchorDate: anchor, currency, timezone } = opts;
  resetLineSeq();
  const rng = createRng(seed);
  const settings = defaultSettings(currency, timezone);
  const itemList = buildItems(currency, anchor, rng.fork("items"));
  const items = indexBy(itemList);
  const groups = indexBy(buildModifierGroups(currency));
  const combos = indexBy(buildCombos(currency));
  const promotions = buildPromotions(currency, anchor);
  const tables = buildTables();
  const staff = buildStaff(anchor, currency);
  const customers = buildCustomers(rng.fork("customers"), anchor);
  const pricing: PricingCtx = { items, taxClasses: settings.taxClasses, taxInclusive: settings.taxInclusive, currency };
  const nowMs = atMinutes(anchor, 0, opts.startMinutes).getTime();
  const gen: GenCtx = { seed, anchor, settings, items, groups, combos, promotions, tables, staff, customers, pricing, nowMs };
  return { rng, settings, items, groups, combos, promotions, tables, staff, customers, pricing, nowMs, gen };
}

export function createCore(opts: SeedOptions): Db {
  const { seed, anchorDate: anchor, currency, startMinutes, timezone } = opts;
  const cat = catalog(opts);
  const { rng, settings, items, groups, combos, promotions, tables, staff, customers, pricing, nowMs } = cat;

  // Salmon ran short today: Grilled Salmon is 86'd and nothing with salmon sold.
  items["grilled-salmon"].availability = { status: "86", auto86: true, reason: "Out of stock: salmon" };
  const day = generateDay(cat.gen, 0, startMinutes);
  const reservations = buildReservations({ rng: rng.fork("reservations"), anchor, nowMs, tables, customers, settings });
  const today = buildToday({
    rng: rng.fork("today"),
    nowMs,
    orders: day.orders,
    payments: day.payments,
    invoices: day.invoices,
    reviews: day.reviews,
    tables,
    reservations,
    items,
    pricing,
    firstInvoice: firstInvoiceNumber(seed, 0),
  });

  // A QR order waiting for approval, and a void request on a served table.
  const orders = [...day.orders];
  const qrTable = tables.find((t) => t.status === "available" && t.zoneId === "terrace" && t.seats >= 2);
  let qrOrder: Order | undefined;
  if (qrTable) {
    const r = rng.fork("qr");
    const created = nowMs - 1.5 * MIN;
    const lines = [makeLine(items["saffron-joojeh"], { groups, rng: r, prefix: "o-qr" }), makeLine(items["shirazi-salad"], { groups, rng: r, prefix: "o-qr" }), makeLine(items["mint-doogh"], { groups, rng: r, prefix: "o-qr", qty: 2 })];
    lines.forEach((l) => (l.kdsState = "queued"));
    const priced = priceOrder({ lines, discounts: [], serviceChargePct: 0, tipAmount: 0 }, pricing);
    qrOrder = {
      id: "o-qr-live",
      number: Math.max(1000, ...orders.map((o) => o.number)) + 1,
      currency,
      branchId: "riverside",
      channel: "qr",
      source: "qr",
      tableIds: [qrTable.id],
      guests: 2,
      serverId: "st-yuki",
      status: "new",
      lines,
      firedCourses: [],
      discounts: priced.discounts,
      serviceChargePct: 0,
      tipAmount: 0,
      totals: priced.totals,
      paymentIds: [],
      flags: [],
      createdAt: iso(created),
      timeline: [{ at: iso(created), kind: "created", text: { en: `Placed from the QR menu at ${qrTable.code}`, fa: `ثبت از منوی QR روی ${qrTable.code}` } }],
    };
    orders.push(qrOrder);
    Object.assign(qrTable, { status: "seated", guests: 2, seatedAt: iso(nowMs - 9 * MIN), serverId: "st-yuki", currentOrderId: qrOrder.id });
  }
  const voidOrder = today.open.find((o) => o.channel === "dine_in" && o.status === "served");
  if (voidOrder) {
    const cake = makeLine(items["chocolate-lava-cake"], { groups, rng: rng.fork("void"), prefix: voidOrder.id, withMods: false });
    Object.assign(cake, { course: "dessert", kdsState: "queued", sentAt: iso(nowMs - 5 * MIN), note: "Void requested: wrong order" });
    voidOrder.lines.push(cake);
    voidOrder.firedCourses = [...new Set([...voidOrder.firedCourses, "dessert" as const])];
    Object.assign(voidOrder, priceOrder(voidOrder, pricing));
  }
  for (const o of orders) if (!o.timeline.length) o.timeline = deriveTimeline(o, nowMs);

  // Stock: today's levels and movements.
  const ingredients = buildIngredients(currency);
  const inv = coreInventory({ rng: rng.fork("inventory"), anchor, ingredients, todayUsage: day.usage, nowMs });
  const purchaseOrders = corePurchaseOrders({ anchor, deliveries: inv.deliveries, ingredients });

  // Today's cash shift (open) and punches; the three-week schedule.
  const shifts = buildShifts({ rng: rng.fork("shifts"), anchor, payments: day.payments, currency, offsets: [0, 0] });
  const timeclock = buildTimeclock({ rng: rng.fork("timeclock"), anchor, nowMs, staff, offsets: [0, 0] });
  const schedule = buildSchedule(anchor, settings.weekStart.en);
  const logins = lastLogins(anchor, staff, timeclock);
  for (const s of staff) s.lastLoginAt = logins.get(s.id);

  // Promotions: lifetime usage.
  const usedSeed = createRng(seed).fork("promo-used");
  for (const p of promotions) p.used = p.usageLimit ? usedSeed.int(Math.round(p.usageLimit * 0.3), Math.round(p.usageLimit * 0.8)) : usedSeed.int(140, 1400);

  // Guests: recent points from today's orders on top of the lifetime balance.
  const customerList: Customer[] = customers.map((c) => {
    const rest: Customer & { weight?: number; lapsedAfterDay?: number; joinedAfterDay?: number } = { ...c };
    delete rest.weight;
    delete rest.lapsedAfterDay;
    delete rest.joinedAfterDay;
    return rest;
  });

  // A fresh review from an order paid earlier today.
  const paidToday = orders.find((o) => o.status === "completed" && o.channel === "dine_in" && o.closedAt && new Date(o.closedAt).getTime() < nowMs - 60 * MIN);
  const reviews: Review[] = [...day.reviews];
  if (paidToday) {
    reviews.push({ id: "rv-today-1", orderId: paidToday.id, customerId: paidToday.customerId, authorName: "Mahsa", rating: 5, tags: ["food", "service"], comment: "Joojeh was perfect and the team was lovely. Back next Friday!", locale: "en", at: iso(nowMs - 6 * MIN), source: "qr" });
  }

  const pendingRsv =
    reservations.find((r) => r.status === "pending" && new Date(r.startAt).getTime() > nowMs && r.source === "website") ??
    reservations.find((r) => r.status === "pending" && new Date(r.startAt).getTime() > nowMs);
  const notifications = buildNotifications({
    nowMs,
    lateOrders: today.open.filter((o) => today.lateIds.has(o.id)),
    billTable: tables.find((t) => t.id === today.billTable),
    pendingRsv,
    qrOrder,
    lowIngredients: lowToday.map((id) => ingredients.find((x) => x.id === id)!),
    review: reviews.find((r) => r.id === "rv-today-1"),
    voidOrder,
  });
  const audit = buildAudit(nowMs, { voidOrder, poCode: purchaseOrders.find((p) => p.supplierId === "caspian" && p.status === "sent")?.code ?? "PO-0031" });
  const held = heldDraft(nowMs, items, pricing);
  const catering = buildCateringInvoices({ anchor, items, customers: customerList, settings });

  return {
    branches: indexBy(branchesFor(currency, timezone)),
    stations: indexBy(stationDefs),
    categories: indexBy(buildCategories()),
    items,
    modifierGroups: groups,
    combos,
    promotions: indexBy(promotions),
    zones: indexBy(zoneDefs),
    tables: indexBy(tables),
    floorElements: indexBy(floorElementDefs),
    orders: indexBy(orders),
    reservations: indexBy(reservations),
    waitlist: indexBy(today.waitlist),
    customers: indexBy(customerList),
    ingredients: indexBy(ingredients),
    movements: indexBy(inv.movements),
    suppliers: indexBy(supplierDefs),
    purchaseOrders: indexBy(purchaseOrders),
    waste: {},
    invoices: indexBy([...day.invoices, ...catering.invoices]),
    payments: indexBy([...day.payments, ...catering.payments]),
    registers: indexBy(registerDefs),
    shifts: indexBy(shifts),
    staff: indexBy(staff),
    roles: indexBy(buildRoles()),
    schedule: indexBy(schedule),
    timeclock: indexBy(timeclock),
    reviews: indexBy(reviews),
    notifications: indexBy(notifications),
    audit: indexBy(audit),
    drafts: { [held.id]: held, ...indexBy(idleDrafts(nowMs, registerDefs.map((r) => r.id))) },
    settings: { ...settings, invoiceNext: firstInvoiceNumber(seed, 0) + day.invoices.length },
    demo: {
      seed,
      anchorDate: anchor,
      clock: { simStart: nowMs, realStart: 0, speed: 1, playing: true },
      latency: [150, 450],
      failureRate: 0,
      offline: false,
      queuedOffline: 0,
      onboardingDone: false,
      onboardingSteps: { basics: true, floor: true, menu: true, taxes: false, team: false },
      counters: {
        order: Math.max(1000, ...orders.map((o) => o.number)) + 1,
        reservation: Math.max(...reservations.map((r) => Number(r.code.slice(4)))) + 1,
        invoice: firstInvoiceNumber(seed, 0) + day.invoices.length,
        payment: Math.max(0, ...day.payments.map((p) => Number(p.code.slice(4)))) + 1,
        po: Math.max(...purchaseOrders.map((p) => Number(p.code.slice(3)))) + 1,
      },
    },
  };
}

/** The 120 days before today. Pure and deterministic: run it in a worker. */
export function createHistory(opts: SeedOptions): HistoryChunk {
  const { seed, anchorDate: anchor, currency } = opts;
  const core = createCore(opts);
  const cat = catalog(opts);
  const { rng, items, nowMs, staff } = cat;

  const out: HistoryChunk = { orders: [], payments: [], invoices: [], reviews: [], movements: [], waste: [], purchaseOrders: [], shifts: [], timeclock: [], ledgers: {} };
  const usage = new Map<number, Map<string, number>>();
  for (let offset = -HISTORY_DAYS; offset <= -1; offset++) {
    const d = generateDay(cat.gen, offset);
    out.orders.push(...d.orders);
    out.payments.push(...d.payments);
    out.invoices.push(...d.invoices);
    out.reviews.push(...d.reviews);
    usage.set(offset, d.usage);
  }

  // Stock trail ending exactly where today's core started.
  const startOfToday = new Map<string, number>();
  for (const ing of Object.values(core.ingredients)) {
    const todays = Object.values(core.movements).filter((m) => m.ingredientId === ing.id).reduce((s, m) => s + m.delta, 0);
    startOfToday.set(ing.id, ing.onHand - todays);
  }
  const ingredients = Object.values(core.ingredients).map((i) => ({ ...i }));
  const morningPoCount = Object.values(core.purchaseOrders).filter((p) => p.status === "received").length;
  const inv = historyInventory({ rng: rng.fork("history-inventory"), anchor, ingredients, usage, items, startOfToday, morningPoCount });
  out.movements = inv.movements;
  out.waste = inv.waste;
  out.purchaseOrders = inv.purchaseOrders;
  out.shifts = buildShifts({ rng: rng.fork("shifts"), anchor, payments: out.payments, currency, offsets: [-HISTORY_DAYS, -1] });
  out.timeclock = buildTimeclock({ rng: rng.fork("timeclock"), anchor, nowMs, staff, offsets: [-HISTORY_DAYS, -1] });

  // Points ledger: the last visits of every guest (today's from the core first).
  const earnUnit = fromUsdCents(100, currency);
  const all = [...Object.values(core.orders), ...out.orders];
  for (const o of all) {
    if (!o.customerId || o.status !== "completed" || !o.closedAt) continue;
    (out.ledgers[o.customerId] ??= []).push({ at: o.closedAt, delta: Math.floor(o.totals.total / earnUnit), reason: { en: `Order #${o.number}`, fa: `سفارش #${o.number}` }, orderId: o.id });
  }
  for (const c of Object.values(core.customers)) {
    const list = out.ledgers[c.id] ?? [];
    const r = createRng(seed).fork(`redeem:${c.id}`);
    if (c.points > 300 && r.chance(0.45)) {
      const reward = r.pick(core.settings.loyalty.rewards.filter((x) => x.active && x.points <= c.points));
      if (reward) list.push({ at: iso(nowMs - r.int(2, 60) * 24 * 60 * MIN), delta: -reward.points, reason: { en: `Redeemed: ${reward.name.en}`, fa: `استفاده: ${reward.name.fa}` } });
    }
    list.sort((a, b) => b.at.localeCompare(a.at));
    out.ledgers[c.id] = list.slice(0, 16);
  }
  return out;
}
