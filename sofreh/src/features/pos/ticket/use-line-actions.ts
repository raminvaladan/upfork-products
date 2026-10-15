"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";
import { confirmWithPin } from "@/components/domain/confirm";
import { useFormat, useL } from "@/hooks/use-format";
import type { AppliedDiscount, Course, OrderLine } from "@/mock/types";
import { draftIdFor } from "@/store/actions/pos";
import { getDb } from "@/store/db";
import { uid } from "@/store/persist";
import { discountLabel } from "../lib/lines";
import { usePosUi } from "../state";
import { editTicket, useOperator, useRegisterId } from "../use-pos";

export type LineDiscount = { kind: "percent" | "amount"; value: number } | null;

/** Everything a ticket line can do: quantity, edit, duplicate, seat, course, discount, remove. */
export function useLineActions() {
  const t = useTranslations("pos");
  const tc = useTranslations("common");
  const l = useL();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const op = useOperator();
  const set = usePosUi((s) => s.set);

  const patch = useCallback((id: string, fn: (l: OrderLine) => void) => editTicket(registerId, (dr) => {
    const line = dr.lines.find((x) => x.id === id);
    if (line && !line.sentAt) fn(line as OrderLine);
  }), [registerId]);

  const remove = useCallback(
    (line: OrderLine) => {
      const dr = getDb().drafts[draftIdFor(registerId)];
      const index = dr?.lines.findIndex((x) => x.id === line.id) ?? -1;
      editTicket(registerId, (d) => void (d.lines = d.lines.filter((x) => x.id !== line.id)));
      set({ selectedLine: null });
      toast(t("ticket.line.removed", { name: l.t(line.nameSnapshot) }), {
        action: { label: tc("actions.undo"), onClick: () => editTicket(registerId, (d) => void d.lines.splice(Math.max(0, index), 0, line)) },
      });
    },
    [registerId, set, t, tc, l],
  );

  const setQty = useCallback(
    (line: OrderLine, qty: number) => {
      if (qty <= 0) return remove(line);
      patch(line.id, (x) => void (x.qty = qty));
    },
    [patch, remove],
  );

  const duplicate = useCallback(
    (line: OrderLine) => {
      editTicket(registerId, (dr) => {
        const i = dr.lines.findIndex((x) => x.id === line.id);
        const copy: OrderLine = { ...line, id: uid("ln"), sentAt: undefined, doneAt: undefined, kdsState: "queued", voided: undefined, modifiers: line.modifiers.map((m) => ({ ...m })) };
        dr.lines.splice(i + 1, 0, copy);
      });
    },
    [registerId],
  );

  const setSeat = useCallback((line: OrderLine, seat: number | undefined) => patch(line.id, (x) => void (x.seat = seat)), [patch]);
  const setCourse = useCallback((line: OrderLine, course: Course) => patch(line.id, (x) => void (x.course = course)), [patch]);

  /** Line discounts above the manager limit need a manager's PIN (unless this role may discount freely). */
  const setDiscount = useCallback(
    async (line: OrderLine, d: LineDiscount) => {
      if (!d) return patch(line.id, (x) => void (x.discount = undefined));
      const limit = getDb().settings.payments.managerDiscountLimitPct;
      const gross = (line.unitPrice + line.modifiers.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0)) * line.qty;
      const pct = d.kind === "percent" ? d.value : gross ? (d.value / gross) * 100 : 0;
      const label = d.kind === "percent" ? (d.value >= 100 ? t("ticket.line.comp") : fmt.percent(d.value / 100)) : fmt.money(d.value);
      let approvedBy: string | undefined;
      if (pct > limit && !op.special("discount_over_limit")) {
        const r = await confirmWithPin({ title: t("discount.approve", { value: label }), description: t("discount.limit", { pct: fmt.percent(limit / 100) }), pin: true });
        if (!r.ok) return;
        approvedBy = r.approvedBy;
      }
      const disc: AppliedDiscount = { id: uid("dc"), kind: d.kind, value: d.value, source: "manual", label: discountLabel(d.kind, d.value), amount: 0, approvedBy: approvedBy ?? op.staff?.id };
      patch(line.id, (x) => void (x.discount = disc));
      toast.success(t("ticket.line.discountApplied", { amount: label, name: l.t(line.nameSnapshot) }));
    },
    [patch, t, fmt, op, l],
  );

  const edit = useCallback((line: OrderLine) => line.itemId && set({ sheet: { itemId: line.itemId, lineId: line.id }, selectedLine: null }), [set]);

  return { remove, setQty, duplicate, setSeat, setCourse, setDiscount, edit };
}
