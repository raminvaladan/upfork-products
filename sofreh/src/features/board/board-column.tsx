"use client";

import { Bike, Check, ChefHat, QrCode, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Channel } from "@/mock/types";
import type { BoardEntry } from "./model";

const channelIcon: Record<Channel, LucideIcon> = { takeaway: ShoppingBag, qr: QrCode, delivery: Bike, dine_in: ChefHat };

/** Measures the box so the column shows as many numbers as fit, and a "+N more" tile for the rest. */
function useBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...box };
}

export function BoardColumn({ kind, entries, nameOf, fresh }: { kind: "preparing" | "ready"; entries: BoardEntry[]; nameOf: (e: BoardEntry) => string; fresh: ReadonlySet<string> }) {
  const t = useTranslations("board");
  const fmt = useFormat();
  const { ref, w, h } = useBox();
  const ready = kind === "ready";
  // A portrait tablet or a phone gets smaller tiles, so a few numbers still fit side by side.
  const compact = w > 0 && w < 560;
  const tileW = compact ? (ready ? 150 : 118) : ready ? 250 : 200;
  const tileH = compact ? (ready ? 104 : 82) : ready ? 168 : 124;
  const gap = compact ? 10 : ready ? 20 : 16;
  const cols = Math.max(1, Math.floor((w + gap) / (tileW + gap)));
  const rows = Math.max(1, Math.floor((h + gap) / (tileH + gap)));
  const cap = cols * rows;
  const overflow = entries.length > cap ? entries.length - (cap - 1) : 0;
  const shown = overflow ? entries.slice(0, cap - 1) : entries;
  const live = entries.filter((e) => e.state !== "collected").length;

  return (
    <section className={cn("flex min-h-0 flex-col rounded-[1.75rem] border p-4 md:p-7", ready ? "bg-chip-success/40 dark:bg-chip-success/25" : "bg-card")} aria-labelledby={`board-${kind}`}>
      <header className="flex items-center gap-3 pb-4 md:gap-4 md:pb-6">
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl md:size-14 md:rounded-2xl", ready ? "bg-success text-success-foreground" : "bg-chip-warning text-chip-warning-foreground")}>
          {ready ? <Sparkles className="size-5 md:size-7" aria-hidden /> : <ChefHat className="size-5 md:size-7" aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`board-${kind}`} className="font-display text-2xl leading-none font-semibold md:text-[2.75rem]">
            {t(kind)}
          </h2>
          <p className="mt-1.5 truncate text-sm text-muted-foreground md:text-lg">{t(ready ? "readyHint" : "preparingHint")}</p>
        </div>
        <span className={cn("text-3xl font-semibold tabular-nums lining-nums md:text-5xl", ready ? "text-success-ink" : "text-muted-foreground")} aria-label={t("count", { count: live })}>
          {fmt.integer(live)}
        </span>
      </header>
      <div ref={ref} className="min-h-0 flex-1">
        {entries.length ? (
          <ul className="grid content-start" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap }}>
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((e) => (
                <motion.li
                  key={e.id}
                  layoutId={`board-${e.id}`}
                  layout
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: e.state === "collected" ? 0.42 : 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.32 } }}
                  transition={{ type: "spring", stiffness: 260, damping: 28, mass: 0.9 }}
                  style={{ height: tileH }}
                >
                  <Tile entry={e} name={nameOf(e)} ready={ready} fresh={fresh.has(e.id)} compact={compact} />
                </motion.li>
              ))}
              {overflow ? (
                <motion.li key="more" layout style={{ height: tileH }} className={cn("grid place-items-center rounded-2xl border border-dashed font-semibold text-muted-foreground", compact ? "text-base" : "text-2xl")}>
                  {t("more", { count: fmt.integer(overflow) })}
                </motion.li>
              ) : null}
            </AnimatePresence>
          </ul>
        ) : (
          <p className="grid h-full max-h-80 place-items-center rounded-2xl border border-dashed px-8 text-center text-xl text-muted-foreground">{t(ready ? "emptyReady" : "emptyPreparing")}</p>
        )}
      </div>
    </section>
  );
}

function Tile({ entry, name, ready, fresh, compact }: { entry: BoardEntry; name: string; ready: boolean; fresh: boolean; compact: boolean }) {
  const t = useTranslations("board");
  const tc = useTranslations("data.channel");
  const fmt = useFormat();
  const Icon = channelIcon[entry.channel];
  const collected = entry.state === "collected";
  const label = entry.channel === "delivery" ? t("rider") : name;
  return (
    <div
      className={cn(
        "relative flex h-full flex-col items-center justify-center overflow-hidden rounded-2xl border px-3 text-center transition-shadow duration-700",
        ready ? "border-success/45 bg-card" : "bg-muted/60",
        ready && !collected && "shadow-[0_0_44px_-10px_color-mix(in_oklch,var(--success)_70%,transparent)]",
        fresh && "ring-4 ring-success",
      )}
    >
      <motion.span
        layout="position"
        className={cn("font-mono leading-none font-bold tracking-tight tabular-nums", ready ? "text-success-ink" : "text-foreground/85", compact ? (ready ? "text-[3.25rem]" : "text-[2.4rem]") : ready ? "text-[5.25rem]" : "text-[3.75rem]")}
        style={ready && !collected ? { textShadow: "0 0 28px color-mix(in oklch, var(--success) 55%, transparent)" } : undefined}
      >
        {fmt.digits(entry.number)}
      </motion.span>
      <span className={cn("mt-2 flex max-w-full items-center gap-1.5 font-medium", compact ? "mt-1 text-xs" : ready && !collected ? "text-xl" : "text-lg", (!ready || collected) && "text-muted-foreground")}>
        {collected ? <Check className="size-[1em] shrink-0" aria-hidden /> : <Icon className="size-[0.95em] shrink-0 opacity-70" aria-label={tc(entry.channel)} />}
        <bdi className="truncate">{collected ? t("collected") : label}</bdi>
      </span>
    </div>
  );
}
