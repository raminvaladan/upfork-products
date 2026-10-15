"use client";

import { Eye, LayoutGrid, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { LayoutItem, WidgetId } from "./layout";

/** The strip above the grid in customize mode: how it works, hidden widgets to bring back, reset and done. */
export function CustomizeBar({ items, onShow, onReset, onDone }: { items: LayoutItem[]; onShow: (id: WidgetId) => void; onReset: () => void; onDone: () => void }) {
  const t = useTranslations("dashboard.customize");
  const tw = useTranslations("dashboard.widgets");
  const reduce = useReducedMotion();
  const hidden = items.filter((w) => w.hidden);
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
      className="sticky top-[4.5rem] z-30 mb-4 flex flex-col gap-3 rounded-lg border border-primary/40 bg-popover/95 p-3 shadow-lg backdrop-blur md:flex-row md:items-center md:px-4"
      role="region"
      aria-label={t("title")}
      data-print-hide
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-accent text-accent-foreground">
          <LayoutGrid className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{t("title")}</p>
          <p className="text-xs text-muted-foreground">{t("hint")}</p>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 md:justify-center">
        {hidden.length ? (
          <>
            <span className="text-xs text-muted-foreground">{t("hidden")}</span>
            {hidden.map((w) => (
              <Button key={w.id} size="xs" variant="soft-neutral" onClick={() => onShow(w.id)}>
                <Eye />
                {tw(w.id)}
              </Button>
            ))}
          </>
        ) : (
          <span className="text-xs text-muted-foreground">{t("noneHidden")}</span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button size="sm" variant="ghost" onClick={onReset}>
          <RotateCcw />
          {t("reset")}
        </Button>
        <Button size="sm" onClick={onDone}>
          {t("done")}
        </Button>
      </div>
    </motion.div>
  );
}
