"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { DishImage } from "@/components/media/dish-image";
import { Button } from "@/components/ui/button";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { AllDayRow } from "./model";

/** "7 × Koobideh": what is still to cook at this station, most first. Tap a row to show only its tickets. */
export function AllDayPanel({
  rows,
  stationName,
  active,
  onPick,
  onClose,
}: {
  rows: AllDayRow[];
  stationName: string;
  active: string | null;
  onPick: (key: string | null) => void;
  onClose: () => void;
}) {
  const t = useTranslations("kds.allDay");
  const l = useL();
  const fmt = useFormat();
  const total = rows.reduce((s, r) => s + r.qty, 0);
  return (
    <aside className="bg-card flex h-full min-h-0 w-[19em] shrink-0 flex-col rounded-xl border" aria-label={t("title")}>
      <header className="flex items-start gap-2 border-b px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.05em] font-semibold">{t("title")}</h2>
          <p className="text-muted-foreground text-[0.85em]">{t("subtitle", { station: stationName, count: total })}</p>
        </div>
        <Button variant="ghost" size="icon-lg" onClick={onClose} aria-label={t("close")}>
          <X />
        </Button>
      </header>
      {rows.length ? (
        <ul className="no-scrollbar min-h-0 flex-1 overflow-y-auto p-2">
          {rows.map((r) => {
            const on = active === r.key;
            return (
              <li key={r.key}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(on ? null : r.key)}
                  className={cn(
                    "flex min-h-[3.25em] w-full items-center gap-3 rounded-lg px-2 py-1.5 text-start transition-colors",
                    on ? "bg-accent ring-primary ring-2" : "hover:bg-muted",
                  )}
                >
                  {r.itemId ? (
                    <DishImage itemId={r.itemId} size={40} />
                  ) : (
                    <span className="bg-muted size-10 rounded-full" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate text-[1.05em] font-medium">{l.t(r.name)}</span>
                  <span className="text-primary-ink text-[1.4em] font-extrabold tabular-nums">
                    {fmt.integer(r.qty)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-muted-foreground grid flex-1 place-items-center px-6 text-center text-[0.95em]">
          {t("empty")}
        </p>
      )}
      {active ? (
        <footer className="border-t p-2">
          <Button variant="outline" className="h-12 w-full" onClick={() => onPick(null)}>
            {t("showAll")}
          </Button>
        </footer>
      ) : null}
    </aside>
  );
}
