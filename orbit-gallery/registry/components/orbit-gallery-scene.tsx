"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { gsap } from "gsap";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import { Color, Vector3, type PointLight } from "three";
import { Cards, INTRO_SECONDS, type CardsConfig, type CardsHandle, type SceneShared } from "@/components/orbit-gallery-cards";
import { TextureCache } from "@/components/orbit-gallery-textures";
import { Effects } from "@/components/orbit-gallery-effects";
import { FLOOR_Y, ReflectiveGrid } from "@/components/orbit-gallery-floor";
import type { CursorBridge } from "@/components/orbit-gallery-cursor";
import type { OrbitStore } from "@/components/orbit-gallery-store";
import { damp } from "@/components/orbit-gallery-layouts";
import { CameraRig, FOV } from "@/components/orbit-gallery-camera-rig";
import type { EffectsPreset, FloorMode, QualityMode } from "@/components/orbit-gallery-types";

// ── from package/src/Scene.tsx ───────────────────────────────────────────────────────────────────────────────────────

/**
 * Exponential fog density (brief: ≈ 0.045). Distant cards and the floor's horizon dissolve into the background;
 * on paper, fog lightens what it touches, so it is thinner there.
 */
const FOG_DENSITY = 0.05;
const FOG_DENSITY_LIGHT = 0.032;
/**
 * The quality governor averages frame rates over MONITOR_ITERATIONS windows of MONITOR_MS: about 1.2 s, so a
 * machine that can't keep up steps down during or just after the intro rather than mid-browse. Each step rebuilds
 * the effect chain's shader, a one-off hitch.
 */
const MONITOR_MS = 200;
const MONITOR_ITERATIONS = 6;
/**
 * Below the lower bound (fps) quality steps down, above the upper it steps back up. Wide, so a busy moment on the
 * machine doesn't cost the reflections for good.
 */
const MONITOR_BOUNDS: [number, number] = [32, 55];
/** Largest device pixel ratio per quality tier (low, medium, high). */
const TIER_DPR = [1, 1.5, 2] as const;
/** Reflection texture size per tier. */
const TIER_REFLECTION = [512, 512, 1024] as const;
/** Largest texture side per tier. */
const TIER_TEXTURE = [1024, 2048, 2048] as const;
/** The key light hangs this far above and in front of the active card, lighting the floor beneath it. */
const KEY_OFFSET = new Vector3(0, 1.5, 1.3);
const KEY_INTENSITY_DARK = 5;
const KEY_INTENSITY_LIGHT = 2.2;
// No environment map: drei's <Environment> (the brief's "city" preset at 0.25, for reflections only) costs a 3.3 s
// first frame on Windows' D3D backend (PMREM pre-filtering) and downloads its HDR from a CDN. The floor's
// reflections come from the reflector itself; the hemisphere and key lights do the rest.

export type SceneProps = {
  store: OrbitStore;
  cards: Omit<CardsConfig, "eager" | "defocus">;
  floor: FloorMode;
  effects: EffectsPreset;
  quality: QualityMode;
  /** The stage element has keyboard focus that should be shown. */
  focusVisible: MutableRefObject<boolean>;
  /** Called with the active card's accent whenever it changes (the overlay tints its progress arc with it). */
  onAccent?: (accent: string) => void;
  /** Called once the first frame is on screen. */
  onReady?: () => void;
  /** The custom cursor reads the hovered card's screen position from here. */
  bridge?: CursorBridge;
};

/** The WebGL stage. Loaded lazily by OrbitGallery, after mount and only when WebGL is available. */
export default function Scene(props: SceneProps) {
  const background = props.cards.tokens.background;
  const tier = initialTier(props.quality);
  return (
    <Canvas
      className="og-canvas"
      flat
      // Nothing is drawn until every shader has compiled (see SceneContents): the first frame then costs no compile.
      frameloop="never"
      dpr={[1, TIER_DPR[tier]!]}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: FOV, near: 0.1, far: 120, position: [0, 0.42, 5.2] }}
      onCreated={({ gl }) => gl.setClearColor(background)}
      aria-hidden
    >
      <SceneContents {...props} />
    </Canvas>
  );
}

