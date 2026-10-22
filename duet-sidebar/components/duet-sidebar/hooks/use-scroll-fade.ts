"use client";

import * as React from "react";

/** Marks a scroll box's edges that have more content behind them (`data-scroll-fade="top bottom"`), for masked fades. */
export function useScrollFade(target: () => HTMLElement | null, deps: React.DependencyList = []) {
  React.useEffect(() => {
    const el = target();
    if (!el) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const top = el.scrollTop > 2;
      const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
      const v = [top && "top", bottom && "bottom"].filter(Boolean).join(" ");
      if (v) el.setAttribute("data-scroll-fade", v);
      else el.removeAttribute("data-scroll-fade");
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    el.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    for (const child of el.children) ro.observe(child);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("scroll", schedule);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, ...deps]);
}
