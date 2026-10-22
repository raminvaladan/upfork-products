"use client";

import { animate, motion, useMotionValue, useTransform, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import * as React from "react";
import { useIsoLayoutEffect, useLatest } from "./hooks/use-controllable";
import { LEADING, TRAILING } from "./springs";

/** How far the pill may stretch past its own length while it travels. */
const STRETCH = 12;

type Getter = () => HTMLElement | null | undefined;

type IndicatorProps = {
  axis: "y" | "x";
  /** The pill's length at rest (30 on the dock, 22 on the bottom dock). */
  length: number;
  /** The positioning box the indicator lives in. */
  container: Getter;
  /** The element the pill sits beside (the active item), read when it is placed. */
  target: Getter;
  /** A scroll box the target may scroll inside: the pill follows it and hides outside it. */
  scroller?: Getter;
  /** Changes when the target does. */
  value: string | undefined;
  reduced: boolean;
  className?: string;
};

type Placement = { a: number; b: number; visible: boolean };

/** Where the pill should be: centred on the target, along the axis, relative to the container. */
function place(axis: "y" | "x", length: number, container: Getter, target: Getter, scroller?: Getter): Placement | null {
  const box = container();
  const el = target();
  if (!box || !el) return null;
  const br = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  const centre = axis === "y" ? r.top + r.height / 2 - br.top : r.left + r.width / 2 - br.left;
  let visible = true;
  const sc = scroller?.();
  if (sc) {
    const sr = sc.getBoundingClientRect();
    const c = axis === "y" ? r.top + r.height / 2 : r.left + r.width / 2;
    visible = axis === "y" ? c > sr.top + 4 && c < sr.bottom - 4 : c > sr.left + 4 && c < sr.right - 4;
  }
  return { a: centre - length / 2, b: centre + length / 2, visible };
}

type Edges = { start: MotionValue<number>; end: MotionValue<number>; opacity: MotionValue<number> };

function jump(e: Edges, m: Placement) {
  e.start.set(m.a);
  e.end.set(m.b);
  e.opacity.set(m.visible ? 1 : 0);
}

/**
 * The glowing pill outside the dock's edge. Its two ends are two springs, so it stretches up to 12 px as it travels and
 * then catches up. Drawn as a clip on a full-height strip (round ends at any length, no scaled caps) plus a gradient
 * halo that rides its middle. Everything runs on motion values: travelling never renders React.
 */
export function Indicator({ axis, length, container, target, scroller, value, reduced, className }: IndicatorProps) {
  const start = useMotionValue(0);
  const end = useMotionValue(length);
  const opacity = useMotionValue(0);
  const [edges] = React.useState<Edges>(() => ({ start, end, opacity }));
  const anims = React.useRef<AnimationPlaybackControls[]>([]);
  const placed = React.useRef(false);
  const latest = useLatest({ axis, length, container, target, scroller });

  const s = useTransform(() => Math.max(start.get(), end.get() - length - STRETCH));
  const e = useTransform(() => Math.min(end.get(), start.get() + length + STRETCH));
  const clipPath = useTransform(() =>
    axis === "y"
      ? `inset(${s.get()}px 0 calc(100% - ${e.get()}px) 0 round 2px)`
      : `inset(0 calc(100% - ${e.get()}px) 0 ${s.get()}px round 2px)`,
  );
  const haloY = useTransform(() => (s.get() + e.get()) / 2 - 32);
  const haloX = useTransform(() => (s.get() + e.get()) / 2 - 30);
  const haloScale = useTransform(() => Math.max(1, (e.get() - s.get()) / length));
  const halo = axis === "y" ? { y: haloY, scaleY: haloScale } : { x: haloX, scaleX: haloScale };

  // Travel to the new item when the value changes.
  useIsoLayoutEffect(() => {
    const l = latest.current;
    const m = place(l.axis, l.length, l.container, l.target, l.scroller);
    anims.current.forEach((a) => a.stop());
    if (!m) {
      anims.current = [animate(edges.opacity, 0, { duration: 0.15 })];
      return;
    }
    if (!placed.current || edges.opacity.get() === 0) {
      placed.current = true;
      jump(edges, m);
      anims.current = [];
      return;
    }
    if (reduced) {
      // Reduced motion: a 120 ms cross-fade in place of the travel.
      const fadeOut = animate(edges.opacity, 0, { duration: 0.06 });
      anims.current = [fadeOut];
      fadeOut.then(() => {
        edges.start.set(m.a);
        edges.end.set(m.b);
        anims.current = [animate(edges.opacity, m.visible ? 1 : 0, { duration: 0.06 })];
      });
      return;
    }
    const down = m.a > edges.start.get();
    anims.current = [
      animate(edges.start, m.a, down ? TRAILING : LEADING),
      animate(edges.end, m.b, down ? LEADING : TRAILING),
      animate(edges.opacity, m.visible ? 1 : 0, { duration: 0.15 }),
    ];
  }, [value, reduced, edges, latest]);

  // Follow resizes (the height rhythm) and scrolling without animating.
  React.useEffect(() => {
    const l = latest.current;
    const box = l.container();
    if (!box) return;
    let raf = 0;
    const follow = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const c = latest.current;
        const m = place(c.axis, c.length, c.container, c.target, c.scroller);
        if (!m) return;
        anims.current.forEach((a) => a.stop());
        jump(edges, m);
      });
    };
    const ro = new ResizeObserver(follow);
    ro.observe(box);
    const sc = l.scroller?.();
    sc?.addEventListener("scroll", follow, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      sc?.removeEventListener("scroll", follow);
    };
  }, [edges, latest]);

  React.useEffect(() => {
    const list = anims;
    return () => list.current.forEach((a) => a.stop());
  }, []);

  return (
    <motion.div className={className ?? "duet-indicator"} aria-hidden="true" style={{ opacity }}>
      <motion.div className="duet-indicator-halo" style={halo} />
      <motion.div className="duet-indicator-pill" style={{ clipPath }} />
    </motion.div>
  );
}
