"use client";

import { LayoutGroup, MotionConfig } from "motion/react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LogoMark } from "@/components/brand/logo";
import { useFormat, useL } from "@/hooks/use-format";
import { PromoCarousel } from "@/features/display/promo-carousel";
import { chime } from "@/features/kds/chime";
import { iso } from "@/lib/time";
import { useDb, useNow } from "@/store/hooks";
import { BoardColumn } from "./board-column";
import { BoardSettings } from "./board-settings";
import { boardEntries, privateName, type BoardEntry } from "./model";
import { useBoardPrefs } from "./use-board-prefs";

/** The order-status TV: "Preparing" and "Ready for pickup", a soft chime when a number turns ready. */
export function BoardView() {
  const t = useTranslations("board");
  const l = useL();
  const now = useNow(1000);
  const orders = useDb((d) => d.orders);
  const customers = useDb((d) => d.customers);
  const settings = useDb((d) => d.settings);
  const { names, privacy, sound } = useBoardPrefs();
  // Recomputed when an order changes, and every 15 s so collected numbers leave on time.
  const slot = Math.floor(now / 15_000);
  const { preparing, ready } = useMemo(() => (slot ? boardEntries(orders, slot * 15_000 + 14_999) : { preparing: [], ready: [] }), [orders, slot]);

  const nameOf = useCallback(
    (e: BoardEntry) => {
      if (!names) return "";
      const c = e.customerId ? customers[e.customerId] : undefined;
      const full = c ? l.name(c) : (e.guestName ?? "");
      return privacy ? privateName(full) : full.replace(/\s*\(.*?\)\s*/g, " ").trim();
    },
    [names, privacy, customers, l],
  );

  const fresh = useReadyArrivals(ready, sound);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative isolate flex h-svh flex-col overflow-hidden bg-background">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]" />
        <header className="flex items-center gap-3 px-4 pt-5 pb-4 md:gap-5 md:px-12 md:pt-8 md:pb-6">
          <LogoMark size={64} className="size-11 md:size-16" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-2xl leading-none font-semibold md:text-[2.5rem]">{l.t(settings.storeName)}</p>
            <p className="mt-1.5 truncate text-sm text-muted-foreground md:mt-2 md:text-xl">{t("subtitle")}</p>
          </div>
          <BoardSettings />
          <BigClock now={now} />
        </header>
        <LayoutGroup>
          <main className="grid min-h-0 flex-1 grid-rows-[minmax(0,2fr)_minmax(0,3fr)] gap-4 px-4 pb-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:grid-rows-1 md:gap-8 md:px-12 md:pb-0">
            <BoardColumn kind="preparing" entries={preparing} nameOf={nameOf} fresh={fresh} />
            <BoardColumn kind="ready" entries={ready} nameOf={nameOf} fresh={fresh} />
          </main>
        </LayoutGroup>
        <footer className="mx-12 mt-6 mb-8 hidden h-[13.5rem] shrink-0 rounded-[1.75rem] border bg-card md:block">
          <PromoCarousel variant="strip" className="h-full" />
        </footer>
      </div>
    </MotionConfig>
  );
}

function BigClock({ now }: { now: number }) {
  const fmt = useFormat();
  return (
    <time className="font-display text-4xl leading-none font-semibold tabular-nums md:text-[3.75rem]" dateTime={now ? iso(now) : undefined}>
      {now ? fmt.time(now) : ""}
    </time>
  );
}

/** Numbers that just turned ready glow for ten seconds, with a soft chime (not for the ones already there). */
function useReadyArrivals(ready: BoardEntry[], sound: boolean): ReadonlySet<string> {
  const seen = useRef<Set<string> | null>(null);
  const timers = useRef(new Set<number>());
  const [fresh, setFresh] = useState<ReadonlySet<string>>(() => new Set());
  const soundRef = useRef(sound);
  useEffect(() => {
    soundRef.current = sound;
  }, [sound]);
  useEffect(() => {
    const ids = ready.filter((e) => e.state === "ready").map((e) => e.id);
    if (!seen.current) {
      seen.current = new Set(ids);
      return;
    }
    const known = seen.current;
    const added = ids.filter((id) => !known.has(id));
    ids.forEach((id) => known.add(id));
    if (!added.length) return;
    if (soundRef.current) chime("ready");
    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.current.delete(id);
        fn();
      }, ms);
      timers.current.add(id);
    };
    later(() => setFresh((f) => new Set([...f, ...added])), 0);
    later(() => setFresh((f) => new Set([...f].filter((id) => !added.includes(id)))), 10_000);
  }, [ready]);
  useEffect(() => {
    const set = timers.current;
    return () => set.forEach((id) => window.clearTimeout(id));
  }, []);
  return fresh;
}
