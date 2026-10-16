"use client";

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { AnimatePresence, LayoutGroup } from "motion/react";
import { CheckCircle2, Flame, Sparkles, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { allocateColumns, canMove, distribute, lanes, type Lane, type Ticket } from "./model";
import { useTicketActions } from "./ticket-actions";
import { DraggableTicketSlot, DragGhost, type CardCommon } from "./ticket-slot";
import { useKdsPrefs } from "./use-kds-prefs";
import { useWidth } from "./use-width";

export const laneLook: Record<Lane, { dot: string; icon: LucideIcon; ink: string }> = {
  new: { dot: "bg-info", icon: Sparkles, ink: "text-info-ink" },
  cooking: { dot: "bg-primary", icon: Flame, ink: "text-primary-ink" },
  ready: { dot: "bg-success", icon: CheckCircle2, ink: "text-success-ink" },
};

/** Card width in em (the screen's font size follows the type-size setting). */
export const CARD_EM = 21;
const GAP_PX = 12;

/** New → Cooking → Ready, with drag and drop between lanes (valid moves only). */
export function LanesView({ tickets, common }: { tickets: Ticket[]; common: CardCommon }) {
  const t = useTranslations("kds");
  const act = useTicketActions();
  const scale = useKdsPrefs((s) => s.scale);
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const [dragging, setDragging] = useState<Ticket | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 10 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );

  const byLane = useMemo(() => {
    const out: Record<Lane, Ticket[]> = { new: [], cooking: [], ready: [] };
    for (const tk of tickets) out[tk.lane].push(tk);
    return out;
  }, [tickets]);
  const narrow = width > 0 && width < 720;
  // Card columns that fit across the screen (lane paddings and gaps take ~90 px), shared out by load.
  const total = Math.max(3, Math.floor((width - 90) / (CARD_EM * 16 * scale + GAP_PX)));
  const cols = allocateColumns(
    lanes.map((l) => byLane[l].length),
    total,
  );

  const onDragStart = (e: DragStartEvent) => setDragging((e.active.data.current?.ticket as Ticket) ?? null);
  const onDragEnd = (e: DragEndEvent) => {
    const tk = e.active.data.current?.ticket as Ticket | undefined;
    const to = e.over?.id as Lane | undefined;
    setDragging(null);
    if (tk && to && canMove(tk.lane, to)) act.move(tk, to);
  };

  return (
    <DndContext
      sensors={sensors}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setDragging(null)}
    >
      <LayoutGroup>
        <div
          ref={ref}
          className={cn("grid h-full min-h-0 gap-3", narrow && "no-scrollbar snap-x snap-mandatory overflow-x-auto")}
          style={{
            // A phone or a small tablet gets one lane per screen, swiped sideways.
            gridTemplateColumns: narrow ? `repeat(${lanes.length}, minmax(17rem, 88%))` : cols.map((c, i) => `minmax(0, ${byLane[lanes[i]].length ? c : 0.6}fr)`).join(" "),
          }}
        >
          {width > 0 &&
            lanes.map((lane, i) => (
              <LaneColumn
                key={lane}
                lane={lane}
                title={t(`lanes.${lane}`)}
                tickets={byLane[lane]}
                cols={narrow ? 1 : cols[i]}
                common={common}
                dragging={dragging}
              />
            ))}
        </div>
      </LayoutGroup>
      <DragOverlay dropAnimation={{ duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>
        {dragging ? <DragGhost ticket={dragging} common={common} width={CARD_EM * 16 * scale} /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function LaneColumn({
  lane,
  title,
  tickets,
  cols,
  common,
  dragging,
}: {
  lane: Lane;
  title: string;
  tickets: Ticket[];
  cols: number;
  common: CardCommon;
  dragging: Ticket | null;
}) {
  const t = useTranslations("kds");
  const fmt = useFormat();
  const { setNodeRef, isOver } = useDroppable({ id: lane });
  const look = laneLook[lane];
  const valid = dragging ? canMove(dragging.lane, lane) : false;
  const columns = distribute(tickets, Math.min(cols, Math.max(1, tickets.length)));
  return (
    <section
      ref={setNodeRef}
      aria-label={title}
      className={cn(
        "bg-muted/35 flex min-h-0 snap-start flex-col rounded-xl border transition-[opacity,box-shadow,background-color] duration-200",
        dragging && !valid && dragging.lane !== lane && "opacity-45",
        dragging && valid && "border-primary border-dashed",
        isOver && valid && "bg-accent/60 ring-primary ring-2",
      )}
    >
      <header className="flex items-center gap-2.5 px-4 pt-3 pb-2">
        <span className={cn("size-2.5 rounded-full", look.dot)} aria-hidden />
        <h2 className="text-[1.05em] font-semibold">{title}</h2>
        <span
          className={cn(
            "bg-card ring-border rounded-full px-2 py-0.5 text-[0.9em] font-bold tabular-nums ring-1",
            look.ink,
          )}
          aria-live="polite"
        >
          {fmt.integer(tickets.length)}
        </span>
      </header>
      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-3 pt-1 pb-3">
        {tickets.length ? (
          <div
            className="grid items-start gap-3"
            style={{ gridTemplateColumns: `repeat(${columns.length}, minmax(0, ${CARD_EM * 1.45}em))` }}
          >
            {columns.map((col, ci) => (
              <div key={ci} className="flex min-w-0 flex-col gap-3">
                <AnimatePresence mode="popLayout" initial={false} custom={common.visible}>
                  {col.map((tk) => (
                    <DraggableTicketSlot key={tk.id} ticket={tk} common={common} />
                  ))}
                </AnimatePresence>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-muted-foreground grid h-40 place-items-center rounded-lg border border-dashed text-center text-[0.95em]">
            <span className="flex flex-col items-center gap-1.5">
              <look.icon className="size-5 opacity-60" aria-hidden />
              {t(`lanes.empty.${lane}`)}
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
