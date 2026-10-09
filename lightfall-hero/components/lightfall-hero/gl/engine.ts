/**
 * The render loop, as a plain controller (no React): clocks, the pointer's spring, block heartbeats, pulses, the
 * exposure ramps and adaptive quality. LightfallCanvas creates one and feeds it; it writes the uniform store and
 * draws. Nothing here allocates per frame.
 */
import type { LightfallQuality } from "../types";
import type { Look } from "./palettes";
import { buildLanes, laneCounts } from "./lanes";
import { createRenderer, type AnyCanvas, type Renderer } from "./renderer";
import { applyLook, createUniforms, prunePulses, pushPulse } from "./uniforms";

export type EngineConfig = {
  intensity: number;
  density: number;
  speed: number;
  horizon: number;
  columnWidth: number;
  /** Column centre, fraction of the width. */
  center: number;
  grid: boolean;
  finality: boolean;
  quality: LightfallQuality;
  reducedMotion: boolean;
  /** Low battery, reduced data, or the viewer's "Reduce effects": lower resolution, no bloom, slower. */
  reduceEffects: boolean;
  /** Phone layout: fewer lanes, a lower resolution, a shorter bloom chain. */
  compact: boolean;
};

export const DEFAULT_CONFIG: EngineConfig = {
  intensity: 0.7,
  density: 0.6,
  speed: 1,
  horizon: 0.57,
  columnWidth: 0.34,
  center: 0.5,
  grid: true,
  finality: true,
  quality: "auto",
  reducedMotion: false,
  reduceEffects: false,
  compact: false,
};

/**
 * Adaptive quality steps: the scene's resolution in CSS pixels (never above the canvas's own) and the bloom chain's
 * length. The scene is soft light, so CSS-pixel resolution loses nothing visible; the composite (grain, dither) always
 * runs at the canvas's full resolution. Level 1 is where "auto" starts.
 */
export const LEVELS = [
  { scale: 1.5, mips: 5 },
  { scale: 1, mips: 5 },
  { scale: 0.85, mips: 4 },
  { scale: 0.7, mips: 4 },
  { scale: 0.55, mips: 3 },
] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/**
 * A block settling, t seconds after it began: lanes speed up (×2.2) and draw in over 500 ms; a bar flashes at the
 * horizon for 120 ms while a ring sweeps the floor; then everything relaxes over 900 ms. A heartbeat, not an alarm.
 */
export function blockEnvelope(t: number) {
  if (!(t >= 0) || t > 1.6) return { converge: 0, speed: 1, flash: 0, ring: -1 };
  const converge = smooth(t / 0.5) * (1 - smooth((t - 0.5) / 0.9));
  const ft = t - 0.5;
  const flash = ft < 0 ? 0 : ft < 0.12 ? smooth(ft / 0.03) : Math.exp(-(ft - 0.12) * 20);
  // The ring accelerates toward the viewer, like anything crossing a floor in perspective.
  const rp = ft / 0.38;
  const ring = rp >= 0 && rp <= 1 ? rp * rp * (0.4 + 0.6 * rp) : -1;
  return { converge, speed: 1 + 1.2 * converge, flash, ring };
}

export type EngineEvents = {
  /** The block's flash: the moment the DOM should tick its counters. */
  onBlock?: () => void;
  onFirstFrame?: () => void;
  onLost?: () => void;
  onRestored?: () => void;
  onError?: (error: unknown) => void;
};

export type Engine = ReturnType<typeof createEngine>;

