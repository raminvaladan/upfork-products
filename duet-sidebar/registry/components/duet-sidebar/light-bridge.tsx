"use client";

import { animate, motion, useMotionValue } from "motion/react";
import * as React from "react";
import { useDuet } from "./context";

/**
 * Once per open: one soft streak of light crosses the gap from the mark to the panel and fades, tying the two slabs
 * together. A 1 px line with faded ends, no filter; mirrored for a right-hand dock.
 */
export function LightBridge() {
  const ctx = useDuet();
  const ref = React.useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const opacity = useMotionValue(0);
  const { openCount, reduced, dom } = ctx;

  React.useEffect(() => {
    if (openCount === 0 || reduced) return;
    const el = ref.current;
    const logo = dom.get("logo");
    const pair = el?.parentElement;
    if (!el || !logo || !pair) return;
    const lr = logo.getBoundingClientRect();
    const pr = pair.getBoundingClientRect();
    el.style.top = `${lr.top + lr.height / 2 - pr.top}px`;
    const gap = el.offsetWidth;
    x.set(0);
    const a = animate(x, gap + 44, { duration: 0.28, ease: [0.25, 0.6, 0.3, 1] });
    const b = animate(opacity, [0, 0.3, 0.3, 0], { duration: 0.28, times: [0, 0.3, 0.65, 1] });
    return () => {
      a.stop();
      b.stop();
      opacity.set(0);
    };
  }, [openCount, reduced, dom, x, opacity]);

  return (
    <div ref={ref} className="duet-bridge" aria-hidden="true">
      <motion.div className="duet-bridge-streak" style={{ x, opacity }} />
    </div>
  );
}
