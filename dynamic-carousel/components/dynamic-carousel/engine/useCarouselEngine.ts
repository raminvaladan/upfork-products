"use client";

import { animate, useMotionValue, useSpring, useVelocity } from "motion/react";
import type { AnimationPlaybackControls, MotionValue } from "motion/react";
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import type { AutoplayOptions } from "../types";
import { clamp, indexAt, loopCopies, mod, offsetForIndex, rubberBand } from "./loop";
import { UNMEASURED, type Breakpoint, type Geometry } from "./pose";
import { nearest, snapTarget } from "./snap";
import { createVelocityTracker } from "./velocity";

export const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type CursorMode = "hidden" | "drag" | "pressed" | "dragging" | "open";
export type AutoplayState = "off" | "playing" | "paused" | "stopped";

export type EngineOptions = {
  count: number;
  loop: boolean;
  align: "center" | "start";
  initialIndex: number;
  cardWidth: number;
  gap: number;
  depth: number;
  tilt: number;
  parallax: number;
  autoplay: false | AutoplayOptions;
  wheel: "hijack" | "native";
  reduced: boolean;
  /** What a click on the active card does, if anything: the cursor reads "Open" when this is true. */
  canActivate: (index: number) => boolean;
  /** Spoken in the live region: "Slide 3 of 9, The Perspective". */
  labelOf: (index: number) => string;
  onIndexChange?: (index: number) => void;
  onActivate?: (index: number) => void;
};

export type EngineValues = {
  /** The one number that drives everything: the track's continuous position, px. */
  offset: MotionValue<number>;
  geometry: MotionValue<Geometry>;
  /** Active slide. */
  index: MotionValue<number>;
  /** Autoplay's progress towards the next slide, 0–1. */
  progress: MotionValue<number>;
  autoplayState: MotionValue<AutoplayState>;
  /** Share of the carousel in view, 0–1. */
  inView: MotionValue<number>;
  cursorX: MotionValue<number>;
  cursorY: MotionValue<number>;
  cursorMode: MotionValue<CursorMode>;
};

/** The snap spring: heavy enough to feel like an object, damped enough to land without a wobble. */
export const SNAP_SPRING = { type: "spring", stiffness: 170, damping: 26, mass: 1.1, restDelta: 0.5 } as const;
const REDUCED_TWEEN = { type: "tween", duration: 0.2, ease: "easeOut" } as const;
/** How the lean follows velocity: quick to answer, with a small overshoot when the cards stop. */
export const LEAN_SPRING = { stiffness: 260, damping: 21, mass: 1 };

const WHEEL_SETTLE_MS = 120;
const TAP_SLOP = 6;
const TOUCH_SLOP = 8;

/** Pointer capture fails for pointers the browser no longer tracks (and for synthetic events); never fatal. */
function capture(el: Element, id: number, on: boolean) {
  try {
    if (on) el.setPointerCapture(id);
    else if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
  } catch {
    /* the gesture still works without capture while the pointer stays over the track */
  }
}

type Gesture = {
  id: number;
  touch: boolean;
  x0: number;
  y0: number;
  t0: number;
  start: number;
  phase: "pending" | "drag";
  /** The track was moving when the finger came down: this press catches it, it is never a click. */
  caught: boolean;
  moved: boolean;
  /** The card under the pointer when it came down (pointer capture retargets everything after that). */
  slot: number | null;
};

const defaults: EngineOptions = {
  count: 0,
  loop: true,
  align: "center",
  initialIndex: 0,
  cardWidth: 400,
  gap: 24,
  depth: 0.55,
  tilt: 0.6,
  parallax: 0.5,
  autoplay: false,
  wheel: "hijack",
  reduced: false,
  canActivate: () => false,
  labelOf: (i) => `Slide ${i + 1}`,
};

/**
 * The carousel's engine as a plain object: React never re-renders for anything it does. Every gesture, wheel
 * tick, autoplay frame and snap goes through motion values and a handful of DOM attributes.
 */
