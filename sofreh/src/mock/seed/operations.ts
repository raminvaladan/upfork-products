/**
 * Back of house: stock (today in the core, the 120-day trail in the history worker), deliveries and
 * purchase orders, waste, cash shifts, timeclock punches, the shift schedule and reservations.
 */
import { currencies, fromUsdCents } from "@/config/currency";
import type { Rng } from "@/lib/rng";
import { addMin, atMinutes, dayStart, iso } from "@/lib/time";
import type {
  CurrencyCode,
  DiningTable,
  Ingredient,
  MenuItem,
  Payment,
  PurchaseOrder,
  Reservation,
  ScheduledShift,
  Settings,
  Shift,
  StaffMember,
  StockMovement,
  TimeclockEntry,
  WasteEntry,
} from "@/mock/types";
import { HISTORY_DAYS } from "./history";
import { ingredientDefs, lowToday, outToday } from "./inventory-data";
import type { CustomerSeed } from "./catalog";
import { staffDefs } from "./people-data";

const defOf = (id: string) => ingredientDefs.find((d) => d.id === id)!;
const whole = (ing: Ingredient) => ing.unit === "pc" || ing.unit === "g";
const round = (ing: Ingredient, n: number) => +n.toFixed(whole(ing) ? 0 : 2);
const cadenceOf = (ing: Ingredient) => {
  const c = defOf(ing.id).category;
  return c === "produce" || c === "dairy" || c === "bakery" ? 1 : c === "meat" || c === "seafood" ? 2 : 7;
};
const isDeliveryDay = (cadence: number, weekday: number) => (cadence === 1 ? weekday !== 5 : cadence === 2 ? weekday % 2 === 0 : weekday === 6);
const counters = ["st-hassan", "st-behrouz", "st-giulia", "st-kaveh"];

export type Delivery = { supplierId: string; offset: number; at: string; lines: { ingredientId: string; qty: number; unitCost: number }[] };

/** Purchase-order numbers: the open ones are PO-0031…0033, this morning's deliveries just before them. */
export const OPEN_PO_FIRST = 31;

/* ───────────── Inventory: today ───────────── */

/**
 * Today's stock, decided directly so every screen has it instantly: a believable level for each ingredient,
 * this morning's deliveries, sales so far and the afternoon count (four items low, salmon gone).
 */
