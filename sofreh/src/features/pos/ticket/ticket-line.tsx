"use client";

import { Check, Copy, Minus, MoreHorizontal, Plus, Trash2, TriangleAlert } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { useFormat, useL } from "@/hooks/use-format";
import { lineTotal } from "@/lib/order-math";
import { discountAmount } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import type { OrderLine } from "@/mock/types";
import { usePosUi } from "../state";
import { LineActionBar } from "./line-actions";
import { useLineActions } from "./use-line-actions";
import { useVoid } from "./void-dialog";

const REVEAL = 136;

/** One ticket line: stepper, name, modifiers, note, price. Tap for actions; swipe (touch) to reveal duplicate / remove. */
export function TicketLine({ line, guests, locked }: { line: OrderLine; guests: number; locked?: boolean }) {
  const t = useTranslations("pos.ticket");
  const l = useL();
  const fmt = useFormat();
  const rtl = useLocale() === "fa";
  const reduce = useReducedMotion();
  const selected = usePosUi((s) => s.selectedLine === line.id);
  const set = usePosUi((s) => s.set);
  const a = useLineActions();
  const openVoid = useVoid((s) => s.open);
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; y: number; base: number; active: boolean } | null>(null);
  const sent = !!line.sentAt;
  const voided = !!line.voided;
  const gross = lineTotal({ ...line, voided: undefined });
  const off = line.discount ? discountAmount({ kind: line.discount.kind, value: line.discount.value, cap: line.discount.cap }, gross) : 0;
  const sign = rtl ? 1 : -1;

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" || voided || locked) return;
    drag.current = { x: e.clientX, y: e.clientY, base: offset, active: false };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.active && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(e.clientY - d.y)) {
      d.active = true;
      setDragging(true);
    }
    if (d.active) setOffset(Math.max(0, Math.min(REVEAL, d.base + dx * sign)));
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d?.active) setOffset((o) => (o > REVEAL / 2 ? REVEAL : 0));
  };

  const toggle = () => {
    if (offset) return setOffset(0);
    if (!voided && !locked) set({ selectedLine: selected ? null : line.id });
  };

  return (
    <motion.li
      layout={reduce ? false : "position"}
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: rtl ? -18 : 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      transition={{ type: "spring", stiffness: 380, damping: 30 }}
      className="relative overflow-hidden border-b last:border-b-0"
    >
      {!sent && !voided ? (
        <div className="absolute inset-y-0 end-0 flex" aria-hidden={!offset}>
          <button type="button" tabIndex={offset ? 0 : -1} onClick={() => (a.duplicate(line), setOffset(0))} className="grid w-[68px] place-items-center bg-chip-info text-chip-info-foreground">
            <Copy className="size-5" />
            <span className="sr-only">{t("line.duplicate")}</span>
          </button>
          <button type="button" tabIndex={offset ? 0 : -1} onClick={() => a.remove(line)} className="grid w-[68px] place-items-center bg-destructive text-destructive-foreground">
            <Trash2 className="size-5" />
            <span className="sr-only">{t("line.remove")}</span>
          </button>
        </div>
      ) : sent && !voided ? (
        <div className="absolute inset-y-0 end-0 flex" aria-hidden={!offset}>
          <button type="button" tabIndex={offset ? 0 : -1} onClick={() => (openVoid(line), setOffset(0))} className="grid w-[136px] place-items-center bg-destructive text-sm font-semibold text-destructive-foreground">
            {t("line.void")}
          </button>
        </div>
      ) : null}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ transform: `translateX(${offset * sign}px)`, transition: dragging ? "none" : "transform 200ms var(--ease-soft)" }}
        className={cn(
          "group relative flex touch-pan-y flex-col gap-1 bg-background py-2.5 ps-4 pe-3",
          !sent && !voided && "before:absolute before:inset-y-2.5 before:start-1 before:w-[3px] before:rounded-full before:bg-primary",
          selected && "bg-accent/60",
        )}
      >
        <div className="flex items-start gap-2">
          {sent || voided || locked ? <span className={cn("mt-px grid h-6 min-w-8 shrink-0 place-items-center rounded-md bg-muted px-1 text-sm font-semibold tabular-nums", voided && "line-through opacity-60")}>{fmt.integer(line.qty)}×</span> : null}
          <button type="button" onClick={toggle} className="min-w-0 flex-1 text-start outline-none focus-visible:underline" aria-expanded={selected}>
            <span className={cn("flex items-start gap-1.5 leading-snug font-semibold", voided && "text-muted-foreground line-through")}>
              {line.allergy ? <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive-ink" /> : null}
              <span className="min-w-0">{l.t(line.nameSnapshot)}</span>
            </span>
            {line.comboChoices?.map((c) => (
              <span key={c.slotId} className="block text-[0.8125rem] leading-snug text-muted-foreground">
                {l.t(c.nameSnapshot)}
              </span>
            ))}
            {line.modifiers.map((m) => (
              <span key={`${m.groupId}:${m.optionId}`} className="block text-[0.8125rem] leading-snug text-muted-foreground">
                {l.t(m.nameSnapshot)}
                {m.qty ? ` × ${fmt.integer(m.qty)}` : ""}
              </span>
            ))}
            {line.note ? <span className="block text-[0.8125rem] leading-snug text-primary-ink italic">“{line.note}”</span> : null}
          </button>
          <div className="flex shrink-0 flex-col items-end">
            <span className={cn("font-semibold tabular-nums", voided && "text-muted-foreground line-through")}>{fmt.money(gross - off)}</span>
            {off && !voided ? <span className="text-xs text-muted-foreground line-through tabular-nums">{fmt.money(gross)}</span> : null}
          </div>
        </div>
        <div className="flex min-h-9 items-center gap-1.5">
          {line.seat ? <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground">{t("seat", { n: fmt.integer(line.seat) })}</span> : null}
          {voided ? (
            <span className="truncate rounded-md bg-chip-danger px-1.5 py-0.5 text-[11px] font-semibold text-chip-danger-foreground">{t("voided", { reason: line.voided!.reason })}</span>
          ) : sent ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-chip-success px-1.5 py-0.5 text-[11px] font-semibold text-chip-success-foreground">
              {t("sent", { time: fmt.time(line.sentAt!) })}
              <Check className="size-3" strokeWidth={3} />
            </span>
          ) : null}
          {line.discount && !voided ? <span className="truncate rounded-md bg-chip-plum px-1.5 py-0.5 text-[11px] font-semibold text-chip-plum-foreground">{l.t(line.discount.label)}</span> : null}
          <span className="ms-auto" />
          {!voided && !locked ? (
            <button type="button" onClick={toggle} className="grid size-9 place-items-center rounded-md text-muted-foreground opacity-100 transition-opacity hover:bg-muted hover:text-foreground [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:focus-visible:opacity-100" aria-label={t("line.actions", { name: l.t(line.nameSnapshot) })}>
              <MoreHorizontal className="size-4" />
            </button>
          ) : null}
          {!sent && !voided && !locked ? (
            <div className="flex h-9 items-center rounded-lg border bg-card" role="group" aria-label={t("line.actions", { name: l.t(line.nameSnapshot) })}>
              <button type="button" onClick={() => a.setQty(line, line.qty - 1)} className="relative grid h-full w-9 place-items-center rounded-s-lg text-muted-foreground after:absolute after:-inset-1.5 hover:bg-muted hover:text-foreground" aria-label={t("line.decrease")}>
                <Minus className="size-4" />
              </button>
              <span className="min-w-7 text-center text-sm font-semibold tabular-nums">{fmt.integer(line.qty)}</span>
              <button type="button" onClick={() => a.setQty(line, line.qty + 1)} className="relative grid h-full w-9 place-items-center rounded-e-lg text-muted-foreground after:absolute after:-inset-1.5 hover:bg-muted hover:text-foreground" aria-label={t("line.increase")}>
                <Plus className="size-4" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {selected ? <LineActionBar line={line} guests={guests} /> : null}
    </motion.li>
  );
}
