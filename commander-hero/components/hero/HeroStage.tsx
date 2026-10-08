"use client";

import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import type * as Engine from "./engine";
import type { StageManifest } from "./engine/manifest";
import { useGaze, type GazeHandle } from "./GazeProvider";
import type { HeroConfig, MotionConfig } from "./hero-config";

type Props = {
  manifest: StageManifest;
  poster: { intro: string; neutral: string; width: number; height: number; blurDataURL: string };
  motion: MotionConfig;
  gazeTable: HeroConfig["gaze"]["table"];
  frameMemoryMB: HeroConfig["frameMemoryMB"];
  /** Slow dust in the light, desktop only. */
  motes?: boolean;
};

const REDUCE = "(prefers-reduced-motion: reduce)";

function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCE);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );
}

/** Eighteen motes, placed the same way on the server and in the browser. */
const MOTES = Array.from({ length: 18 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return {
    "--x": `${(38 + r(1) * 58).toFixed(1)}%`,
    "--y": `${(8 + r(2) * 78).toFixed(1)}%`,
    "--s": `${(2 + r(3) * 4).toFixed(1)}px`,
    "--o": (0.25 + r(4) * 0.45).toFixed(2),
    "--d": `${(14 + r(5) * 16).toFixed(1)}s`,
    "--delay": `${(-r(6) * 30).toFixed(1)}s`,
    "--dx": `${(-40 + r(7) * 80).toFixed(0)}px`,
    "--dy": `${(-90 - r(8) * 120).toFixed(0)}px`,
  } as CSSProperties;
});

