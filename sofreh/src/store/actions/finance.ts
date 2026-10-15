/**
 * Finance: invoices (issue, void, duplicate, simulated email), payments recorded against an invoice or an order,
 * refunds, and the cash drawer — pay-ins/outs, closing a shift with a denomination count, opening the next one.
 */
import { invoiceTotals } from "@/lib/invoice";
import type { Invoice, Payment, PaymentMethod } from "@/mock/types";
import { uid } from "@/store/persist";
import { audit, me, nowIso, nowMs, type D } from "./util";

export { invoiceTotals };

const paidOn = (d: D, inv: Pick<Invoice, "paymentIds">) => inv.paymentIds.reduce((s, id) => {
  const p = d.payments[id];
  if (!p || p.status === "failed" || p.status === "pending") return s;
  return s + p.amount - p.tip - p.refunds.reduce((r, x) => r + x.amount, 0);
}, 0);

/** Status from what's been paid and refunded (void stays void). */
function restatus(d: D, inv: Invoice) {
  if (inv.status === "void") return;
  const paid = paidOn(d, inv);
  const refunded = inv.paymentIds.some((id) => (d.payments[id]?.refunds.length ?? 0) > 0) && paid <= 0;
  inv.totals = { ...inv.totals, paid: Math.max(0, paid), balance: Math.max(0, inv.totals.total - paid) };
  if (refunded) inv.status = "refunded";
  else if (paid >= inv.totals.total) inv.status = "paid";
  else if (paid > 0) inv.status = "partial";
  else inv.status = inv.dueAt && new Date(inv.dueAt).getTime() < nowMs(d) ? "overdue" : "unpaid";
}

export type InvoiceInput = Pick<Invoice, "customer" | "lines"> & Partial<Pick<Invoice, "dueAt" | "notes" | "orderId">>;

export function createInvoice(d: D, input: InvoiceInput): string {
  const id = uid("inv");
  const n = d.demo.counters.invoice++;
  const at = nowIso(d);
  const inv: Invoice = {
    id,
    code: `${d.settings.invoicePrefix}-${new Date(nowMs(d)).getFullYear()}-${String(n).padStart(4, "0")}`,
    orderId: input.orderId,
    currency: d.settings.currency,
    customer: input.customer,
    lines: input.lines,
    totals: invoiceTotals(input.lines, d.settings),
    status: "unpaid",
    issuedAt: at,
    dueAt: input.dueAt,
    notes: input.notes,
    paymentIds: [],
  };
  d.invoices[id] = inv;
  restatus(d, inv);
  audit(d, me(), "invoice.issue", { en: `issued ${inv.code} to ${inv.customer.name}`, fa: `${inv.code} را برای ${inv.customer.name} صادر کرد` }, { type: "invoice", id, label: inv.code });
  return id;
}

export function duplicateInvoice(d: D, id: string): string | undefined {
  const src = d.invoices[id];
  if (!src) return;
  return createInvoice(d, { customer: { ...src.customer }, lines: src.lines.map((l) => ({ ...l, id: uid("il") })), notes: src.notes, dueAt: new Date(nowMs(d) + 14 * 86_400_000).toISOString() });
}

export function voidInvoice(d: D, id: string, reason: string) {
  const inv = d.invoices[id];
  if (!inv) return;
  inv.status = "void";
  inv.voidReason = reason;
  audit(d, me(), "invoice.void", { en: `voided ${inv.code} (${reason})`, fa: `${inv.code} را باطل کرد (${reason})` }, { type: "invoice", id, label: inv.code });
}

export function emailInvoice(d: D, id: string, to: string) {
  const inv = d.invoices[id];
  if (!inv) return;
  audit(d, me(), "invoice.email", { en: `emailed ${inv.code} to ${to} (simulated)`, fa: `${inv.code} را به ${to} ایمیل کرد (شبیه‌سازی)` }, { type: "invoice", id, label: inv.code });
}

export type PaymentInput = { invoiceId?: string; orderId?: string; method: PaymentMethod; amount: number; tip?: number; reference?: string; note?: string; tendered?: number };

