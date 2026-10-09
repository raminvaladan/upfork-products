"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";

export type PointerSink = {
  /** nx, ny in -1..1 (parallax target); px, py in CSS pixels from the canvas's corner (lamp); lit: lamp on. */
  move(nx: number, ny: number, px: number, py: number, lit: boolean): void;
  /** A tap or click on empty hero space, x as a fraction of the width. */
  tap(x: number): void;
  /** The content block's rectangle, CSS pixels from the canvas's corner. */
  mask?(x0: number, y0: number, x1: number, y1: number): void;
};

const INTERACTIVE = "a,button,input,select,textarea,label,summary,[role=button],[role=option],[role=listbox],[role=switch],[data-lf-nopulse]";
const clamp = (v: number) => Math.max(-1, Math.min(1, v));

/**
 * The input side of the camera gimbal: fine pointers move a target in -1..1 that the render loop chases with a damped
 * spring (stiffness 60, damping 18, integrated per frame in gl/engine.ts so there is one loop, not two). Taps on empty
 * space drop a pulse. `enableTilt()` swaps the pointer for device orientation (phones, after an opt-in tap).
 */
export function usePointerSpring(
  target: RefObject<HTMLElement | null>,
  canvas: RefObject<HTMLElement | null>,
  enabled: boolean,
  sink: PointerSink,
  mask?: RefObject<HTMLElement | null>,
) {
  const s = useRef(sink);
  useEffect(() => {
    s.current = sink;
  });
  const tilt = useRef<((e: DeviceOrientationEvent) => void) | null>(null);

  useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;
    const sendMask = (c: DOMRect) => {
      const m = mask?.current?.getBoundingClientRect();
      if (m && m.width > 0) s.current.mask?.(m.left - c.left, m.top - c.top, m.right - c.left, m.bottom - c.top);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (tilt.current) return;
      const r = el.getBoundingClientRect();
      const c = canvas.current?.getBoundingClientRect() ?? r;
      sendMask(c);
      s.current.move(
        clamp(((e.clientX - r.left) / r.width) * 2 - 1),
        clamp(((e.clientY - r.top) / r.height) * 2 - 1),
        e.clientX - c.left,
        e.clientY - c.top,
        true,
      );
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (!tilt.current) s.current.move(0, 0, 0, 0, false);
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.(INTERACTIVE)) return;
      const c = canvas.current?.getBoundingClientRect() ?? el.getBoundingClientRect();
      s.current.tap((e.clientX - c.left) / Math.max(1, c.width));
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave, { passive: true });
    el.addEventListener("click", onClick);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("click", onClick);
    };
  }, [target, canvas, enabled, mask]);

  useEffect(
    () => () => {
      if (tilt.current) window.removeEventListener("deviceorientation", tilt.current);
      tilt.current = null;
    },
    [],
  );

  const enableTilt = useCallback(async () => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) return false;
    if (tilt.current) return true;
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> };
    try {
      if (typeof DOE.requestPermission === "function" && (await DOE.requestPermission()) !== "granted") return false;
    } catch {
      return false;
    }
    let base: number | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      base ??= e.beta;
      s.current.move(clamp(e.gamma / 25), clamp((e.beta - base) / 25), 0, 0, false);
    };
    tilt.current = onTilt;
    window.addEventListener("deviceorientation", onTilt);
    return true;
  }, []);

  return enableTilt;
}
