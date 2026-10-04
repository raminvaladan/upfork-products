"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, useRef, type RefObject } from "react";
import type { OrbitState } from "@/components/orbit-gallery-store";

// ── from package/src/dom/Cursor.tsx ──────────────────────────────────────────────────────────────────────────────────

/** How tightly the dot follows the pointer, and how loosely the ring trails it (per second). */
const DOT_LAMBDA = 40;
const RING_LAMBDA = 13;
/** Over a control in a corner, the ring is pulled this share of the way to the control's centre… */
const MAGNET_PULL = 0.4;
/** …and over a card, this share toward the card's centre. */
const CARD_PULL = 0.1;
/** While dragging fast, the ring stretches up to this much along the motion. */
const STRETCH = 0.35;

/** Where the hovered card's centre is on screen, written by the scene each frame (pixels in the stage). */
export type CursorBridge = { hover: boolean; x: number; y: number; speed: number };

/**
 * A dot and a trailing ring that carries a label: "Drag" on the stage, "Open" over the front card, "View" over the
 * others. The ring is drawn to the controls in the corners and, a little, to the card under it. Only for a mouse:
 * hidden on touch screens, under reduced motion and over the detail view, where the system cursor comes back.
 */
export function Cursor({
  rootRef,
  state,
  bridge,
  labels,
}: {
  rootRef: RefObject<HTMLElement | null>;
  state: OrbitState;
  bridge: CursorBridge;
  labels: { drag: string; open: string; view: string };
}) {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let px = -100;
    let py = -100;
    let dx = px;
    let dy = py;
    let rx = px;
    let ry = py;
    let shown = false;
    let magnet: Element | null = null;
    let last = performance.now();
    let frame = 0;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = root.getBoundingClientRect();
      px = event.clientX - rect.left;
      py = event.clientY - rect.top;
      if (!shown) {
        dx = rx = px;
        dy = ry = py;
      }
      shown = true;
      const target = event.target instanceof Element ? event.target : null;
      magnet = target?.closest("[data-og-magnetic], .og-corner a, .og-corner button") ?? null;
      root.toggleAttribute("data-og-cursor-ui", magnet !== null || target?.closest("[data-og-ui]") !== null);
    };
    const onLeave = () => {
      shown = false;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const rect = root.getBoundingClientRect();
      let tx = px;
      let ty = py;
      let width = 0;
      let height = 0;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const cx = r.left + r.width / 2 - rect.left;
        const cy = r.top + r.height / 2 - rect.top;
        tx = px + (cx - px) * MAGNET_PULL;
        ty = py + (cy - py) * MAGNET_PULL;
        width = r.width;
        height = r.height;
      } else if (bridge.hover) {
        tx = px + (bridge.x - px) * CARD_PULL;
        ty = py + (bridge.y - py) * CARD_PULL;
      }
      dx += (px - dx) * (1 - Math.exp(-DOT_LAMBDA * dt));
      dy += (py - dy) * (1 - Math.exp(-DOT_LAMBDA * dt));
      rx += (tx - rx) * (1 - Math.exp(-RING_LAMBDA * dt));
      ry += (ty - ry) * (1 - Math.exp(-RING_LAMBDA * dt));
      const stretch = 1 + Math.min(1, Math.abs(bridge.speed) / 8) * STRETCH;
      if (dot.current) {
        dot.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
        dot.current.style.opacity = shown ? "" : "0";
      }
      if (ring.current) {
        ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) scale(${stretch}, ${1 / Math.sqrt(stretch)})`;
        ring.current.style.opacity = shown ? "" : "0";
        ring.current.style.setProperty("--og-magnet-w", magnet ? `${Math.max(28, width + 18)}px` : "");
        ring.current.style.setProperty("--og-magnet-h", magnet ? `${Math.max(28, height + 14)}px` : "");
        ring.current.toggleAttribute("data-og-magnet", magnet !== null);
      }
    };

    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeAttribute("data-og-cursor-ui");
    };
  }, [rootRef, bridge]);

  const label =
    state.mode !== "browse" ? "" : state.dragging ? labels.drag : state.hovered < 0 ? labels.drag : state.hovered === state.index ? labels.open : labels.view;
  const big = state.mode === "browse" && state.hovered >= 0 && !state.dragging;

  return (
    <div className="og-cursor" aria-hidden>
      <div ref={ring} className="og-cursor-ring" data-og-big={big ? "" : undefined} data-og-dragging={state.dragging ? "" : undefined}>
        <span className="og-cursor-label" key={label}>
          {label}
        </span>
      </div>
      <div ref={dot} className="og-cursor-dot" />
    </div>
  );
}
