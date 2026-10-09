"use client";

import { useEffect, useImperativeHandle, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type Ref, type RefObject } from "react";
import type { EngineConfig } from "./gl/engine";
import { findPalette, lookCss, mixLook, PALETTES, resolveLook, type Look } from "./gl/palettes";
import { startEngine, type EngineHandle } from "./gl/proxy";
import { useLowPower } from "./hooks/useLowPower";
import { usePointerSpring } from "./hooks/usePointerSpring";
import { useMediaQuery, useReducedMotion } from "./hooks/useReducedMotion";
import { useVisibilityPause } from "./hooks/useVisibilityPause";
import type { LightfallHandle, LightfallPalette, LightfallQuality, LightfallTheme } from "./types";
import "./styles.css";

export type LookColors = ReturnType<typeof lookCss>;

export type LightfallCanvasProps = {
  palette?: string | LightfallPalette;
  palettes?: LightfallPalette[];
  /** Milliseconds a palette change crossfades over. */
  paletteTransition?: number;
  theme?: LightfallTheme;
  intensity?: number;
  density?: number;
  speed?: number;
  horizon?: number;
  columnWidth?: number;
  /** Where the column stands, as a fraction of the width. */
  center?: number;
  interact?: boolean;
  grid?: boolean;
  finality?: boolean;
  quality?: LightfallQuality;
  /** Seconds between block heartbeats (jittered ±20%). 0 turns them off. */
  blockInterval?: number;
  /** Lower resolution, no bloom, slower streaks. Left undefined, it follows battery and reduced-data hints. */
  reduceEffects?: boolean;
  poster?: string;
  /** Where pointer events are read (default: the canvas's parent). */
  pointerTarget?: RefObject<HTMLElement | null>;
  /** An element the lamp never lights (the headline block). */
  maskTarget?: RefObject<HTMLElement | null>;
  onBlock?: () => void;
  /** The palette's colours for the DOM as they crossfade (for gradient text, rings, sparklines). */
  onLook?: (colors: LookColors, light: number) => void;
  onStatus?: (status: "loading" | "ready" | "fallback") => void;
  /**
   * Render in a worker (OffscreenCanvas) when the browser can, so the page's main thread never waits on the GPU.
   * false keeps it on the main thread. Where workers can't draw, it falls back on its own.
   */
  offscreen?: boolean;
  /** Tooling only (the shader lab, poster and visual-test scripts): the engine once it exists. */
  onEngine?: (engine: EngineHandle) => void;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<LightfallHandle>;
};

const ease = (t: number) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - (1 - t) ** 3);

/** The page's resolved theme under `el`: the CSS decides (styles.css sets --lf-dark), so classes and media agree. */
function readDark(el: Element | null) {
  if (!el || typeof getComputedStyle === "undefined") return true;
  return getComputedStyle(el).getPropertyValue("--lf-dark").trim() !== "0";
}

/** Waits for the first paint and a quiet moment, so the shader never competes with the headline for LCP. */
function afterFirstPaint(fn: () => void) {
  let frame = 0;
  let idle = 0;
  let timer = 0;
  const outer = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(fn, { timeout: 350 });
      else timer = window.setTimeout(fn, 16);
    });
  });
  return () => {
    cancelAnimationFrame(outer);
    cancelAnimationFrame(frame);
    if (idle) window.cancelIdleCallback?.(idle);
    clearTimeout(timer);
  };
}

/**
 * The shader on its own: a full-size layer (position absolute, inset 0) you can put behind anything. LightfallHero
 * uses it; so can you.
 */