export function coreInventory(args: { rng: Rng; anchor: string; ingredients: Ingredient[]; todayUsage: Map<string, number>; nowMs: number }) {
  const { rng, anchor, ingredients, todayUsage, nowMs } = args;
  const weekday = dayStart(anchor).getDay();
  const movements: StockMovement[] = [];
  const deliveries: Delivery[] = [];
  const bySupplier = new Map<string, Delivery["lines"]>();
  let seq = 0;
  const mv = (m: Omit<StockMovement, "id">) => movements.push({ id: `mv-t-${seq++}`, ...m });

  for (const ing of ingredients) {
    const def = defOf(ing.id);
    const r = rng.fork(`core-inv:${ing.id}`);
    const daily = def.daily;
    ing.dailyUsage = daily;
    const cadence = cadenceOf(ing);
    // Where last night left it, following the same delivery rules as the history.
    const startOfDay = round(ing, daily * (cadence === 1 ? r.float(0.85, 1.25) : cadence === 2 ? r.float(1.2, 2.2) : r.float(1.6, 7)) + ing.min * 0.6);
    const cover = cadence === 1 ? (weekday === 4 ? 2.6 : 1.6) : cadence === 2 ? 2.9 : 8.6;
    const need = daily * cover + ing.min * 0.6;
    const short = ing.id === outToday || lowToday.includes(ing.id);
    const deliver = isDeliveryDay(cadence, weekday) && startOfDay < need && !short;
    const delivered = deliver ? round(ing, need + daily * 0.4 - startOfDay) : 0;
    const used = round(ing, Math.min(todayUsage.get(ing.id) ?? 0, startOfDay + delivered));
    let level = round(ing, startOfDay + delivered - used);
    const receivedAt = iso(atMinutes(anchor, deliver ? 0 : -r.int(1, Math.min(cadence, 3)), 9 * 60 + r.int(0, 80)));
    if (delivered > 0) {
      mv({ ingredientId: ing.id, delta: delivered, reason: "receive", at: receivedAt, by: "st-hassan", note: `Delivery from ${ing.supplierId}` });
      const list = bySupplier.get(ing.supplierId) ?? [];
      list.push({ ingredientId: ing.id, qty: delivered, unitCost: ing.costPerUnit });
      bySupplier.set(ing.supplierId, list);
    }
    if (used > 0) mv({ ingredientId: ing.id, delta: -used, reason: "sale", at: iso(nowMs - 60_000), by: "system", note: "Sales so far today" });
    if (short) {
      // The afternoon count found these low (and no salmon at all).
      const target = ing.id === outToday ? 0 : round(ing, ing.min * r.float(0.45, 0.8));
      if (level > target) mv({ ingredientId: ing.id, delta: round(ing, target - level), reason: "count", at: iso(atMinutes(anchor, 0, 15 * 60 + 20)), by: "st-hassan", note: ing.id === outToday ? "Count: none left" : "Afternoon count" });
      level = Math.min(level, target);
    }
    ing.onHand = Math.max(0, level);

    // Batches: the newest one, and for short-lived items an older one that expires soon.
    const life = def.life;
    const batches: Ingredient["batches"] = [];
    if (ing.onHand > 0) {
      const older = life <= 7 && ing.onHand > ing.min && r.chance(0.45);
      const olderQty = older ? round(ing, ing.onHand * r.float(0.15, 0.35)) : 0;
      if (older) {
        const at = atMinutes(anchor, -Math.max(1, life - r.int(1, 2)), 9 * 60 + 15);
        batches.push({ id: `b-${ing.id}-old`, qty: olderQty, receivedAt: iso(at), expiresAt: iso(addMin(at, life * 24 * 60)) });
      }
      batches.push({ id: `b-${ing.id}-new`, qty: round(ing, ing.onHand - olderQty), receivedAt, expiresAt: iso(addMin(receivedAt, life * 24 * 60)) });
    }
    ing.batches = batches;
  }
  for (const [supplierId, lines] of bySupplier) deliveries.push({ supplierId, offset: 0, at: iso(atMinutes(anchor, 0, 9 * 60 + 30)), lines });
  return { movements, deliveries };
}

/** Purchase orders the core knows: this morning's deliveries (received) and the three open ones. */
export function corePurchaseOrders(args: { anchor: string; deliveries: Delivery[]; ingredients: Ingredient[] }): PurchaseOrder[] {
  const { anchor, deliveries, ingredients } = args;
  const ing = (id: string) => ingredients.find((i) => i.id === id)!;
  let n = OPEN_PO_FIRST - deliveries.length;
  const pos: PurchaseOrder[] = deliveries.map((d) => {
    const code = `PO-${String(n).padStart(4, "0")}`;
    const po: PurchaseOrder = {
      id: `po-${n++}`,
      code,
      supplierId: d.supplierId,
      lines: d.lines.map((l) => ({ ...l, receivedQty: l.qty })),
      status: "received",
      expectedAt: d.at,
      createdAt: iso(atMinutes(anchor, -1, 16 * 60)),
      createdBy: "st-hassan",
      sentAt: iso(atMinutes(anchor, -1, 16 * 60 + 20)),
      receivedAt: d.at,
    };
    return po;
  });
  const open = (supplierId: string, ids: string[], status: PurchaseOrder["status"], notes?: string): PurchaseOrder => {
    const code = `PO-${String(n).padStart(4, "0")}`;
    return {
      id: `po-${n++}`,
      code,
      supplierId,
      // Enough to get back to par, never less than a quarter of it (some items were topped up since).
      lines: ids.map((id) => {
        const x = ing(id);
        const step = x.unit === "kg" || x.unit === "l" ? 0.5 : x.unit === "pc" ? 1 : 100;
        const want = Math.max(x.par - x.onHand, x.par * 0.25);
        return { ingredientId: id, qty: round(x, Math.ceil(want / step) * step), unitCost: x.costPerUnit };
      }),
      status,
      expectedAt: iso(atMinutes(anchor, 1, 10 * 60)),
      createdAt: iso(atMinutes(anchor, 0, 15 * 60 + 40)),
      createdBy: "st-hassan",
      sentAt: status === "sent" ? iso(atMinutes(anchor, 0, 15 * 60 + 45)) : undefined,
      notes,
    };
  };
  pos.push(open("caspian", ["salmon"], "sent", "Urgent: out of salmon since the afternoon count"));
  pos.push(open("greenfield", ["herbs", "lettuce", "tomato"], "sent"));
  pos.push(open("sahar", ["cream", "parmesan"], "draft"));
  return pos;
}