/** A payment against an invoice (or an order without one). Cash lands in the open shift of the front counter. */
export function recordPayment(d: D, input: PaymentInput): string {
  const id = uid("pay");
  const open = Object.values(d.shifts).find((s) => s.registerId === "reg-1" && !s.closedAt) ?? Object.values(d.shifts).find((s) => !s.closedAt);
  const tip = input.tip ?? 0;
  const pay: Payment = {
    id,
    code: `PAY-${d.demo.counters.payment++}`,
    orderId: input.orderId,
    invoiceId: input.invoiceId,
    currency: d.settings.currency,
    method: input.method,
    amount: input.amount + tip,
    tip,
    status: "completed",
    at: nowIso(d),
    shiftId: open?.id,
    reference: input.reference,
    note: input.note,
    by: me(),
    refunds: [],
    tendered: input.tendered,
  };
  d.payments[id] = pay;
  if (input.invoiceId && d.invoices[input.invoiceId]) {
    const inv = d.invoices[input.invoiceId];
    inv.paymentIds.push(id);
    restatus(d, inv);
    if (inv.orderId && d.orders[inv.orderId] && !d.orders[inv.orderId].paymentIds.includes(id)) {
      pay.orderId = inv.orderId;
      d.orders[inv.orderId].paymentIds.push(id);
    }
  } else if (input.orderId && d.orders[input.orderId]) {
    const o = d.orders[input.orderId];
    o.paymentIds.push(id);
    const paid = o.totals.paid + input.amount;
    o.totals = { ...o.totals, paid, balance: Math.max(0, o.totals.total - paid) };
  }
  audit(d, me(), "payment.record", { en: `recorded ${pay.code} (${input.method})`, fa: `${pay.code} را ثبت کرد (${input.method})` }, { type: "payment", id, label: pay.code });
  return id;
}

export function refundPayment(d: D, paymentId: string, input: { amount: number; reason: string; method: "original" | "cash" | "store_credit"; approvedBy?: string }) {
  const p = d.payments[paymentId];
  if (!p) return;
  const already = p.refunds.reduce((s, r) => s + r.amount, 0);
  const amount = Math.min(input.amount, p.amount - already);
  if (amount <= 0) return;
  p.refunds.push({ id: uid("rf"), amount, reason: input.reason, method: input.method, at: nowIso(d), by: me(), approvedBy: input.approvedBy });
  p.status = already + amount >= p.amount ? "refunded" : "partially_refunded";
  if (p.invoiceId && d.invoices[p.invoiceId]) restatus(d, d.invoices[p.invoiceId]);
  audit(d, me(), "refund.issue", { en: `refunded ${p.code} (${input.reason})`, fa: `بازپرداخت ${p.code} (${input.reason})` }, { type: "payment", id: p.id, label: p.code });
}

export function cashMovement(d: D, shiftId: string, type: "pay_in" | "pay_out", amount: number, reason: string) {
  const s = d.shifts[shiftId];
  if (!s || s.closedAt || amount <= 0) return;
  s.movements.push({ id: uid("cm"), type, amount, reason, at: nowIso(d), by: me() });
}

/** Closes a shift with the counted notes and coins; the expected figure is frozen with it. */
export function closeShift(d: D, shiftId: string, counted: Record<string, number>, expected: number) {
  const s = d.shifts[shiftId];
  if (!s || s.closedAt) return;
  const total = Object.entries(counted).reduce((sum, [denom, n]) => sum + Number(denom) * n, 0);
  s.closedAt = nowIso(d);
  s.closedBy = me();
  s.counted = counted;
  s.countedTotal = total;
  s.expectedCash = expected;
  audit(d, me(), "shift.close", { en: `closed the shift — counted ${total}, expected ${expected}`, fa: `شیفت را بست — شمارش ${total}، انتظار ${expected}` }, { type: "shift", id: s.id, label: s.id });
}

export function startShift(d: D, registerId: string, float: number): string {
  const id = uid("sh");
  d.shifts[id] = { id, registerId, openedBy: me(), openedAt: nowIso(d), openingFloat: float, movements: [] };
  return id;
}
