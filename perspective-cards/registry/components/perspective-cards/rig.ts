import { motionValue, springValue, transformValue, type MotionValue } from "motion/react";
import type { Placement } from "./types";

/** The scene's camera: one per component. Nothing here re-renders React; everything is a MotionValue. */
export type Scene = {
  /** Pointer (or device tilt) springs, -1 … 1 from the stage centre. */
  px: MotionValue<number>;
  py: MotionValue<number>;
  parallax: MotionValue<number>;
  tilt: MotionValue<number>;
  /** 0 … 1 while the section scrolls out of the top. */
  scroll: MotionValue<number>;
  /** 1 under reduced motion: hover changes shadows and captions only, nothing moves. */
  calm: MotionValue<number>;
  /** The headline's centre and the perspective origin, in stage px (set with each layout). */
  center: MotionValue<{ x: number; y: number }>;
  origin: MotionValue<{ x: number; y: number }>;
  dpr: number;
};

export const PERSPECTIVE = 1200;
const CAPTION_W = 240;

export const SPRING = {
  /** Cards gliding to new spots on resize. */
  place: { stiffness: 120, damping: 22 },
  /** Hover lift and "turn to face you", ~420 ms. */
  face: { stiffness: 210, damping: 26 },
  press: { stiffness: 700, damping: 42 },
  local: { stiffness: 170, damping: 20 },
  glare: { stiffness: 320, damping: 34 },
  /** The deal. */
  enter: { stiffness: 120, damping: 18, mass: 0.9 },
} as const;

export function createScene(): Scene {
  return {
    px: springValue<number>(0, { stiffness: 60, damping: 20 }),
    py: springValue<number>(0, { stiffness: 60, damping: 20 }),
    parallax: motionValue(0.5),
    tilt: motionValue(14),
    scroll: motionValue(0),
    calm: motionValue(0),
    center: motionValue({ x: 0, y: 0 }),
    origin: motionValue({ x: 0, y: 0 }),
    dpr: typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 3),
  };
}

/** One card's motion state. Placement values spring; interaction values are springs set by the stage's handlers. */
export type Rig = {
  id: string;
  x: MotionValue<number>;
  y: MotionValue<number>;
  rx: MotionValue<number>;
  ry: MotionValue<number>;
  rz: MotionValue<number>;
  s: MotionValue<number>;
  w: MotionValue<number>;
  h: MotionValue<number>;
  z: number;
  dx: number;
  dy: number;
  base: number;
  zBase: number;
  /** Entrance geometry 0 → 1 (springs past 1 a touch), opacity 0 → 1, caption 0 → 1. */
  enter: MotionValue<number>;
  fade: MotionValue<number>;
  cap: MotionValue<number>;
  /** Hover / focus: lift toward the viewer, turn to face, press. */
  lift: MotionValue<number>;
  face: MotionValue<number>;
  press: MotionValue<number>;
  /** Local tilt from the pointer inside the card, degrees. */
  lrx: MotionValue<number>;
  lry: MotionValue<number>;
  /** Glare position, 0 … 1 across the card. */
  gx: MotionValue<number>;
  gy: MotionValue<number>;
  /** Idle float, px and degrees. */
  fy: MotionValue<number>;
  fr: MotionValue<number>;
  zIndex: MotionValue<number>;
  engaged: { hover: boolean; focus: boolean; land: boolean };
  placed: boolean;
  /** Where the card was last drawn, in stage px (centre and size, with the perspective applied). */
  screen: { x: number; y: number; w: number; h: number; bottom: number };
  /** Derived styles. */
  transform: MotionValue<string>;
  alpha: MotionValue<number>;
  caption: MotionValue<string>;
  captionAlpha: MotionValue<number>;
  restAlpha: MotionValue<number>;
  glare: MotionValue<string>;
  arrow: MotionValue<string>;
  destroy: () => void;
};

const snap = (v: number, dpr: number) => Math.round(v * dpr) / dpr;