/** A first guess before any frame has been measured: phones and small machines start one tier down. */
function initialTier(quality: QualityMode): number {
  if (quality === "high") return 2;
  if (quality === "low") return 0;
  if (typeof navigator === "undefined") return 2;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const small = (nav.deviceMemory !== undefined && nav.deviceMemory <= 4) || (nav.hardwareConcurrency || 8) <= 4;
  const touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
  return small || touch ? 1 : 2;
}

function SceneContents({ store, cards, floor, effects, quality, focusVisible, onAccent, onReady, bridge }: SceneProps) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const [ready, setReady] = useState(false);

  // With window.__ORBIT_GALLERY_DEBUG__ set, the renderer is reachable for checks (renderer.info in a memory audit).
  useEffect(() => {
    if (!isDebug()) return;
    const w = window as Window & { __ORBIT_GALLERY__?: unknown };
    w.__ORBIT_GALLERY__ = { gl, store };
    return () => {
      delete w.__ORBIT_GALLERY__;
    };
  }, [gl, store]);

  // Compile every material in parallel, off the main thread where the browser can (KHR_parallel_shader_compile),
  // then start the frame loop. Compiling inside the first frame instead blocked the page for 100–400 ms.
  useEffect(() => {
    let live = true;
    const t0 = performance.now();
    const start = () => {
      if (!live) return;
      debug("compiled in", Math.round(performance.now() - t0), "ms");
      setFrameloop("always");
    };
    const compile = (gl as typeof gl & { compileAsync?: (s: typeof scene, c: typeof camera) => Promise<unknown> }).compileAsync;
    if (compile) compile.call(gl, scene, camera).then(start, start);
    else start();
    return () => {
      live = false;
    };
  }, [gl, scene, camera, setFrameloop]);
  const size = useThree((s) => s.size);
  const setDpr = useThree((s) => s.setDpr);
  const [tier, setTier] = useState(() => initialTier(quality));
  const cache = useMemo(() => new TextureCache(gl, TIER_TEXTURE[initialTier(quality)]!), [gl, quality]);
  useEffect(() => () => cache.dispose(), [cache]);
  useEffect(() => {
    cache.maxSize = TIER_TEXTURE[tier]!;
    setDpr(Math.min(TIER_DPR[tier]!, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));
  }, [tier, cache, setDpr]);

  const handle = useRef<CardsHandle | null>(null);
  const shared = useMemo<SceneShared>(
    () => ({
      speed: 0,
      speedNorm: 0,
      activePosition: new Vector3(),
      activeAccent: new Color(1, 1, 1),
      focusDistance: 5,
      focusVisible: false,
      hoveredKey: null,
    }),
    [],
  );
  const background = useMemo(() => new Color(cards.tokens.background), [cards.tokens.background]);
  const lastAccent = useRef("");
  const started = useRef(false);
  const key = useRef<PointLight>(null);

  // Taps are resolved synchronously against the cards as they are drawn.
  useEffect(() => {
    const canvas = gl.domElement;
    store.setPicker((clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const hit = handle.current?.pick(((clientX - rect.left) / rect.width) * 2 - 1, -(((clientY - rect.top) / rect.height) * 2 - 1));
      return hit ? { item: hit.item } : null;
    });
    return () => store.setPicker(null);
  }, [gl, store]);

  // The physics first, then GPU uploads, every frame.
  useFrame((_, dt) => {
    store.step(dt);
    cache.uploadPending();
    shared.focusVisible = focusVisible.current;
  }, -2);

  // After the cards have moved this frame (same priority, registered after them: a parent subscribes after its
  // children): hover, the key light, the accent. No positive priorities anywhere: those would take rendering over
  // from R3F and from the effect composer.
  useFrame((_, dt) => {
    const m = store.motion;
    const s = store.getState();
    if (key.current) {
      const target = shared.activePosition;
      key.current.position.x = damp(key.current.position.x, target.x + KEY_OFFSET.x, 6, dt);
      key.current.position.z = damp(key.current.position.z, target.z + KEY_OFFSET.z, 6, dt);
      // Mostly white, with a hint of the active card's colour.
      KEY_TINT.copy(WHITE).lerp(shared.activeAccent, KEY_ACCENT_SHARE);
      key.current.color.lerp(KEY_TINT, 1 - Math.exp(-3 * dt));
    }
    const accent = `#${shared.activeAccent.getHexString()}`;
    if (accent !== lastAccent.current) {
      lastAccent.current = accent;
      onAccent?.(accent);
    }
    if (bridge) bridge.speed = shared.speed;
    if (!m.pointerInside || s.dragging || s.mode !== "browse" || !handle.current) {
      shared.hoveredKey = null;
      if (bridge) bridge.hover = false;
      if (s.hovered !== -1) store.hover(-1);
      return;
    }
    const hit = handle.current.pick(m.pointerX, m.pointerY);
    shared.hoveredKey = hit?.key ?? null;
    store.hover(hit ? hit.item : -1, hit?.u ?? 0, hit?.v ?? 0);
    if (bridge) {
      bridge.hover = false;
      const position = hit ? handle.current.screenOf(hit.key) : null;
      if (position) {
        bridge.hover = true;
        bridge.x = ((position.x + 1) / 2) * size.width;
        bridge.y = ((1 - position.y) / 2) * size.height;
      }
    }
  });

  // The first frame has been drawn by the time the second one starts: start the intro then.
  const frames = useRef(0);
  useFrame(() => {
    if (++frames.current === 2 && !started.current) {
      started.current = true;
      onReady?.();
      // The intro: cards come out of the fog, front first; skipped under reduced motion.
      const done = () => {
        store.setReady();
        setReady(true);
      };
      if (cards.reducedMotion) done();
      else gsap.to(store.motion, { intro: 1, duration: INTRO_SECONDS, ease: "none", delay: 0.1, onComplete: done });
    }
  });

  const dark = cards.dark;
  const floorMode = floor === "reflective" && tier === 0 ? "grid" : floor;

  return (
    <>
      <color attach="background" args={[background.r, background.g, background.b]} />
      <fogExp2 attach="fog" args={[background.getHex(), cards.dark ? FOG_DENSITY : FOG_DENSITY_LIGHT]} />
      {/* Watching starts once the intro has played: loading frames are slow on every machine. */}
      {quality === "auto" && ready && (
        <PerformanceMonitor
          ms={MONITOR_MS}
          iterations={MONITOR_ITERATIONS}
          bounds={() => MONITOR_BOUNDS}
          flipflops={4}
          onDecline={() => {
            debug("quality: decline");
            setTier((t) => Math.max(0, t - 1));
          }}
          onIncline={() => {
            debug("quality: incline");
            setTier((t) => Math.min(initialTier(quality), t + 1));
          }}
          onFallback={() => setTier(0)}
        />
      )}
      <hemisphereLight args={[dark ? "#b9c6ff" : "#ffffff", dark ? "#000000" : "#e9e5dd", dark ? 0.35 : 1.15]} />
      <pointLight ref={key} position={[0, FLOOR_Y + KEY_OFFSET.y, KEY_OFFSET.z]} intensity={dark ? KEY_INTENSITY_DARK : KEY_INTENSITY_LIGHT} distance={9} decay={2} />
      <CameraRig store={store} shared={shared} cardWidth={cards.cardWidth} reducedMotion={cards.reducedMotion} />
      <Cards store={store} config={{ ...cards, eager: false, defocus: effects === "cinematic" }} cache={cache} shared={shared} handle={handle} />
      {floorMode !== "none" && (
        <ReflectiveGrid
          mode={floorMode}
          store={store}
          tokens={cards.tokens}
          dark={dark}
          radius={cards.radius}
          cardWidth={cards.cardWidth}
          gap={cards.gap}
          resolution={TIER_REFLECTION[tier]!}
          reducedMotion={cards.reducedMotion}
        />
      )}
      {effects !== "off" && <Effects preset={effects} bokeh={effects === "cinematic" && quality === "high"} tier={tier} shared={shared} dark={dark} />}
    </>
  );
}

const WHITE = new Color(1, 1, 1);

function isDebug() {
  return typeof window !== "undefined" && Boolean((window as Window & { __ORBIT_GALLERY_DEBUG__?: boolean }).__ORBIT_GALLERY_DEBUG__);
}

/** Logs only when window.__ORBIT_GALLERY_DEBUG__ is set (handy when tuning quality on a device). */
function debug(...args: unknown[]) {
  if (isDebug()) console.info("[orbit-gallery]", ...args);
}
const KEY_TINT = new Color();
/** How much of the active card's accent the key light takes on. */
const KEY_ACCENT_SHARE = 0.35;
