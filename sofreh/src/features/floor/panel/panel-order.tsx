"use client";

/** The table's open check: per-course status with "Fire next course", the lines, and the total. */
import { CheckCircle2, ChefHat, Flame, PauseCircle, Utensils, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { OrderStatusChip, StatusChip } from "@/components/domain/status-chip";
import { Money } from "@/components/domain/money";
import { Button } from "@/components/ui/button";
import type { ChipTone } from "@/config/theme-presets";
import { useFormat, useL } from "@/hooks/use-format";
import type { Order } from "@/mock/types";
import { courseStates, nextCourse, type CourseState } from "../selectors";
import { useFloorActions } from "../use-floor-actions";

const stateMeta: Record<CourseState, { tone: ChipTone; icon: LucideIcon }> = {
  held: { tone: "neutral", icon: PauseCircle },
  queued: { tone: "info", icon: ChefHat },
  cooking: { tone: "warning", icon: Flame },
  ready: { tone: "success", icon: CheckCircle2 },
  served: { tone: "neutral", icon: Utensils },
};

export function PanelOrder({ order, canAct }: { order: Order; canAct: boolean }) {
  const t = useTranslations("floor.panel");
  const tcourse = useTranslations("data.course");
  const fmt = useFormat();
  const l = useL();
  const actions = useFloorActions();
  const courses = courseStates(order);
  const next = nextCourse(order);
  const lines = order.lines.filter((x) => !x.voided);
  const [all, setAll] = useState(false);
  const shown = all ? lines : lines.slice(0, 5);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">
          {t("order")} <span className="font-normal text-muted-foreground tabular-nums">{fmt.digits(`#${order.number}`)}</span>
        </h3>
        <OrderStatusChip status={order.status} size="sm" />
      </div>
      <ol className="grid gap-1.5" aria-label={t("courses")}>
        {courses.map((c) => {
          const m = stateMeta[c.state];
          return (
            <li key={c.course} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-2.5 py-1.5 text-sm">
              <span className="flex items-center gap-2">
                <span className="font-medium">{tcourse(c.course)}</span>
                <span className="text-xs text-muted-foreground tabular-nums">× {fmt.integer(c.count)}</span>
              </span>
              <StatusChip tone={m.tone} icon={m.icon} size="sm">
                {t(`courseState.${c.state}`)}
              </StatusChip>
            </li>
          );
        })}
      </ol>
      {next && canAct ? (
        <Button variant="soft-warning" className="w-full" onClick={() => void actions.fire(order.id, next, tcourse(next))}>
          <Flame />
          {t("fireNext", { course: tcourse(next) })}
        </Button>
      ) : null}
      <ul className="divide-y rounded-md border text-sm">
        {shown.map((x) => (
          <li key={x.id} className="flex items-start justify-between gap-3 px-3 py-2">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5">
                <span className="text-muted-foreground tabular-nums">{fmt.integer(x.qty)}×</span>
                <span className="truncate font-medium">{l.t(x.nameSnapshot)}</span>
              </div>
              {x.modifiers.length || x.note ? (
                <p className="truncate text-xs text-muted-foreground">{[...x.modifiers.map((m) => l.t(m.nameSnapshot)), x.note].filter(Boolean).join(" · ")}</p>
              ) : null}
            </div>
            <span className="flex shrink-0 items-center gap-2">
              <span className={x.sentAt ? (x.kdsState === "done" ? "size-1.5 rounded-full bg-success" : "size-1.5 rounded-full bg-warning") : "size-1.5 rounded-full bg-border"} aria-hidden />
              <Money value={(x.unitPrice + x.modifiers.reduce((s, m) => s + m.priceDelta * (m.qty ?? 1), 0)) * x.qty} className="text-sm" />
            </span>
          </li>
        ))}
      </ul>
      {lines.length > 5 ? (
        <Button variant="link" size="sm" className="-mt-1" onClick={() => setAll(!all)}>
          {all ? t("showFewer") : t("showAll", { n: lines.length })}
        </Button>
      ) : null}
      <div className="flex items-center justify-between rounded-md bg-accent px-3 py-2 text-accent-foreground">
        <span className="text-sm font-medium">{order.totals.paid ? t("balance") : t("total")}</span>
        <Money value={order.totals.paid ? order.totals.balance : order.totals.total} className="text-base font-semibold" />
      </div>
    </section>
  );
}
