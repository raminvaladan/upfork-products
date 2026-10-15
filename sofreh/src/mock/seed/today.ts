/**
 * Turns today's orders (generated up to "now") into a live evening service: open checks on tables,
 * tickets on the kitchen screen (two of them late), a bill request, a table to clean, the waitlist,
 * notifications and the activity feed.
 */
import { priceOrder, type PricingCtx } from "@/lib/order-math";
import type { Rng } from "@/lib/rng";
import { addMin, iso, MIN } from "@/lib/time";
import type {
  AppNotification,
  AuditEvent,
  DiningTable,
  Invoice,
  MenuItem,
  Order,
  OrderEvent,
  OrderStatus,
  Payment,
  PosDraft,
  Reservation,
  Review,
  WaitlistEntry,
} from "@/mock/types";

export type TodayInput = {
  rng: Rng;
  nowMs: number;
  orders: Order[]; // today's, generated up to now
  payments: Payment[];
  invoices: Invoice[];
  reviews: Review[];
  tables: DiningTable[];
  reservations: Reservation[];
  items: Record<string, MenuItem>;
  pricing: PricingCtx;
  firstInvoice: number;
};

const at = (ms: number) => iso(ms);

/** Builds the event list an order would have collected so far. */
export function deriveTimeline(o: Order, nowMs: number): OrderEvent[] {
  const ev: OrderEvent[] = [{ at: o.createdAt, kind: "created", by: o.serverId }];
  const push = (t: string | undefined, kind: OrderEvent["kind"], by?: string) => {
    if (t && new Date(t).getTime() <= nowMs) ev.push({ at: t, kind, by });
  };
  push(o.acceptedAt, "accepted");
  if (o.acceptedAt) push(o.acceptedAt, "sent", o.serverId);
  push(o.readyAt, "ready");
  push(o.servedAt, o.channel === "delivery" ? "out_for_delivery" : "served", o.serverId);
  if (o.status === "completed" || o.status === "refunded") push(o.closedAt, "paid", o.serverId);
  if (o.status === "completed") push(o.closedAt, "completed");
  if (o.status === "cancelled") push(o.closedAt, "cancelled", "st-sara");
  if (o.status === "refunded") push(o.closedAt, "refunded", "st-sara");
  return ev;
}

