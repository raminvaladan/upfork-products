"use client";

/**
 * What the register does with the ticket: add dishes (with the fly), send to the kitchen, hold, charge.
 * Callbacks read the latest store state (getDb), so they never act on a stale ticket.
 */
import { useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback } from "react";
import { toast } from "sonner";
import { useFormat } from "@/hooks/use-format";
import { hhmm } from "@/lib/time";
import { ApiError, mutate } from "@/mock/api";
import type { Course, MenuItem, Order, OrderLine, PosDraft } from "@/mock/types";
import { draftIdFor, holdDraft, resumeDraft, sendDraft, setStage } from "@/store/actions/pos";
import { canMake } from "@/store/actions/stock";
import { commit, getDb, simNow } from "@/store/db";
import { uid } from "@/store/persist";
import { useFly } from "./fly-layer";
import { grossOf, isChargeLine, unsentQty } from "./lib/draft-math";
import { canQuickAdd, defaultSelection, itemLine, needsSheet, sameLine } from "./lib/lines";
import { usePosUi } from "./state";
import { editTicket, useOperator, useRegisterId } from "./use-pos";

const withDrinks = (courses: Course[] | "all"): Course[] | "all" => (courses === "all" || courses.includes("drink") ? courses : [...courses, "drink"]);

/** The order's delivery block from the ticket (zone fee and an ETA that grows with distance). */
export function deliveryFor(dr: PosDraft): Order["delivery"] {
  if (dr.channel !== "delivery") return undefined;
  const zone = getDb().settings.ordering.deliveryZones.find((z) => z.id === dr.deliveryZoneId);
  if (!zone) return undefined;
  return { address: dr.deliveryAddress ?? "", zoneId: zone.id, fee: zone.fee, etaMin: etaFor(zone.radiusKm) };
}

export const etaFor = (radiusKm: number) => 25 + radiusKm * 3;