export function HeroStage({ manifest, poster, motion, gazeTable, frameMemoryMB, motes = true }: Props) {
  const gaze = useGaze();
  const reduced = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { heroRef, register } = gaze;

  useEffect(() => {
    if (reduced) return;
    const hero = heroRef.current;
    const stage = stageRef.current;
    const inner = innerRef.current;
    const frame = frameRef.current;
    const canvas = canvasRef.current;
    if (!hero || !stage || !inner || !frame || !canvas) return;
    let disposed = false;
    let teardown: (() => void) | undefined;
    import("./engine")
      .then((engine) => {
        if (disposed) return;
        teardown = run(engine, { manifest, motion, gazeTable, frameMemoryMB, hero, stage, inner, frame, canvas, register });
      })
      .catch(() => {
        /* The poster stays: the hero is complete without the scrub. */
      });
    return () => {
      disposed = true;
      teardown?.();
    };
  }, [reduced, manifest, motion, gazeTable, frameMemoryMB, heroRef, register]);

  return (
    <div ref={stageRef} className="cmd-stage">
      <div ref={innerRef} className="cmd-stage-inner">
        <div ref={frameRef} className="cmd-frame">
          {/* A plain <picture>: the reduced-motion still needs no script, and it installs in any React project. The
              blurred placeholder sits behind the image until it arrives, and fades with it. */}
          <picture className="cmd-poster">
            <source media={REDUCE} srcSet={poster.neutral} />
            {/* The Commander is decorative: the copy says everything he does. */}
            <img
              src={poster.intro}
              width={poster.width}
              height={poster.height}
              alt=""
              loading="eager"
              decoding="async"
              fetchPriority="high"
              style={{ backgroundImage: `url("${poster.blurDataURL}")`, backgroundSize: "cover" }}
            />
          </picture>
        </div>
        <canvas ref={canvasRef} className="cmd-canvas" aria-hidden="true" />
        <div className="cmd-frame" aria-hidden="true">
          <div className="cmd-ember" />
        </div>
      </div>
      <div className="cmd-atmos" aria-hidden="true">
        <div className="cmd-spot" />
        <div className="cmd-vignette" />
        {motes && (
          <div className="cmd-motes">
            {MOTES.map((style, i) => (
              <span key={i} className="cmd-mote" style={style} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------

type Env = {
  manifest: StageManifest;
  motion: MotionConfig;
  gazeTable: HeroConfig["gaze"]["table"];
  frameMemoryMB: HeroConfig["frameMemoryMB"];
  hero: HTMLElement;
  stage: HTMLElement;
  inner: HTMLElement;
  frame: HTMLElement;
  canvas: HTMLCanvasElement;
  register: (h: GazeHandle | null) => void;
};

type NetworkInformationLike = { saveData?: boolean; effectiveType?: string };
type NavigatorLike = Navigator & { connection?: NetworkInformationLike; deviceMemory?: number };

/** Wires the engine to the page. Returns the teardown. */
function run(engine: typeof Engine, env: Env): () => void {
  const { manifest, motion, hero, stage, inner, frame, canvas, register } = env;
  const content = hero.querySelector<HTMLElement>("[data-cmd-parallax]");
  const spot = stage.querySelector<HTMLElement>(".cmd-spot");
  const nav = navigator as NavigatorLike;
  const connection = nav.connection;
  const hints = {
    viewportWidth: window.innerWidth,
    devicePixelRatio: window.devicePixelRatio || 1,
    saveData: connection?.saveData,
    effectiveType: connection?.effectiveType,
  };
  const set = engine.chooseSet(hints);
  const touch = !window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const crossfade = motion.crossfade === "auto" ? (navigator.hardwareConcurrency || 8) > 4 : motion.crossfade;

  let renderer: Engine.FrameRenderer;
  try {
    renderer = new engine.FrameRenderer(canvas, manifest, { maxDpr: touch ? 1.5 : 2, crossfade });
  } catch {
    return () => {};
  }
  const crop = manifest.sets[set].crop;
  const params = new URLSearchParams(window.location.search);
  const lruSize =
    Number(params.get("frames")) ||
    engine.frameBudget({
      count: manifest.count,
      frameBytes: crop.width * crop.height * 4,
      deviceMemory: nav.deviceMemory,
      budgetsMB: env.frameMemoryMB,
    });
  const store = new engine.FrameStore({
    manifest,
    set,
    lruSize,
    sparse: engine.isSparse(hints),
    first: [manifest.posterFrame],
  });

  // Cached geometry: read on resize, never per frame.
  let heroLeft = 0;
  let heroWidth = 1;
  let heroTop = 0; // document coordinates
  let heroHeight = 1;
  let stageLeft = 0;
  let stageTop = 0; // document coordinates
  let stageWidth = 1;
  let stageHeight = 1;
  let scrollY = window.scrollY;

  // Atmosphere follows the pointer on its own soft spring.
  let px = 0;
  let pxTarget = 0;
  let mx = 0.62;
  let my = 0.38;
  let mxTarget = mx;
  let myTarget = my;
  let lastT = 0;
  let written = "";

  let live = false;
  let inView = false;

  const controller = new engine.GazeController({
    count: manifest.count,
    neutral: manifest.neutralFrame,
    start: manifest.posterFrame,
    direction: manifest.direction,
    mode: touch ? "touch" : "pointer",
    scrollFrom: motion.scrollFrom,
    motion: {
      stiffness: motion.stiffness,
      idleAfterMs: motion.idleAfterMs,
      patrolPeriodMs: motion.patrolPeriodMs,
      patrolAmplitude: motion.patrolAmplitude,
      nodDepth: motion.nodDepth,
      nodMs: motion.nodMs,
      tiltRange: motion.tiltRange,
    },
    onUpdate(position, velocity) {
      store.setFocus(position, velocity >= 0 ? 1 : -1);
      if (live) renderer.render(position, store);
      if (touch) return;
      const now = performance.now();
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
      lastT = now;
      const a = 1 - Math.exp(-dt * 5);
      px += (pxTarget - px) * a;
      mx += (mxTarget - mx) * a;
      my += (myTarget - my) * a;
      const shift = (px * motion.parallaxPx).toFixed(2);
      const key = `${shift}|${mx.toFixed(3)}|${my.toFixed(3)}`;
      if (key === written) return;
      written = key;
      inner.style.transform = `translate3d(${shift}px,0,0)`;
      if (content) content.style.transform = `translate3d(${((-px * motion.parallaxPx) / 2).toFixed(2)}px,0,0)`;
      // The spotlight is a fixed disc moved by transform: no repaint, no restyle.
      if (spot) spot.style.transform = `translate3d(${(mx * stageWidth).toFixed(1)}px,${(my * stageHeight).toFixed(1)}px,0)`;
    },
  });

  const measure = () => {
    scrollY = window.scrollY;
    const hr = hero.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();
    const fr = frame.getBoundingClientRect();
    heroLeft = hr.left;
    heroWidth = Math.max(1, hr.width);
    heroTop = hr.top + scrollY;
    heroHeight = Math.max(1, hr.height);
    stageLeft = sr.left;
    stageTop = sr.top + scrollY;
    stageWidth = Math.max(1, sr.width);
    stageHeight = Math.max(1, sr.height);
    renderer.resize(cr.width, cr.height, { x: fr.left - cr.left, y: fr.top - cr.top, width: fr.width, height: fr.height }, window.devicePixelRatio || 1);
    controller.setGeometry({
      heroTop,
      heroHeight,
      viewportHeight: window.innerHeight,
      eyeY: fr.top - hr.top + manifest.focal.y * fr.height,
      table: env.gazeTable === "auto" ? null : env.gazeTable,
      scrollStart: heroTop,
      scrollEnd: heroTop + Math.max(heroHeight - window.innerHeight, heroHeight * 0.5),
    });
    controller.setScroll(scrollY, false);
    if (live) renderer.render(controller.position, store);
  };

  const sync = () => controller.setActive(live && inView && !document.hidden);

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const y = e.clientY + scrollY;
    // The picks hang a little below the hero: they count as inside.
    const inside = y >= heroTop && y <= heroTop + heroHeight + 60 && e.clientX >= heroLeft && e.clientX <= heroLeft + heroWidth;
    controller.setPointer(inside ? e.clientY : null);
    if (!inside) {
      pxTarget = 0;
      return;
    }
    pxTarget = Math.max(-1, Math.min(1, ((e.clientX - heroLeft) / heroWidth - 0.5) * 2));
    mxTarget = (e.clientX - stageLeft) / stageWidth;
    myTarget = (y - stageTop) / stageHeight;
  };
  const onPointerLeave = () => {
    controller.setPointer(null);
    pxTarget = 0;
  };
  const onScroll = () => {
    scrollY = window.scrollY;
    controller.setScroll(scrollY);
  };

  // Device tilt, only where it needs no permission prompt (Android Chrome); re-centred slowly round the way the phone is held.
  let rest: number | null = null;
  const onTilt = (e: DeviceOrientationEvent) => {
    if (e.beta === null) return;
    rest = rest === null ? e.beta : rest + (e.beta - rest) * 0.004;
    controller.setTilt((e.beta - rest) / 18);
  };
  const orientation = (window as Window & { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent;
  const tilt = touch && orientation !== undefined && typeof orientation.requestPermission !== "function";

  const io = new IntersectionObserver(
    ([entry]) => {
      inView = entry.isIntersecting;
      sync();
    },
    { threshold: 0 },
  );
  const ro = new ResizeObserver(() => measure());

  const intro = () => {
    const at = (selector: string) => {
      const el = hero.querySelector(selector);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return controller.frameFor(r.top + r.height / 2 - hero.getBoundingClientRect().top);
    };
    const headline = at("[data-cmd-gaze='headline']");
    const picks = at("[data-cmd-gaze='picks']");
    const total = motion.introMs;
    const keys: Engine.Keyframe[] = [{ at: 0, frame: manifest.posterFrame }];
    if (headline !== null) keys.push({ at: Math.round(total * 0.2), frame: headline });
    if (picks !== null) keys.push({ at: Math.round(total * 0.55), frame: picks });
    void controller.play(keys, { holdMs: Math.round(total * 0.45) });
  };

  store.on("progress", () => {
    hero.style.setProperty("--cmd-load", store.progress.toFixed(3));
    if (store.progress >= 1) hero.setAttribute("data-cmd-loaded", "");
  });
  store.on("ready", () => {
    measure();
    live = true;
    renderer.render(controller.position, store);
    hero.setAttribute("data-cmd-state", "live");
    sync();
    intro();
  });

  register({
    setTarget: (id, y) => controller.setTarget(id, y),
    clearTarget: (id) => controller.clearTarget(id),
    nod: () => void controller.nod(),
  });

  // ?debug exposes the engine for inspection and tests.
  if (params.has("debug")) {
    (window as Window & { __commander?: unknown }).__commander = { store, controller, renderer, set, lruSize };
  }

  measure();
  io.observe(stage);
  ro.observe(stage);
  ro.observe(hero);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", sync);
  if (tilt) window.addEventListener("deviceorientation", onTilt, { passive: true });
  store.start();

  return () => {
    register(null);
    io.disconnect();
    ro.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", measure);
    document.removeEventListener("visibilitychange", sync);
    if (tilt) window.removeEventListener("deviceorientation", onTilt);
    controller.dispose();
    store.dispose();
    inner.style.transform = "";
    if (content) content.style.transform = "";
    hero.removeAttribute("data-cmd-state");
    hero.removeAttribute("data-cmd-loaded");
    hero.style.removeProperty("--cmd-load");
  };
}
