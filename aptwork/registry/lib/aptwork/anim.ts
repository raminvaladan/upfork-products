"use client";

import { gsap, ScrollTrigger } from "./gsap";

type Targets = string | Element | Element[] | NodeListOf<Element> | null | undefined;
type Vars = { from?: gsap.TweenVars; to?: gsap.TweenVars };

const TL_DEFAULTS: gsap.TimelineVars = { delay: 0, repeat: 0, paused: true };
const ST_DEFAULTS: ScrollTrigger.Vars = { start: "top 85%", end: "bottom 100%", once: false };

/** A paused timeline; with a scroll trigger it plays once its trigger enters the viewport. */
export function createTimeline({
  timeline = {},
  scroll,
}: { timeline?: gsap.TimelineVars; scroll?: ScrollTrigger.Vars } = {}) {
  const vars: gsap.TimelineVars = { ...TL_DEFAULTS, ...timeline };
  if (scroll?.trigger) vars.scrollTrigger = { ...ST_DEFAULTS, ...scroll };
  return gsap.timeline(vars);
}

function toArray(targets: Targets, scope?: Element | null): Element[] {
  if (!targets) return [];
  return gsap.utils.toArray<Element>(targets, scope ?? undefined);
}

/** Rise 25px and fade in, one after another. */
export function fadeUp(targets: Targets, scope?: Element | null, o: Vars = {}) {
  return gsap.fromTo(
    toArray(targets, scope),
    { y: 25, opacity: 0, ...o.from },
    { y: 0, opacity: 1, stagger: 0.15, duration: 0.55, ease: "power2.out", ...o.to },
  );
}

/** Grow from 80% and fade in. */
export function fadeScale(targets: Targets, scope?: Element | null, o: Vars = {}) {
  return gsap.fromTo(
    toArray(targets, scope),
    { scale: 0.8, opacity: 0, ...o.from },
    { scale: 1, opacity: 1, duration: 0.4, ease: "power2.out", ...o.to },
  );
}

/** Show everything a reveal would have shown, for reduced motion. */
export function revealNow(targets: Targets, scope?: Element | null) {
  const els = toArray(targets, scope);
  if (els.length) gsap.set(els, { opacity: 1, y: 0, x: 0, scale: 1, clearProps: "transform" });
}