/* ───────────── Inventory: the 120-day trail (history worker) ───────────── */

/**
 * Simulates deliveries, sales, weekly counts and waste from 120 days ago until last night, with real
 * sales usage. A closing correction last night lands exactly on the level today's core started from.
 */
export function historyInventory(args: {
  rng: Rng;
  anchor: string;
  ingredients: Ingredient[];
  usage: Map<number, Map<string, number>>;
  items: Record<string, MenuItem>;
  /** Level at the start of today per ingredient (core level minus today's movements). */
  startOfToday: Map<string, number>;
  morningPoCount: number;
}) {
  const { rng, anchor, ingredients, usage } = args;
  const movements: StockMovement[] = [];
  const waste: WasteEntry[] = [];
  const deliveries: Delivery[] = [];
  let seq = 0;
  const mv = (m: Omit<StockMovement, "id">) => movements.push({ id: `mv-h-${(seq++).toString(36)}`, ...m });
  const stock = new Map<string, number>();
  for (const ing of ingredients) stock.set(ing.id, ing.par * 0.9);
  const avgUsage = (id: string, upTo: number) => {
    let s = 0;
    let n = 0;
    for (let o = upTo - 14; o < upTo; o++) {
      const u = usage.get(o)?.get(id);
      if (u !== undefined) {
        s += u;
        n++;
      }
    }
    return n ? s / n : 0;
  };

  for (let offset = -HISTORY_DAYS; offset <= -1; offset++) {
    const dayRng = rng.fork(`inv:${offset}`);
    const weekday = dayStart(anchor, offset).getDay();
    const bySupplier = new Map<string, Delivery["lines"]>();
    for (const ing of ingredients) {
      const cadence = cadenceOf(ing);
      if (!isDeliveryDay(cadence, weekday)) continue;
      const cur = stock.get(ing.id)!;
      const daily = Math.max(avgUsage(ing.id, offset), ing.par / 14);
      // Enough to reach the next delivery (Thursday's covers Friday), plus a margin.
      const cover = cadence === 1 ? (weekday === 4 ? 2.6 : 1.6) : cadence === 2 ? 2.9 : 8.6;
      const need = daily * cover + ing.min * 0.6;
      if (cur >= need) continue;
      const qty = round(ing, Math.max(0, need + daily * 0.4 - cur));
      if (qty <= 0) continue;
      stock.set(ing.id, cur + qty);
      const list = bySupplier.get(ing.supplierId) ?? [];
      list.push({ ingredientId: ing.id, qty, unitCost: ing.costPerUnit });
      bySupplier.set(ing.supplierId, list);
      mv({ ingredientId: ing.id, delta: qty, reason: "receive", at: iso(atMinutes(anchor, offset, 9 * 60 + dayRng.int(0, 90))), by: "st-hassan", note: `Delivery from ${ing.supplierId}` });
    }
    for (const [supplierId, lines] of bySupplier) deliveries.push({ supplierId, offset, at: iso(atMinutes(anchor, offset, 9 * 60 + 30)), lines });

    // Weekly count on Mondays: small corrections.
    if (weekday === 1) {
      for (const ing of dayRng.sample(ingredients, 8)) {
        const cur = stock.get(ing.id)!;
        const delta = round(ing, cur * dayRng.float(-0.03, 0.015));
        if (delta === 0) continue;
        stock.set(ing.id, Math.max(0, cur + delta));
        mv({ ingredientId: ing.id, delta, reason: "count", at: iso(atMinutes(anchor, offset, 10 * 60)), by: dayRng.pick(counters), note: "Weekly count" });
      }
    }

    // Waste: about one entry every other day.
    if (dayRng.chance(0.5)) {
      const at = iso(atMinutes(anchor, offset, dayRng.int(12 * 60, 23 * 60)));
      if (dayRng.chance(0.25)) {
        const item = dayRng.pick(Object.values(args.items));
        waste.push({ id: `ws-${offset}`, itemId: item.id, qty: 1, reason: dayRng.pick(["overcooked", "returned", "dropped"] as const), cost: item.cost?.amount ?? 0, at, by: dayRng.pick(counters) });
      } else {
        const ing = dayRng.pick(ingredients);
        const cur = stock.get(ing.id)!;
        const qty = round(ing, Math.min(cur, Math.max(whole(ing) ? 1 : 0.1, ing.par * dayRng.float(0.01, 0.05))));
        if (qty > 0) {
          stock.set(ing.id, cur - qty);
          waste.push({ id: `ws-${offset}`, ingredientId: ing.id, qty, reason: dayRng.pick(["expired", "spoiled", "dropped"] as const), cost: Math.round(qty * ing.costPerUnit), at, by: dayRng.pick(counters) });
          mv({ ingredientId: ing.id, delta: -qty, reason: "waste", refId: `ws-${offset}`, at, by: dayRng.pick(counters) });
        }
      }
    }

    // Sales (aggregated per day).
    const used = usage.get(offset);
    if (used) {
      for (const [id, qty] of used) {
        const ing = ingredients.find((i) => i.id === id);
        if (!ing) continue;
        const cur = stock.get(id)!;
        const take = Math.min(cur, qty);
        stock.set(id, cur - take);
        mv({ ingredientId: id, delta: -round(ing, take), reason: "sale", at: iso(atMinutes(anchor, offset, 23 * 60 + 55)), by: "system", note: "Daily sales" });
      }
    }
  }

  // Last night's closing count lands on the level today started from.
  for (const ing of ingredients) {
    const target = args.startOfToday.get(ing.id) ?? ing.onHand;
    const delta = round(ing, target - stock.get(ing.id)!);
    if (Math.abs(delta) > (whole(ing) ? 0 : 0.005))
      mv({ ingredientId: ing.id, delta, reason: delta > 0 ? "receive" : "count", at: iso(atMinutes(args.anchor, -1, 23 * 60 + 58)), by: "st-hassan", note: delta > 0 ? "Late delivery" : "Closing count" });
  }

  // Purchase orders for the last deliveries before this morning, numbered just below the core's.
  const recent = deliveries.filter((d) => d.offset >= -12).slice(-10);
  let n = OPEN_PO_FIRST - args.morningPoCount - recent.length;
  const purchaseOrders: PurchaseOrder[] = recent.map((d, i) => {
    const code = `PO-${String(n).padStart(4, "0")}`;
    for (const m of movements) if (m.reason === "receive" && m.at.slice(0, 10) === d.at.slice(0, 10) && d.lines.some((l) => l.ingredientId === m.ingredientId)) m.refId = code;
    const partial = i === recent.length - 3;
    return {
      id: `po-${n++}`,
      code,
      supplierId: d.supplierId,
      lines: d.lines.map((l, k) => ({ ...l, receivedQty: partial && k === 0 ? +(l.qty * 0.6).toFixed(1) : l.qty })),
      status: partial ? "partial" : "received",
      expectedAt: d.at,
      createdAt: iso(addMin(dayStart(anchor, d.offset - 1), 16 * 60)),
      createdBy: rng.pick(["st-hassan", "st-sara", "st-behrouz"]),
      sentAt: iso(addMin(dayStart(anchor, d.offset - 1), 16 * 60 + 20)),
      receivedAt: d.at,
    };
  });
  return { movements, waste, purchaseOrders };
}

