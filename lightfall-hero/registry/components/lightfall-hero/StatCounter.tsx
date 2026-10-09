"use client";

import { useEffect, useRef } from "react";
import { formatNumber as fmt } from "./format";
import type { LightfallStat } from "./types";

export function statText(s: LightfallStat) {
  const body = typeof s.value === "number" ? fmt(s.value, s.decimals ?? 0) : s.value;
  return `${s.prefix ?? ""}${body}${s.suffix ?? ""}`;
}

/**
 * A stat whose number counts up (1.2 s, ease-out expo) when the row appears. The server renders the final value
 * (no-JS, crawlers, the first paint), and a hidden copy of it reserves the width so counting never shifts the row.
 * Counting only starts while the row is still invisible (its entrance hasn't run yet): never a final → 0 flash.
 */
export function StatCounter({ stat, delay = 500, animate = true }: { stat: LightfallStat; delay?: number; animate?: boolean }) {
  const live = useRef<HTMLSpanElement>(null);
  const final = statText(stat);

  useEffect(() => {
    const el = live.current;
    if (!el || !animate || typeof stat.value !== "number") return;
    const row = el.closest<HTMLElement>(".lf-enter") ?? el;
    if (Number(getComputedStyle(row).opacity) > 0.05) return;
    const target = stat.value;
    const decimals = stat.decimals ?? 0;
    const write = (v: number) => (el.textContent = `${stat.prefix ?? ""}${fmt(v, decimals)}${stat.suffix ?? ""}`);
    write(0);
    let raf = 0;
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      timer = window.setTimeout(() => {
        const t0 = performance.now();
        const step = (now: number) => {
          // A frame's timestamp can come from just before t0: never count below zero.
          const t = Math.min(1, Math.max(0, (now - t0) / 1200));
          write(target * (t >= 1 ? 1 : 1 - 2 ** (-10 * t)));
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      }, delay);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      el.textContent = final;
    };
  }, [stat.value, stat.decimals, stat.prefix, stat.suffix, final, delay, animate]);

  return (
    <span className="lf-stat-value">
      <span className="lf-stat-ghost" aria-hidden="true">
        {final}
      </span>
      <span ref={live} className="lf-stat-live">
        {final}
      </span>
    </span>
  );
}
