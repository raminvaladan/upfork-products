"use client";

import { AnimatePresence, LayoutGroup } from "motion/react";
import { useRef } from "react";
import { distribute, type Ticket } from "./model";
import { CARD_EM } from "./lanes-view";
import { TicketSlot, type CardCommon } from "./ticket-slot";
import { useKdsPrefs } from "./use-kds-prefs";
import { useWidth } from "./use-width";

/** Every ticket, oldest first, in balanced columns (a fixed count from the settings, or as many as fit). */
export function GridView({ tickets, common }: { tickets: Ticket[]; common: CardCommon }) {
  const scale = useKdsPrefs((s) => s.scale);
  const fixed = useKdsPrefs((s) => s.columns);
  const ref = useRef<HTMLDivElement>(null);
  const width = useWidth(ref);
  const fit = Math.max(1, Math.floor((width + 12) / (CARD_EM * 16 * scale + 12)));
  const cols = Math.max(1, fixed || fit);
  const columns = distribute(tickets, cols);
  return (
    <div ref={ref} className="no-scrollbar h-full min-h-0 overflow-y-auto p-1.5 pb-3">
      <LayoutGroup>
        <div className="grid items-start gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {width > 0 &&
            columns.map((col, ci) => (
              <div key={ci} className="flex min-w-0 flex-col gap-3">
                <AnimatePresence mode="popLayout" initial={false} custom={common.visible}>
                  {col.map((tk) => (
                    <TicketSlot key={tk.id} ticket={tk} common={common} />
                  ))}
                </AnimatePresence>
              </div>
            ))}
        </div>
      </LayoutGroup>
    </div>
  );
}
