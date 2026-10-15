"use client";

/**
 * Editor commands shared by the toolbar, the properties panel and the keyboard: undo/redo (⌘Z, ⇧⌘Z, Ctrl+Y),
 * duplicate (⌘D), delete (Del/⌫), nudge (arrows: 8 units, Shift 1), select all (⌘A), align and distribute,
 * Esc to stop drawing or clear the selection. A table with guests at it can't be deleted.
 */
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { toast } from "sonner";
import { useFormat } from "@/hooks/use-format";
import { getDb } from "@/store/db";
import { aabb } from "../geometry";
import { isOccupied } from "../selectors";
import { itemDraft, itemOf, useEditor, type Key } from "./editor-store";
import { deleteItems, duplicateItems } from "./palette-defs";
import { allKeys } from "./use-editor-gestures";

export type AlignKind = "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom" | "hdist" | "vdist";

export function useEditorCommands() {
  const t = useTranslations("floor.edit");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();

  return useMemo(() => {
    const s = () => useEditor.getState();
    const duplicate = () => {
      const keys = s().selection;
      if (!keys.length) return;
      const out: { keys: Key[] } = { keys: [] };
      s().commit((l) => {
        out.keys = duplicateItems(l, keys);
      });
      s().select(out.keys);
    };
    const remove = () => {
      const keys = s().selection;
      if (!keys.length) return;
      const db = getDb();
      const busy = keys.filter((k) => k.startsWith("t:")).map((k) => db.tables[k.slice(2)]).filter((x) => x && (isOccupied(x) || x.mergedInto));
      if (busy.length) {
        toast.error(t("cantDelete", { tables: busy.map((x) => fmt.digits(x.code)).join(", ") }), { description: t("cantDeleteHint") });
        return;
      }
      s().commit((l) => deleteItems(l, keys));
      s().select([]);
      toast(t("deleted", { n: keys.length }), { action: { label: tc("undo"), onClick: () => s().undo() } });
    };
    const nudge = (dx: number, dy: number) => {
      const keys = s().selection;
      if (!keys.length) return;
      s().commit(
        (l) => {
          for (const k of keys) {
            const it = itemDraft(l, k);
            if (it) {
              it.x += dx;
              it.y += dy;
            }
          }
        },
        `nudge:${keys.join()}`,
      );
    };
    const selectAll = () => {
      const l = s().layout;
      if (l) s().select(allKeys(l));
    };
    const align = (kind: AlignKind) => {
      const l = s().layout;
      const keys = s().selection;
      if (!l || keys.length < 2) return;
      const boxes = keys.map((k) => ({ k, r: aabb(itemOf(l, k)!) }));
      const minX = Math.min(...boxes.map((b) => b.r.minX));
      const maxX = Math.max(...boxes.map((b) => b.r.maxX));
      const minY = Math.min(...boxes.map((b) => b.r.minY));
      const maxY = Math.max(...boxes.map((b) => b.r.maxY));
      const shifts = new Map<Key, [number, number]>();
      if (kind === "hdist" || kind === "vdist") {
        const h = kind === "hdist";
        const sorted = [...boxes].sort((a, b) => (h ? a.r.minX - b.r.minX : a.r.minY - b.r.minY));
        const total = sorted.reduce((sum, b) => sum + (h ? b.r.maxX - b.r.minX : b.r.maxY - b.r.minY), 0);
        const gap = ((h ? maxX - minX : maxY - minY) - total) / Math.max(1, sorted.length - 1);
        let cursor = h ? minX : minY;
        for (const b of sorted) {
          const size = h ? b.r.maxX - b.r.minX : b.r.maxY - b.r.minY;
          shifts.set(b.k, h ? [cursor - b.r.minX, 0] : [0, cursor - b.r.minY]);
          cursor += size + gap;
        }
      } else
        for (const b of boxes) {
          const cx = (b.r.minX + b.r.maxX) / 2;
          const cy = (b.r.minY + b.r.maxY) / 2;
          const d: Record<string, [number, number]> = {
            left: [minX - b.r.minX, 0],
            right: [maxX - b.r.maxX, 0],
            hcenter: [(minX + maxX) / 2 - cx, 0],
            top: [0, minY - b.r.minY],
            bottom: [0, maxY - b.r.maxY],
            vcenter: [0, (minY + maxY) / 2 - cy],
          };
          shifts.set(b.k, d[kind]);
        }
      s().commit((d) => {
        for (const [k, [dx, dy]] of shifts) {
          const it = itemDraft(d, k);
          if (it) {
            it.x = Math.round(it.x + dx);
            it.y = Math.round(it.y + dy);
          }
        }
      });
    };
    return { duplicate, remove, nudge, selectAll, align, undo: () => s().undo(), redo: () => s().redo() };
  }, [t, tc, fmt]);
}

/** Binds the editor's keyboard shortcuts while it is on screen. */
export function useEditorKeys(cmd: ReturnType<typeof useEditorCommands>, finishZone: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=listbox], [role=menu]")) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const st = useEditor.getState();
      let handled = true;
      if (mod && key === "z") {
        if (e.shiftKey) cmd.redo();
        else cmd.undo();
      } else if (mod && key === "y") cmd.redo();
      else if (mod && key === "d") cmd.duplicate();
      else if (mod && key === "a") cmd.selectAll();
      else if (e.key === "Delete" || e.key === "Backspace") cmd.remove();
      else if (e.key === "Enter" && st.tool.kind === "zone") finishZone();
      else if (e.key === "Escape") {
        if (st.tool.kind === "zone") st.setTool({ kind: "select" });
        else st.select([]);
      } else if (e.key.startsWith("Arrow") && st.selection.length) {
        const step = e.shiftKey ? 1 : 8;
        cmd.nudge(e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0, e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0);
      } else handled = false;
      if (handled) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cmd, finishZone]);
}
