
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { gsap } from "gsap";
import { clamp, wrapIndex, wrapSigned } from "@/components/orbit-gallery-layouts";
import type { LayoutName, OrbitItem, WheelMode } from "@/components/orbit-gallery-types";

// ── from package/src/hooks/store.ts ──────────────────────────────────────────────────────────────────────────────────

/**
 * The headless core: every piece of interaction state and all of the physics, in plain TypeScript. React wraps it in
 * `useOrbitGallery`; the 3D scene and the DOM overlay only read from it and call its actions. Nothing here touches
 * the DOM or three.js, which is what lets the unit tests drive it frame by frame.
 *
 * Positions are measured in cards ("slots"): slot k is the k-th visible item. The position is unwrapped (it can grow
 * past the number of items on an endless arc); the active item is the one under the rounded position.
 */

export const PHYSICS = {
  /** Pixels a press must travel before it becomes a drag, so clicks still register. */
  DRAG_THRESHOLD_PX: 4,
  /** λ of the exponential decay of velocity, per second: a fling travels velocity / λ cards. */
  DAMPING: 4,
  /** Flings are capped at this many cards per second. */
  MAX_VELOCITY: 14,
  /** Velocity a wheel pixel adds, in cards per second: one 100 px notch then travels one card (100 × 0.04 / λ). */
  WHEEL_VELOCITY_PER_PIXEL: 0.04,
  /** Seconds without input after which a coast resolves into a snap. */
  INPUT_SETTLE: 0.09,
  /** Stiffness ω of the critically damped spring used from rest (keys, clicks, autoplay): within 1% in 0.6 s. */
  SPRING_OMEGA: 12,
  /**
   * A glide re-solves its decay rate to land on a card; this is the range it may pick from (per second). Below 3 the
   * tail creeps on for seconds; above 8 the stop feels like a brake.
   */
  GLIDE_RATE_MIN: 3,
  GLIDE_RATE_MAX: 8,
  /** Below this speed (cards per second) a release springs to the nearest card instead of gliding. */
  REST_SPEED: 0.35,
  /** How far past its ends a finite list follows the pointer: 0.35 of the distance dragged. */
  RUBBER_BAND: 0.35,
  /** Seconds of pointer samples the release velocity is measured over. */
  VELOCITY_WINDOW: 0.1,
  /** A snap ends when the carousel is this close to the card (in cards; about half a pixel). */
  SETTLE_DISTANCE: 0.0015,
  /** …and moving slower than this. */
  SETTLE_SPEED: 0.02,
  /** Longest frame step the physics takes, so a stalled tab doesn't fling the carousel when it comes back. */
  MAX_STEP: 0.1,
} as const;

/** Durations of the open transition (seconds). */
export const TRANSITION = {
  /** Camera dolly + card un-bending to flat and filling the viewport. */
  OPEN: 1.1,
  /** The detail view's crossfade, starting near the end of the dolly. */
  DETAIL: 0.45,
  DETAIL_AT: 0.8,
} as const;

export type OrbitMode = "browse" | "opening" | "open" | "closing";

/** Discrete state: changes re-render the DOM layer. */
export type OrbitState = {
  /** The active item, as an index into `items`. */
  index: number;
  /** Indices of the items shown, in order. */
  visible: readonly number[];
  /** True while the filter is applied ("Featured"). */
  filtered: boolean;
  hasFilter: boolean;
  mode: OrbitMode;
  /** The item opening, open or closing; -1 otherwise. */
  selected: number;
  /** The item under the pointer; -1 when none. */
  hovered: number;
  layout: LayoutName;
  dragging: boolean;
  /** The intro has finished (or was skipped). */
  ready: boolean;
};

export type MotionPhase = "idle" | "drag" | "free" | "glide" | "spring";