/* ───────────── Cash shifts ───────────── */

export function buildShifts(args: { rng: Rng; anchor: string; payments: Payment[]; currency: CurrencyCode; offsets: [number, number] }): Shift[] {
  const { rng, anchor, payments, currency } = args;
  const cur = currencies[currency];
  const float = fromUsdCents(20000, currency);
  const cashByShift = new Map<string, number>();
  for (const p of payments) if (p.method === "cash" && p.shiftId && p.status !== "failed") cashByShift.set(p.shiftId, (cashByShift.get(p.shiftId) ?? 0) + p.amount - p.refunds.reduce((s, r) => s + r.amount, 0));
  const shifts: Shift[] = [];
  for (let offset = args.offsets[0]; offset <= args.offsets[1]; offset++) {
    const r = rng.fork(`shift:${offset}`);
    const id = `sh-${offset}-reg-1`;
    const weekday = dayStart(anchor, offset).getDay();
    const movements: Shift["movements"] = [];
    if (r.chance(0.3)) movements.push({ id: `${id}-m1`, type: "pay_out", amount: fromUsdCents(r.pick([1500, 2500, 4000]), currency), reason: r.pick(["Ice delivery", "Cleaning supplies", "Fresh bread top-up"]), at: iso(atMinutes(anchor, offset, 14 * 60 + r.int(0, 120))), by: "st-sara" });
    if (r.chance(0.08)) movements.push({ id: `${id}-m2`, type: "pay_in", amount: fromUsdCents(5000, currency), reason: "Change top-up", at: iso(atMinutes(anchor, offset, 18 * 60)), by: "st-sara" });
    const cash = cashByShift.get(id) ?? 0;
    const expected = float + cash + movements.reduce((s, m) => s + (m.type === "pay_in" ? m.amount : -m.amount), 0);
    const shift: Shift = {
      id,
      registerId: "reg-1",
      openedBy: weekday === 2 || weekday === 3 ? "st-lucas" : "st-mina",
      openedAt: iso(atMinutes(anchor, offset, 11 * 60 + r.int(0, 10))),
      openingFloat: float,
      movements,
    };
    if (offset < 0) {
      const v = r.next();
      const smallest = cur.denominations[cur.denominations.length - 1];
      const variance = v < 0.72 ? 0 : v < 0.98 ? r.pick([-1, 1, -2, 2, -5, 5]) * Math.max(smallest, cur.decimals ? 100 : smallest) : r.pick([-1, 1]) * fromUsdCents(1000, currency);
      const counted = Math.max(0, expected + variance);
      shift.closedAt = iso(atMinutes(anchor, offset, (weekday === 4 || weekday === 5 ? 24 * 60 + 45 : 23 * 60 + 50) + r.int(0, 15)));
      shift.closedBy = "st-sara";
      shift.expectedCash = expected;
      shift.countedTotal = counted;
      shift.counted = breakIntoNotes(counted, cur.denominations);
    }
    shifts.push(shift);
  }
  return shifts;
}

