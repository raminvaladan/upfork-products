"use client";

import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Check, GripVertical } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type ReactNode } from "react";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Order, OrderLine } from "@/mock/types";
import { isChargeLine } from "../lib/draft-math";
import { usePay, usePayerName, type Payer } from "./use-payment";

/** By item: drag dishes onto a guest (or tap a dish, then a guest). Dishes left in the pool are shared by everyone. */
export function SplitByItem({ order, payers }: { order: Order; payers: Payer[] }) {
  const t = useTranslations("pos.payment.split");
  const fmt = useFormat();
  const s = usePay();
  const payerName = usePayerName();
  const [picked, setPicked] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const lines = order.lines.filter((l) => !l.voided && !isChargeLine(l));
  const owner = (id: string) => s.assign[id]?.[0];

  const assign = (lineId: string, payer: number | null) => {
    const next = { ...s.assign };
    if (payer === null) delete next[lineId];
    else next[lineId] = [payer];
    s.set({ assign: next, paid: [] });
    setPicked(null);
  };
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over) return;
    const target = String(e.over.id);
    assign(String(e.active.id), target === "pool" ? null : Number(target.slice(6)));
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <p className="text-xs text-muted-foreground">{t("dragHint")}</p>
      <Drop id="pool" className="rounded-xl border border-dashed p-2.5" onTap={picked ? () => assign(picked, null) : undefined}>
        <p className="mb-2 text-xs font-semibold text-muted-foreground">{t("shared")}</p>
        <div className="flex min-h-11 flex-wrap gap-1.5">
          {lines.filter((l) => owner(l.id) === undefined).map((l) => (
            <Chip key={l.id} line={l} picked={picked === l.id} onPick={() => setPicked(picked === l.id ? null : l.id)} />
          ))}
        </div>
      </Drop>
      <div className="grid gap-2 sm:grid-cols-2">
        {payers.map((p) => (
          <Drop
            key={p.index}
            id={`payer-${p.index}`}
            onTap={() => (picked ? assign(picked, p.index) : !p.paid && s.set({ current: p.index }))}
            label={t("assign", { payer: payerName(p) })}
            className={cn("rounded-xl border bg-card p-2.5 transition-colors", p.paid ? "bg-chip-success/50" : s.current === p.index ? "border-transparent bg-accent ring-[1.5px] ring-primary-ink" : "")}
          >
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground">{payerName(p)}</span>
              <span className="flex items-center gap-1 font-semibold tabular-nums">
                {p.paid ? <Check className="size-4 text-success-ink" strokeWidth={3} /> : null}
                {fmt.money(p.amount)}
              </span>
            </div>
            <div className="flex min-h-11 flex-wrap gap-1.5">
              {lines.filter((l) => owner(l.id) === p.index).map((l) => (
                <Chip key={l.id} line={l} picked={picked === l.id} onPick={() => setPicked(picked === l.id ? null : l.id)} />
              ))}
            </div>
          </Drop>
        ))}
      </div>
    </DndContext>
  );
}

function Drop({ id, children, className, onTap, label }: { id: string; children: ReactNode; className?: string; onTap?: () => void; label?: string }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-chip]")) return;
        onTap?.();
      }}
      role={onTap ? "button" : undefined}
      aria-label={label}
      tabIndex={onTap ? 0 : undefined}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onTap?.())}
      className={cn(className, onTap && "cursor-pointer", isOver && "ring-2 ring-primary")}
    >
      {children}
    </div>
  );
}

function Chip({ line, picked, onPick }: { line: OrderLine; picked: boolean; onPick: () => void }) {
  const l = useL();
  const fmt = useFormat();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: line.id });
  return (
    <button
      ref={setNodeRef}
      type="button"
      data-chip
      onClick={onPick}
      {...listeners}
      {...attributes}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn(
        "relative z-[1] inline-flex h-11 touch-none items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium shadow-xs transition-shadow",
        picked && "ring-2 ring-primary-ink",
        isDragging && "z-10 shadow-lg",
      )}
    >
      <GripVertical className="size-3.5 text-muted-foreground" />
      <span className="tabular-nums">{fmt.integer(line.qty)}×</span>
      <span className="max-w-36 truncate">{l.t(line.nameSnapshot)}</span>
    </button>
  );
}
