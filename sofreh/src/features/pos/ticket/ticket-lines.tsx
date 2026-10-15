"use client";

import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useFormat } from "@/hooks/use-format";
import type { Course, OrderLine } from "@/mock/types";
import { isChargeLine } from "../lib/draft-math";
import { useGroupParam } from "../state";
import { TicketLine } from "./ticket-line";

const COURSE_ORDER: Course[] = ["starter", "main", "dessert", "drink"];

/** Lines grouped by course (kitchen order) or by seat (who eats what). */
export function TicketLines({ lines, guests, locked }: { lines: OrderLine[]; guests: number; locked?: boolean }) {
  const t = useTranslations("pos.ticket");
  const td = useTranslations("data.course");
  const fmt = useFormat();
  const [group] = useGroupParam();
  const groups = useMemo(() => {
    const shown = lines.filter((l) => !isChargeLine(l));
    if (group === "seat") {
      const seats = [...new Set(shown.map((l) => l.seat ?? 0))].sort((a, b) => a - b);
      return seats.map((s) => ({ key: `seat-${s}`, label: s ? t("seat", { n: fmt.integer(s) }) : t("shared"), lines: shown.filter((l) => (l.seat ?? 0) === s) }));
    }
    return COURSE_ORDER.map((c) => ({ key: c, label: td(c), lines: shown.filter((l) => l.course === c) })).filter((g) => g.lines.length);
  }, [lines, group, t, td, fmt]);

  return (
    <div>
      {groups.map((g) => (
        <section key={g.key} aria-label={g.label}>
          {groups.length > 1 ? (
            <h3 className="sticky top-0 z-[2] flex items-center gap-2 border-b bg-muted/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase backdrop-blur">
              {g.label}
              <span className="tabular-nums">{fmt.integer(g.lines.reduce((s, l) => s + (l.voided ? 0 : l.qty), 0))}</span>
            </h3>
          ) : null}
          <ul>
            <AnimatePresence initial={false}>
              {g.lines.map((l) => (
                <TicketLine key={l.id} line={l} guests={guests} locked={locked} />
              ))}
            </AnimatePresence>
          </ul>
        </section>
      ))}
    </div>
  );
}