export function createEngine(v: EngineValues) {
  let o = defaults;
  let root: HTMLElement | null = null;
  let track: HTMLElement | null = null;
  let sizer: HTMLElement | null = null;
  let live: HTMLElement | null = null;
  let onCopies: (n: number) => void = () => {};

  let anim: AnimationPlaybackControls | null = null;
  let target: number | null = null;
  let gesture: Gesture | null = null;
  let suppressClick = false;
  const tracker = createVelocityTracker();
  const wheel = { timer: 0, last: 0, top: 0, page: false, travel: 0, lean: 0, stepAt: 0 };
  const auto = { stopped: false, reasons: new Set<string>(), raf: 0, last: 0 };
  let movingTimer = 0;
  let liveTimer = 0;
  let pointerInside = false;

  const g = () => v.geometry.get();
  const total = () => o.count * g().copies;
  const maxOffset = () => (o.count - 1) * g().step;

  /** The DOM slot sitting at the anchor (with copies, the instance of the active slide that is nearest). */
  function activeSlot(at = v.offset.get()): number {
    const { step } = g();
    const i = Math.round(at / step);
    return o.loop ? mod(i, total()) : clamp(i, 0, o.count - 1);
  }

  function stopAnim() {
    anim?.stop();
    anim = null;
    target = null;
  }

  /** Animate the track to `to` px; `velocity` (px/ms) carries a release into the spring so nothing stutters. */
  function animateTo(to: number, velocity?: number) {
    anim?.stop();
    target = to;
    const done = () => {
      if (target === to) {
        target = null;
        anim = null;
      }
    };
    anim = animate(
      v.offset,
      to,
      o.reduced
        ? { ...REDUCED_TWEEN, onComplete: done }
        : { ...SNAP_SPRING, ...(velocity === undefined ? {} : { velocity: velocity * 1000 }), onComplete: done },
    );
  }

  /** Where the track is headed: the end of the running animation, or where it is. */
  const heading = () => target ?? v.offset.get();

  function goTo(i: number, user = true) {
    if (!g().measured || !o.count) return;
    if (user) stop();
    animateTo(offsetForIndex(i, heading(), g().step, o.count, o.loop));
  }

  function goToSlot(slot: number) {
    stop();
    const { step } = g();
    animateTo(o.loop ? offsetForIndex(slot, heading(), step, total(), true) : slot * step);
  }

  /** A nudge and back at the ends of a straight track, so a press that cannot move still answers. */
  function bump(dir: number) {
    stopAnim();
    const at = v.offset.get();
    anim = animate(v.offset, [at, at + dir * 18, at], { duration: o.reduced ? 0 : 0.36, ease: "easeOut" });
  }

  function step(dir: 1 | -1, user = true) {
    if (!g().measured || !o.count) return;
    const { step: s } = g();
    const here = Math.round(heading() / s);
    if (!o.loop && (here + dir < 0 || here + dir > o.count - 1)) {
      if (user) {
        stop();
        bump(dir);
      } else goTo(0, false); // autoplay at the end of a straight track starts over
      return;
    }
    if (user) stop();
    animateTo((here + dir) * s);
  }

  function settle(lean = 0) {
    const { step: s } = g();
    animateTo(nearest(v.offset.get(), s, o.count, o.loop, lean));
  }

  // ---- autoplay ---------------------------------------------------------------------------------------------

  function autoplayState(): AutoplayState {
    if (!o.autoplay) return "off";
    if (auto.stopped) return "stopped";
    return auto.reasons.size ? "paused" : "playing";
  }

  function tick(now: number) {
    const interval = o.autoplay ? o.autoplay.interval : 4500;
    const p = v.progress.get() + (now - auto.last) / interval;
    auto.last = now;
    if (p >= 1) {
      v.progress.set(0);
      step(1, false);
    } else v.progress.set(p);
    auto.raf = requestAnimationFrame(tick);
  }

  function applyAutoplay() {
    const state = autoplayState();
    v.autoplayState.set(state);
    root?.setAttribute("data-dc-autoplay", state);
    cancelAnimationFrame(auto.raf);
    auto.raf = 0;
    if (state === "playing") {
      auto.last = performance.now();
      auto.raf = requestAnimationFrame(tick);
    }
    if (state === "stopped" || state === "off") v.progress.set(1);
  }

  /** The viewer took control: autoplay stops until they press play. */
  function stop() {
    if (!o.autoplay || auto.stopped) return;
    auto.stopped = true;
    applyAutoplay();
  }

  function play() {
    if (!o.autoplay) return;
    if (auto.stopped) v.progress.set(0);
    auto.stopped = false;
    // Pressing play is explicit: it outranks the pauses for focus and hover until they happen again.
    auto.reasons.delete("focus");
    auto.reasons.delete("hover");
    applyAutoplay();
  }

  function setPause(reason: string, on: boolean) {
    if (on === auto.reasons.has(reason)) return;
    if (on) auto.reasons.add(reason);
    else auto.reasons.delete(reason);
    applyAutoplay();
  }

  // ---- index, roving focus, live region ---------------------------------------------------------------------

  function syncCards() {
    if (!track || !g().measured) return;
    const { step: s, copies } = g();
    const at = v.offset.get();
    const active = activeSlot(at);
    const focusWasOnCard = track.contains(document.activeElement) && document.activeElement !== track;
    for (const el of track.querySelectorAll<HTMLElement>("[data-dc-slot]")) {
      const slot = Number(el.dataset.dcSlot);
      const isActive = slot === active;
      el.tabIndex = isActive ? 0 : -1;
      el.toggleAttribute("data-active", isActive);
      // With copies, screen readers hear each slide once: the instance nearest the anchor.
      const far = copies > 1 && Math.abs(mod(slot * s - at + (total() * s) / 2, total() * s) - (total() * s) / 2) > (o.count * s) / 2;
      el.toggleAttribute("aria-hidden", far);
      if (isActive && focusWasOnCard && document.activeElement !== el) el.focus({ preventScroll: true });
    }
  }

  function announce(i: number) {
    clearTimeout(liveTimer);
    liveTimer = window.setTimeout(() => {
      if (live) live.textContent = `Slide ${i + 1} of ${o.count}, ${o.labelOf(i)}`;
    }, 450);
  }

  function onOffset(at: number) {
    if (!g().measured || !o.count) return;
    const i = indexAt(at, g().step, o.count, o.loop);
    if (i !== v.index.get()) v.index.set(i);
    if (root) {
      if (!root.hasAttribute("data-dc-moving")) root.setAttribute("data-dc-moving", "");
      clearTimeout(movingTimer);
      movingTimer = window.setTimeout(() => root?.removeAttribute("data-dc-moving"), 300);
    }
  }

  function onIndex(i: number) {
    syncCards();
    announce(i);
    if (autoplayState() === "playing" || autoplayState() === "paused") v.progress.set(0);
    o.onIndexChange?.(i);
  }

  // ---- measuring --------------------------------------------------------------------------------------------

  function measure() {
    if (!root || !sizer) return;
    const stage = root.clientWidth;
    const card = sizer.getBoundingClientRect().width;
    if (!stage || !card) return;
    const bp: Breakpoint = stage < 640 ? "sm" : stage < 1024 ? "md" : "lg";
    const gap = bp === "sm" ? Math.min(o.gap, 14) : o.gap;
    const s = card + gap;
    const copies = o.loop ? loopCopies(o.count, s, stage) : 1;
    const inset = clamp(stage * 0.05, 16, 64);
    const prev = g();
    const next: Geometry = {
      measured: true,
      bp,
      stage,
      card,
      gap,
      step: s,
      shift: o.align === "start" ? inset + card / 2 - stage / 2 : 0,
      loopLength: o.loop ? o.count * copies * s : 0,
      copies,
      depth: o.depth * (bp === "sm" ? 0.5 : bp === "md" ? 0.7 : 1) * (o.reduced ? 0.4 : 1),
      tilt: o.reduced ? 0 : o.tilt,
      parallax: o.reduced ? 0 : o.parallax,
    };
    if (!prev.measured) {
      v.offset.jump(clamp(o.initialIndex, 0, Math.max(0, o.count - 1)) * s);
    } else if (prev.step !== s || prev.copies !== copies) {
      // Same card stays at the anchor through a resize.
      const at = Math.round(v.offset.get() / prev.step);
      stopAnim();
      v.offset.jump((o.loop ? at : clamp(at, 0, o.count - 1)) * s);
    }
    v.geometry.set(next);
    onCopies(copies);
    syncCards();
    if (!prev.measured) v.index.set(indexAt(v.offset.get(), s, o.count, o.loop));
  }

  // ---- pointer ----------------------------------------------------------------------------------------------

  /** The card under a pointer event. Captured events all target the track, so look the point up instead. */
  function slotAt(e: PointerEvent): number | null {
    const hit = e.target === track ? document.elementFromPoint(e.clientX, e.clientY) : (e.target as Element);
    const card = hit?.closest<HTMLElement>("[data-dc-slot]");
    return card && track?.contains(card) ? Number(card.dataset.dcSlot) : null;
  }

  function cursorOver(e: PointerEvent) {
    if (e.pointerType === "touch") return v.cursorMode.set("hidden");
    v.cursorX.set(e.clientX);
    v.cursorY.set(e.clientY);
    if (gesture) return;
    const slot = slotAt(e);
    const open = slot !== null && slot === activeSlot() && o.canActivate(slot % o.count);
    v.cursorMode.set(open ? "open" : "drag");
  }

  /** A tap or click on a card: the active one is activated, any other one is brought to the anchor. */
  function tapSlot(slot: number | null) {
    if (slot === null) return settle();
    if (slot === activeSlot()) {
      settle();
      o.onActivate?.(slot % o.count);
    } else goToSlot(slot);
  }

  function onPointerDown(e: PointerEvent) {
    suppressClick = false;
    if (gesture || !e.isPrimary || !track) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as Element).closest("[data-dc-nodrag]") || !g().measured) return;
    const caught = anim !== null && Math.abs(v.offset.getVelocity()) > 60;
    stopAnim();
    const touch = e.pointerType === "touch";
    gesture = {
      id: e.pointerId,
      touch,
      x0: e.clientX,
      y0: e.clientY,
      t0: e.timeStamp,
      start: v.offset.get(),
      phase: touch ? "pending" : "drag",
      caught,
      moved: false,
      slot: slotAt(e),
    };
    tracker.reset();
    tracker.add(e.timeStamp, e.clientX);
    if (!touch) {
      capture(track, e.pointerId, true);
      v.cursorMode.set("pressed");
    }
  }

  function onPointerMove(e: PointerEvent) {
    if (pointerInside || gesture) cursorOver(e);
    const gs = gesture;
    if (!gs || e.pointerId !== gs.id || !track) return;
    let dx = e.clientX - gs.x0;
    const dy = e.clientY - gs.y0;
    if (gs.phase === "pending") {
      if (Math.hypot(dx, dy) < TOUCH_SLOP) return;
      // Mostly vertical: the page scrolls (touch-action: pan-y) and this gesture is not ours.
      if (Math.abs(dx) <= Math.abs(dy)) {
        gesture = null;
        if (gs.caught) settle();
        return;
      }
      gs.phase = "drag";
      gs.x0 = e.clientX;
      dx = 0;
      capture(track, e.pointerId, true);
    }
    if (!gs.moved && Math.abs(e.clientX - gs.x0) >= TAP_SLOP) {
      gs.moved = true;
      stop();
      if (!gs.touch) v.cursorMode.set("dragging");
    }
    let at = gs.start - dx;
    if (!o.loop) at = rubberBand(at, 0, maxOffset());
    v.offset.set(at);
    tracker.add(e.timeStamp, e.clientX);
  }

  function release(e: PointerEvent, cancelled: boolean) {
    const gs = gesture;
    if (!gs || e.pointerId !== gs.id) return;
    gesture = null;
    if (track) capture(track, e.pointerId, false);
    if (gs.phase === "pending") {
      // A touch that never travelled: a tap, unless it caught the track mid-flight.
      suppressClick = true;
      if (gs.caught || cancelled) settle();
      else tapSlot(gs.slot);
      return;
    }
    const tap = !cancelled && !gs.moved && !gs.caught && e.timeStamp - gs.t0 < 500;
    // Taps are handled here (pointer capture would send the click to the track, not the card); the click
    // event that follows any press on the track is swallowed.
    suppressClick = true;
    const velocity = cancelled ? 0 : -tracker.velocity(e.timeStamp);
    if (tap) tapSlot(gs.slot);
    else {
      const { step: s } = g();
      animateTo(snapTarget({ offset: v.offset.get(), startOffset: gs.start, velocity, step: s, count: o.count, loop: o.loop }), velocity);
    }
    if (!gs.touch) cursorOver(e);
  }

  const onPointerUp = (e: PointerEvent) => release(e, false);
  const onPointerCancel = (e: PointerEvent) => release(e, true);

  function onPointerEnter(e: PointerEvent) {
    pointerInside = true;
    if (e.pointerType === "mouse" && o.autoplay && o.autoplay.pauseOnHover !== false) setPause("hover", true);
    cursorOver(e);
  }

  function onPointerLeave() {
    pointerInside = false;
    setPause("hover", false);
    if (!gesture) v.cursorMode.set("hidden");
  }

  // ---- wheel ------------------------------------------------------------------------------------------------

  function onWheel(e: WheelEvent) {
    if (!root || !g().measured || e.ctrlKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? g().stage : 1;
    let dx = e.deltaX * unit;
    let dy = e.deltaY * unit;
    if (e.shiftKey && !dx) [dx, dy] = [dy, 0];
    const vertical = Math.abs(dy) > Math.abs(dx);
    const now = e.timeStamp;
    const fresh = now - wheel.last > 400;
    // The page was already scrolling when the carousel arrived under the pointer: let it keep scrolling.
    const top = root.getBoundingClientRect().top;
    if (fresh) {
      wheel.page = false;
      wheel.travel = 0;
    } else if (vertical && Math.abs(top - wheel.top) > 1) wheel.page = true;
    wheel.top = top;
    wheel.last = now;
    // Vertical wheels move the cards only when the carousel is (nearly) all in view and the gesture began on it.
    if (vertical && (o.wheel !== "hijack" || wheel.page || v.inView.get() < 0.85)) return;
    const delta = vertical ? dy : dx;
    if (!delta) return;
    const at = v.offset.get();
    // Never trap the page: at the ends of a straight track, and after one full lap of a loop, the page scrolls.
    if (!o.loop && ((delta < 0 && at <= 0.5) || (delta > 0 && at >= maxOffset() - 0.5))) return;
    if (vertical && o.loop && wheel.travel >= (o.count - 1) * g().step - 1) return;
    e.preventDefault();
    stop();
    const discrete = vertical && !dx && (e.deltaMode !== 0 || (Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY)));
    if (discrete) {
      // A notched mouse wheel: one card per notch, on the same spring as everything else.
      if (now - wheel.stepAt < 90) return;
      wheel.stepAt = now;
      wheel.travel += g().step;
      step(delta > 0 ? 1 : -1, true);
      return;
    }
    wheel.travel += Math.abs(delta);
    stopAnim();
    const next = o.loop ? at + delta : clamp(at + delta, 0, maxOffset());
    v.offset.set(next);
    wheel.lean = delta * 4;
    clearTimeout(wheel.timer);
    wheel.timer = window.setTimeout(() => settle(clamp(wheel.lean, -g().step * 0.3, g().step * 0.3)), WHEEL_SETTLE_MS);
  }

  // ---- keyboard and clicks (wired through React) -------------------------------------------------------------

  function onKeyDown(e: ReactKeyboardEvent) {
    const t = e.target as HTMLElement;
    if (t !== track && !t.hasAttribute("data-dc-slot")) return;
    const keys: Record<string, () => void> = {
      ArrowRight: () => step(1),
      ArrowLeft: () => step(-1),
      Home: () => goTo(0),
      End: () => goTo(o.count - 1),
      " ": () => (autoplayState() === "playing" || autoplayState() === "paused" ? stop() : play()),
      Enter: () => o.onActivate?.(v.index.get()),
    };
    const run = keys[e.key];
    if (!run || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    run();
  }

  function onClickCapture(e: ReactMouseEvent) {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  }

  // ---- lifecycle ----------------------------------------------------------------------------------------------

  function attach(els: { root: HTMLElement; track: HTMLElement; sizer: HTMLElement; live: HTMLElement | null }, copies: (n: number) => void) {
    ({ root, track, sizer, live } = els);
    onCopies = copies;
    const t = track;
    t.addEventListener("pointerdown", onPointerDown);
    t.addEventListener("pointermove", onPointerMove);
    t.addEventListener("pointerup", onPointerUp);
    t.addEventListener("pointercancel", onPointerCancel);
    t.addEventListener("pointerenter", onPointerEnter);
    t.addEventListener("pointerleave", onPointerLeave);
    t.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(() => measure());
    ro.observe(els.root);
    const io = new IntersectionObserver(
      ([entry]) => {
        // Share of what could be in view: a carousel taller than the window counts as fully in view when it fills it.
        const fits = Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? Infinity);
        const share = fits > 0 ? Math.min(1, entry.intersectionRect.height / fits) : entry.intersectionRatio;
        v.inView.set(share);
        setPause("view", share < 0.5);
      },
      { threshold: Array.from({ length: 21 }, (_, i) => i / 20) },
    );
    io.observe(els.root);
    const onVisibility = () => setPause("hidden", document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    // Keyboard focus inside pauses autoplay (a mouse click that focuses a button does not).
    const r = els.root;
    const onFocusIn = (e: FocusEvent) => setPause("focus", (e.target as Element).matches?.(":focus-visible") ?? false);
    const onFocusOut = (e: FocusEvent) => {
      if (!r.contains(e.relatedTarget as Node | null)) setPause("focus", false);
    };
    r.addEventListener("focusin", onFocusIn);
    r.addEventListener("focusout", onFocusOut);
    const offOffset = v.offset.on("change", onOffset);
    const offIndex = v.index.on("change", onIndex);
    measure();
    onVisibility();
    applyAutoplay();
    return () => {
      t.removeEventListener("pointerdown", onPointerDown);
      t.removeEventListener("pointermove", onPointerMove);
      t.removeEventListener("pointerup", onPointerUp);
      t.removeEventListener("pointercancel", onPointerCancel);
      t.removeEventListener("pointerenter", onPointerEnter);
      t.removeEventListener("pointerleave", onPointerLeave);
      t.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", onVisibility);
      r.removeEventListener("focusin", onFocusIn);
      r.removeEventListener("focusout", onFocusOut);
      ro.disconnect();
      io.disconnect();
      offOffset();
      offIndex();
      stopAnim();
      cancelAnimationFrame(auto.raf);
      clearTimeout(wheel.timer);
      clearTimeout(movingTimer);
      clearTimeout(liveTimer);
      root = track = sizer = live = null;
    };
  }

  function setOptions(next: EngineOptions) {
    const prev = o;
    o = next;
    if (prev.reduced !== next.reduced && next.reduced) auto.stopped = true;
    if (prev === defaults && next.reduced) auto.stopped = true;
    if (root) applyAutoplay();
  }

  return {
    attach,
    setOptions,
    measure,
    syncCards,
    goTo,
    next: () => step(1),
    prev: () => step(-1),
    play,
    pause: stop,
    toggle: () => (autoplayState() === "playing" || autoplayState() === "paused" ? stop() : play()),
    setPause,
    getIndex: () => v.index.get(),
    activeSlot,
    onKeyDown,
    onClickCapture,
    /** Programmatic moves that should not count as the viewer taking control. */
    goToQuiet: (i: number) => goTo(i, false),
    nextQuiet: () => step(1, false),
  };
}

