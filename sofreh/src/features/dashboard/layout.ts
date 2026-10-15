/**
 * The dashboard's widgets: default order and width (columns of 12 on a wide screen), the widths each can
 * take in customize mode, the report it opens, and the stacking order on tablets and phones.
 * The viewer's layout (order, hidden, widths) is stored in `useUi().dashboard`.
 */
export type WidgetId =
  | "kpis"
  | "pulse"
  | "service"
  | "dish"
  | "topDishes"
  | "channels"
  | "busy"
  | "payments"
  | "goal"
  | "liveOrders"
  | "sentiment"
  | "attention"
  | "insights"
  | "staff";

export type WidgetDef = { id: WidgetId; span: number; sizes: number[]; stack: number; report?: string };

export const WIDGETS: WidgetDef[] = [
  { id: "kpis", span: 12, sizes: [12], stack: 0 },
  { id: "pulse", span: 8, sizes: [6, 8, 12], stack: 2, report: "sales-by-time" },
  { id: "service", span: 4, sizes: [4, 6], stack: 4 },
  { id: "dish", span: 4, sizes: [4, 6], stack: 8, report: "items" },
  { id: "topDishes", span: 4, sizes: [4, 6, 8], stack: 7, report: "items" },
  { id: "channels", span: 4, sizes: [4, 6], stack: 9, report: "channels" },
  { id: "busy", span: 6, sizes: [6, 8, 12], stack: 11, report: "sales-by-time" },
  { id: "payments", span: 3, sizes: [3, 4, 6], stack: 10, report: "payments" },
  { id: "goal", span: 3, sizes: [3, 4, 6], stack: 3, report: "sales-summary" },
  { id: "liveOrders", span: 5, sizes: [4, 5, 6, 8], stack: 5 },
  { id: "sentiment", span: 4, sizes: [4, 6], stack: 12, report: "customers" },
  { id: "attention", span: 3, sizes: [3, 4, 6], stack: 1 },
  { id: "insights", span: 8, sizes: [6, 8, 12], stack: 6 },
  { id: "staff", span: 4, sizes: [4, 6], stack: 13, report: "staff" },
];

export const widgetDef = (id: string) => WIDGETS.find((w) => w.id === id);

export type SavedLayout = { order: string[]; hidden: string[]; sizes?: Record<string, number> } | null;
export type LayoutItem = WidgetDef & { hidden: boolean };

/** The viewer's layout merged with the defaults: unknown ids dropped, new widgets placed where they belong. */
export function resolveLayout(saved: SavedLayout): LayoutItem[] {
  const known = new Set(WIDGETS.map((w) => w.id as string));
  const order = (saved?.order ?? []).filter((id) => known.has(id));
  for (const [i, w] of WIDGETS.entries()) {
    if (order.includes(w.id)) continue;
    const before = WIDGETS.slice(0, i)
      .map((x) => order.indexOf(x.id))
      .filter((p) => p >= 0);
    order.splice(before.length ? Math.max(...before) + 1 : 0, 0, w.id);
  }
  const hidden = new Set(saved?.hidden ?? []);
  return order.map((id) => {
    const def = widgetDef(id)!;
    const size = saved?.sizes?.[id];
    return { ...def, span: size && def.sizes.includes(size) ? size : def.span, hidden: hidden.has(id) };
  });
}

/** The allowed width closest to `target`. */
export const snapSize = (sizes: number[], target: number) => sizes.reduce((best, s) => (Math.abs(s - target) < Math.abs(best - target) ? s : best), sizes[0]);

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [x] = next.splice(from, 1);
  next.splice(to, 0, x);
  return next;
}

/** Static class names (Tailwind needs them whole): width on wide screens, tablets, and the phone stacking order. */
export const spanClass: Record<number, string> = {
  3: "@min-[60rem]:col-span-3",
  4: "@min-[60rem]:col-span-4",
  5: "@min-[60rem]:col-span-5",
  6: "@min-[60rem]:col-span-6",
  8: "@min-[60rem]:col-span-8",
  12: "@min-[60rem]:col-span-12",
};
export const tabletClass = (span: number) => (span >= 6 ? "@min-[40rem]:col-span-2" : "@min-[40rem]:col-span-1");
export const stackClass: Record<number, string> = {
  0: "order-[0]",
  1: "order-[1]",
  2: "order-[2]",
  3: "order-[3]",
  4: "order-[4]",
  5: "order-[5]",
  6: "order-[6]",
  7: "order-[7]",
  8: "order-[8]",
  9: "order-[9]",
  10: "order-[10]",
  11: "order-[11]",
  12: "order-[12]",
  13: "order-[13]",
};