/** Continuous state, mutated every frame and read by the renderers. Never put it in React state. */
export type OrbitMotion = {
  /** Carousel position in slots, unwrapped. */
  position: number;
  /** Cards per second. */
  velocity: number;
  phase: MotionPhase;
  /** Where a glide or a spring comes to rest. */
  target: number;
  /** Decay rate of the current glide. */
  glideRate: number;
  /** Open transition, 0 (on the arc) to 1 (filling the viewport). */
  open: number;
  /** Detail view opacity, 0..1. */
  detail: number;
  /** Intro progress, 0..1. */
  intro: number;
  /** Pointer over the stage, -1..1 on both axes (y up). */
  pointerX: number;
  pointerY: number;
  pointerInside: boolean;
  /** Pointer within the hovered card, -1..1 (y up). */
  hoverU: number;
  hoverV: number;
  /** Running total of position shifts made when the visible list changed; cards add each change to stay put. */
  slotShift: number;
  /** Seconds since the store started stepping. */
  clock: number;
  /** Clock time of the last user input. */
  lastInput: number;
  /** On-screen distance between two cards, in pixels; the scene keeps it up to date so drags stay 1:1. */
  pixelsPerCard: number;
};

/** What the scene answers when asked which card is under a point: the item, or null. */
export type Picker = (clientX: number, clientY: number) => { item: number } | null;

export type TransitionDriver = { open: () => void; close: () => void; kill: () => void };
export type TransitionFactory = (
  motion: OrbitMotion,
  events: { onOpened: () => void; onClosed: () => void },
  /** Asked at each open and close: true jumps straight to the end (reduced motion). */
  instant: () => boolean,
) => TransitionDriver;

export type OrbitStoreConfig = {
  items: OrbitItem[];
  filter?: ((item: OrbitItem) => boolean) | undefined;
  /** Start on the filtered set ("Featured") when there is a filter. Default true. */
  initialFiltered?: boolean;
  /** Endless. Applies to the arc only; other layouts are always finite. */
  infinite?: boolean;
  snap?: boolean;
  autoplay?: number | false;
  initialIndex?: number;
  layout?: LayoutName;
  reducedMotion?: boolean;
  onChange?: ((index: number) => void) | undefined;
  onSelect?: ((item: OrbitItem, index: number) => void) | undefined;
  /** Drives the open/close transition; GSAP by default. Tests pass an instant one. */
  transition?: TransitionFactory;
  /** Clock in seconds, for tests. */
  now?: () => number;
};

/** The default transition: one GSAP timeline, played forward to open and reversed to close, from wherever it is. */
export const gsapTransition: TransitionFactory = (motion, events, instant) => {
  const timeline = gsap.timeline({ paused: true, onComplete: events.onOpened, onReverseComplete: events.onClosed });
  timeline
    .to(motion, { open: 1, duration: TRANSITION.OPEN, ease: "power3.inOut" }, 0)
    .to(motion, { detail: 1, duration: TRANSITION.DETAIL, ease: "power2.out" }, TRANSITION.DETAIL_AT);
  return {
    open() {
      if (instant()) {
        timeline.progress(1);
        events.onOpened();
      } else timeline.play();
    },
    close() {
      if (instant()) {
        timeline.progress(0);
        events.onClosed();
      } else timeline.reverse();
    },
    kill() {
      timeline.kill();
    },
  };
};

export type OrbitStore = ReturnType<typeof createOrbitStore>;

