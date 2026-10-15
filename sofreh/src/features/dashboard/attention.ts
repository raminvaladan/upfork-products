/**
 * "Needs attention": actionable alerts computed from the data — low stock, late tickets, unpaid invoices,
 * unconfirmed reservations, bills waiting and staff who haven't clocked in for a shift that has started.
 */
import type { Db } from "@/mock/types";
import { dateKey } from "@/lib/time";
import { lateTickets, lowStock } from "@/store/selectors";

export type AttentionKind = "lowStock" | "late" | "invoices" | "reservations" | "bill" | "clockIn";
export type Attention = { kind: AttentionKind; tone: "danger" | "warning" | "info" | "plum"; count: number; names: string[]; amount?: number; at?: string; href: string };

/** Minutes after a shift starts before a missing clock-in is flagged. */
export const CLOCK_IN_GRACE_MIN = 10;

export function attentionItems(db: Db, now: number, nameOf: (x: { en: string; fa: string }) => string, personName: (p: { name: string; nameFa?: string }) => string): Attention[] {
  const out: Attention[] = [];
  const late = lateTickets(db, now);
  if (late.length) out.push({ kind: "late", tone: "danger", count: late.length, names: late.slice(0, 3).map((o) => `#${o.number}`), href: "/kds" });

  const low = lowStock(db).sort((a, b) => a.onHand / (a.min || 1) - b.onHand / (b.min || 1));
  if (low.length) out.push({ kind: "lowStock", tone: low.some((i) => i.onHand <= 0) ? "danger" : "warning", count: low.length, names: low.slice(0, 2).map((i) => nameOf(i.name)), href: "/inventory/purchase-orders?new=1" });

  const bills = Object.values(db.tables).filter((t) => t.status === "bill_requested");
  if (bills.length) out.push({ kind: "bill", tone: "plum", count: bills.length, names: bills.map((t) => t.code), href: "/floor" });

  const today = dateKey(now);
  const pending = Object.values(db.reservations).filter((r) => r.status === "pending" && dateKey(new Date(r.startAt)) === today && new Date(r.startAt).getTime() > now);
  if (pending.length) out.push({ kind: "reservations", tone: "info", count: pending.length, names: pending.slice(0, 2).map((r) => r.guestName), at: pending.sort((a, b) => a.startAt.localeCompare(b.startAt))[0].startAt, href: "/reservations" });

  const unpaid = Object.values(db.invoices).filter((i) => i.status === "unpaid" || i.status === "overdue" || i.status === "partial");
  if (unpaid.length)
    out.push({
      kind: "invoices",
      tone: unpaid.some((i) => i.status === "overdue") ? "danger" : "warning",
      count: unpaid.length,
      names: unpaid.slice(0, 2).map((i) => i.code),
      amount: unpaid.reduce((a, i) => a + (i.totals.balance || i.totals.total - i.totals.paid), 0),
      href: unpaid.some((i) => i.status === "overdue") ? "/finance/invoices?status=overdue" : "/finance/invoices?status=unpaid",
    });

  const clockedIn = new Set(Object.values(db.timeclock).filter((e) => dateKey(new Date(e.clockIn)) === today).map((e) => e.staffId));
  const missing = Object.values(db.schedule).filter((s) => {
    const start = new Date(s.start).getTime();
    return dateKey(start) === today && start + CLOCK_IN_GRACE_MIN * 60_000 <= now && new Date(s.end).getTime() > now && !clockedIn.has(s.staffId) && db.staff[s.staffId]?.status === "active";
  });
  if (missing.length) out.push({ kind: "clockIn", tone: "warning", count: missing.length, names: missing.slice(0, 2).map((s) => personName(db.staff[s.staffId])), at: missing[0].start, href: "/team/timeclock" });

  const rank = { danger: 0, warning: 1, plum: 2, info: 3 } as const;
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}
