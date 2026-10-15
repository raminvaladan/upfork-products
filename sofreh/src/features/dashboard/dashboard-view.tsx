"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard } from "@/components/domain/can";
import { Ready } from "@/components/domain/ready";
import { useUi } from "@/store/ui";
import { CustomizeBar } from "./customize-bar";
import { DashboardDataProvider } from "./dashboard-data";
import { DashboardHeader } from "./dashboard-header";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { moveItem, resolveLayout, type WidgetId } from "./layout";
import { SetupProgress } from "./setup-progress";
import { WidgetGrid } from "./widget-grid";
import { NeedsAttention } from "./widgets/attention";
import { BusyHours } from "./widgets/busy-hours";
import { ChannelMix } from "./widgets/channel-mix";
import { DailyGoal } from "./widgets/daily-goal";
import { DishOfDay } from "./widgets/dish-of-day";
import { Insights } from "./widgets/insights";
import { KpiStrip } from "./widgets/kpi-strip";
import { LiveOrders } from "./widgets/live-orders";
import { PaymentMix } from "./widgets/payment-mix";
import { SalesPulse } from "./widgets/sales-pulse";
import { Sentiment } from "./widgets/sentiment";
import { ServiceNow } from "./widgets/service-now";
import { StaffOnShift } from "./widgets/staff-on-shift";
import { TopDishes } from "./widgets/top-dishes";

const components: Record<WidgetId, () => React.ReactNode> = {
  kpis: KpiStrip,
  pulse: SalesPulse,
  service: ServiceNow,
  dish: DishOfDay,
  topDishes: TopDishes,
  channels: ChannelMix,
  busy: BusyHours,
  payments: PaymentMix,
  goal: DailyGoal,
  liveOrders: LiveOrders,
  sentiment: Sentiment,
  attention: NeedsAttention,
  insights: Insights,
  staff: StaffOnShift,
};

export function DashboardView() {
  return (
    <Ready fallback={<DashboardSkeleton />}>
      <Guard resource="reports">
        <DashboardDataProvider>
          <DashboardBody />
        </DashboardDataProvider>
      </Guard>
    </Ready>
  );
}

function DashboardBody() {
  const t = useTranslations("dashboard.customize");
  const tw = useTranslations("dashboard.widgets");
  const saved = useUi((s) => s.dashboard);
  const setUi = useUi((s) => s.set);
  const [customizing, setCustomizing] = useState(false);
  const items = useMemo(() => resolveLayout(saved), [saved]);

  const save = (next: typeof items) => setUi({ dashboard: { order: next.map((w) => w.id), hidden: next.filter((w) => w.hidden).map((w) => w.id), sizes: Object.fromEntries(next.map((w) => [w.id, w.span])) } });
  const setHidden = (id: WidgetId, hidden: boolean) => save(items.map((w) => (w.id === id ? { ...w, hidden } : w)));
  const hide = (id: WidgetId) => {
    setHidden(id, true);
    toast(t("hiddenToast", { name: tw(id) }), { action: { label: t("undo"), onClick: () => setHidden(id, false) } });
  };
  const reset = () => {
    const before = saved;
    setUi({ dashboard: null });
    toast(t("resetToast"), { action: { label: t("undo"), onClick: () => setUi({ dashboard: before }) } });
  };

  return (
    <div className="pb-4">
      <DashboardHeader customizing={customizing} onCustomize={() => setCustomizing((c) => !c)} />
      <SetupProgress />
      {customizing ? <CustomizeBar items={items} onShow={(id) => setHidden(id, false)} onReset={reset} onDone={() => setCustomizing(false)} /> : null}
      <WidgetGrid
        items={items}
        customizing={customizing}
        render={(id) => {
          const C = components[id];
          return <C />;
        }}
        onMove={(from, to) => save(moveItem(items, from, to))}
        onResize={(id, span) => save(items.map((w) => (w.id === id ? { ...w, span } : w)))}
        onHide={hide}
      />
    </div>
  );
}