export function breakIntoNotes(amount: number, denominations: number[]): Record<string, number> {
  const out: Record<string, number> = {};
  let left = amount;
  for (const d of denominations) {
    const n = Math.floor(left / d);
    if (n > 0) {
      out[String(d)] = n;
      left -= n * d;
    }
  }
  if (left > 0) {
    const smallest = String(denominations[denominations.length - 1]);
    out[smallest] = (out[smallest] ?? 0) + 1;
  }
  return out;
}

/* ───────────── Team ───────────── */

export function buildTimeclock(args: { rng: Rng; anchor: string; nowMs: number; staff: StaffMember[]; offsets: [number, number] }): TimeclockEntry[] {
  const out: TimeclockEntry[] = [];
  for (let offset = args.offsets[0]; offset <= args.offsets[1]; offset++) {
    const weekday = dayStart(args.anchor, offset).getDay();
    for (const def of staffDefs) {
      const s = args.staff.find((x) => x.id === def.id)!;
      if (!def.days.includes(weekday)) continue;
      if (s.status === "on_leave" && offset > -14) continue;
      // Today: one waiter has not clocked in yet although the shift started (it shows under "Needs attention").
      if (offset === 0 && def.id === "st-amara") continue;
      const r = args.rng.fork(`tc:${offset}:${def.id}`);
      const late = r.chance(0.06);
      const inAt = atMinutes(args.anchor, offset, def.shift[0] * 60 + (late ? r.int(9, 25) : r.int(-8, 4)));
      if (inAt.getTime() > args.nowMs) continue;
      const outAt = atMinutes(args.anchor, offset, def.shift[1] * 60 + r.int(-5, 20));
      const hours = def.shift[1] - def.shift[0];
      const breakStart = hours >= 6 ? addMin(inAt, (hours / 2) * 60 + r.int(-30, 30)) : undefined;
      const entry: TimeclockEntry = {
        id: `tc-${offset}-${def.id}`,
        staffId: def.id,
        clockIn: iso(inAt),
        clockOut: outAt.getTime() <= args.nowMs ? iso(outAt) : undefined,
        breaks:
          breakStart && breakStart.getTime() < args.nowMs
            ? [{ start: iso(breakStart), end: addMin(breakStart, 30).getTime() < args.nowMs ? iso(addMin(breakStart, 30)) : undefined }]
            : [],
      };
      if (offset < 0 && r.chance(0.015)) entry.edited = { by: "st-sara", reason: "Forgot to clock out", at: iso(addMin(outAt, 600)) };
      out.push(entry);
    }
  }
  return out;
}

