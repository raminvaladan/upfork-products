"use client";

import { ArrowRight, Flame, Printer, TriangleAlert, Undo2, CheckCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { memo, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { useL } from "@/hooks/use-format";
import type { Allergen, Order, OrderLine } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { firedCourse, lineHasItem, ticketLines, type Lane } from "./model";
import { useTicketActions } from "./ticket-actions";
import { TicketHeader, TicketMeta } from "./ticket-header";
import { lineAllergic, TicketLine } from "./ticket-lines";

export type TicketCardProps = {
  order: Order;
  since: string;
  warn: number;
  late: number;
  clearKey: string;
  station: string;
  lane: Lane;
  holding: boolean;
  selected: boolean;
  index?: number;
  fresh: boolean;
  editable: boolean;
  highlight: string | null;
};

/** A kitchen ticket. Memoised on its order object: the store hands a new object only when the order changed. */
export const TicketCard = memo(function TicketCard({
  order,
  since,
  warn,
  late,
  clearKey,
  station,
  lane,
  holding,
  selected,
  index,
  fresh,
  editable,
  highlight,
}: TicketCardProps) {
  const t = useTranslations("kds");
  const tc = useTranslations("common");
  const tAllergen = useTranslations("data.allergen");
  const l = useL();
  const act = useTicketActions();
  const items = useDb((d) => d.items);
  const customer = useDb((d) => (order.customerId ? d.customers[order.customerId] : undefined));
  const lines = useMemo(() => ticketLines(order, station, items), [order, station, items]);
  const allergies = useMemo(() => new Set<Allergen>(customer?.allergies.map((a) => a.allergen) ?? []), [customer]);
  const fired = useMemo(() => firedCourse(lines), [lines]);
  const doneAt =
    lane === "ready"
      ? lines.reduce((m, x) => (x.doneAt && x.doneAt > m ? x.doneAt : m), "") || order.readyAt
      : undefined;
  const anyDone = lines.some((x) => x.kdsState === "done");
  const onTap = useCallback((line: OrderLine) => act.strike(order, line), [act, order]);

  return (
    <article
      className="kds-card @container bg-card text-card-foreground flex flex-col overflow-hidden rounded-lg border shadow-sm"
      data-fresh={fresh || undefined}
      data-selected={selected || undefined}
      aria-label={t("ticket.aria", { number: String(order.number) })}
      onPointerDown={() => act.select(order.id)}
    >
      <TicketHeader
        order={order}
        since={since}
        warn={warn}
        late={late}
        lane={lane}
        index={index}
        doneAt={doneAt || undefined}
      />
      <TicketMeta order={order} course={fired?.course} firedAt={fired?.at} />
      {customer && allergies.size ? (
        <p className="bg-destructive text-destructive-foreground mx-[0.75em] mt-[0.5em] flex items-start gap-[0.5em] rounded-md px-[0.75em] py-[0.4em] text-[0.95em] leading-snug font-semibold">
          <TriangleAlert className="mt-[0.15em] size-[1.05em] shrink-0" aria-hidden />
          <span>
            {t("ticket.guestAllergies", {
              list: customer.allergies
                .map((a) => `${tAllergen(a.allergen)}${a.severity === "severe" ? ` (${t("ticket.severe")})` : ""}`)
                .join(l.fa ? "، " : ", "),
            })}
          </span>
        </p>
      ) : null}
      {order.notes ? (
        <p className="text-primary-ink mx-[0.9em] mt-[0.5em] text-[0.95em] leading-snug font-medium italic">
          “{order.notes}”
        </p>
      ) : null}
      <ul className="flex flex-col gap-[0.15em] px-[0.3em] py-[0.45em]">
        {lines.map((line) => (
          <TicketLine
            key={line.id}
            line={line}
            station={station}
            allergic={lineAllergic(line, items, allergies)}
            highlight={!!highlight && lineHasItem(line, highlight)}
            disabled={!editable}
            onTap={onTap}
          />
        ))}
      </ul>
      <div className="mt-auto">
        {holding ? (
          <div
            className="bg-chip-success text-chip-success-foreground relative mx-[0.75em] mb-[0.5em] flex items-center gap-[0.6em] overflow-hidden rounded-md px-[0.75em] py-[0.4em]"
            role="status"
          >
            <CheckCheck className="size-[1.1em] shrink-0" aria-hidden />
            <span className="flex-1 text-[0.9em] font-semibold">{t("ticket.movingToReady")}</span>
            <Button
              size="sm"
              variant="ghost"
              className="h-[2.2em] px-[0.7em] text-[0.9em] text-current hover:bg-black/10"
              onClick={() => act.undoHold(order)}
            >
              <Undo2 className="rtl:-scale-x-100" />
              {tc("actions.undo")}
            </Button>
            <span className="kds-hold-bar absolute inset-x-0 bottom-0 h-[3px] bg-current opacity-60" aria-hidden />
          </div>
        ) : null}
        <footer className="flex items-center gap-[0.5em] border-t px-[0.6em] py-[0.6em]">
          {lane === "new" ? (
            <Button
              className="h-[3.5em] flex-1 text-[1.05em] font-semibold"
              variant="soft-info"
              disabled={!editable}
              onClick={() => act.start(order)}
            >
              <Flame className="size-[1.15em]" />
              {t("actions.start")}
            </Button>
          ) : lane === "cooking" ? (
            <Button
              className="bg-success text-success-foreground hover:bg-success/90 h-[3.5em] flex-1 text-[1.05em] font-semibold"
              disabled={!editable || holding}
              onClick={() => act.ready(order)}
            >
              <CheckCheck className="size-[1.15em]" />
              {t("actions.ready")}
            </Button>
          ) : (
            <Button
              className="h-[3.5em] flex-1 text-[1.05em] font-semibold"
              disabled={!editable}
              onClick={() => act.bump(order, clearKey)}
            >
              {t("actions.bump")}
              <ArrowRight className="size-[1.15em] rtl:-scale-x-100" />
            </Button>
          )}
          {anyDone && lane !== "new" ? (
            <Button
              variant="outline"
              className="size-[3.5em] p-0"
              disabled={!editable}
              aria-label={t("actions.recall")}
              title={t("actions.recall")}
              onClick={() => act.recall(order)}
            >
              <Undo2 className="size-[1.2em] rtl:-scale-x-100" />
            </Button>
          ) : null}
          <Button
            variant="outline"
            className="size-[3.5em] p-0"
            aria-label={t("actions.print")}
            title={t("actions.print")}
            onClick={() => act.print(order)}
          >
            <Printer className="size-[1.2em]" />
          </Button>
        </footer>
      </div>
    </article>
  );
});
