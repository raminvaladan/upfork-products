"use client";

/**
 * Pan and zoom for the floor canvas without React: the view lives in a ref and is written straight onto one
 * <g transform>, so panning never re-renders a table (60 fps with any number of them). Wheel and trackpad
 * zoom at the cursor, one-finger/mouse drag pans, two fingers pinch, buttons and keys (+ − 0) zoom and fit.
 * Labels keep their on-screen size through the --ls variable and the data-detail level on the container.
 */
import { useCallback, useEffect, useMemo, useRef, type KeyboardEvent } from "react";
import type { Point } from "@/mock/types";
import { fitView, labelScale, toCanvas, zoomAt, type Rect, type View } from "../geometry";

type Options = {
  /** Decides whether a pointerdown starts a pan (default: anything not marked data-nopan). */
  canPan?: (e: PointerEvent) => boolean;
  minK?: number;
  maxK?: number;
};

export type PanZoom = ReturnType<typeof usePanZoom>;

const reduced = () => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced");

/** Attach `container` to the element that receives gestures and `group` to the <g> that carries the view. */
export function usePanZoom({ canPan, minK = 0.2, maxK = 4 }: Options = {}) {
  const container = useRef<HTMLDivElement>(null);
  const group = useRef<SVGGElement>(null);
  const view = useRef<View>({ x: 0, y: 0, k: 0.6 });
  const target = useRef<Rect | null>(null);
  const autoFit = useRef(true);
  const anim = useRef<number | null>(null);
  const listeners = useRef(new Set<(v: View) => void>());
  const panned = useRef(false);
  const canPanRef = useRef(canPan);
  useEffect(() => {
    canPanRef.current = canPan;
  }, [canPan]);

  const apply = useCallback(() => {
    const v = view.current;
    group.current?.setAttribute("transform", `translate(${v.x} ${v.y}) scale(${v.k})`);
    const el = container.current;
    if (el) {
      const { s, detail } = labelScale(v.k);
      el.style.setProperty("--ls", String(s));
      if (el.getAttribute("data-detail") !== String(detail)) el.setAttribute("data-detail", String(detail));
    }
    listeners.current.forEach((l) => l(v));
  }, []);

  const set = useCallback(
    (next: View, animate = false) => {
      if (anim.current) cancelAnimationFrame(anim.current);
      anim.current = null;
      if (!animate || reduced()) {
        view.current = next;
        apply();
        return;
      }
      const from = { ...view.current };
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / 320);
        const e = 1 - Math.pow(1 - p, 3);
        view.current = { x: from.x + (next.x - from.x) * e, y: from.y + (next.y - from.y) * e, k: from.k + (next.k - from.k) * e };
        apply();
        anim.current = p < 1 ? requestAnimationFrame(step) : null;
      };
      anim.current = requestAnimationFrame(step);
    },
    [apply],
  );

  const size = () => ({ w: container.current?.clientWidth ?? 800, h: container.current?.clientHeight ?? 500 });

  const fit = useCallback(
    (rect?: Rect | null, animate = true) => {
      if (rect !== undefined) target.current = rect;
      if (!target.current) return;
      autoFit.current = true;
      const { w, h } = size();
      set(fitView(target.current, w, h, w < 520 ? 12 : 28, maxK), animate);
    },
    [set, maxK],
  );

  const zoomBy = useCallback(
    (f: number) => {
      autoFit.current = false;
      const { w, h } = size();
      set(zoomAt(view.current, f, w / 2, h / 2, minK, maxK), true);
    },
    [set, minK, maxK],
  );

  /** Pans so a canvas rect is on screen (keyboard focus on a table that is out of view). */
  const reveal = useCallback(
    (r: Rect) => {
      const { w, h } = size();
      const v = view.current;
      const m = 40;
      let dx = 0;
      let dy = 0;
      if (r.minX * v.k + v.x < m) dx = m - (r.minX * v.k + v.x);
      else if (r.maxX * v.k + v.x > w - m) dx = w - m - (r.maxX * v.k + v.x);
      if (r.minY * v.k + v.y < m) dy = m - (r.minY * v.k + v.y);
      else if (r.maxY * v.k + v.y > h - m) dy = h - m - (r.maxY * v.k + v.y);
      if (dx || dy) set({ ...v, x: v.x + dx, y: v.y + dy }, true);
    },
    [set],
  );

  /** Client (viewport) coordinates → canvas units. */
  const clientToCanvas = useCallback(
    (cx: number, cy: number): Point => {
      const r = container.current?.getBoundingClientRect();
      return toCanvas(view.current, cx - (r?.left ?? 0), cy - (r?.top ?? 0));
    },
    [],
  );

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    apply();
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; v: View } | null = null;
    let pinch: { d: number; mid: Point; v: View } | null = null;
    let capturing = false;

    const local = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      autoFit.current = false;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const f = Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.0016));
      const p = local(e);
      set(zoomAt(view.current, f, p.x, p.y, minK, maxK));
    };
    const onDown = (e: PointerEvent) => {
      const allowed = canPanRef.current ? canPanRef.current(e) : !(e.target as Element).closest?.("[data-nopan]");
      if (!allowed || (e.pointerType === "mouse" && e.button !== 0 && e.button !== 1)) return;
      pointers.set(e.pointerId, local(e));
      panned.current = false;
      if (pointers.size === 1) start = { ...local(e), v: { ...view.current } };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, v: { ...view.current } };
        start = null;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pinch && pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const z = zoomAt(pinch.v, d / (pinch.d || 1), pinch.mid.x, pinch.mid.y, minK, maxK);
        autoFit.current = false;
        panned.current = true;
        set({ ...z, x: z.x + mid.x - pinch.mid.x, y: z.y + mid.y - pinch.mid.y });
        return;
      }
      if (!start) return;
      const dx = p.x - start.x;
      const dy = p.y - start.y;
      if (!panned.current && Math.hypot(dx, dy) < 4) return;
      if (!capturing) {
        el.setPointerCapture(e.pointerId);
        capturing = true;
        el.setAttribute("data-panning", "true");
      }
      panned.current = true;
      autoFit.current = false;
      set({ ...start.v, x: start.v.x + dx, y: start.v.y + dy });
    };
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch = null;
      if (!pointers.size) {
        start = null;
        if (capturing) el.releasePointerCapture?.(e.pointerId);
        capturing = false;
        el.removeAttribute("data-panning");
        if (panned.current) window.setTimeout(() => (panned.current = false), 0);
      }
    };
    const ro = new ResizeObserver(() => {
      if (autoFit.current && target.current) {
        const { w, h } = size();
        set(fitView(target.current, w, h, w < 520 ? 12 : 28, maxK));
      }
    });
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    ro.observe(el);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      ro.disconnect();
      if (anim.current) cancelAnimationFrame(anim.current);
    };
  }, [apply, set, minK, maxK]);

  return useMemo(
    () => ({
      container,
      group,
      view,
      set,
      fit,
      zoomBy,
      reveal,
      clientToCanvas,
      /** True for the click that ends a pan gesture (so it doesn't open a table). */
      didPan: () => panned.current,
      subscribe: (fn: (v: View) => void) => {
        listeners.current.add(fn);
        return () => void listeners.current.delete(fn);
      },
      onKeyDown: (e: KeyboardEvent) => {
        if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
        if (e.key === "+" || e.key === "=") zoomBy(1.25);
        else if (e.key === "-" || e.key === "_") zoomBy(0.8);
        else if (e.key === "0") fit(undefined, true);
        else return;
        e.preventDefault();
      },
    }),
    [set, fit, zoomBy, reveal, clientToCanvas],
  );
}
