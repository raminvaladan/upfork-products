/**
 * The live demo: it makes the restaurant move. Runs only in the leader tab, ticking once a second in real
 * time; every tick advances the restaurant from the last simulated moment to now (1×, 5× or 20×) through
 * the same actions the screens use, in a single commit that every tab receives.
 *
 * `tick()` is pure given its random source, so the same seed and the same moments produce the same events
 * (see __tests__/engine.test.ts).
 */
import { original } from "immer";
import { createRng, hashString, type Rng } from "@/lib/rng";
import { iso, MIN, minutesOfDay } from "@/lib/time";
import { makeBasket } from "@/mock/seed/baskets";
import { staffDefs } from "@/mock/seed/people-data";
import type { Channel, Db, DiningTable, Order } from "@/mock/types";
import { acceptOrder, bumpLines, completeHandover, fireCourses, markServed, payOrder, placeOrder, startLine } from "@/store/actions/orders";
import { cleanTable, requestBill, seatParty } from "@/store/actions/tables";
import { notify, type D } from "@/store/actions/util";
import { isLate, KITCHEN } from "@/store/selectors";

export type SimMemory = {
  /** Orders already announced as late. */
  lateNotified: Set<string>;
  /** Kitchen slowness multiplier and until when (sim ms). */
  slowUntil: number;
  slowFactor: number;
  /** Extra orders to place on the next tick (scenarios). */
  burst: number;
};

export const newMemory = (): SimMemory => ({ lateNotified: new Set(), slowUntil: 0, slowFactor: 1, burst: 0 });

/** Orders per minute at a time of day: the same lunch and dinner peaks the history was built from. */
export function orderRate(minute: number, dayCount = 170): number {
  const g = (x: number, mu: number, sd: number) => Math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
  const m = minute < 300 ? minute + 1440 : minute;
  if (m < 690 || m > 1470) return 0;
  return dayCount * (0.37 * g(m, 795, 38) + 0.53 * g(m, 1215, 55) + (m >= 900 && m <= 1080 ? 0.1 / 180 : 0));
}

function poisson(rng: Rng, lambda: number): number {
  if (lambda <= 0) return 0;
  if (lambda > 30) return Math.max(0, Math.round(rng.normal(lambda, Math.sqrt(lambda))));
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rng.next();
  } while (p > L);
  return k - 1;
}

/** Per-line cooking time factor, stable for a line (8 % of lines run late). */
const lineFactor = (id: string) => {
  const h = hashString(id);
  return h % 100 < 8 ? 1.6 + (h % 7) / 10 : 0.8 + (h % 45) / 100;
};

const age = (iso0: string | undefined, now: number) => (iso0 ? (now - new Date(iso0).getTime()) / MIN : 0);

function onShiftStaff(d: D, now: number, role: string): string[] {
  const weekday = new Date(now).getDay();
  const h = minutesOfDay(now) / 60;
  return staffDefs.filter((s) => s.role === role && s.days.includes(weekday) && h >= s.shift[0] && h <= s.shift[1] && d.staff[s.id]?.status === "active").map((s) => s.id);
}

function freeTable(d: D, guests: number, rng: Rng): DiningTable | undefined {
  const free = Object.values(d.tables).filter((t) => t.status === "available" && !t.mergedInto && t.maxParty >= guests && (t.shape !== "bar" || guests === 1) && (guests > 1 || rng.chance(0.6) || t.shape === "bar"));
  return free.sort((a, b) => a.seats - b.seats)[0];
}