/** When each person last signed in: today's clock-in, or the start of their last shift. */
export function lastLogins(anchor: string, staff: StaffMember[], today: TimeclockEntry[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const def of staffDefs) {
    const s = staff.find((x) => x.id === def.id);
    if (!s) continue;
    const punch = today.find((e) => e.staffId === def.id);
    if (punch) {
      out.set(def.id, punch.clockIn);
      continue;
    }
    for (let o = s.status === "on_leave" ? -14 : -1; o > -30; o--) {
      if (!def.days.includes(dayStart(anchor, o).getDay())) continue;
      out.set(def.id, iso(atMinutes(anchor, o, def.shift[0] * 60 - 3 + (def.pin.charCodeAt(1) % 7))));
      break;
    }
  }
  return out;
}

export function buildSchedule(anchor: string, weekStart: number): ScheduledShift[] {
  const out: ScheduledShift[] = [];
  const today = dayStart(anchor).getDay();
  const startOffset = -((today - weekStart + 7) % 7) - 7; // first day of last week
  // Five past weeks (so the profile's punctuality and the timeclock history have shifts to compare with), this week
  // and next week, which is still a draft.
  for (let o = startOffset - 28; o < startOffset + 21; o++) {
    const weekday = dayStart(anchor, o).getDay();
    for (const def of staffDefs) {
      if (!def.days.includes(weekday)) continue;
      // On leave for the last two weeks and the weeks ahead: no shifts (the timeclock agrees).
      if (def.status === "on_leave" && o > -14) continue;
      out.push({
        id: `ss-${o}-${def.id}`,
        staffId: def.id,
        start: iso(atMinutes(anchor, o, def.shift[0] * 60)),
        end: iso(atMinutes(anchor, o, def.shift[1] * 60)),
        roleId: `role-${def.role}`,
        stationId: def.stations[0],
        published: o < startOffset + 14,
      });
    }
  }
  // Next week's draft has one mistake for the planner to flag: Reza booked for a dinner shift that overlaps his lunch.
  for (let o = startOffset + 14; o < startOffset + 21; o++) {
    if (dayStart(anchor, o).getDay() !== 4) continue;
    out.push({ id: `ss-${o}-st-reza-x`, staffId: "st-reza", start: iso(atMinutes(anchor, o, 15 * 60)), end: iso(atMinutes(anchor, o, 20 * 60)), roleId: "role-waiter", published: false });
  }
  return out;
}

