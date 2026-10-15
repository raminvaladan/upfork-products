"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { EyeOff, GripVertical, Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { snapSize, spanClass, stackClass, tabletClass, type LayoutItem, type WidgetId } from "./layout";
import { WidgetProvider } from "./widget-card";

/**
 * The dashboard grid: 12 columns on wide screens, 2 on tablets, 1 on phones (container queries, so the
 * sidebar is accounted for). In customize mode every widget can be dragged to reorder (pointer or
 * keyboard), resized by dragging its end edge or with − / +, and hidden.
 */
export function WidgetGrid({
  items,
  customizing,
  render,
  onMove,
  onResize,
  onHide,
}: {
  items: LayoutItem[];
  customizing: boolean;
  render: (id: WidgetId) => ReactNode;
  onMove: (from: number, to: number) => void;
  onResize: (id: WidgetId, span: number) => void;
  onHide: (id: WidgetId) => void;
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const visible = items.filter((w) => !w.hidden);
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((w) => w.id === e.active.id);
    const to = items.findIndex((w) => w.id === e.over!.id);
    if (from >= 0 && to >= 0) onMove(from, to);
  };
  return (
    <div className="@container">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={visible.map((w) => w.id)} strategy={rectSortingStrategy} disabled={!customizing}>
          <div className="grid grid-flow-row-dense grid-cols-1 gap-4 @min-[40rem]:grid-cols-2 @min-[60rem]:grid-cols-12">
            {visible.map((w) => (
              <SortableWidget key={w.id} item={w} customizing={customizing} onResize={onResize} onHide={onHide}>
                {render(w.id)}
              </SortableWidget>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function SortableWidget({ item, customizing, onResize, onHide, children }: { item: LayoutItem; customizing: boolean; onResize: (id: WidgetId, span: number) => void; onHide: (id: WidgetId) => void; children: ReactNode }) {
  const t = useTranslations("dashboard.customize");
  const tw = useTranslations("dashboard.widgets");
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: !customizing });
  const box = useRef<HTMLDivElement | null>(null);
  const i = item.sizes.indexOf(item.span);
  const resizable = item.sizes.length > 1;

  // Drag the end edge: every 1/12 of the grid's width is a column.
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const grid = box.current?.parentElement;
    if (!grid) return;
    const col = grid.getBoundingClientRect().width / 12;
    const rtl = getComputedStyle(grid).direction === "rtl";
    const x0 = e.clientX;
    const span0 = item.span;
    let last = span0;
    const move = (ev: PointerEvent) => {
      const delta = ((ev.clientX - x0) * (rtl ? -1 : 1)) / col;
      const next = snapSize(item.sizes, span0 + delta);
      if (next !== last) {
        last = next;
        onResize(item.id, next);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div
      ref={(el) => {
        setNodeRef(el);
        box.current = el;
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "relative min-w-0",
        spanClass[item.span],
        tabletClass(item.span),
        !customizing && cn(stackClass[item.stack], "@min-[60rem]:order-none"),
        customizing && "rounded-lg outline-2 outline-offset-2 outline-primary/45 outline-dashed",
        isDragging && "z-30 opacity-90 shadow-lg",
      )}
      data-widget={item.id}
    >
      <WidgetProvider value={{ id: item.id, customizing, hide: () => onHide(item.id) }}>
        <div className={cn("h-full", customizing && "pointer-events-none select-none")} aria-hidden={customizing || undefined}>
          {children}
        </div>
      </WidgetProvider>
      {customizing ? (
        <>
          <div className="absolute end-2 top-2 z-10 flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-sm">
            <span className="px-2 text-[11px] font-medium whitespace-nowrap text-muted-foreground">{tw(item.id)}</span>
            {resizable ? (
              <>
                <Button size="icon-xs" variant="ghost" aria-label={t("narrower")} disabled={i <= 0} onClick={() => onResize(item.id, item.sizes[i - 1])}>
                  <Minus />
                </Button>
                <span className="w-9 text-center text-[11px] tabular-nums" aria-live="polite">
                  {t("cols", { n: item.span })}
                </span>
                <Button size="icon-xs" variant="ghost" aria-label={t("wider")} disabled={i >= item.sizes.length - 1} onClick={() => onResize(item.id, item.sizes[i + 1])}>
                  <Plus />
                </Button>
              </>
            ) : null}
            <Button size="icon-xs" variant="ghost" aria-label={t("hide", { name: tw(item.id) })} onClick={() => onHide(item.id)}>
              <EyeOff />
            </Button>
            <Button ref={setActivatorNodeRef} size="icon-xs" variant="ghost" className="cursor-grab touch-none active:cursor-grabbing" aria-label={t("drag", { name: tw(item.id) })} {...attributes} {...listeners}>
              <GripVertical />
            </Button>
          </div>
          <button type="button" {...listeners} tabIndex={-1} aria-hidden className="absolute inset-0 z-[5] cursor-grab touch-none rounded-lg active:cursor-grabbing" />
          {resizable ? (
            <span
              role="separator"
              aria-orientation="vertical"
              aria-label={t("resize", { name: tw(item.id) })}
              onPointerDown={startResize}
              className="absolute inset-y-6 -end-2.5 z-10 hidden w-5 cursor-ew-resize touch-none items-center justify-center @min-[60rem]:flex"
            >
              <span className="h-12 w-1.5 rounded-full bg-primary/60 shadow-sm ring-2 ring-card" />
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