export function useTicketActions() {
  const t = useTranslations("pos");
  const tc = useTranslations("common");
  const td = useTranslations("data");
  const locale = useLocale();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const op = useOperator();
  const launch = useFly((s) => s.launch);
  const reduce = useReducedMotion();
  const set = usePosUi((s) => s.set);
  const name = useCallback((x: { en: string; fa: string }) => (locale === "fa" ? x.fa : x.en), [locale]);

  const failed = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError) toast.error(tc("demo.rolledBack"), { description: tc("demo.rolledBackHint") });
      else throw e;
    },
    [tc],
  );

  /** Adds a ready-made line (merging with an identical unsent one) and flies the dish in. */
  const addLine = useCallback(
    (line: OrderLine, from?: Element | null, flyItemId?: string) => {
      editTicket(registerId, (dr) => {
        const same = dr.lines.find((l) => sameLine(l as OrderLine, line));
        if (same) same.qty += line.qty;
        else dr.lines.push(line);
      });
      const fly = flyItemId ?? line.itemId;
      if (from && fly && !reduce) launch(fly, from.getBoundingClientRect());
    },
    [registerId, reduce, launch],
  );

  /** Stock left for a dish after what is already on the ticket and not yet in the kitchen. */
  const stockLeft = useCallback(
    (itemId: string) => {
      const db = getDb();
      const dr = db.drafts[draftIdFor(registerId)];
      return canMake(db, itemId) - (dr ? (unsentQty(dr.lines).get(itemId) ?? 0) : 0);
    },
    [registerId],
  );

  const checkStock = useCallback(
    (item: MenuItem, qty = 1) => {
      const left = stockLeft(item.id);
      if (left < qty) {
        toast.error(left > 0 ? t("grid.outOfStock", { count: fmt.integer(left) }) : t("grid.soldOut", { name: name(item.name) }));
        return false;
      }
      return true;
    },
    [stockLeft, t, fmt, name],
  );

  /** Tap on a dish: the modifier sheet when it has a required choice, otherwise straight onto the ticket. */
  const tapItem = useCallback(
    (item: MenuItem, from?: Element | null, quick = false) => {
      if (item.availability.status !== "available") {
        toast.error(t("grid.soldOut", { name: name(item.name) }));
        return;
      }
      const db = getDb();
      const groups = db.modifierGroups;
      if (quick ? !canQuickAdd(item, groups) : needsSheet(item, groups)) {
        set({ sheet: { itemId: item.id } });
        return;
      }
      if (!checkStock(item)) return;
      const channel = db.drafts[draftIdFor(registerId)]?.channel ?? "dine_in";
      addLine(itemLine(item, groups, defaultSelection(item, groups), { id: uid("ln"), qty: 1, course: item.defaultCourse, channel }), from);
    },
    [t, name, set, checkStock, registerId, addLine],
  );

  /** Checks what an order type needs before it can go to the kitchen. Returns false (and says why) when it can't. */
  const ready = useCallback(
    (dr: PosDraft, forCharge: boolean) => {
      if (!dr.lines.some((l) => !l.voided && !isChargeLine(l))) {
        toast(t("actions.empty"));
        return false;
      }
      if (dr.orderId) return true;
      if (dr.channel === "dine_in" && !dr.tableIds.length && !forCharge) {
        toast(t("actions.needTable"));
        set({ panel: "tables" });
        return false;
      }
      if ((dr.channel === "takeaway" || dr.channel === "delivery") && (!dr.guestName?.trim() || !dr.guestPhone?.trim())) {
        toast.error(t("actions.needContact"));
        set({ ticketOpen: true });
        return false;
      }
      if (dr.channel === "delivery") {
        const zone = getDb().settings.ordering.deliveryZones.find((z) => z.id === dr.deliveryZoneId);
        if (!dr.deliveryAddress?.trim() || !zone) {
          toast.error(t("actions.needAddress"));
          set({ ticketOpen: true });
          return false;
        }
        const food = grossOf(dr.lines.filter((l) => !l.voided && !isChargeLine(l)));
        if (food < zone.minOrder) {
          toast.error(t("actions.minOrder", { zone: name(zone.name), amount: fmt.money(zone.minOrder) }));
          return false;
        }
      }
      return true;
    },
    [t, set, name, fmt],
  );

  /** Sends what is new on the ticket (or the chosen courses) to the kitchen. Resolves to the order id. */
  const send = useCallback(
    async (fire: Course[] | "all" = "all", opts: { forCharge?: boolean; quiet?: boolean } = {}) => {
      const dr = getDb().drafts[draftIdFor(registerId)];
      if (!dr || !ready(dr, !!opts.forCharge)) return undefined;
      const pending = dr.lines.filter((l) => !l.sentAt && !l.voided && (fire === "all" || withDrinks(fire).includes(l.course) || isChargeLine(l)));
      if (!pending.length) {
        if (!opts.quiet) toast(t("actions.nothingToSend"));
        return dr.orderId;
      }
      try {
        const orderId = await mutate("pos.send", (d) => sendDraft(d, registerId, { fire: withDrinks(fire), serverId: op.staff?.id ?? "st-sara", delivery: deliveryFor(dr) }));
        const o = orderId ? getDb().orders[orderId] : undefined;
        if (o && !opts.quiet) {
          const msg = fire === "all" ? t("actions.sent", { number: o.number }) : t("actions.fired", { course: fire.map((c) => td(`course.${c}`)).join(" + "), number: o.number });
          toast.success(msg, { action: { label: t("actions.viewKot"), onClick: () => set({ print: { kind: "kot", orderId: o.id } }) } });
        }
        return orderId;
      } catch (e) {
        failed(e);
        return undefined;
      }
    },
    [registerId, ready, op.staff?.id, t, td, set, failed],
  );

  const autoName = useCallback(
    (dr: PosDraft) => {
      if (dr.guestName?.trim()) return dr.guestName.trim();
      const db = getDb();
      if (dr.tableIds.length) return dr.tableIds.map((id) => db.tables[id]?.code ?? id).join(" + ");
      return t("held.autoName", { type: td(`channel.${dr.channel}`), time: fmt.digits(hhmm(simNow())) });
    },
    [t, td, fmt],
  );

  const hold = useCallback(() => {
    const dr = getDb().drafts[draftIdFor(registerId)];
    if (!dr || (!dr.lines.length && !dr.orderId)) {
      toast(t("actions.empty"));
      return;
    }
    const label = autoName(dr);
    let heldId: string | undefined;
    commit((d) => void (heldId = holdDraft(d, registerId, label)), { label: "pos.draft" });
    set({ selectedLine: null, ticketOpen: false });
    toast.success(t("actions.heldAs", { name: label }), {
      action: heldId ? { label: tc("actions.undo"), onClick: () => commit((d) => resumeDraft(d, registerId, heldId!, label), { label: "pos.draft" }) } : undefined,
    });
  }, [registerId, autoName, set, t, tc]);

  /** Sends anything unsent, then opens the payment screen. */
  const charge = useCallback(async () => {
    const dr = getDb().drafts[draftIdFor(registerId)];
    if (!dr || !ready(dr, true)) return;
    const orderId = await send("all", { forCharge: true, quiet: !!dr.orderId });
    if (!orderId) return;
    commit((d) => setStage(d, registerId, "payment"), { label: "pos.draft" });
    set({ payment: true, ticketOpen: false, selectedLine: null });
  }, [registerId, ready, send, set]);

  return { tapItem, addLine, checkStock, stockLeft, send, hold, charge, autoName, failed };
}