/* ───────────── Reservations ───────────── */

const guestNames: [string, string][] = [
  ["Bahman family", "خانوادهٔ بهمن"],
  ["Dr. Kia", "دکتر کیا"],
  ["N. Ferdowsi", "ن. فردوسی"],
  ["Chen party", "گروه چن"],
  ["Jamshidi", "جمشیدی"],
  ["Walker", "واکر"],
  ["S. Taheri", "س. طاهری"],
  ["Amiri", "امیری"],
];

export function buildReservations(args: { rng: Rng; anchor: string; nowMs: number; tables: DiningTable[]; customers: CustomerSeed[]; settings: Settings }): Reservation[] {
  const { rng, anchor, nowMs, tables, customers, settings } = args;
  const out: Reservation[] = [];
  let code = 520;
  const reservable = tables.filter((t) => t.onlineReservable);
  const duration = (party: number) => settings.reservations.durations.find((d) => party <= d.maxParty)?.minutes ?? 150;
  const hosts = ["st-parisa", "st-elena", "st-sara"];
  const custWeights = customers.map((c) => c.weight);

  for (let offset = -HISTORY_DAYS; offset <= 14; offset++) {
    const r = rng.fork(`rsv:${offset}`);
    const weekday = dayStart(anchor, offset).getDay();
    const busy = new Map<string, [number, number][]>();
    const seen = new Set<string>();
    const buffer = settings.reservations.bufferMin;
    const free = (t: DiningTable, s: number, e: number) => !(busy.get(t.id) ?? []).some(([a, b]) => s < b + buffer && e + buffer > a);
    const take = (t: DiningTable, s: number, e: number) => busy.set(t.id, [...(busy.get(t.id) ?? []), [s, e]]);
    const scale = [0.8, 0.7, 0.8, 0.85, 1.15, 1.4, 1.35][weekday];
    const future = offset > 0 ? Math.max(0.15, 1 - offset / 16) : 1;
    const count = offset === 0 ? 17 : Math.round(r.normal(15, 3.5) * scale * future);
    for (let i = 0; i < count; i++) {
      const lunch = r.chance(0.2);
      const startMin = lunch ? 12 * 60 + r.int(0, 8) * 15 : r.weighted([18, 18.5, 19, 19.5, 20, 20.5, 21, 21.5], [3, 5, 8, 11, 12, 9, 5, 2]) * 60 + r.pick([0, 15]);
      const party = r.weighted([2, 3, 4, 5, 6, 8, 10, 14], [32, 10, 26, 7, 12, 6, 4, 3]);
      const dur = duration(party);
      // Best single table, else a mergeable pair.
      const singles = reservable.filter((t) => t.maxParty >= party && t.minParty <= party && free(t, startMin, startMin + dur)).sort((a, b) => a.seats - b.seats);
      let tableIds: string[] = [];
      if (singles.length) {
        take(singles[0], startMin, startMin + dur);
        tableIds = [singles[0].id];
      } else {
        for (const t of reservable) {
          const mate = t.mergeableWith.map((id) => reservable.find((x) => x.id === id)).find((m) => m && m.seats + t.seats >= party && free(m, startMin, startMin + dur));
          if (mate && free(t, startMin, startMin + dur) && t.id < mate.id) {
            take(t, startMin, startMin + dur);
            take(mate, startMin, startMin + dur);
            tableIds = [t.id, mate.id];
            break;
          }
        }
      }
      if (!tableIds.length) continue;
      const start = atMinutes(anchor, offset, startMin);
      // One booking per guest per day.
      let linked = r.chance(0.55) ? r.weighted(customers, custWeights) : undefined;
      let [gEn, gFa] = linked ? [linked.name, linked.nameFa] : r.pick(guestNames);
      for (let tries = 0; seen.has(gEn) && tries < 8; tries++) {
        linked = r.chance(0.55) ? r.weighted(customers, custWeights) : undefined;
        [gEn, gFa] = linked ? [linked.name, linked.nameFa] : r.pick(guestNames);
      }
      if (seen.has(gEn)) {
        busy.set(tableIds[0], (busy.get(tableIds[0]) ?? []).slice(0, -1));
        if (tableIds[1]) busy.set(tableIds[1], (busy.get(tableIds[1]) ?? []).slice(0, -1));
        continue;
      }
      seen.add(gEn);
      const end = addMin(start, dur);
      let status: Reservation["status"];
      if (end.getTime() < nowMs) status = r.weighted(["completed", "no_show", "cancelled"], [86, 5, 9]);
      else if (start.getTime() <= nowMs) status = r.weighted(["seated", "arrived"], [8, 1]);
      else if (offset === 0) status = r.weighted(["confirmed", "pending"], [5, 1]);
      else status = r.weighted(["confirmed", "pending", "cancelled"], [70, 25, 5]);
      const occasion = r.chance(0.16) ? r.pick(["birthday", "anniversary", "business", "date"] as const) : undefined;
      const tags = [
        ...(linked?.tags.includes("VIP") ? ["VIP"] : []),
        ...(r.chance(0.08) ? ["High chair"] : []),
        ...(r.chance(0.07) ? ["Window"] : []),
        ...(r.chance(0.05) ? ["Quiet"] : []),
        ...(linked?.tags.includes("Wheelchair") ? ["Wheelchair"] : []),
        ...(linked?.allergies.length ? ["Allergy"] : []),
      ];
      code++;
      // Walk-ins go on the book as they arrive; everything else is booked hours to days ahead.
      const picked = r.weighted(["phone", "website", "social", "partner", "walk_in"] as const, [35, 30, 10, 10, 15]);
      const source = picked === "walk_in" && start.getTime() > nowMs ? "phone" : picked;
      const createdAt = source === "walk_in" ? addMin(start, -r.int(0, 10)) : addMin(start, -r.int(60 * 3, 60 * 24 * 12));
      const createdBy = source === "website" || source === "partner" ? "web" : r.pick(hosts);
      out.push({
        id: `rsv-${code}`,
        code: `RSV-${String(code).padStart(4, "0")}`,
        customerId: linked?.id,
        guestName: gEn,
        guestNameFa: gFa,
        phone: linked?.phone ?? `+98 912 ${r.int(100, 999)} ${r.int(1000, 9999)}`,
        partySize: party,
        startAt: iso(start),
        durationMin: dur,
        tableIds,
        status,
        occasion,
        tags,
        notes: occasion === "birthday" ? "Bring the candle with dessert" : r.chance(0.1) ? r.pick(["Celebrating a promotion", "Needs space for a pram", "First visit", "Prefers a booth"]) : undefined,
        deposit: party >= settings.reservations.depositFromParty ? settings.reservations.depositAmount : undefined,
        source,
        createdBy,
        createdAt: iso(createdAt),
        confirmation: source === "walk_in" ? undefined : r.pick(["sms", "email", "whatsapp"] as const),
        log: [{ at: iso(createdAt), text: { en: source === "walk_in" ? "Walk-in added" : "Booking created", fa: source === "walk_in" ? "مهمان بدون رزرو ثبت شد" : "رزرو ثبت شد" }, by: createdBy === "web" ? undefined : createdBy }],
      });
    }
  }
  return out;
}
