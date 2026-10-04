"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, type RefObject } from "react";
import type { ScrollSource, WheelMode } from "@/components/orbit-gallery-types";
import type { OrbitStore } from "@/components/orbit-gallery-store";

// ── from package/src/hooks/useInertialDrag.ts ────────────────────────────────────────────────────────────────────────

/** Pixels in a "line" of wheel delta (Firefox reports lines). */
const LINE_HEIGHT = 16;
/** Elements marked with this attribute are the overlay's own controls: presses on them are not stage drags. */
const UI_SELECTOR = "[data-og-ui]";

export type InertialDragOptions = {
  wheel?: WheelMode;
  /** Page-scroll binding: each reported delta turns the arc like a wheel would. */
  scrollSource?: ScrollSource | undefined;
  /** Off while the detail view is open, for instance. */
  enabled?: boolean;
  /** Pointer drags and the wheel; off for the CSS fallback, which scrolls natively. Keys stay on. */
  pointer?: boolean;
};

/**
 * Wires a DOM element to the store: pointer drags (mouse, pen and touch, with a 4 px threshold so clicks still
 * register), wheel and trackpad on both axes, the keyboard (← → Home End Enter Esc), an optional scroll source such
 * as Lenis, and autoplay's pauses (hover, focus, hidden tab). All logic stays in the store; this only translates
 * events. Touch leaves vertical swipes to the page (`touch-action: pan-y` on the element).
 */
export function useInertialDrag(target: RefObject<HTMLElement | null>, store: OrbitStore, options: InertialDragOptions = {}) {
  const { wheel = "all", scrollSource, enabled = true, pointer = true } = options;

  useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;
    let rect = el.getBoundingClientRect();
    const measure = () => {
      rect = el.getBoundingClientRect();
    };
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    resize?.observe(el);
    window.addEventListener("scroll", measure, { passive: true, capture: true });
    window.addEventListener("resize", measure, { passive: true });

    const isUi = (event: Event) => event.target instanceof Element && event.target.closest(UI_SELECTOR) !== null;
    const normalized = (event: PointerEvent): [number, number] => [
      ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -(((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    ];

    const onPointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || isUi(event)) return;
      measure();
      const [x, y] = normalized(event);
      store.setPointer(x, y, true);
      store.pointerDown(event.clientX, event.clientY);
      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // the pointer may already be gone
      }
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      const [x, y] = normalized(event);
      const inside = Math.abs(x) <= 1 && Math.abs(y) <= 1 && !isUi(event);
      store.setPointer(x, y, event.pointerType === "mouse" ? inside : false);
      store.pointerMove(event.clientX, event.clientY);
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!event.isPrimary) return;
      store.pointerUp(event.clientX, event.clientY);
      if (event.pointerType !== "mouse") store.setPointer(0, 0, false);
      try {
        el.releasePointerCapture(event.pointerId);
      } catch {
        // already released
      }
    };
    const onPointerCancel = () => {
      store.pointerCancel();
      store.setPointer(0, 0, false);
    };
    const onPointerEnter = (event: PointerEvent) => {
      if (event.pointerType === "mouse") store.setPaused("hover", true);
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        store.setPointer(0, 0, false);
        store.setPaused("hover", false);
      }
    };

    const onWheel = (event: WheelEvent) => {
      if (isUi(event) || event.ctrlKey) return; // ctrl + wheel is the browser's zoom
      const unit = event.deltaMode === 1 ? LINE_HEIGHT : event.deltaMode === 2 ? rect.height : 1;
      let dx = event.deltaX * unit;
      let dy = event.deltaY * unit;
      if (event.shiftKey && dx === 0) {
        dx = dy;
        dy = 0;
      }
      if (store.wheel(dx, dy, wheel)) event.preventDefault();
    };

    // Keys work while focus is in the gallery, and also while nothing else has focus (the page itself) and the
    // gallery is mostly on screen: a full-page gallery answers the arrow keys without a click first.
    const visibleShare = () => {
      const r = el.getBoundingClientRect();
      const shown = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
      return r.height > 0 ? shown / r.height : 0;
    };
    let inView = visibleShare() >= 0.5;
    const visibility =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver(([entry]) => {
            inView = (entry?.intersectionRatio ?? 0) >= 0.5;
          }, { threshold: [0, 0.5, 1] })
        : null;
    visibility?.observe(el);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const t = event.target as HTMLElement | null;
      const inside = t !== null && el.contains(t);
      const page = t === null || t === document.body || t === document.documentElement;
      if (!inside && !(page && inView)) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      // Enter on a link or a button is theirs; Escape always closes.
      if (event.key === "Enter" && t && t !== el && /^(A|BUTTON)$/.test(t.tagName)) return;
      if (store.key(event.key)) event.preventDefault();
    };

    const onFocusIn = () => store.setPaused("focus", true);
    const onFocusOut = (event: FocusEvent) => {
      if (!el.contains(event.relatedTarget as Node | null)) store.setPaused("focus", false);
    };
    const onVisibility = () => store.setPaused("hidden", document.hidden);

    if (pointer) {
      el.addEventListener("pointerdown", onPointerDown);
      el.addEventListener("pointermove", onPointerMove);
      el.addEventListener("pointerup", onPointerUp);
      el.addEventListener("pointercancel", onPointerCancel);
      el.addEventListener("pointerenter", onPointerEnter);
      el.addEventListener("pointerleave", onPointerLeave);
      el.addEventListener("wheel", onWheel, { passive: false });
    }
    document.addEventListener("keydown", onKeyDown);
    el.addEventListener("focusin", onFocusIn);
    el.addEventListener("focusout", onFocusOut);
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribe = scrollSource?.subscribe((delta) => store.wheel(0, delta, "all"));

    return () => {
      resize?.disconnect();
      window.removeEventListener("scroll", measure, { capture: true } as EventListenerOptions);
      window.removeEventListener("resize", measure);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerCancel);
      el.removeEventListener("pointerenter", onPointerEnter);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("wheel", onWheel);
      document.removeEventListener("keydown", onKeyDown);
      visibility?.disconnect();
      el.removeEventListener("focusin", onFocusIn);
      el.removeEventListener("focusout", onFocusOut);
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe?.();
    };
  }, [target, store, wheel, scrollSource, enabled, pointer]);
}

/**
 * A scroll source for Lenis (or anything with the same `on("scroll")` / `off("scroll")` shape): every scroll
 * frame's delta, in pixels, turns the arc. Lenis stays an optional peer; nothing imports it here.
 *
 * ```tsx
 * const lenis = useLenis();             // or new Lenis()
 * <OrbitGallery scrollSource={fromLenis(lenis)} wheel="off" … />
 * ```
 */
export function fromLenis(lenis: {
  on: (event: "scroll", handler: (instance: { velocity: number }) => void) => unknown;
  off: (event: "scroll", handler: (instance: { velocity: number }) => void) => unknown;
} | null | undefined): ScrollSource | undefined {
  if (!lenis) return undefined;
  return {
    subscribe(listener) {
      const handler = (instance: { velocity: number }) => listener(instance.velocity);
      lenis.on("scroll", handler);
      return () => lenis.off("scroll", handler);
    },
  };
}