export function createRig(id: string, scene: Scene): Rig {
  const mv = (v: number) => motionValue(v);
  const r = {
    id,
    x: springValue<number>(0, SPRING.place),
    y: springValue<number>(0, SPRING.place),
    rx: springValue<number>(0, SPRING.place),
    ry: springValue<number>(0, SPRING.place),
    rz: springValue<number>(0, SPRING.place),
    s: springValue<number>(1, SPRING.place),
    w: mv(0),
    h: mv(0),
    z: 0,
    dx: 0,
    dy: 0,
    base: 1,
    zBase: 1,
    enter: mv(0),
    fade: mv(0),
    cap: mv(0),
    lift: springValue<number>(0, SPRING.face),
    face: springValue<number>(0, SPRING.face),
    press: springValue<number>(0, SPRING.press),
    lrx: springValue<number>(0, SPRING.local),
    lry: springValue<number>(0, SPRING.local),
    gx: springValue<number>(0.5, SPRING.glare),
    gy: springValue<number>(0.3, SPRING.glare),
    fy: mv(0),
    fr: mv(0),
    zIndex: mv(1),
    engaged: { hover: false, focus: false, land: false },
    placed: false,
    screen: { x: 0, y: 0, w: 0, h: 0, bottom: 0 },
  } as Omit<Rig, "transform" | "alpha" | "caption" | "captionAlpha" | "restAlpha" | "glare" | "arrow" | "destroy"> as Rig;

  // Every value is read on every call (no early returns), so transformValue subscribes to all of them.
  r.transform = transformValue(() => {
    const e = r.enter.get();
    const ie = 1 - e;
    const moving = 1 - scene.calm.get();
    const lift = r.lift.get() * moving;
    const rest = 1 - r.face.get() * moving;
    const press = r.press.get() * moving;
    const px = scene.px.get();
    const py = scene.py.get();
    const par = scene.parallax.get();
    const tilt = scene.tilt.get();
    const scr = scene.scroll.get();
    const bx = r.x.get();
    const by = r.y.get();
    const w = r.w.get();
    const h = r.h.get();
    const fy = r.fy.get();
    const fr = r.fr.get();
    const near = 0.4 + r.z;
    const c = scene.center.get();
    const o = scene.origin.get();
    // Dealt from 60 % of the way toward the headline, out of depth.
    const x = bx + px * 28 * near * par + r.dx * 40 * scr + (c.x - bx) * 0.6 * ie;
    const y = by + py * 20 * near * par + fy * rest + r.dy * 40 * scr + (c.y - by) * 0.6 * ie;
    const tz = 60 * lift - 400 * ie;
    const rotX = r.rx.get() * rest - py * tilt * 0.5 + r.lrx.get() * moving + 35 * ie;
    const rotY = r.ry.get() * rest + px * tilt * 0.5 + r.lry.get() * moving;
    const rotZ = (r.rz.get() + fr) * rest;
    const scale = r.s.get() * (1 + 0.04 * lift) * (1 - 0.03 * press) * (0.7 + 0.3 * e);
    // Remember where it lands on screen: the caption, the local tilt and the lightbox read it.
    const k = PERSPECTIVE / (PERSPECTIVE - tz);
    const sx = o.x + (x - o.x) * k;
    const sy = o.y + (y - o.y) * k;
    const sh = h * scale * k;
    r.screen = { x: sx, y: sy, w: w * scale * k, h: sh, bottom: sy + (sh / 2) * Math.cos((rotX * Math.PI) / 180) };
    return `translate3d(${(x - w / 2).toFixed(2)}px,${(y - h / 2).toFixed(2)}px,${tz.toFixed(2)}px) rotateX(${rotX.toFixed(3)}deg) rotateY(${rotY.toFixed(3)}deg) rotateZ(${rotZ.toFixed(3)}deg) scale(${scale.toFixed(4)})`;
  });
  r.alpha = transformValue(() => r.base * Math.min(1, r.fade.get()) * (1 - 0.2 * scene.scroll.get()));
  // A flat layer under the card: whole device pixels so the text stays crisp.
  r.caption = transformValue(() => {
    r.transform.get();
    const dpr = scene.dpr;
    return `translate3d(${snap(r.screen.x - CAPTION_W / 2, dpr)}px,${snap(r.screen.bottom + 12, dpr)}px,0)`;
  });
  r.captionAlpha = transformValue(() => Math.min(1, r.cap.get()) * (1 - 0.2 * scene.scroll.get()));
  r.restAlpha = transformValue(() => 1 - r.lift.get());
  r.glare = transformValue(() => {
    const w = r.w.get();
    const h = r.h.get();
    const d = Math.max(w, h) * 1.6;
    return `translate3d(${(r.gx.get() * w - d / 2).toFixed(1)}px,${(r.gy.get() * h - d / 2).toFixed(1)}px,0)`;
  });
  r.arrow = transformValue(() => `translate3d(${((r.lift.get() - 1) * 8).toFixed(2)}px,0,0)`);

  // Back to its own depth once it has settled out of a hover.
  const stopZ = r.lift.on("change", (v) => {
    const { hover, focus, land } = r.engaged;
    if (v < 0.04 && !hover && !focus && !land && r.zIndex.get() !== r.zBase) r.zIndex.set(r.zBase);
  });
  r.destroy = () => {
    stopZ();
    for (const v of [r.transform, r.alpha, r.caption, r.captionAlpha, r.restAlpha, r.glare, r.arrow]) v.destroy();
  };
  return r;
}

/** Moves a rig to a placement: springs when it is already on stage, jumps otherwise. */
export function placeRig(r: Rig, p: Placement, animate: boolean) {
  const set = (v: MotionValue<number>, to: number) => (animate ? v.set(to) : v.jump(to));
  set(r.x, p.x);
  set(r.y, p.y);
  set(r.rx, p.rotX);
  set(r.ry, p.rotY);
  set(r.rz, p.rotZ);
  set(r.s, p.scale);
  r.w.set(p.w);
  r.h.set(p.h);
  r.z = p.z;
  r.dx = p.dx;
  r.dy = p.dy;
  r.base = p.opacity;
  r.zBase = p.zIndex;
  const { hover, focus, land } = r.engaged;
  if (!hover && !focus && !land) r.zIndex.set(p.zIndex);
  r.placed = true;
}

/** True when the card is hovered, focused (keyboard) or landing from the lightbox. */
export function engage(r: Rig, kind: keyof Rig["engaged"], on: boolean) {
  r.engaged[kind] = on;
  const { hover, focus, land } = r.engaged;
  const lifted = hover || focus;
  if (lifted || land) r.zIndex.set(100);
  r.lift.set(lifted ? 1 : 0);
  r.face.set(lifted || land ? 1 : 0);
  if (!hover) {
    r.lrx.set(0);
    r.lry.set(0);
  }
}