export function createEngine(canvas: AnyCanvas, events: EngineEvents = {}) {
  let r: Renderer = createRenderer(canvas);
  const u = createUniforms();
  const cfg: EngineConfig = { ...DEFAULT_CONFIG };
  let cssW = 1;
  let cssH = 1;
  let dpr = 1;
  let disposed = false;

  // Running state: drawn only while visible, wanted, and the context is alive.
  let raf = 0;
  let visible = true;
  let wanted = true;
  let lost = false;
  let firstFrame = false;
  let lastT = 0;
  // A frozen frame (posters, visual tests): every clock pinned, the same picture each frame.
  let frozen: number | null = null;

  // Clocks. The lane clock starts far along so the first frame is already full of streaks.
  u.laneTime = 60 + Math.random() * 300;
  let fade = 0;
  let fadeRate = 1 / 1.2;

  // Pointer: a damped spring for parallax (stiffness 60, damping 18), an eased lamp.
  const sp = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };
  let lampX = 0;
  let lampY = 0;
  let lamp = 0;
  let lampTarget = 0;
  let scroll = 0;
  let scrollEased = 0;

  let blockAt = -100;
  let blockFired = true;

  // Adaptive quality.
  let level = 1;
  const dts = new Float32Array(60);
  let dtN = 0;
  let dtI = 0;
  let dtSum = 0;
  let sinceChange = 0;
  let smoothFor = 0;
  let upAt = -1e9;
  let upBlockedUntil = 0;

  const laneData = buildLanes([0, 0, 0]);
  let laneKey = "";
  function applyLanes() {
    const counts = laneCounts(cfg.density, cfg.compact);
    const key = counts.join();
    u.lanes.set(counts);
    if (key === laneKey) return;
    laneKey = key;
    r.setLanes(buildLanes(counts, laneData));
  }

  let canvasDpr = 1;
  function applyQuality() {
    const fixed = cfg.quality === "low" ? 4 : cfg.quality === "medium" ? 2 : cfg.quality === "high" ? 0 : null;
    if (fixed !== null) level = fixed;
    const step = LEVELS[level];
    let scale: number = step.scale;
    let mips: number = step.mips;
    if (cfg.compact) {
      scale = Math.min(scale, 0.6);
      mips = Math.min(mips, 3);
    }
    if (cfg.reduceEffects) {
      scale = Math.min(scale, 0.5);
      mips = 0;
    }
    const cap = cfg.quality === "high" ? 2 : cfg.quality === "low" ? 1 : 1.5;
    canvasDpr = Math.min(dpr, cap);
    r.setQuality(Math.min(1, scale / canvasDpr), mips);
    u.bloomOn = mips > 0;
    r.resize(cssW * canvasDpr, cssH * canvasDpr, cssH);
    sinceChange = 0;
    dtN = dtI = dtSum = 0;
  }

  function govern(dtMs: number, now: number) {
    if (dtN < 60) dtN++;
    else dtSum -= dts[dtI];
    dts[dtI] = dtMs;
    dtSum += dtMs;
    dtI = (dtI + 1) % 60;
    sinceChange++;
    if (cfg.quality !== "auto" || sinceChange < 60) return;
    const avg = dtSum / dtN;
    let min = Infinity;
    for (let i = 0; i < dtN; i++) min = Math.min(min, dts[i]);
    if (avg > 18.5 && level < LEVELS.length - 1) {
      // Too slow: step down. If we just stepped up, that was a mistake: stay put for 30 s.
      if (now - upAt < 5000) upBlockedUntil = now + 30000;
      level++;
      applyQuality();
    } else if (avg < Math.max(min, 6.9) * 1.12 && level > 0 && now > upBlockedUntil) {
      // Every frame on time for 3 s: try a step up.
      smoothFor += dtMs;
      if (smoothFor > 3000) {
        smoothFor = 0;
        upAt = now;
        level--;
        applyQuality();
      }
    } else {
      smoothFor = 0;
    }
  }

  function frame(now: number) {
    raf = 0;
    if (disposed || lost || !visible || !wanted) return;
    raf = requestAnimationFrame(frame);
    const dtMs = lastT ? Math.min(100, now - lastT) : 16.7;
    lastT = now;
    const dt = dtMs / 1000;
    let ready = false;
    try {
      ready = r.ready();
    } catch (e) {
      stop();
      events.onError?.(e);
      return;
    }
    if (!ready) return;

    u.clock = frozen ?? u.clock + dt;
    const rm = cfg.reducedMotion;

    // Block heartbeat.
    const env = rm ? blockEnvelope(-1) : blockEnvelope(u.clock - blockAt);
    if (!blockFired && u.clock - blockAt >= 0.5) {
      blockFired = true;
      events.onBlock?.();
    }

    // Scroll: eased, so wheel steps glide.
    scrollEased += (scroll - scrollEased) * (1 - Math.exp(-dt * 10));
    const sc = rm ? 0 : scrollEased;

    // Lane clock: every speed change is integrated, so streaks accelerate instead of jumping.
    const mul = cfg.speed * (rm ? 0.15 : 1) * (cfg.reduceEffects ? 0.6 : 1) * (1 + 1.5 * sc) * env.speed;
    u.laneTime = frozen ?? u.laneTime + dt * mul;

    // Pointer spring, in small steps so a long frame can't make it overshoot.
    const steps = Math.max(1, Math.ceil(dt / 0.016));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      sp.vx += (60 * (sp.tx - sp.x) - 18 * sp.vx) * h;
      sp.vy += (60 * (sp.ty - sp.y) - 18 * sp.vy) * h;
      sp.x += sp.vx * h;
      sp.y += sp.vy * h;
    }
    lamp += (lampTarget - lamp) * (1 - Math.exp(-dt * 4));

    // Geometry. Portrait screens raise the horizon (0.5 at aspect 0.8, ~0.38 on a phone) so the column and its knee
    // stay visible above copy that sits low.
    const aspect = cssW / cssH;
    const portrait = aspect < 0.8 ? Math.min(cfg.horizon, 0.5 - (0.8 - aspect) * 0.35) : cfg.horizon;
    u.horizon = portrait + sp.y * 0.012 - 0.08 * sc;
    u.cx = cfg.center + sp.x * 0.03;
    u.shift[0] = sp.x * 0.01;
    u.shift[1] = sp.x * 0.02;
    u.shift[2] = sp.x * 0.035;
    u.colW = cfg.columnWidth;
    u.converge = env.converge;
    u.flash = env.flash;
    u.ring = env.ring;
    u.grid = cfg.grid ? 0.025 : 0;
    u.finality = cfg.finality ? 1 : 0;

    // Lamp: height units, from the top.
    u.pointer[0] = (lampX / cssH) || 0;
    u.pointer[1] = (lampY / cssH) || 0;
    u.pointer[2] = rm ? 0 : lamp;

    // Exposure: intensity sets it (0.7 is the tuned default), scrolling away dims it, ramps fade it in.
    fade = frozen !== null ? 1 : Math.min(1, fade + dt * fadeRate);
    const ease = 1 - (1 - fade) ** 3;
    const k = clamp01(cfg.intensity);
    u.exposure = 2 ** ((k - 0.7) * 2.2 - 0.6 * sc) * 0.82 * ease;
    u.bloom = (0.8 + 1.0 * k) * (1 - 0.65 * u.light);
    u.gain = 1;
    u.seed = frozen !== null ? 0 : (u.seed + 7.123) % 911;
    prunePulses(u, u.clock);

    govern(dtMs, now);
    r.render(u);
    if (!firstFrame) {
      firstFrame = true;
      events.onFirstFrame?.();
    }
  }

  function start() {
    if (raf || disposed || lost || !visible || !wanted) return;
    lastT = 0;
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    stop();
    events.onLost?.();
  };
  const onRestored = () => {
    try {
      r = createRenderer(canvas);
      laneKey = "";
      applyLanes();
      lost = false;
      firstFrame = false;
      fade = 0;
      fadeRate = 1 / 0.6;
      applyQuality();
      events.onRestored?.();
      start();
    } catch (e) {
      events.onError?.(e);
    }
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  return {
    uniforms: u,
    configure(c: Partial<EngineConfig>) {
      const quality = c.quality !== undefined && c.quality !== cfg.quality;
      const effects = c.reduceEffects !== undefined && c.reduceEffects !== cfg.reduceEffects;
      const compact = c.compact !== undefined && c.compact !== cfg.compact;
      Object.assign(cfg, c);
      if (quality) level = cfg.quality === "auto" ? 1 : level;
      if (quality || effects || compact) applyQuality();
      applyLanes();
    },
    setLook(look: Look, light: number) {
      applyLook(u, look, light);
    },
    resize(w: number, h: number, ratio: number) {
      cssW = Math.max(1, w);
      cssH = Math.max(1, h);
      dpr = ratio || 1;
      applyQuality();
      // Draw at once so a resize never shows a stretched frame.
      if (firstFrame && !lost && r.ready()) r.render(u);
    },
    /** x: fraction of the width (0..1). */
    pulse(strength = 1, x = cfg.center) {
      if (cfg.reducedMotion) return;
      const aspect = cssW / cssH;
      pushPulse(u, x * aspect, u.clock, strength, Math.random());
    },
    block() {
      if (cfg.reducedMotion || !raf) {
        events.onBlock?.();
        return;
      }
      blockAt = u.clock;
      blockFired = false;
    },
    /** nx, ny in -1..1 for the parallax; px, py in CSS pixels from the canvas's corner for the lamp. */
    pointer(nx: number, ny: number, px: number, py: number, lit: boolean) {
      sp.tx = cfg.reducedMotion ? 0 : nx;
      sp.ty = cfg.reducedMotion ? 0 : ny;
      lampX = px;
      lampY = py;
      lampTarget = lit ? 1 : 0;
    },
    /** The content block in CSS pixels from the canvas's corner: the lamp stays off it. */
    setMask(x0: number, y0: number, x1: number, y1: number) {
      u.mask[0] = x0 / cssH;
      u.mask[1] = y0 / cssH;
      u.mask[2] = x1 / cssH;
      u.mask[3] = y1 / cssH;
    },
    setScroll(p: number) {
      scroll = clamp01(p);
    },
    setVisible(v: boolean) {
      if (v === visible) return;
      visible = v;
      if (v) {
        // Back in view: a 300 ms ramp from a dimmer frame, never a pop.
        fade = Math.min(fade, 0.55);
        fadeRate = 1 / 0.3;
        start();
      } else stop();
    },
    pause() {
      wanted = false;
      stop();
    },
    resume() {
      if (wanted) return;
      wanted = true;
      fade = Math.min(fade, 0.55);
      fadeRate = 1 / 0.3;
      start();
    },
    start,
    /** Pins every clock at `t` seconds (null: run again). For posters and visual tests. */
    freeze(t: number | null) {
      frozen = t;
      if (t !== null) {
        sp.x = sp.y = sp.vx = sp.vy = sp.tx = sp.ty = 0;
        lamp = lampTarget = 0;
        u.pulseCount = 0;
        blockAt = -100;
      }
    },
    fps: () => (dtN && dtSum ? 1000 / (dtSum / dtN) : 0),
    /** The scene's resolution as a fraction of the canvas's. */
    gpuMs: () => r.gpuMs(),
    scale: () => Math.min(1, (cfg.reduceEffects ? Math.min(0.5, LEVELS[level].scale) : cfg.compact ? Math.min(0.6, LEVELS[level].scale) : LEVELS[level].scale) / canvasDpr),
    get float() {
      return r.float;
    },
    dispose() {
      disposed = true;
      stop();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      r.dispose(true);
    },
  };
}