export function buildToday(input: TodayInput) {
  const { rng, nowMs, items, pricing } = input;
  const now = nowMs;
  const tables = input.tables;
  const byTable = new Map<string, Order>();

  // 1. Which orders are still open at "now"?
  const active: Order[] = [];
  for (const o of input.orders) {
    if (o.status !== "completed") continue;
    const closed = new Date(o.closedAt!).getTime();
    if (closed <= now) continue;
    active.push(o);
  }

  // 2. Seat active dine-in orders: seated reservations first, then best-fit free tables.
  const seatedRsv = input.reservations.filter((r) => r.status === "seated" || r.status === "arrived");
  const dineIn = active.filter((o) => o.channel === "dine_in" || o.channel === "qr");
  const others = active.filter((o) => o.channel !== "dine_in" && o.channel !== "qr");
  const soonReserved = new Set(
    input.reservations
      .filter((r) => (r.status === "confirmed" || r.status === "pending") && new Date(r.startAt).getTime() - now < 45 * MIN && new Date(r.startAt).getTime() > now)
      .flatMap((r) => r.tableIds),
  );
  const outOfService = "g-06";
  // Newest first: the parties that sat down most recently keep their tables.
  const pool = [...dineIn].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const r of seatedRsv) {
    const o = pool.slice(0, 10).sort((a, b) => Math.abs((a.guests ?? 0) - r.partySize) - Math.abs((b.guests ?? 0) - r.partySize))[0];
    if (!o) {
      r.status = "completed";
      continue;
    }
    o.tableIds = r.tableIds;
    o.guests = r.partySize;
    o.customerId = r.customerId ?? o.customerId;
    r.status = "seated";
    for (const t of r.tableIds) byTable.set(t, o);
    pool.splice(pool.indexOf(o), 1);
  }
  for (const o of [...pool]) {
    const taken = new Set(byTable.keys());
    const fits = tables
      .filter((t) => !taken.has(t.id) && !soonReserved.has(t.id) && t.id !== outOfService && t.maxParty >= (o.guests ?? 1) && (t.shape !== "bar" || (o.guests ?? 1) === 1))
      .sort((a, b) => a.seats - b.seats);
    // Keep about two thirds of the room full; the rest of the evening is still to come.
    if (!fits.length || byTable.size >= 14) {
      const served = o.servedAt ? new Date(o.servedAt).getTime() : Infinity;
      if (served < now - MIN) {
        // This party has eaten and just left: close the check a few minutes ago.
        o.closedAt = at(now - rng.int(1, Math.max(1, Math.min(8, Math.floor((now - served) / MIN)))) * MIN);
      } else {
        // Still waiting for food and no table: it becomes a takeaway.
        o.channel = "takeaway";
        o.tableIds = undefined;
        o.serviceChargePct = 0;
        others.push(o);
      }
      continue;
    }
    o.tableIds = [fits[0].id];
    byTable.set(fits[0].id, o);
  }

  // Orders that will stay open, and the ones closed above (keep their payments).
  const open = new Set([...byTable.values(), ...others]);

  // 3. Status of each open order.
  const lateIds = new Set<string>();
  const kitchen = [...open].filter((o) => o.readyAt && new Date(o.readyAt).getTime() > now);
  const preparing = kitchen.filter((o) => new Date(o.acceptedAt!).getTime() < now);
  for (const o of preparing.slice(0, 2)) {
    // Two tickets run late: they were sent 17–21 minutes ago.
    const shift = (rng.int(17, 21) * MIN) - (now - new Date(o.acceptedAt!).getTime());
    o.createdAt = at(new Date(o.createdAt).getTime() - shift);
    o.acceptedAt = at(new Date(o.acceptedAt!).getTime() - shift);
    o.readyAt = at(now + rng.int(2, 5) * MIN);
    lateIds.add(o.id);
  }

  const dropPayments = new Set<string>();
  const dropInvoices = new Set<string>();
  const dropReviewsOf = new Set<string>();
  for (const o of open) {
    const t = (s?: string) => (s ? new Date(s).getTime() : Infinity);
    let status: OrderStatus;
    if (t(o.acceptedAt) > now) status = o.channel === "qr" || o.channel === "delivery" ? "new" : "accepted";
    else if (t(o.readyAt) > now) status = now - t(o.acceptedAt) < 1.5 * MIN ? "accepted" : "preparing";
    else if (t(o.servedAt) > now) status = o.channel === "delivery" && now - t(o.readyAt) > 2 * MIN ? "out_for_delivery" : "ready";
    else status = o.channel === "delivery" ? "out_for_delivery" : "served";
    o.status = status;
    if (t(o.readyAt) > now) o.readyAt = undefined;
    if (t(o.servedAt) > now) o.servedAt = undefined;
    o.closedAt = undefined;
    // Kitchen state per line: done if its prep fits in the elapsed time.
    const sent = t(o.acceptedAt);
    for (const l of o.lines) {
      l.sentAt = o.acceptedAt && sent <= now ? o.acceptedAt : undefined;
      if (status === "new" || status === "accepted") l.kdsState = "queued";
      else if (status === "preparing") {
        const prep = l.itemId ? items[l.itemId].prepMinutes : 10;
        const elapsed = (now - sent) / MIN;
        l.kdsState = lateIds.has(o.id) ? (rng.chance(0.4) ? "done" : "cooking") : elapsed >= prep ? "done" : elapsed > 1 ? "cooking" : "queued";
        if (l.kdsState === "done") l.doneAt = at(Math.min(now, sent + prep * MIN));
      } else l.kdsState = "done";
    }
    if (status === "preparing" && o.lines.every((l) => l.kdsState === "done")) o.lines[0].kdsState = "cooking";
    // Not paid yet: drop the payments and invoices generated for the future close.
    for (const id of o.paymentIds) dropPayments.add(id);
    o.paymentIds = [];
    if (o.invoiceId) dropInvoices.add(o.invoiceId);
    o.invoiceId = undefined;
    dropReviewsOf.add(o.id);
    o.tipAmount = 0;
    const priced = priceOrder(o, pricing);
    o.totals = priced.totals;
    o.discounts = priced.discounts;
    if (lateIds.has(o.id)) o.flags = [...new Set([...o.flags, "rush" as const])];
    // Courses: dine-in tables fire mains first and hold desserts.
    if (o.channel === "dine_in") {
      o.firedCourses = ["starter", "main", "drink"];
      for (const l of o.lines) if (l.course === "dessert" && status !== "served") l.sentAt = undefined;
    }
  }

  const keep = <T,>(list: T[], drop: (x: T) => boolean) => {
    const kept = list.filter((x) => !drop(x));
    list.length = 0;
    list.push(...kept);
  };
  keep(input.payments, (p) => dropPayments.has(p.id));
  keep(input.invoices, (i) => dropInvoices.has(i.id));
  // Open checks have no invoice yet: renumber today's so the sequence has no gaps.
  input.invoices.sort((a, b) => a.issuedAt.localeCompare(b.issuedAt));
  input.invoices.forEach((inv, i) => (inv.code = `${inv.code.slice(0, 9)}${String(input.firstInvoice + i).padStart(4, "0")}`));
  keep(input.reviews, (r) => !!r.orderId && dropReviewsOf.has(r.orderId));
  const paymentById = new Map(input.payments.filter((p) => p.orderId?.startsWith("o-t")).map((p) => [p.id, p]));

  // Orders closed in step 2 keep their payments but need a matching close time on the payment.
  for (const o of input.orders) {
    if (open.has(o)) continue;
    if (o.status === "completed" && o.closedAt && new Date(o.closedAt).getTime() <= now) {
      for (const pid of o.paymentIds) {
        const p = paymentById.get(pid);
        if (p && new Date(p.at).getTime() > now) p.at = o.closedAt;
      }
      if (o.servedAt && new Date(o.servedAt).getTime() > now) o.servedAt = o.closedAt;
      if (o.readyAt && new Date(o.readyAt).getTime() > now) o.readyAt = o.closedAt;
    }
  }
  for (const o of input.orders) o.timeline = deriveTimeline(o, now);

  // 4. Table states.
  const billTable = [...byTable.entries()].find(([, o]) => o.status === "served" && (o.guests ?? 0) >= 2)?.[0];
  for (const t of tables) {
    const o = byTable.get(t.id);
    t.status = "available";
    t.currentOrderId = undefined;
    t.seatedAt = undefined;
    t.guests = undefined;
    t.serverId = undefined;
    if (t.id === outOfService) {
      t.status = "out_of_service";
      t.note = "Umbrella base being repaired";
      continue;
    }
    if (o) {
      t.currentOrderId = o.id;
      t.seatedAt = o.createdAt;
      t.guests = o.guests;
      t.serverId = o.serverId;
      t.status = o.status === "served" ? (now - new Date(o.servedAt ?? o.createdAt).getTime() > 32 * MIN ? "dessert" : "served") : "ordered";
      if (t.id === billTable) t.status = "bill_requested";
    } else if (soonReserved.has(t.id)) t.status = "reserved";
  }
  // One party just sat down, one table waits for the busser.
  const free = tables.filter((t) => t.status === "available" && t.shape !== "bar");
  const justSeated = free.find((t) => t.seats >= 4);
  if (justSeated) {
    justSeated.status = "seated";
    justSeated.seatedAt = at(now - 3 * MIN);
    justSeated.guests = Math.min(justSeated.seats, 3);
    justSeated.serverId = "st-niloofar";
  }
  const toClean = free.find((t) => t !== justSeated && t.seats === 2) ?? free.find((t) => t !== justSeated) ?? tables.find((t) => t.status === "available");
  if (toClean) toClean.status = "cleaning";

  // 5. Waitlist.
  const waitlist: WaitlistEntry[] = [
    { id: "wl-1", guestName: "Kian Rostami", guestNameFa: "کیان رستمی", phone: "+98 912 448 1902", partySize: 4, quotedMin: 25, joinedAt: at(now - 22 * MIN), status: "notified", notifiedAt: at(now - 2 * MIN), notes: "Prefers the terrace" },
    { id: "wl-2", guestName: "Lena Okoye", guestNameFa: "لنا اوکویه", phone: "+98 935 210 7781", partySize: 2, quotedMin: 15, joinedAt: at(now - 14 * MIN), status: "waiting" },
    { id: "wl-3", guestName: "Moradi family", guestNameFa: "خانوادهٔ مرادی", phone: "+98 919 330 6120", partySize: 6, quotedMin: 35, joinedAt: at(now - 6 * MIN), status: "waiting", notes: "High chair needed" },
  ];

  return { open: [...open], lateIds, waitlist, billTable, justSeated: justSeated?.id, toClean: toClean?.id };
}