export type CarouselEngine = ReturnType<typeof createEngine>;

/**
 * Wires the engine to React: creates its motion values once, hands it the latest options after every render and
 * attaches it to the DOM. Returns the engine, its values, the smoothed velocity the cards lean with, and how many
 * times the slides are laid round the loop (the only thing here that re-renders, and only on resize).
 */
export function useCarouselEngine(options: EngineOptions) {
  const offset = useMotionValue(0);
  const geometry = useMotionValue<Geometry>(UNMEASURED);
  const index = useMotionValue(clamp(options.initialIndex, 0, Math.max(0, options.count - 1)));
  const progress = useMotionValue(0);
  const autoplayState = useMotionValue<AutoplayState>(options.autoplay ? "playing" : "off");
  const inView = useMotionValue(1);
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const cursorMode = useMotionValue<CursorMode>("hidden");
  // One object for the component's lifetime, so the memoised cards never re-render because of it.
  const values = useMemo<EngineValues>(
    () => ({ offset, geometry, index, progress, autoplayState, inView, cursorX, cursorY, cursorMode }),
    [offset, geometry, index, progress, autoplayState, inView, cursorX, cursorY, cursorMode],
  );
  const velocity = useVelocity(offset);
  const lean = useSpring(velocity, LEAN_SPRING);
  const [engine] = useState(() => createEngine(values));
  const [copies, setCopies] = useState(1);
  useIsoLayoutEffect(() => {
    engine.setOptions(options);
  });
  return { engine, values, lean, copies, setCopies };
}
