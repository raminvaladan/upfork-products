"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Order } from "@/mock/types";

type Step = { key: string; at?: string };

/** New → Accepted → Preparing → Ready → Served (or picked up / delivered) → Paid, with the times each happened. */
export function steps(o: Order): Step[] {
  const ev = (k: string) => o.timeline.find((e) => e.kind === k)?.at;
  const paidAt = o.status === "completed" || o.status === "refunded" ? (ev("paid") ?? o.closedAt) : o.totals.paid >= o.totals.total && o.totals.total > 0 ? ev("paid") : undefined;
  const last = o.channel === "delivery" ? "delivered" : o.channel === "takeaway" ? "pickedUp" : "served";
  return [
    { key: "new", at: o.createdAt },
    { key: "accepted", at: o.acceptedAt ?? ev("accepted") },
    { key: "preparing", at: ev("preparing") ?? (o.readyAt ? o.acceptedAt : undefined) ?? (o.status === "preparing" ? o.acceptedAt : undefined) },
    { key: "ready", at: o.readyAt ?? ev("ready") },
    { key: last, at: o.servedAt ?? ev("served") ?? ev("out_for_delivery") },
    { key: "paid", at: paidAt },
  ];
}

export function OrderStepper({ order }: { order: Order }) {
  const t = useTranslations("orders.stepper");
  const fmt = useFormat();
  const list = steps(order);
  const reached = list.reduce((n, s, i) => (s.at ? i : n), -1);
  const cancelled = order.status === "cancelled";
  return (
    <ol className="grid grid-cols-6 gap-1" aria-label={t("new")}>
      {list.map((s, i) => {
        const done = i <= reached && !!s.at;
        const current = i === reached + 1 && !cancelled;
        return (
          <li key={s.key} className="flex flex-col items-center gap-1.5 text-center">
            <div className="relative flex w-full items-center">
              <span className={cn("h-0.5 flex-1 rounded", i === 0 ? "opacity-0" : i <= reached ? "bg-success" : "bg-border")} />
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold transition-colors",
                  done ? "border-success bg-success text-success-foreground" : current ? "border-primary bg-accent text-accent-foreground" : "border-border bg-card text-muted-foreground",
                  cancelled && !done && "opacity-50",
                )}
                aria-current={current ? "step" : undefined}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : fmt.integer(i + 1)}
              </span>
              <span className={cn("h-0.5 flex-1 rounded", i === list.length - 1 ? "opacity-0" : i < reached ? "bg-success" : "bg-border")} />
            </div>
            <span className={cn("text-[11px] leading-tight font-medium", done || current ? "text-foreground" : "text-muted-foreground")}>{t(s.key)}</span>
            <span className="h-3.5 text-[10px] text-muted-foreground tabular-nums">{s.at ? fmt.time(s.at) : ""}</span>
          </li>
        );
      })}
    </ol>
  );
}