/** A held takeaway ticket at the front counter, so "Held orders (1)" has something in it. */
export function heldDraft(nowMs: number, items: Record<string, MenuItem>, pricing: PricingCtx): PosDraft {
  const lines = [
    { id: "held-1", itemId: "koobideh", nameSnapshot: items["koobideh"].name, qty: 2, unitPrice: items["koobideh"].price.amount, modifiers: [], course: "main" as const, stationId: "grill", kdsState: "queued" as const },
    { id: "held-2", itemId: "mint-doogh", nameSnapshot: items["mint-doogh"].name, qty: 2, unitPrice: items["mint-doogh"].price.amount, modifiers: [], course: "drink" as const, stationId: "bar", kdsState: "queued" as const },
  ];
  void priceOrder({ lines, discounts: [], serviceChargePct: 0, tipAmount: 0 }, pricing);
  return {
    id: "draft-held-1",
    registerId: "reg-1",
    channel: "takeaway",
    tableIds: [],
    guests: 2,
    guestName: "Nima (phone)",
    guestPhone: "+98 912 774 3310",
    lines,
    discounts: [],
    tipAmount: 0,
    stage: "ordering",
    updatedAt: iso(nowMs - 8 * MIN),
    heldAt: iso(nowMs - 8 * MIN),
    name: "Nima — pickup 20:15",
  };
}