export function createOrbitStore(initial: OrbitStoreConfig) {
  let config: Required<Omit<OrbitStoreConfig, "filter" | "onChange" | "onSelect">> &
    Pick<OrbitStoreConfig, "filter" | "onChange" | "onSelect"> = {
    initialFiltered: true,
    infinite: true,
    snap: true,
    autoplay: false,
    initialIndex: 0,
    layout: "arc",
    reducedMotion: false,
    transition: gsapTransition,
    now: () => (typeof performance !== "undefined" ? performance.now() / 1000 : Date.now() / 1000),
    ...initial,
  };

  const listeners = new Set<() => void>();
  let picker: Picker | null = null;
  const pauses = new Set<string>();
  let autoplayTimer = 0;

  const filtered = Boolean(config.filter) && config.initialFiltered;
  const visible = visibleItems(config.items, config.filter, filtered);
  const startSlot = Math.max(0, visible.indexOf(clamp(config.initialIndex, 0, Math.max(0, config.items.length - 1))));

  let state: OrbitState = {
    index: visible[startSlot] ?? 0,
    visible,
    filtered,
    hasFilter: Boolean(config.filter),
    mode: "browse",
    selected: -1,
    hovered: -1,
    layout: config.layout,
    dragging: false,
    ready: false,
  };

  const motion: OrbitMotion = {
    position: startSlot,
    velocity: 0,
    phase: "idle",
    target: startSlot,
    glideRate: PHYSICS.DAMPING,
    open: 0,
    detail: 0,
    intro: 0,
    pointerX: 0,
    pointerY: 0,
    pointerInside: false,
    hoverU: 0,
    hoverV: 0,
    slotShift: 0,
    clock: 0,
    lastInput: -Infinity,
    pixelsPerCard: 420,
  };

  // Pointer bookkeeping for drags.
  const press = {
    down: false,
    dragging: false,
    /** The press stopped a moving carousel: releasing it snaps instead of clicking. */
    caught: false,
    x: 0,
    y: 0,
    position: 0,
    samples: [] as { t: number; p: number }[],
  };
  let lastWheelAt = -Infinity;
  /** Wheel pixels gathered under reduced motion, where the wheel steps card by card instead of coasting. */
  let wheelSteps = 0;

  /** Made on first use and again after destroy(), so React's StrictMode remount keeps a working timeline. */
  let driver: TransitionDriver | null = null;
  const transition = () =>
    (driver ??= config.transition(
      motion,
      {
        onOpened: () => set({ mode: "open" }),
        onClosed: () => set({ mode: "browse", selected: -1 }),
      },
      () => config.reducedMotion,
    ));

  // ── state plumbing ────────────────────────────────────────────────────────────────────────────────────────────

  function set(patch: Partial<OrbitState>) {
    let changed = false;
    for (const key of Object.keys(patch) as (keyof OrbitState)[]) {
      if (state[key] !== patch[key]) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    const previous = state.index;
    state = { ...state, ...patch };
    if (state.index !== previous) config.onChange?.(state.index);
    for (const listener of listeners) listener();
  }

  const count = () => state.visible.length;
  /** Endless only on the arc, and only with more than one card. */
  const endless = () => config.infinite && state.layout === "arc" && count() > 1;

  /** The item under a (possibly fractional, unwrapped) slot. */
  function itemAt(slot: number) {
    const m = count();
    if (m === 0) return -1;
    const k = endless() ? wrapIndex(Math.round(slot), m) : clamp(Math.round(slot), 0, m - 1);
    return state.visible[k] ?? -1;
  }

  function syncIndex() {
    const item = itemAt(motion.position);
    if (item >= 0 && item !== state.index) set({ index: item });
  }

  function touch() {
    motion.lastInput = motion.clock;
    autoplayTimer = 0;
  }

  const canMove = () => state.mode === "browse" && count() > 0;

  // ── motion targets ────────────────────────────────────────────────────────────────────────────────────────────

  /** Clamp a target into a finite list's range; endless lists take any slot. */
  function bound(slot: number) {
    return endless() ? slot : clamp(slot, 0, Math.max(0, count() - 1));
  }

  /** Critically damped spring to `slot`, keeping the current velocity. Used from rest (keys, clicks, autoplay). */
  function springTo(slot: number) {
    // (+ 0 turns a -0 from Math.round(-0.3) into 0)
    motion.target = bound(Math.round(slot)) + 0;
    motion.phase = "spring";
    if (config.reducedMotion) settle();
  }

  /**
   * Resolve a coast into a snap. Velocity decays exponentially (rate λ) and would come to rest at p + v/λ. Pick the
   * card nearest that rest point in the direction of travel, then re-solve the decay rate so the same exponential
   * ends exactly on it: λ' = v / (target − p). Velocity stays continuous and motion is monotonic, so it cannot
   * overshoot. When no card gives a sensible rate (too close, or too slow to bother) a spring does it instead.
   */
  function resolveSnap() {
    const p = motion.position;
    const v = motion.velocity;
    if (!config.snap) {
      motion.phase = "free";
      return;
    }
    if (Math.abs(v) < PHYSICS.REST_SPEED) {
      springTo(p);
      return;
    }
    const target = glideTarget(p, v);
    if (target === null) {
      springTo(p + v / PHYSICS.DAMPING);
      return;
    }
    motion.target = target;
    motion.glideRate = v / (target - p);
    motion.phase = "glide";
    if (config.reducedMotion) settle();
  }

  function glideTarget(p: number, v: number): number | null {
    const dir = Math.sign(v);
    const rest = p + v / PHYSICS.DAMPING;
    const candidates = [Math.floor(rest) - dir, Math.floor(rest), Math.ceil(rest), Math.ceil(rest) + dir];
    let best: number | null = null;
    let bestScore = Infinity;
    for (const raw of candidates) {
      const t = bound(raw);
      const distance = (t - p) * dir;
      if (distance <= PHYSICS.SETTLE_DISTANCE) continue;
      const rate = v / (t - p);
      if (rate < PHYSICS.GLIDE_RATE_MIN || rate > PHYSICS.GLIDE_RATE_MAX) continue;
      const score = Math.abs(Math.log(rate / PHYSICS.DAMPING));
      if (score < bestScore) {
        bestScore = score;
        best = t;
      }
    }
    return best;
  }

  function settle() {
    motion.position = motion.target;
    motion.velocity = 0;
    motion.phase = "idle";
    syncIndex();
  }

  // ── actions ───────────────────────────────────────────────────────────────────────────────────────────────────

  /** Move to an item (an index into `items`), the short way round on an endless arc. */
  function goTo(item: number) {
    if (!canMove()) return;
    const slot = state.visible.indexOf(item);
    if (slot < 0) return;
    touch();
    const from = motion.phase === "spring" ? motion.target : motion.position;
    springTo(endless() ? from + wrapSigned(slot - from, count()) : slot);
  }

  function step(delta: 1 | -1) {
    if (!canMove()) return;
    touch();
    const from = motion.phase === "spring" || motion.phase === "glide" ? motion.target : Math.round(motion.position);
    springTo(from + delta);
  }

  function open(item: number = state.index) {
    if (item < 0 || item >= config.items.length) return;
    if (state.mode === "closing" && item === state.selected) {
      set({ mode: "opening" });
      transition().open();
      return;
    }
    if (state.mode !== "browse") return;
    if (!state.visible.includes(item)) return;
    touch();
    if (item !== state.index) goTo(item);
    // Freeze the arc where it is headed, so the card that flies out is the one that was asked for.
    motion.velocity = 0;
    motion.phase = "spring";
    set({ mode: "opening", selected: item, hovered: -1, dragging: false });
    press.down = press.dragging = false;
    const found = config.items[item];
    if (found) config.onSelect?.(found, item);
    transition().open();
  }

  function close() {
    if (state.mode === "open" || state.mode === "opening") {
      touch();
      set({ mode: "closing" });
      transition().close();
    }
  }

  /** A click or tap on a card: the active one opens, any other comes to the front first. */
  function select(item: number) {
    if (state.mode === "closing") {
      if (item === state.selected) open(item);
      return;
    }
    if (state.mode !== "browse") return;
    if (item === state.index && Math.abs(motion.position - motion.target) < 0.5) open(item);
    else goTo(item);
  }

  function setFiltered(on: boolean) {
    const next = Boolean(config.filter) && on;
    if (next === state.filtered && state.hasFilter === Boolean(config.filter)) return;
    applyVisible(visibleItems(config.items, config.filter, next), { filtered: next, hasFilter: Boolean(config.filter) });
  }

  /**
   * Swap the visible list, keeping the active item where it is on screen. The position is remapped to the active
   * item's new slot; the shift goes into `slotShift`, which cards add to their own slot so nothing jumps, then they
   * glide to their new places.
   */
  function applyVisible(visible: number[], patch: Partial<OrbitState> = {}) {
    if (visible.length === 0) return;
    if (sameList(visible, state.visible)) {
      set(patch);
      return;
    }
    const oldIndex = state.index;
    let keep = visible.indexOf(oldIndex);
    if (keep < 0) {
      // The active item was filtered out: take the next visible one after it in item order, else the last before.
      const after = visible.findIndex((i) => i > oldIndex);
      keep = after >= 0 ? after : visible.length - 1;
    }
    const fraction = motion.position - Math.round(motion.position);
    const before = motion.position;
    const targetOffset = motion.target - Math.round(motion.position);
    motion.position = keep + fraction;
    motion.target = keep + Math.round(targetOffset);
    motion.slotShift += motion.position - before;
    set({ ...patch, visible, index: visible[keep] ?? 0 });
    if (motion.phase === "idle") springTo(motion.position);
  }

  function setLayout(layout: LayoutName) {
    if (layout === state.layout) return;
    const wasEndless = endless();
    set({ layout });
    if (wasEndless && !endless()) {
      // Bring an unwrapped position back into range for a finite layout, without moving anything on screen.
      const before = motion.position;
      const m = count();
      const wrapped = wrapIndex(Math.round(before), m) + (before - Math.round(before));
      motion.position = wrapped;
      motion.target = wrapIndex(Math.round(motion.target), m);
      motion.slotShift += wrapped - before;
      springTo(motion.target);
    }
  }

  function hover(item: number, u = 0, v = 0) {
    if (press.dragging || state.mode !== "browse") item = -1;
    motion.hoverU = u;
    motion.hoverV = v;
    if (item !== state.hovered) set({ hovered: item });
  }

  function setPointer(x: number, y: number, inside: boolean) {
    motion.pointerX = x;
    motion.pointerY = y;
    motion.pointerInside = inside;
    if (!inside && state.hovered !== -1) set({ hovered: -1 });
  }

  function pointerDown(x: number, y: number) {
    // A press is recorded while closing too, so a tap on the card flying back can reopen it; drags need browse.
    if (state.mode !== "browse" && state.mode !== "closing") return;
    touch();
    press.down = true;
    press.dragging = false;
    press.caught = state.mode === "browse" && Math.abs(motion.velocity) > PHYSICS.REST_SPEED * 2;
    if (press.caught) {
      // Like a hand on a spinning wheel: a press stops the carousel where it is.
      motion.velocity = 0;
      motion.phase = "drag";
    }
    press.x = x;
    press.y = y;
    press.position = motion.position;
    press.samples = [{ t: config.now(), p: motion.position }];
  }

  function pointerMove(x: number, y: number) {
    if (!press.down || !canMove()) return;
    const dx = x - press.x;
    if (!press.dragging) {
      if (Math.hypot(dx, y - press.y) < PHYSICS.DRAG_THRESHOLD_PX) return;
      // Start the drag from here, so the threshold doesn't make the carousel jump by 4 px.
      press.dragging = true;
      press.x = x;
      press.position = motion.position;
      motion.velocity = 0;
      motion.phase = "drag";
      set({ dragging: true, hovered: -1 });
      return;
    }
    touch();
    let position = press.position - (x - press.x) / motion.pixelsPerCard;
    if (!endless()) {
      const max = Math.max(0, count() - 1);
      if (position < 0) position *= PHYSICS.RUBBER_BAND;
      else if (position > max) position = max + (position - max) * PHYSICS.RUBBER_BAND;
    }
    motion.position = position;
    const now = config.now();
    press.samples.push({ t: now, p: position });
    while (press.samples.length > 2 && now - press.samples[0]!.t > PHYSICS.VELOCITY_WINDOW) press.samples.shift();
    syncIndex();
  }

  /** Ends a press. Returns true when it was a tap (not a drag), which the caller turns into a click on a card. */
  function pointerUp(x: number, y: number): boolean {
    if (!press.down) return false;
    press.down = false;
    if (!press.dragging) {
      if (press.caught) {
        press.caught = false;
        resolveSnap();
        return false;
      }
      const hit = picker?.(x, y);
      if (hit) select(hit.item);
      return true;
    }
    press.caught = false;
    press.dragging = false;
    set({ dragging: false });
    const now = config.now();
    const first = press.samples[0];
    const last = press.samples[press.samples.length - 1];
    let velocity = 0;
    if (first && last && last.t - first.t > 1e-3 && now - last.t < PHYSICS.VELOCITY_WINDOW) {
      velocity = (last.p - first.p) / (last.t - first.t);
    }
    motion.velocity = clamp(velocity, -PHYSICS.MAX_VELOCITY, PHYSICS.MAX_VELOCITY);
    resolveSnap();
    return false;
  }

  function pointerCancel() {
    if (press.dragging) {
      press.dragging = false;
      set({ dragging: false });
      resolveSnap();
    }
    press.down = false;
  }

  /**
   * A wheel or trackpad event. Returns true when it was used (the caller then prevents the page from scrolling).
   * Both axes turn the arc in "all" mode; "horizontal" leaves vertical scrolling to the page.
   */
  function wheel(deltaX: number, deltaY: number, mode: WheelMode = "all"): boolean {
    if (mode === "off" || !canMove()) return false;
    const horizontal = Math.abs(deltaX) > Math.abs(deltaY);
    if (mode === "horizontal" && !horizontal) return false;
    const delta = mode === "horizontal" || horizontal ? deltaX : deltaY;
    if (delta === 0) return mode === "all";
    touch();
    if (config.reducedMotion) {
      wheelSteps += delta;
      if (Math.abs(wheelSteps) >= REDUCED_WHEEL_STEP_PX) {
        step(wheelSteps > 0 ? 1 : -1);
        wheelSteps = 0;
      }
      return true;
    }
    lastWheelAt = motion.clock;
    nudge(delta * PHYSICS.WHEEL_VELOCITY_PER_PIXEL, false);
    return true;
  }

  /** Adds velocity (cards per second); the carousel coasts and then snaps. */
  function nudge(velocity: number, isInput = true) {
    if (!canMove()) return;
    if (isInput) {
      touch();
      lastWheelAt = motion.clock;
    }
    if (motion.phase === "drag") return;
    // A coast continues from the current motion; a spring or glide hands its velocity over.
    motion.velocity = clamp(motion.velocity + velocity, -PHYSICS.MAX_VELOCITY, PHYSICS.MAX_VELOCITY);
    motion.phase = "free";
  }

  /** Keyboard. Returns true when the key was used. */
  function key(name: string): boolean {
    if (name === "Escape") {
      if (state.mode === "open" || state.mode === "opening") {
        close();
        return true;
      }
      return false;
    }
    if (state.mode !== "browse") return false;
    switch (name) {
      case "ArrowRight":
      case "ArrowDown":
        step(1);
        return true;
      case "ArrowLeft":
      case "ArrowUp":
        step(-1);
        return true;
      case "Home":
        goTo(state.visible[0] ?? 0);
        return true;
      case "End":
        goTo(state.visible[state.visible.length - 1] ?? 0);
        return true;
      case "Enter":
        open(state.index);
        return true;
      default:
        return false;
    }
  }

  /** Put the carousel on a slot at once, without motion (the CSS fallback follows its own scroll this way). */
  function place(slot: number) {
    if (count() === 0) return;
    motion.position = motion.target = bound(slot);
    motion.velocity = 0;
    motion.phase = "idle";
    syncIndex();
  }

  /** Autoplay waits while any reason holds: "hover", "focus", "hidden", or your own. */
  function setPaused(reason: string, paused: boolean) {
    if (paused) pauses.add(reason);
    else pauses.delete(reason);
    autoplayTimer = 0;
  }

  /** Called by the scene when the intro has played (or right away when it is skipped). */
  function setReady() {
    motion.intro = 1;
    set({ ready: true });
  }

  // ── the frame step ────────────────────────────────────────────────────────────────────────────────────────────

  function stepFrame(rawDt: number) {
    const dt = clamp(rawDt, 0, PHYSICS.MAX_STEP);
    motion.clock += dt;
    const p = motion.position;

    switch (motion.phase) {
      case "free": {
        // Exact integral of v·e^(−λt) over the step: frame-rate independent.
        const decay = Math.exp(-PHYSICS.DAMPING * dt);
        const v1 = motion.velocity * decay;
        motion.position += (motion.velocity - v1) / PHYSICS.DAMPING;
        motion.velocity = v1;
        if (!endless() && keepInRange()) break;
        if (motion.clock - lastWheelAt > PHYSICS.INPUT_SETTLE) {
          if (config.snap) resolveSnap();
          else if (Math.abs(motion.velocity) < PHYSICS.SETTLE_SPEED) {
            motion.velocity = 0;
            motion.phase = "idle";
          }
        }
        break;
      }
      case "glide": {
        const rate = motion.glideRate;
        const v1 = motion.velocity * Math.exp(-rate * dt);
        motion.position += (motion.velocity - v1) / rate;
        motion.velocity = v1;
        const remaining = (motion.target - motion.position) * Math.sign(motion.velocity || 1);
        if (Math.abs(motion.target - motion.position) < PHYSICS.SETTLE_DISTANCE || remaining < 0) settle();
        break;
      }
      case "spring": {
        // Critically damped spring, solved exactly over the step: x(t) = (x0 + (v0 + ωx0)t)e^(−ωt).
        const omega = PHYSICS.SPRING_OMEGA;
        const x0 = motion.position - motion.target;
        const c = motion.velocity + omega * x0;
        const e = Math.exp(-omega * dt);
        const x1 = (x0 + c * dt) * e;
        const v1 = (motion.velocity - omega * c * dt) * e;
        if (x0 !== 0 && Math.sign(x1) !== Math.sign(x0)) {
          // It would cross the card: stop on it instead (only possible when it started fast toward a near card).
          settle();
          break;
        }
        motion.position = motion.target + x1;
        motion.velocity = v1;
        if (Math.abs(x1) < PHYSICS.SETTLE_DISTANCE && Math.abs(v1) < PHYSICS.SETTLE_SPEED) settle();
        break;
      }
      default:
        break;
    }

    if (motion.position !== p) syncIndex();
    tickAutoplay(dt);
  }

  /** A finite list coasting past an end springs back from it. */
  function keepInRange() {
    const max = Math.max(0, count() - 1);
    if (motion.position >= 0 && motion.position <= max) return false;
    motion.velocity *= 0.5;
    springTo(clamp(motion.position, 0, max));
    return true;
  }

  function tickAutoplay(dt: number) {
    const seconds = config.autoplay;
    if (!seconds || seconds <= 0 || config.reducedMotion || !state.ready) return;
    if (state.mode !== "browse" || pauses.size > 0 || motion.phase !== "idle" || state.dragging) {
      autoplayTimer = 0;
      return;
    }
    autoplayTimer += dt;
    if (autoplayTimer >= seconds) {
      autoplayTimer = 0;
      const from = Math.round(motion.position);
      const m = count();
      // A finite list starts over from the first card.
      springTo(endless() || from < m - 1 ? from + 1 : 0);
    }
  }

  // ── configuration ─────────────────────────────────────────────────────────────────────────────────────────────

  /** Apply new options (props changed). Items, filter and layout changes keep the active item where possible. */
  function configure(next: Partial<OrbitStoreConfig>) {
    const itemsChanged = next.items !== undefined && itemsKey(next.items) !== itemsKey(config.items);
    const filterChanged = "filter" in next && Boolean(next.filter) !== Boolean(config.filter);
    const wasEndless = endless();
    config = { ...config, ...next };
    if (next.layout && next.layout !== state.layout) setLayout(next.layout);
    // A new filter function (an inline arrow re-created each render) only matters if it picks other items:
    // applyVisible compares the lists and does nothing when they match.
    if (itemsChanged || filterChanged || (config.filter && state.filtered)) {
      const filteredNow = Boolean(config.filter) && (state.hasFilter ? state.filtered : config.initialFiltered);
      applyVisible(visibleItems(config.items, config.filter, filteredNow), {
        filtered: filteredNow,
        hasFilter: Boolean(config.filter),
      });
    }
    if (wasEndless && !endless() && state.layout === "arc") {
      motion.position = clamp(wrapIndex(Math.round(motion.position), count()), 0, count() - 1);
      motion.target = motion.position;
      syncIndex();
    }
  }

  return {
    motion,
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** Endless right now (arc layout, infinite on, more than one card). */
    isEndless: endless,
    configure,
    step: stepFrame,
    next: () => step(1),
    prev: () => step(-1),
    goTo,
    open,
    close,
    select,
    setFiltered,
    toggleFilter: () => setFiltered(!state.filtered),
    setLayout,
    hover,
    setPointer,
    pointerDown,
    pointerMove,
    pointerUp,
    pointerCancel,
    wheel,
    nudge: (velocity: number) => nudge(velocity, true),
    key,
    setPaused,
    setReady,
    place,
    setPicker(next: Picker | null) {
      picker = next;
    },
    setPixelsPerCard(px: number) {
      if (px > 1 && Number.isFinite(px)) motion.pixelsPerCard = px;
    },
    /** Stops the transition timeline. The store keeps working: a later open() makes a new one. */
    destroy() {
      driver?.kill();
      driver = null;
    },
  };
}

/** Pixels of wheel that make one step under reduced motion (a mouse notch is about 100). */
const REDUCED_WHEEL_STEP_PX = 60;

function sameList(a: readonly number[], b: readonly number[]) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

function itemsKey(items: OrbitItem[]) {
  return JSON.stringify(items.map((item) => item.id));
}

/** Indices of the items that pass the filter (all of them when it's off or would leave nothing). */
export function visibleItems(items: OrbitItem[], filter: ((item: OrbitItem) => boolean) | undefined, filtered: boolean) {
  const all = items.map((_, i) => i);
  if (!filter || !filtered) return all;
  const kept = all.filter((i) => filter(items[i]!));
  return kept.length > 0 ? kept : all;
}
