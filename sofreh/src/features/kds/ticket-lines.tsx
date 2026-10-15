"use client";

import { Check, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { memo } from "react";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Allergen, MenuItem, OrderLine } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { modPrefix, seesAll, stationOfItem } from "./model";

/** True when the line (or one of its combo items) contains an allergen the guest has, or the POS flagged it. */
export function lineAllergic(l: OrderLine, items: Record<string, MenuItem>, allergies: ReadonlySet<Allergen>): boolean {
  if (l.allergy) return true;
  if (!allergies.size) return false;
  const ids = l.comboChoices?.length ? l.comboChoices.map((c) => c.itemId) : l.itemId ? [l.itemId] : [];
  return ids.some((id) => items[id]?.allergens.some((a) => allergies.has(a)));
}

/**
 * One line, readable from three metres: bold quantity, 20 px name, 16 px modifiers with + / – / no,
 * notes in saffron. Allergy lines are inverted in pomegranate. Tap to strike (tap again to take it back).
 */
export const TicketLine = memo(function TicketLine({
  line,
  station,
  allergic,
  highlight,
  disabled,
  onTap,
}: {
  line: OrderLine;
  station: string;
  allergic: boolean;
  highlight: boolean;
  disabled: boolean;
  onTap: (line: OrderLine) => void;
}) {
  const t = useTranslations("kds.ticket");
  const l = useL();
  const fmt = useFormat();
  const items = useDb((d) => d.items);
  const stations = useDb((d) => d.stations);
  const done = line.kdsState === "done";
  const children =
    line.comboChoices?.filter((c) => seesAll(station) || stationOfItem(items, c.itemId, line.stationId) === station) ??
    [];
  if (done) {
    // Struck lines fold to one row (still a full-height tap target, to take a mis-tap back).
    return (
      <li>
        <button
          type="button"
          disabled={disabled}
          aria-pressed
          onClick={() => onTap(line)}
          className={cn(
            "hover:bg-muted/70 flex min-h-[3em] w-full items-center gap-[0.6em] rounded-md px-[0.6em] py-[0.3em] text-start opacity-50 transition-colors duration-150 disabled:cursor-default",
            allergic && "text-destructive-ink",
          )}
        >
          <span className="min-w-[1.5em] text-[1.2em] font-bold tabular-nums">{fmt.integer(line.qty)}</span>
          <span className="min-w-0 flex-1 truncate text-[1.05em] font-medium line-through decoration-2">
            {l.t(line.nameSnapshot)}
          </span>
          <span className="bg-success text-success-foreground grid size-[1.5em] shrink-0 place-items-center rounded-full">
            <Check className="size-[0.95em]" strokeWidth={3} aria-label={t("done")} />
          </span>
        </button>
      </li>
    );
  }
  return (
    <li>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={false}
        onClick={() => onTap(line)}
        className={cn(
          "group/line relative flex min-h-[3em] w-full items-start gap-[0.6em] rounded-md px-[0.6em] py-[0.45em] text-start transition-colors duration-150 disabled:cursor-default",
          allergic ? "bg-destructive text-destructive-foreground" : "hover:bg-muted/70",
          highlight && !allergic && "bg-accent",
        )}
      >
        <span
          className={cn(
            "min-w-[1.5em] text-[1.5em] leading-[1.15] font-extrabold tabular-nums",
            !allergic && line.qty > 1 && "text-primary-ink",
          )}
        >
          {fmt.integer(line.qty)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[1.25em] leading-snug font-semibold">
            {allergic ? (
              <TriangleAlert className="me-1.5 mb-0.5 inline size-[0.9em]" aria-label={t("allergyLine")} />
            ) : null}
            {l.t(line.nameSnapshot)}
          </span>
          {children.map((c) => (
            <span
              key={c.slotId}
              className="mt-0.5 flex items-center gap-2 ps-[0.2em] text-[1em] leading-snug font-medium"
            >
              <span className="text-[0.85em] opacity-60" aria-hidden>
                ▸
              </span>
              <span className="min-w-0 flex-1">{l.t(items[c.itemId]?.name ?? c.nameSnapshot)}</span>
              {seesAll(station) && stationOfItem(items, c.itemId, line.stationId) !== line.stationId ? (
                <span className="rounded bg-black/10 px-1.5 text-[0.75em] font-semibold tracking-wide opacity-80">
                  {stations[stationOfItem(items, c.itemId, line.stationId)]?.code}
                </span>
              ) : null}
            </span>
          ))}
          {line.modifiers.map((m) => {
            const p = modPrefix(m.nameSnapshot);
            return (
              <span
                key={`${m.groupId}-${m.optionId}`}
                className={cn(
                  "mt-0.5 flex gap-[0.4em] ps-[0.2em] text-[1em] leading-snug",
                  !allergic && "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "min-w-[1.4em] shrink-0 font-mono font-bold",
                    !allergic &&
                      (p === "no" ? "text-destructive-ink" : p === "–" ? "text-warning-ink" : "text-success-ink"),
                  )}
                >
                  {t(`prefix.${p === "+" ? "plus" : p === "–" ? "less" : "no"}`)}
                </span>
                <span>
                  {l.t(m.nameSnapshot)}
                  {m.qty && m.qty > 1 ? (
                    <span className="font-semibold tabular-nums"> ×{fmt.integer(m.qty)}</span>
                  ) : null}
                </span>
              </span>
            );
          })}
          {line.note ? (
            <span
              className={cn(
                "mt-0.5 block ps-[0.2em] text-[1em] leading-snug font-medium italic",
                !allergic && "text-primary-ink",
              )}
            >
              “{line.note}”
            </span>
          ) : null}
        </span>
      </button>
    </li>
  );
});