export function placeRandomOrder(d: D, rng: Rng, now: number, opts: { channel?: Channel; guests?: number; tableId?: string; customerId?: string } = {}): Order | undefined {
  const minute = minutesOfDay(now);
  const channel: Channel = opts.channel ?? rng.weighted<Channel>(["dine_in", "takeaway", "delivery", "qr"], [0.52, 0.24, 0.17, 0.07]);
  const guests = opts.guests ?? (channel === "dine_in" || channel === "qr" ? rng.weighted([1, 2, 3, 4, 5, 6], [0.1, 0.4, 0.15, 0.22, 0.07, 0.06]) : rng.weighted([1, 2, 3], [0.55, 0.35, 0.1]));
  let tableId = opts.tableId;
  if ((channel === "dine_in" || channel === "qr") && !tableId) {
    const t = freeTable(d, guests, rng);
    if (!t) return undefined;
    tableId = t.id;
  }
  const waiters = onShiftStaff(d, now, "waiter");
  const cashiers = onShiftStaff(d, now, "cashier");
  const serverId = channel === "dine_in" || channel === "qr" ? (waiters.length ? rng.pick(waiters) : "st-arash") : cashiers.length ? rng.pick(cashiers) : "st-mina";
  const lines = makeBasket({
    rng,
    channel,
    guests,
    items: d.items as Db["items"],
    groups: d.modifierGroups as Db["modifierGroups"],
    combos: d.combos as Db["combos"],
    prefix: `sim${now.toString(36)}${rng.int(0, 9999)}`,
    minutesOfDay: minute,
    weekday: new Date(now).getDay(),
  });
  const customers = Object.values((original(d.customers) ?? d.customers) as Db["customers"]);
  const customerId = opts.customerId ?? (rng.chance(channel === "delivery" ? 0.3 : 0.1) ? rng.pick(customers).id : undefined);
  const o = placeOrder(d, {
    channel,
    source: channel === "qr" ? "qr" : channel === "delivery" ? (rng.chance(0.7) ? "platform" : "phone") : "pos",
    tableIds: tableId ? [tableId] : undefined,
    guests,
    customerId,
    guestName: customerId ? undefined : channel === "takeaway" || channel === "delivery" ? rng.pick(["Sam", "Nima", "Lina", "Arya", "Dana", "Roxy"]) : undefined,
    serverId,
    registerId: "reg-1",
    lines,
    needsApproval: channel === "qr" ? d.settings.ordering.qrApproval : channel === "delivery" ? !d.settings.ordering.autoAccept.delivery : false,
    delivery: channel === "delivery" ? { address: rng.pick(["7 Almond Alley", "Office 12, Riverside Tower", "58 Pomegranate Avenue"]), zoneId: "dz-1", fee: 0, etaMin: rng.int(25, 45), riderName: rng.pick(["Mehran", "Javad", "Sam"]), platform: "Delivery platform A" } : undefined,
    // Dine-in tables fire everything but dessert; dessert follows the mains.
    fire: channel === "dine_in" ? ["starter", "main", "drink"] : "all",
  });
  return o;
}

