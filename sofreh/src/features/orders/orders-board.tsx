"use client";

import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { Money } from "@/components/domain/money";
import { orderStatusMeta } from "@/components/domain/status-chip";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Order, OrderStatus } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { KITCHEN, slaFor } from "@/store/selectors";
import { ChannelLabel, OrderFor, OrderThumbs } from "./order-bits";
import { OrderActionsMenu, useAdvance } from "./order-actions";
import { nextStatuses } from "./selectors";

const COLUMNS: OrderStatus[] = ["new", "accepted", "preparing", "ready", "served", "out_for_delivery", "completed"];
const CAP = 30;

export function OrdersBoard({ rows, onOpen }: { rows: Order[]; onOpen: (o: Order) => void }) {
  const t = useTranslations("orders.board");
  const ts = useTranslations("data.orderStatus");
  const fmt = useFormat();
  const advance = useAdvance();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const [dragging, setDragging] = useState<Order | null>(null);
  const byStatus = useMemo(() => {
    const m = new Map<OrderStatus, Order[]>();
    for (const c of COLUMNS) m.set(c, []);
    for (const o of rows) m.get(o.status)?.push(o);
    return m;
  }, [rows]);

  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null);
    const o = rows.find((x) => x.id === e.active.id);
    const to = e.over?.id as OrderStatus | undefined;
    if (!o || !to || to === o.status) return;
    if (!nextStatuses(o).includes(to)) {
      toast.error(t("invalid", { from: ts(o.status), to: ts(to) }));
      return;
    }
    void advance(o, to);
  };

  return (
    <DndContext sensors={sensors} onDragStart={(e) => setDragging(rows.find((x) => x.id === e.active.id) ?? null)} onDragEnd={onDragEnd} onDragCancel={() => setDragging(null)}>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 md:-mx-6 md:px-6">
        <div className="grid auto-cols-[minmax(264px,1fr)] grid-flow-col gap-3">
          {COLUMNS.map((status) => {
            const list = byStatus.get(status) ?? [];
            const m = orderStatusMeta[status];
            const droppable = dragging ? nextStatuses(dragging).includes(status) : false;
            return (
              <Column key={status} id={status} highlight={droppable} dim={!!dragging && !droppable && dragging.status !== status}>
                <header className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <m.icon className="size-4 text-muted-foreground" />
                    {ts(status)}
                  </span>
                  <span className="rounded-full bg-muted px-2 text-xs font-semibold tabular-nums">{fmt.integer(list.length)}</span>
                </header>
                {droppable ? <p className="mx-3 mb-2 rounded-md border border-dashed border-primary-ink/40 bg-accent/50 py-2 text-center text-xs text-accent-foreground">{t("dropHere", { status: ts(status) })}</p> : null}
                <div className="flex min-h-24 flex-col gap-2 px-2 pb-2">
                  {list.slice(0, CAP).map((o) => (
                    <Card key={o.id} order={o} onOpen={() => onOpen(o)} />
                  ))}
                  {list.length > CAP ? <p className="py-1 text-center text-xs text-muted-foreground">{t("more", { count: fmt.integer(list.length - CAP) })}</p> : null}
                  {!list.length ? <p className="py-6 text-center text-xs text-muted-foreground/70">{t("empty")}</p> : null}
                </div>
              </Column>
            );
          })}
        </div>
      </div>
    </DndContext>
  );
}

function Column({ id, children, highlight, dim }: { id: string; children: React.ReactNode; highlight: boolean; dim: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={setNodeRef} className={cn("flex max-h-[calc(100svh-17rem)] min-h-64 flex-col overflow-y-auto rounded-lg border bg-muted/40 transition-[opacity,background-color,border-color]", highlight && "border-primary-ink/40", isOver && highlight && "bg-accent/60", dim && "opacity-50")}>
      {children}
    </section>
  );
}

function Card({ order: o, onOpen }: { order: Order; onOpen: () => void }) {
  const fmt = useFormat();
  const tables = useDb((d) => d.tables);
  const customers = useDb((d) => d.customers);
  const stations = useDb((d) => d.stations);
  const settings = useDb((d) => d.settings);
  const { setNodeRef, attributes, listeners, transform, isDragging } = useDraggable({ id: o.id, disabled: !nextStatuses(o).length });
  const station = o.lines.find((x) => x.sentAt && x.kdsState !== "done")?.stationId ?? "grill";
  const sla = slaFor({ stations, settings }, station);
  return (
    <article
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onOpen}
      style={transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` } : undefined}
      className={cn("group cursor-grab rounded-md border bg-card p-3 shadow-xs transition-shadow outline-none hover:shadow-sm focus-visible:ring-2 focus-visible:ring-primary/40 active:cursor-grabbing", isDragging && "z-10 shadow-lg ring-2 ring-primary/40")}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono text-sm font-semibold" dir="ltr">
            #{fmt.digits(o.number)}
          </p>
          <ChannelLabel channel={o.channel} className="text-xs text-muted-foreground" />
        </div>
        <div className="flex items-center gap-1" onPointerDown={(e) => e.stopPropagation()}>
          {KITCHEN.includes(o.status) ? <ElapsedTimer since={o.acceptedAt ?? o.createdAt} warn={sla.warn} late={sla.late} className="text-xs font-semibold" /> : null}
          <OrderActionsMenu order={o} onView={onOpen} />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <OrderFor order={o} db={{ tables, customers }} compact />
        <Money value={o.totals.total} className="text-sm font-semibold" />
      </div>
      <div className="mt-2">
        <OrderThumbs order={o} />
      </div>
    </article>
  );
}