/** The open (empty) ticket of every register: the POS edits it in place and the customer display mirrors it. */
export function idleDrafts(nowMs: number, registerIds: string[]): PosDraft[] {
  return registerIds.map((registerId) => ({ id: `draft-${registerId}`, registerId, channel: "dine_in", tableIds: [], guests: 2, lines: [], discounts: [], tipAmount: 0, stage: "idle", updatedAt: iso(nowMs) }));
}

export function buildNotifications(args: {
  nowMs: number;
  lateOrders: Order[];
  billTable?: DiningTable;
  pendingRsv?: Reservation;
  qrOrder?: Order;
  lowIngredients: { id: string; name: { en: string; fa: string } }[];
  review?: Review;
  voidOrder?: Order;
}): AppNotification[] {
  const { nowMs } = args;
  const out: AppNotification[] = [];
  let n = 0;
  const add = (x: Omit<AppNotification, "id">) => out.push({ id: `nt-${++n}`, ...x });
  const ago = (min: number) => iso(nowMs - min * MIN);

  for (const o of args.lateOrders) {
    add({ kind: "order_late", category: "orders", priority: "high", title: { en: `Ticket #${o.number} is running late`, fa: `تیکت #${o.number} با تأخیر است` }, body: { en: `${o.lines.length} items, sent ${Math.round((nowMs - new Date(o.acceptedAt!).getTime()) / MIN)} min ago`, fa: `${o.lines.length} آیتم، ارسال‌شده ${Math.round((nowMs - new Date(o.acceptedAt!).getTime()) / MIN)} دقیقه پیش` }, at: ago(2), read: false, link: `/orders/${o.id}`, refId: o.id, actions: [{ id: "open", label: { en: "Open ticket", fa: "باز کردن تیکت" }, intent: "primary" }] });
  }
  if (args.billTable)
    add({ kind: "bill_requested", category: "orders", priority: "high", title: { en: `${args.billTable.code} asked for the bill`, fa: `میز ${args.billTable.code} صورت‌حساب خواست` }, body: { en: "Guests are ready to pay", fa: "مهمانان آمادهٔ پرداخت هستند" }, at: ago(1), read: false, link: `/floor?table=${args.billTable.id}`, refId: args.billTable.id, actions: [{ id: "print", label: { en: "Print check", fa: "چاپ صورت‌حساب" }, intent: "primary" }] });
  if (args.qrOrder)
    add({ kind: "qr_order", category: "orders", priority: "normal", title: { en: `New QR order from ${args.qrOrder.tableIds?.[0]?.toUpperCase()}`, fa: `سفارش QR جدید از ${args.qrOrder.tableIds?.[0]?.toUpperCase()}` }, body: { en: `${args.qrOrder.lines.length} items waiting for approval`, fa: `${args.qrOrder.lines.length} آیتم در انتظار تأیید` }, at: ago(1), read: false, link: "/pos?inbox=qr", refId: args.qrOrder.id, actions: [{ id: "accept", label: { en: "Accept", fa: "پذیرش" }, intent: "primary" }, { id: "decline", label: { en: "Decline", fa: "رد" }, intent: "danger" }] });
  if (args.voidOrder)
    add({ kind: "void_request", category: "orders", priority: "high", title: { en: `Void request on #${args.voidOrder.number}`, fa: `درخواست ابطال در #${args.voidOrder.number}` }, body: { en: "Omar wants to void 1 × Chocolate Lava Cake (wrong order)", fa: "عمر می‌خواهد ۱ × کیک شکلاتی را باطل کند (سفارش اشتباه)" }, at: ago(4), read: false, link: `/orders/${args.voidOrder.id}`, refId: args.voidOrder.id, actions: [{ id: "approve", label: { en: "Approve void", fa: "تأیید ابطال" }, intent: "primary" }, { id: "reject", label: { en: "Reject", fa: "رد" }, intent: "secondary" }] });
  add({ kind: "item_86", category: "inventory", priority: "high", title: { en: "Grilled Salmon is 86'd", fa: "ماهی سالمون کبابی ناموجود شد" }, body: { en: "Out of stock: salmon. Hidden from the POS and the guest menu.", fa: "سالمون تمام شد؛ از صندوق و منوی مهمان برداشته شد." }, at: iso(nowMs - 4.4 * 60 * MIN), read: true, link: "/menu/items/grilled-salmon", refId: "grilled-salmon" });
  add({ kind: "out_of_stock", category: "inventory", priority: "high", title: { en: "Salmon fillet is out of stock", fa: "فیلهٔ سالمون تمام شد" }, body: { en: "A purchase order to Caspian Fresh Fish was sent", fa: "سفارش خرید برای ماهی تازهٔ کاسپین ارسال شد" }, at: iso(nowMs - 4.4 * 60 * MIN), read: true, link: "/inventory?status=out", refId: "salmon" });
  for (const ing of args.lowIngredients) {
    add({ kind: "low_stock", category: "inventory", priority: "normal", title: { en: `${ing.name.en} is running low`, fa: `${ing.name.fa} رو به اتمام است` }, body: { en: "Below the minimum level", fa: "کمتر از حداقل موجودی" }, at: iso(nowMs - (4.3 * 60 - out.length) * MIN), read: false, link: `/inventory?ingredient=${ing.id}`, refId: ing.id, actions: [{ id: "create_po", label: { en: "Create PO", fa: "ثبت سفارش خرید" }, intent: "primary" }] });
  }
  if (args.pendingRsv)
    add({ kind: "reservation_request", category: "reservations", priority: "normal", title: { en: `Booking request: ${args.pendingRsv.guestName}, ${args.pendingRsv.partySize} guests`, fa: `درخواست رزرو: ${args.pendingRsv.guestNameFa ?? args.pendingRsv.guestName}، ${args.pendingRsv.partySize} نفر` }, body: { en: "From the website, needs confirming", fa: "از وب‌سایت؛ نیاز به تأیید" }, at: ago(9), read: false, link: `/reservations?id=${args.pendingRsv.id}`, refId: args.pendingRsv.id, actions: [{ id: "accept", label: { en: "Accept", fa: "پذیرش" }, intent: "primary" }, { id: "decline", label: { en: "Decline", fa: "رد" }, intent: "danger" }] });
  add({ kind: "waitlist_ready", category: "reservations", priority: "normal", title: { en: "A table fits Lena Okoye (2)", fa: "میز مناسب برای لنا اوکویه (۲ نفر)" }, body: { en: "Waiting 14 min, quoted 15", fa: "۱۴ دقیقه منتظر، زمان اعلام‌شده ۱۵" }, at: ago(1), read: false, link: "/reservations?view=waitlist", refId: "wl-2", actions: [{ id: "seat", label: { en: "Seat party", fa: "نشاندن مهمان" }, intent: "primary" }] });
  add({ kind: "staff_late", category: "team", priority: "normal", title: { en: "Amara hasn't clocked in", fa: "آمارا هنوز ورود نزده است" }, body: { en: "Shift started at 18:00", fa: "شیفت ساعت ۱۸:۰۰ شروع شده" }, at: ago(40), read: false, link: "/team/timeclock", refId: "st-amara" });
  if (args.review)
    add({ kind: "review", category: "system", priority: "low", title: { en: `New ${args.review.rating}★ review`, fa: `نظر جدید ${args.review.rating} ستاره` }, body: { en: args.review.comment ?? "", fa: args.review.comment ?? "" }, at: args.review.at, read: false, link: "/reviews", refId: args.review.id });
  add({ kind: "shift", category: "team", priority: "low", title: { en: "Front counter shift opened", fa: "شیفت صندوق جلو باز شد" }, body: { en: "Opening float counted by Mina", fa: "موجودی اولیه توسط مینا شمارش شد" }, at: iso(nowMs - 8.6 * 60 * MIN), read: true, link: "/finance/shifts" });
  add({ kind: "system", category: "system", priority: "low", title: { en: "Weekly schedule published", fa: "برنامهٔ شیفت هفته منتشر شد" }, body: { en: "16 staff notified", fa: "۱۶ نفر مطلع شدند" }, at: iso(nowMs - 30 * 60 * MIN), read: true, link: "/team/schedule" });
  return out;
}