/** Advances the restaurant from `from` to `to` (sim ms). */
export function tick(d: D, from: number, to: number, rng: Rng, mem: SimMemory) {
  const dtMin = Math.max(0, Math.min(60, (to - from) / MIN));
  if (dtMin <= 0) return;
  const now = to;
  const slow = now < mem.slowUntil ? mem.slowFactor : 1;

  // 1. New guests and orders.
  const lambda = orderRate(minutesOfDay(now)) * dtMin + mem.burst;
  mem.burst = 0;
  for (let i = 0, n = poisson(rng, lambda); i < n; i++) placeRandomOrder(d, rng, now);

  // Read from the base state (no draft proxies for the thousands of closed orders), write through the draft.
  const baseOrders = (original(d.orders) ?? d.orders) as Db["orders"];
  for (const ob of Object.values(baseOrders)) {
    if (ob.status === "completed" || ob.status === "cancelled" || ob.status === "refunded" || ob.status === "draft" || ob.status === "held") continue;
    const o = d.orders[ob.id];
    if (!o) continue;
    // 2. Staff approve QR and platform orders after a minute or two.
    if (o.status === "new") {
      if (age(o.createdAt, now) > 2.5) acceptOrder(d, o.id);
      continue;
    }
    // 3. Kitchen: queued → cooking → done, line by line.
    if (KITCHEN.includes(o.status)) {
      for (const l of o.lines) {
        if (!l.sentAt || l.voided || l.kdsState === "done") continue;
        const a = age(l.sentAt, now);
        const prep = (l.itemId ? d.items[l.itemId]?.prepMinutes ?? 10 : 12) * lineFactor(l.id) * slow;
        if (l.kdsState === "queued" && a > 0.8) startLine(d, o.id, l.id);
        else if (l.kdsState === "cooking" && a >= prep) bumpLines(d, o.id, { lineId: l.id });
      }
      if (isLate(d as Db, o as Order, now) && !mem.lateNotified.has(o.id)) {
        mem.lateNotified.add(o.id);
        // Once per ticket, across reloads and tabs too: the seed and earlier sessions may have flagged it already.
        const notes = (original(d.notifications) ?? d.notifications) as Db["notifications"];
        if (Object.values(notes).some((n) => n.kind === "order_late" && n.refId === o.id)) continue;
        notify(d, {
          kind: "order_late",
          category: "orders",
          priority: "high",
          title: { en: `Ticket #${o.number} is running late`, fa: `تیکت #${o.number} با تأخیر است` },
          body: { en: `${o.lines.length} items on the kitchen screen`, fa: `${o.lines.length} آیتم روی نمایشگر آشپزخانه` },
          link: `/orders/${o.id}`,
          refId: o.id,
          actions: [{ id: "open", label: { en: "Open ticket", fa: "باز کردن تیکت" }, intent: "primary" }],
        });
      }
      continue;
    }
    // 4. Ready → served / picked up / out for delivery.
    if (o.status === "ready") {
      const a = age(o.readyAt, now);
      if ((o.channel === "dine_in" || o.channel === "qr") && a > 2) markServed(d, o.id);
      else if (o.channel === "takeaway" && a > 5) {
        if (o.totals.balance > 0) payOrder(d, o.id, [{ method: rng.weighted(["card", "cash", "wallet"], [0.6, 0.3, 0.1]), amount: o.totals.balance }], o.serverId);
        completeHandover(d, o.id);
      } else if (o.channel === "delivery" && a > 3) markServed(d, o.id);
      continue;
    }
    if (o.status === "out_for_delivery" && age(o.servedAt, now) > 22) {
      if (o.totals.balance > 0) payOrder(d, o.id, [{ method: "card", amount: o.totals.balance }], o.serverId);
      completeHandover(d, o.id);
      continue;
    }
    // 5. Dining: dessert, the bill, payment.
    if (o.status === "served" && (o.channel === "dine_in" || o.channel === "qr")) {
      const sinceServed = age(o.servedAt, now);
      const unsentDessert = o.lines.some((l) => !l.sentAt && !l.voided);
      if (unsentDessert && sinceServed > 18) {
        fireCourses(d, o.id, ["dessert"]);
        continue;
      }
      const table = o.tableIds?.[0] ? d.tables[o.tableIds[0]] : undefined;
      const dining = 35 + ((hashString(o.id) % 40) + (o.guests ?? 2) * 4);
      if (table && table.status !== "bill_requested" && age(o.createdAt, now) > dining) requestBill(d, table.id);
      else if (table?.status === "bill_requested" && age(o.createdAt, now) > dining + 5) {
        const tipPct = rng.pick([0, 10, 12, 15]);
        const tip = Math.round((o.totals.subtotal * tipPct) / 100 / 10) * 10;
        payOrder(d, o.id, [{ method: rng.weighted(["card", "cash", "wallet", "qr"], [0.6, 0.25, 0.1, 0.05]), amount: o.totals.balance, tip }], o.serverId);
      }
    }
  }

  // 6. Tables: seated parties order, clean tables open up.
  for (const t of Object.values(d.tables)) {
    if (t.status === "seated" && !t.currentOrderId && age(t.seatedAt, now) > 5) placeRandomOrder(d, rng, now, { channel: "dine_in", guests: t.guests ?? 2, tableId: t.id });
    else if (t.status === "cleaning" && rng.chance(Math.min(1, dtMin / 4))) cleanTable(d, t.id);
  }

  // 7. Reservations arrive (or don't), the waitlist gets seated.
  const baseRsv = (original(d.reservations) ?? d.reservations) as Db["reservations"];
  const soonTables = new Set<string>();
  for (const rb of Object.values(baseRsv)) {
    if (rb.status !== "confirmed" && rb.status !== "pending") continue;
    const start = new Date(rb.startAt).getTime();
    if (start > now && start - now < 45 * MIN) rb.tableIds.forEach((id) => soonTables.add(id));
    if (start > now || start < now - 90 * MIN) continue;
    const r = d.reservations[rb.id];
    const late = (now - start) / MIN;
    const tables = r.tableIds.map((id) => d.tables[id]).filter(Boolean);
    if (hashString(r.id) % 100 < 5 && late > 20) {
      r.status = "no_show";
      r.log.push({ at: iso(now), text: { en: "Marked as no-show", fa: "عدم حضور ثبت شد" } });
    } else if (late >= (hashString(r.id) % 12) - 4 && tables.every((t) => t.status === "available" || t.status === "reserved")) {
      for (const t of tables) seatParty(d, t.id, r.partySize, undefined, r.id);
      r.status = "seated";
    }
  }
  for (const w of Object.values(d.waitlist)) {
    if (w.status !== "waiting" && w.status !== "notified") continue;
    const t = freeTable(d, w.partySize, rng);
    if (!t) continue;
    if (w.status === "waiting") {
      w.status = "notified";
      w.notifiedAt = iso(now);
    } else if (age(w.notifiedAt, now) > 3) {
      seatParty(d, t.id, w.partySize);
      w.status = "seated";
    }
  }
  // Tables reserved soon show it.
  for (const t of Object.values(d.tables)) if (t.status === "available" && soonTables.has(t.id)) t.status = "reserved";
}

/* ───────────── Runner ───────────── */

let timer: ReturnType<typeof setInterval> | null = null;
export const memory = newMemory();

export function startSimulation(deps: { getDb: () => Db; simNow: () => number; commit: (r: (d: D) => void, m: { label: string }) => void; seed: number }) {
  if (timer) return;
  let last = deps.simNow();
  let n = 0;
  timer = setInterval(() => {
    const db = deps.getDb();
    if (!db.demo?.clock.playing) {
      last = deps.simNow();
      return;
    }
    const now = deps.simNow();
    if (now <= last) return;
    const rng = createRng(deps.seed ^ Math.floor(now / 1000)).fork(n++);
    const from = last;
    last = now;
    deps.commit((d) => tick(d, from, now, rng, memory), { label: "sim.tick" });
  }, 1000);
}

export function stopSimulation() {
  if (timer) clearInterval(timer);
  timer = null;
}
