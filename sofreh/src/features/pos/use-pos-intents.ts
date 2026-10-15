"use client";

/**
 * Deep links into the register and its keyboard:
 *   /pos?table=t-04  opens that table's check (or starts a dine-in ticket for it) — the floor plan uses it
 *   /pos?inbox=qr    opens the QR inbox (notifications link here)
 *   /pos?item=koobideh  opens the dish's modifier sheet
 * Shortcuts: / search · 1–9 categories · ⌘/Ctrl Enter send · ⌘/Ctrl P charge · ⌘/Ctrl H hold · Esc · Shift D demo.
 */
import { useQueryState } from "nuqs";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { toast } from "sonner";
import { useDemoPanel } from "@/components/shell/demo-panel-store";
import { site } from "@/config/site";
import { draftIdFor, startTableDraft } from "@/store/actions/pos";
import { commit, getDb } from "@/store/db";
import { sortedCategories } from "./selectors";
import { anyOverlay, useCategoryParam, usePosUi } from "./state";
import { useRegisterId } from "./use-pos";
import { useTicketActions } from "./use-ticket-actions";

export function usePosIntents() {
  const t = useTranslations("pos");
  const registerId = useRegisterId();
  const set = usePosUi((s) => s.set);
  const { autoName } = useTicketActions();
  const [table, setTable] = useQueryState("table");
  const [inbox, setInbox] = useQueryState("inbox");
  const [item, setItem] = useQueryState("item");

  useEffect(() => {
    if (!table) return;
    const db = getDb();
    const tb = db.tables[table] ?? Object.values(db.tables).find((x) => x.code.toLowerCase() === table.toLowerCase());
    if (tb) {
      const active = db.drafts[draftIdFor(registerId)];
      const holdName = active ? autoName(active) : "";
      const willHold = !!active && (active.lines.length > 0 || !!active.orderId) && active.orderId !== tb.currentOrderId && !(active.tableIds.includes(tb.id) && !active.orderId);
      commit((d) => startTableDraft(d, registerId, tb.id, holdName), { label: "pos.draft" });
      if (willHold) toast(t("held.autoHeld"));
      const o = tb.currentOrderId ? db.orders[tb.currentOrderId] : undefined;
      if (o) toast.success(t("tables.opened", { number: o.number }));
    }
    void setTable(null);
  }, [table, registerId, autoName, setTable, t]);

  useEffect(() => {
    if (inbox !== "qr") return;
    set({ panel: "qr" });
    void setInbox(null);
  }, [inbox, set, setInbox]);

  useEffect(() => {
    if (!item) return;
    if (getDb().items[item]) set({ sheet: { itemId: item } });
    void setItem(null);
  }, [item, set, setItem]);
}

const typing = (el: EventTarget | null) => {
  const n = el as HTMLElement | null;
  return !!n && (n.tagName === "INPUT" || n.tagName === "TEXTAREA" || n.tagName === "SELECT" || n.isContentEditable);
};

export function usePosShortcuts() {
  const { send, charge, hold } = useTicketActions();
  const [, setCategory] = useCategoryParam();
  const openDemo = useDemoPanel((s) => s.setOpen);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = usePosUi.getState();
      const mod = e.metaKey || e.ctrlKey;
      const dialog = !!document.querySelector("[role=dialog][data-state=open], [role=alertdialog][data-state=open]");
      const k = e.key.toLowerCase();
      if (mod && !e.shiftKey && !e.altKey && (k === "enter" || k === "p" || k === "h")) {
        e.preventDefault();
        if (ui.payment || dialog) return;
        if (k === "enter") void send("all");
        else if (k === "p") void charge();
        else hold();
        return;
      }
      if (typing(e.target) || mod || e.altKey) return;
      if (e.key === "D" && e.shiftKey && site.demo.enabled) {
        e.preventDefault();
        openDemo(true);
        return;
      }
      if (anyOverlay(ui) || dialog) return;
      if (e.key === "/") {
        e.preventDefault();
        ui.set({ focusSearch: Date.now() });
      } else if (/^[1-9]$/.test(e.key)) {
        const cats = sortedCategories(getDb().categories);
        const n = Number(e.key);
        const target = n <= cats.length ? cats[n - 1].id : "favourites";
        void setCategory(target);
        ui.set({ query: "" });
      } else if (e.key === "Escape" && ui.selectedLine) ui.set({ selectedLine: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [send, charge, hold, setCategory, openDemo]);
}
