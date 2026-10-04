"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, useRef, type CSSProperties } from "react";
import type { OrbitState, OrbitStore } from "@/components/orbit-gallery-store";
import type { OrbitItem } from "@/components/orbit-gallery-types";

// ── from package/src/fallback/CssScroller.tsx ────────────────────────────────────────────────────────────────────────

/** After the last scroll event, a scroll counts as finished after this long (ms), where `scrollend` isn't supported. */
const SCROLL_SETTLE_MS = 160;

/**
 * Without WebGL, the same gallery as a horizontal scroll-snap strip: the cards in a row, the active one in the
 * middle, the same overlay, keys, filter and detail view. Native scrolling (touch, trackpad, shift + wheel) drives
 * it, and the store follows; keys and the filter move the store, and the strip scrolls to follow.
 */
export function CssScroller({
  items,
  state,
  store,
  reducedMotion,
}: {
  items: OrbitItem[];
  state: OrbitState;
  store: OrbitStore;
  reducedMotion: boolean;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const open = useRef<HTMLDivElement>(null);
  const userScrolling = useRef(false);

  // The store still needs its clock: springs (keys, autoplay) and the open transition read from it.
  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      store.step((now - last) / 1000);
      last = now;
      open.current?.style.setProperty("--og-open", store.motion.open.toFixed(4));
    };
    frame = requestAnimationFrame(tick);
    store.setReady();
    return () => cancelAnimationFrame(frame);
  }, [store]);

  // The user's own scrolling moves the store (no animation of its own: the strip is already moving).
  useEffect(() => {
    const el = strip.current;
    if (!el) return;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      userScrolling.current = true;
    };
    const end = () => {
      userScrolling.current = false;
    };
    const onScroll = () => {
      if (!userScrolling.current) return;
      store.place(nearestSlot(el));
      clearTimeout(settle);
      settle = setTimeout(end, SCROLL_SETTLE_MS * 4);
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("wheel", start, { passive: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", end);
    return () => {
      clearTimeout(settle);
      el.removeEventListener("pointerdown", start);
      el.removeEventListener("touchstart", start);
      el.removeEventListener("wheel", start);
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", end);
    };
  }, [store]);

  // Keys, the filter and autoplay move the store: scroll to its card.
  useEffect(() => {
    const el = strip.current;
    if (!el || userScrolling.current) return;
    const card = el.querySelector<HTMLElement>(`[data-og-item="${state.index}"]`);
    if (!card) return;
    const left = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2;
    if (Math.abs(el.scrollLeft - left) > 2) el.scrollTo({ left, behavior: reducedMotion ? "auto" : "smooth" });
  }, [state.index, state.visible, reducedMotion]);

  const selected = state.selected >= 0 ? items[state.selected] : undefined;

  return (
    <>
      <div ref={strip} className="og-fallback" aria-hidden>
        {state.visible.map((index) => {
          const item = items[index]!;
          return (
            <figure
              key={item.id}
              className="og-fallback-card"
              data-og-item={index}
              data-og-active={index === state.index ? "" : undefined}
              style={item.placeholder ? ({ backgroundImage: `url("${item.placeholder}")` } as CSSProperties) : undefined}
              onClick={() => store.select(index)}
            >
              <img src={item.image} alt="" loading={Math.abs(state.visible.indexOf(index) - state.visible.indexOf(state.index)) <= 1 ? "eager" : "lazy"} decoding="async" draggable={false} />
            </figure>
          );
        })}
      </div>
      {selected && (
        <div ref={open} className="og-fallback-open" aria-hidden>
          <img src={selected.image} alt="" />
        </div>
      )}
    </>
  );
}

/** The slot whose card is nearest the middle of the strip. */
function nearestSlot(el: HTMLElement) {
  const middle = el.scrollLeft + el.clientWidth / 2;
  let best = 0;
  let bestDistance = Infinity;
  el.querySelectorAll<HTMLElement>("[data-og-item]").forEach((card, slot) => {
    const distance = Math.abs(card.offsetLeft + card.offsetWidth / 2 - middle);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = slot;
    }
  });
  return best;
}