export function buildAudit(nowMs: number, sample: { voidOrder?: Order; refundOrder?: Order; poCode: string }): AuditEvent[] {
  const list: [number, string, string, { en: string; fa: string }, AuditEvent["target"], AuditEvent["diff"]?][] = [
    [3, "st-omar", "order.void_requested", { en: `requested a void of 1 × Chocolate Lava Cake on #${sample.voidOrder?.number ?? 1043} (wrong order)`, fa: `درخواست ابطال ۱ × کیک شکلاتی روی #${sample.voidOrder?.number ?? 1043} (سفارش اشتباه)` }, { type: "order", id: sample.voidOrder?.id ?? "", label: `#${sample.voidOrder?.number ?? 1043}` }],
    [22, "st-parisa", "waitlist.add", { en: "added Kian Rostami (4) to the waitlist", fa: "کیان رستمی (۴ نفر) را به فهرست انتظار اضافه کرد" }, { type: "waitlist", id: "wl-1", label: "Kian Rostami" }],
    [41, "st-sara", "discount.approve", { en: "approved a 10 % comp on a delayed table", fa: "تخفیف ۱۰٪ برای میز با تأخیر را تأیید کرد" }, { type: "order", id: "", label: "T-05" }],
    [74, "st-giulia", "menu.availability", { en: "marked Truffle Funghi as low (6 left)", fa: "پیتزا قارچ و ترافل را کم‌موجود علامت زد (۶ عدد)" }, { type: "item", id: "truffle-funghi", label: "Truffle Funghi" }],
    [140, "st-hassan", "po.send", { en: `sent ${sample.poCode} to Caspian Fresh Fish`, fa: `${sample.poCode} را برای ماهی تازهٔ کاسپین فرستاد` }, { type: "purchase_order", id: "", label: sample.poCode }],
    [262, "system", "menu.auto86", { en: "86'd Grilled Salmon (out of salmon)", fa: "ماهی سالمون کبابی را ناموجود کرد (سالمون تمام شد)" }, { type: "item", id: "grilled-salmon", label: "Grilled Salmon" }, { availability: ["available", "86"] }],
    [264, "st-hassan", "stock.count", { en: "counted salmon: none left", fa: "سالمون را شمارش کرد: صفر" }, { type: "ingredient", id: "salmon", label: "Salmon fillet" }, { onHand: ["1.4 kg", "0 kg"] }],
    [300, "st-sara", "menu.price", { en: "changed the price of Mango Lassi", fa: "قیمت لسی انبه را تغییر داد" }, { type: "item", id: "mango-lassi", label: "Mango Lassi" }, { price: ["4.50", "4.90"] }],
    [480, "st-mina", "shift.open", { en: "opened the Front counter shift", fa: "شیفت صندوق جلو را باز کرد" }, { type: "shift", id: "sh-0-reg-1", label: "Front counter" }],
    [520, "st-sara", "schedule.edit", { en: "swapped Reza's Tuesday shift with Yuki", fa: "شیفت سه‌شنبهٔ رضا را با یوکی جابه‌جا کرد" }, { type: "schedule", id: "", label: "Week schedule" }],
    [1290, "st-sara", "refund.issue", { en: `refunded #${sample.refundOrder?.number ?? 1188} (guest complaint)`, fa: `مبلغ #${sample.refundOrder?.number ?? 1188} را بازپرداخت کرد (شکایت مهمان)` }, { type: "order", id: sample.refundOrder?.id ?? "", label: `#${sample.refundOrder?.number ?? 1188}` }],
    [1400, "st-dariush", "settings.tax", { en: "updated the receipt footer", fa: "پاورقی رسید را به‌روزرسانی کرد" }, { type: "settings", id: "receipts", label: "Receipts" }],
    [1500, "st-sara", "shift.close", { en: "closed yesterday's shift (variance 0)", fa: "شیفت دیروز را بست (بدون مغایرت)" }, { type: "shift", id: "sh--1-reg-1", label: "Front counter" }],
    [1620, "st-elena", "reservation.edit", { en: "moved the Bahman family to P-01", fa: "خانوادهٔ بهمن را به P-01 منتقل کرد" }, { type: "reservation", id: "", label: "Bahman Family" }],
    [1800, "st-behrouz", "recipe.edit", { en: "updated the Koobideh recipe (onion 40 g)", fa: "دستور پخت کوبیده را به‌روز کرد (پیاز ۴۰ گرم)" }, { type: "item", id: "koobideh", label: "Koobideh Kebab" }],
    [2900, "st-sara", "role.edit", { en: "allowed Cashiers to open the cash drawer", fa: "به صندوق‌دارها اجازهٔ باز کردن کشو را داد" }, { type: "role", id: "role-cashier", label: "Cashier" }],
  ];
  return list.map(([minAgo, actorId, action, text, target, diff], i) => ({
    id: `au-${i + 1}`,
    actorId,
    action,
    text,
    target,
    diff,
    at: iso(nowMs - minAgo * MIN),
  }));
}

export const minutesAgo = (nowMs: number, m: number) => addMin(nowMs, -m);