export function LightfallCanvas({
  palette = "tidewater",
  palettes = PALETTES,
  paletteTransition = 900,
  theme = "dark",
  intensity = 0.7,
  density = 0.6,
  speed = 1,
  horizon = 0.57,
  columnWidth = 0.34,
  center = 0.5,
  interact = true,
  grid = true,
  finality = true,
  quality = "auto",
  blockInterval = 12,
  reduceEffects,
  poster,
  pointerTarget,
  maskTarget,
  onBlock,
  onLook,
  onStatus,
  onEngine,
  offscreen = true,
  className,
  style,
  ref,
}: LightfallCanvasProps) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<EngineHandle | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "fallback">("loading");
  const [override, setOverride] = useState<{ id: string; duration?: number } | null>(null);

  const reducedMotion = useReducedMotion();
  const lowPower = useLowPower();
  const compact = useMediaQuery("(max-width: 639px)");

  const pal = findPalette(palettes, override?.id ?? palette);
  const target = useMemo(() => resolveLook(pal), [pal]);

  const config: EngineConfig = {
    intensity,
    density,
    speed,
    horizon,
    columnWidth,
    center,
    grid,
    finality,
    quality,
    reducedMotion,
    reduceEffects: reduceEffects ?? lowPower,
    compact,
  };
  const latest = useRef({ config, onBlock, onLook, onStatus, onEngine });
  useEffect(() => {
    latest.current = { config, onBlock, onLook, onStatus, onEngine };
  });

  /* ------------------------------------------------------------ look: palette + theme crossfades */
  const look = useRef<{ cur: Look; w: number } | null>(null);
  const tween = useRef(0);
  const apply = (l: Look, w: number) => {
    look.current = { cur: l, w };
    engine.current?.setLook(l, w);
    latest.current.onLook?.(lookCss(l, w), w);
  };
  const animate = (to: Look, wTo: number, ms: number) => {
    cancelAnimationFrame(tween.current);
    const from = look.current;
    if (!from || ms <= 0 || reducedMotion) {
      apply(to, wTo);
      return;
    }
    const t0 = performance.now();
    const step = (now: number) => {
      const k = ease((now - t0) / ms);
      apply(mixLook(from.cur, to, k), from.w + (wTo - from.w) * k);
      if (k < 1) tween.current = requestAnimationFrame(step);
    };
    tween.current = requestAnimationFrame(step);
  };
  useEffect(() => () => cancelAnimationFrame(tween.current), []);

  // Theme: fixed, or "auto" following the page (a class or the system changing), read through the CSS itself.
  const autoDark = useSyncExternalStore(
    (onChange) => {
      if (theme !== "auto") return () => {};
      const mo = new MutationObserver(onChange);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
      if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ["class", "data-theme"] });
      const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
      mq?.addEventListener("change", onChange);
      return () => {
        mo.disconnect();
        mq?.removeEventListener("change", onChange);
      };
    },
    () => theme !== "auto" || readDark(root.current),
    () => true,
  );
  const dark = theme === "auto" ? autoDark : theme === "dark";

  const first = useRef(true);
  useEffect(() => {
    const w = dark ? 0 : 1;
    if (first.current) {
      first.current = false;
      apply(target, w);
      return;
    }
    const sameLook = look.current?.cur === target;
    animate(target, w, sameLook ? 600 : (override?.duration ?? paletteTransition));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tweens start on look/theme changes only
  }, [target, dark]);

  /* ------------------------------------------------------------ engine lifecycle */
  const pending = useRef<[number, number | undefined][]>([]);
  const visible = useRef(true);
  const paused = useRef(false);
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let e: EngineHandle | null = null;
    let dead = false;
    let ro: ResizeObserver | null = null;
    let cleanupResize = () => {};
    const report = (s: "loading" | "ready" | "fallback") => {
      if (dead) return;
      setStatus(s);
      latest.current.onStatus?.(s);
    };
    // The engine (a WebGL context, its programs and targets) starts after the first paint, and only once the hero
    // comes within half a screen of the viewport: a hero further down the page costs nothing at load. It runs in a
    // worker where the browser allows (gl/proxy.ts).
    let cancel = () => {};
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        cancel = afterFirstPaint(create);
      },
      { rootMargin: "50% 0px" },
    );
    near.observe(host);
    async function create() {
      try {
        e = await startEngine(
          host!,
          {
            onBlock: () => latest.current.onBlock?.(),
            onFirstFrame: () => {
              report("ready");
              for (const [s, x] of pending.current.splice(0)) e?.pulse(s, x);
            },
            onLost: () => report("fallback"),
            onRestored: () => report("loading"),
            onError: () => report("fallback"),
          },
          { worker: offscreen },
        );
      } catch {
        report("fallback");
        return;
      }
      if (dead) {
        e.dispose();
        return;
      }
      engine.current = e;
      latest.current.onEngine?.(e);
      e.configure(latest.current.config);
      if (look.current) e.setLook(look.current.cur, look.current.w);
      e.setVisible(visible.current);
      const size = () => {
        const r = root.current?.getBoundingClientRect();
        if (r && e) e.resize(r.width, r.height, window.devicePixelRatio || 1);
      };
      size();
      ro = new ResizeObserver(size);
      ro.observe(host!);
      window.addEventListener("resize", size);
      cleanupResize = () => window.removeEventListener("resize", size);
      if (paused.current) e.pause();
      e.start();
    }
    return () => {
      dead = true;
      near.disconnect();
      cancel();
      ro?.disconnect();
      cleanupResize();
      e?.dispose();
      engine.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one engine per mount; offscreen is read at start
  }, []);

  useEffect(() => {
    engine.current?.configure(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the fields are the dependencies
  }, [intensity, density, speed, horizon, columnWidth, center, grid, finality, quality, reducedMotion, reduceEffects, lowPower, compact]);

  useVisibilityPause(root, (v) => {
    visible.current = v;
    engine.current?.setVisible(v);
  });

  // Block heartbeats, jittered ±20% so they never feel mechanical.
  useEffect(() => {
    if (!(blockInterval > 0)) return;
    let id = 0;
    const next = () => {
      id = window.setTimeout(
        () => {
          if (visible.current && !paused.current) {
            if (engine.current) engine.current.block();
            else latest.current.onBlock?.();
          }
          next();
        },
        blockInterval * 1000 * (0.8 + Math.random() * 0.4),
      );
    };
    next();
    return () => clearTimeout(id);
  }, [blockInterval]);

  /* ------------------------------------------------------------ pointer */
  const parent = useRef<HTMLElement | null>(null);
  useEffect(() => {
    parent.current = root.current?.parentElement ?? null;
  }, []);
  const pulse = (strength = 1, x?: number) => {
    const e = engine.current;
    const at = x ?? center + (Math.random() - 0.5) * 0.04;
    if (e && status === "ready") e.pulse(strength, at);
    else if (pending.current.length < 4) pending.current.push([strength, at]);
  };
  const enableTilt = usePointerSpring(pointerTarget ?? parent, root, interact && !reducedMotion, {
    move: (nx, ny, px, py, lit) => engine.current?.pointer(nx, ny, px, py, lit),
    tap: (x) => pulse(0.9, x),
    mask: (x0, y0, x1, y1) => engine.current?.setMask(x0, y0, x1, y1),
  }, maskTarget);

  useImperativeHandle(
    ref,
    () => ({
      pulse,
      setPalette: (id, options) => setOverride({ id, duration: options?.duration }),
      block: () => {
        if (engine.current) engine.current.block();
        else latest.current.onBlock?.();
      },
      pause: () => {
        paused.current = true;
        engine.current?.pause();
      },
      resume: () => {
        paused.current = false;
        engine.current?.resume();
      },
      getFPS: () => engine.current?.fps() ?? 0,
      getRenderScale: () => engine.current?.scale() ?? 0,
      getGpuMs: () => engine.current?.gpuMs() ?? 0,
      setScroll: (p) => engine.current?.setScroll(p),
      enableTilt,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pulse reads refs and the latest status
    [status, center, enableTilt],
  );

  // A palette chosen through the handle gives way when the prop changes.
  const lastProp = useRef(palette);
  useEffect(() => {
    if (lastProp.current !== palette) {
      lastProp.current = palette;
      setOverride(null);
    }
  }, [palette]);

  const posterUrl = poster?.replace("{palette}", pal.id).replace("{theme}", dark ? "dark" : "light");
  return (
    <div ref={root} className={`lf-canvas${className ? ` ${className}` : ""}`} data-lf-theme={theme} data-state={status} style={style} aria-hidden="true">
      {/* The <canvas> itself is made by gl/proxy.ts: one handed to a worker can't be taken back for a fallback. */}
      {status === "fallback" && (
        <div className="lf-fallback" data-poster={posterUrl ? "" : undefined} style={posterUrl ? { backgroundImage: `url("${posterUrl}")` } : undefined}>
          <i />
          <i />
        </div>
      )}
    </div>
  );
}

export default LightfallCanvas;
