import type { Db, Payment, Shift } from "@/mock/types";

export type ShiftSummary = {
  shift: Shift;
  float: number;
  cashSales: number;
  refunds: number;
  payIns: number;
  payOuts: number;
  expected: number;
  cardSales: number;
  otherSales: number;
  count: number;
};

/** Expected cash and sales for a shift, computed from its payments and movements. */
export function shiftSummary(shift: Shift, payments: Record<string, Payment>): ShiftSummary {
  let cashSales = 0;
  let refunds = 0;
  let cardSales = 0;
  let otherSales = 0;
  let count = 0;
  for (const p of Object.values(payments)) {
    if (p.shiftId !== shift.id || p.status === "failed" || p.status === "pending") continue;
    count++;
    const refunded = p.refunds.reduce((s, r) => s + r.amount, 0);
    if (p.method === "cash") {
      cashSales += p.amount;
      refunds += p.refunds.filter((r) => r.method !== "store_credit").reduce((s, r) => s + r.amount, 0);
    } else if (p.method === "card") cardSales += p.amount - refunded;
    else otherSales += p.amount - refunded;
  }
  const payIns = shift.movements.filter((m) => m.type === "pay_in").reduce((s, m) => s + m.amount, 0);
  const payOuts = shift.movements.filter((m) => m.type === "pay_out").reduce((s, m) => s + m.amount, 0);
  return {
    shift,
    float: shift.openingFloat,
    cashSales,
    refunds,
    payIns,
    payOuts,
    expected: shift.openingFloat + cashSales - refunds + payIns - payOuts,
    cardSales,
    otherSales,
    count,
  };
}

export function openShift(shifts: Db["shifts"], registerId: string): Shift | undefined {
  return Object.values(shifts).find((s) => s.registerId === registerId && !s.closedAt);
}
