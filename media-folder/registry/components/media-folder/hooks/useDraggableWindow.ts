"use client";

import { animate, type MotionValue } from "motion/react";
import { useRef } from "react";
import { TITLE_BAR } from "../engine/scatter";
import { useDesktop } from "../context";
import { SPRING } from "../springs";

const NO_DRAG = "button, a, input, textarea, select, [data-no-drag]";
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * Keeps a window findable: at least 48px of its width and its whole title bar stay on the stage. Takes and gives
 * back the translate (top-left of the natural box), for a window of natural size w×h at scale s.
 */
export function keepOnStage(x: number, y: number, w: number, h: number, s: number, stage: { w: number; h: number }) {
  const vw = w * s;
  const vh = h * s;
  const cx = clamp(x + w / 2, 48 - vw / 2, stage.w - 48 + vw / 2);
  const cy = clamp(y + h / 2, vh / 2, stage.h - TITLE_BAR * s + vh / 2);
  return { x: cx - w / 2, y: cy - h / 2 };
}

export type DragOptions = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  scale: MotionValue<number>;
  rotate: MotionValue<number>;
  /** Opacity of the deep (focused / dragged) shadow layer. */
  deep: MotionValue<number>;
  /** Natural size of the window. */
  w: number;
  h: number;
  /** Resting scale and tilt to return to on release. */
  rest: () => { scale: number; rotate: number };
  enabled: boolean;
  /** After a drag or a nudge: the translate the window comes to rest at. */
  onMoved: (to: { x: number; y: number }) => void;
};

/**
 * Dragging a window: 1:1 with the pointer from anywhere but its controls, a 2% lift, a tilt of up to 2° that
 * follows the horizontal speed, Shift to lock an axis, and on release a short glide (12% of the speed, 160px at
 * most) that springs to a stop on the stage. Everything runs on MotionValues through the desktop's single
 * pointermove listener: no React render while it moves. Arrow keys nudge 8px (Shift 32px).
 */
export function useDraggableWindow({ x, y, scale, rotate, deep, w, h, rest, enabled, onMoved }: DragOptions) {
  const d = useDesktop();
  const idle = useRef(0);

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!enabled || e.button !== 0 || (e.target as Element).closest(NO_DRAG)) return;
    const el = e.currentTarget;
    const id = e.pointerId;
    const sx = e.clientX;
    const sy = e.clientY;
    const x0 = x.get();
    const y0 = y.get();
    let started = false;
    let axis: "x" | "y" | null = null;
    x.stop();
    y.stop();
    const end = (ev: PointerEvent) => {
      d.capture(null);
      if (!started) return;
      delete el.dataset.dragging;
      if (el.hasPointerCapture?.(ev.pointerId)) el.releasePointerCapture(ev.pointerId);
      const r = rest();
      const stage = d.stage ?? { w: innerWidth, h: innerHeight };
      let vx = d.reduced ? 0 : x.getVelocity();
      let vy = d.reduced ? 0 : y.getVelocity();
      const speed = Math.hypot(vx, vy);
      if (speed > 3000) {
        vx *= 3000 / speed;
        vy *= 3000 / speed;
      }
      let gx = vx * 0.12;
      let gy = vy * 0.12;
      const glide = Math.hypot(gx, gy);
      if (glide > 160) {
        gx *= 160 / glide;
        gy *= 160 / glide;
      }
      const to = keepOnStage(x.get() + gx, y.get() + gy, w, h, r.scale, stage);
      if (d.reduced) {
        x.set(to.x);
        y.set(to.y);
        scale.set(r.scale);
        rotate.set(r.rotate);
      } else {
        animate(x, to.x, { ...SPRING.glide, velocity: vx });
        animate(y, to.y, { ...SPRING.glide, velocity: vy });
        animate(scale, r.scale, SPRING.lift);
        animate(rotate, r.rotate, SPRING.lift);
      }
      clearTimeout(idle.current);
      idle.current = window.setTimeout(() => {
        el.style.willChange = "";
        d.videos.busy(false);
      }, 600);
      onMoved(to);
    };
    d.capture({
      move(ev) {
        if (ev.pointerId !== id) return;
        if (ev.buttons === 0) return end(ev);
        let dx = ev.clientX - sx;
        let dy = ev.clientY - sy;
        if (!started) {
          if (Math.hypot(dx, dy) < 3) return;
          started = true;
          el.setPointerCapture?.(id);
          el.dataset.dragging = "";
          el.style.willChange = "transform";
          clearTimeout(idle.current);
          d.videos.busy(true);
          animate(scale, rest().scale * 1.02, SPRING.lift);
          animate(deep, 1, { duration: 0.15 });
        }
        if (ev.shiftKey) {
          axis ??= Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
          if (axis === "x") dy = 0;
          else dx = 0;
        } else axis = null;
        x.set(x0 + dx);
        y.set(y0 + dy);
        if (!d.reduced) {
          const want = rest().rotate + clamp(x.getVelocity() / 1500, -1, 1) * 2;
          rotate.set(rotate.get() + (want - rotate.get()) * 0.25);
        }
      },
      up: end,
    });
  };

  const nudge = (dx: number, dy: number) => {
    const stage = d.stage;
    if (!stage) return;
    const to = keepOnStage(x.get() + dx, y.get() + dy, w, h, scale.get(), stage);
    const t = d.reduced ? { duration: 0 } : { duration: 0.12, ease: "easeOut" as const };
    animate(x, to.x, t);
    animate(y, to.y, t);
    onMoved(to);
  };

  return { onPointerDown, nudge };
}
