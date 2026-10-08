"use client";

import { useEffect, useRef } from "react";
import type { SiteConfig } from "./site-content";

const format = (value: number, decimals: number) =>
  value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * A band of figures that count up the first time they come into view. The final numbers are in the HTML; counting
 * only starts below the fold, so nothing visible ever jumps back to zero. Under reduced motion they just stand.
 */
export function StatsBand({ stats }: { stats: SiteConfig["stats"] }) {
  const ref = useRef<HTMLDListElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = root.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) return;
    const nodes = [...root.querySelectorAll<HTMLElement>("[data-value]")];
    nodes.forEach((n) => (n.textContent = format(0, Number(n.dataset.decimals))));
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (t: number) => {
          const p = Math.min(1, (t - start) / 1600);
          const e = 1 - Math.pow(1 - p, 4);
          nodes.forEach((n) => (n.textContent = format(Number(n.dataset.value) * e, Number(n.dataset.decimals))));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section aria-label="In numbers" className="cmd-sec cmd-stats-sec">
      <div className="cmd-wrap">
        <dl ref={ref} className="cmd-stats cmd-ringed">
          {stats.map((s) => (
            <div key={s.label} className="cmd-stat">
              <dt className="cmd-stat-label">{s.label}</dt>
              <dd className="cmd-stat-value">
                <span data-value={s.value} data-decimals={s.decimals} className="tabular-nums">
                  {format(s.value, s.decimals)}
                </span>
                {s.suffix && <span className="cmd-stat-suffix">{s.suffix}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
