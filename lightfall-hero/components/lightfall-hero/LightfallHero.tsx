"use client";

import { motion } from "motion/react";
import {
  Children,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { FlipText } from "./FlipText";
import { formatNumber } from "./format";
import { findPalette, lookCss, PALETTES, resolveLook } from "./gl/palettes";
import { HashTicker } from "./HashTicker";
import { useLowPower } from "./hooks/useLowPower";
import { useMediaQuery, useReducedMotion } from "./hooks/useReducedMotion";
import { useScrollReact } from "./hooks/useScrollReact";
import { LightfallCanvas, type LookColors } from "./LightfallCanvas";
import { MarketTicker } from "./MarketTicker";
import { PalettePicker } from "./PalettePicker";
import { StatCounter } from "./StatCounter";
import type { LightfallHandle, LightfallHeroProps, LightfallPalette } from "./types";

const STORE_KEY = "lightfall-palette";

/**
 * Splits the headline into words for the entrance. Fragments are opened; an element (an accent span, a link) stays
 * whole; anything touching it with no space between ("light" + ".") joins the same word, so punctuation never wraps
 * onto a line of its own; <br> stays a break.
 */
function splitWords(node: ReactNode): ReactNode[] {
  const flat: ReactNode[] = [];
  const walk = (n: ReactNode) =>
    Children.forEach(n, (c) => {
      if (isValidElement<{ children?: ReactNode }>(c) && c.type === Fragment) walk(c.props.children);
      else if (c != null && typeof c !== "boolean") flat.push(c);
    });
  walk(node);
  const out: ReactNode[] = [];
  let word: ReactNode[] | null = null;
  let i = 0;
  let k = 0;
  const close = () => {
    if (!word) return;
    out.push(
      <span key={`w${i}`} className="lf-word" style={{ "--i": i } as CSSProperties}>
        {word}
      </span>,
    );
    i++;
    word = null;
  };
  for (const c of flat) {
    if (typeof c === "string" || typeof c === "number") {
      for (const part of String(c).split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          close();
          out.push(part);
        } else (word ??= []).push(part);
      }
    } else if (isValidElement(c) && c.type === "br") {
      close();
      out.push(<br key={`b${k++}`} />);
    } else (word ??= []).push(<Fragment key={`e${k++}`}>{c}</Fragment>);
  }
  close();
  return out;
}

/** A symbol's own place in the column (so each pair always lights the same lane), 0..1. */
function hash01(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) / 10007;
}

/** The palette's colours for both themes as custom properties, so the first paint is right in either theme. */
function themeVars(p: LightfallPalette): CSSProperties {
  const look = resolveLook(p);
  const d = lookCss(look, 0);
  const l = lookCss(look, 1);
  const v: Record<string, string> = { "--lf-dacc": d.accent, "--lf-lacc": l.accent, "--lf-dbg": d.bg, "--lf-lbg": l.bg };
  d.c.forEach((c, i) => (v[`--lf-dc${i}`] = c));
  l.c.forEach((c, i) => (v[`--lf-lc${i}`] = c));
  return v as CSSProperties;
}

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Lightfall: a full-viewport hero for an exchange or a Web3 product. A hand-written WebGL2 shader of light falling
 * into an order book and racing out across the floor; a headline, CTAs, live stats and a market ticker whose price
 * moves pulse the light. See README.md for every prop and the imperative handle on `ref`.
 */
export function LightfallHero({
  eyebrow,
  headline,
  subheadline,
  primaryCta,
  secondaryCta,
  stats,
  ticker,
  tickerRefreshMs = 5000,
  trust,
  nav,
  align = "left",
  blockHeight = 1248311,
  showHash = true,
  headingAs = "h1",
  palette = "tidewater",
  palettes = PALETTES,
  showPalettePicker = true,
  intensity = 0.7,
  density = 0.6,
  speed = 1,
  horizon = 0.57,
  columnWidth = 0.34,
  interact = true,
  scrollReact = true,
  blockInterval = 12,
  quality = "auto",
  grid = true,
  poster,
  onBlock,
  onPaletteChange,
  theme = "dark",
  className,
  id,
  ref,
}: LightfallHeroProps & { ref?: Ref<LightfallHandle> }) {
  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const canvas = useRef<LightfallHandle>(null);
  const headingId = useId();

  const reduced = useReducedMotion();
  const compact = useMediaQuery("(max-width: 639px)");
  const narrow = useMediaQuery("(max-width: 1023px)");
  const coarse = useMediaQuery("(pointer: coarse)");
  const lowPower = useLowPower();
  const placement = narrow ? "center" : align;
  const center = placement === "left" ? 0.62 : 0.5;
  const colW = narrow ? Math.max(columnWidth, 0.5) : columnWidth;

  /* ---------------------------------------------------------- palettes */
  const custom = typeof palette === "object" ? palette : null;
  const list = custom && !palettes.some((p) => p.id === custom.id) ? [custom, ...palettes] : palettes;
  const propId: string = typeof palette === "object" ? palette.id : palette;
  const [chosen, setChosen] = useState<{ id: string; from: string; duration?: number } | null>(null);
  // A pick (picker, handle, saved choice) holds until the palette prop itself changes.
  const activeId = chosen && chosen.from === propId ? chosen.id : propId;
  const active = findPalette(list, activeId);
  const [vars] = useState(() => themeVars(active));

  // The saved choice comes back instantly (no crossfade), on the first frame after mount: storage isn't readable
  // on the server, and the shader starts later still.
  useEffect(() => {
    if (!showPalettePicker) return;
    const id = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(STORE_KEY);
        if (saved && saved !== propId && list.some((p) => p.id === saved)) {
          setChosen({ id: saved, from: propId, duration: 0 });
          onPaletteChange?.(saved);
        }
      } catch {
        /* storage blocked: the prop's palette it is */
      }
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  const pick = (pid: string, duration?: number, persist = true) => {
    setChosen({ id: pid, from: propId, duration });
    onPaletteChange?.(pid);
    if (persist)
      try {
        localStorage.setItem(STORE_KEY, pid);
      } catch {
        /* not persisted: fine */
      }
  };

  const [lightUi, setLightUi] = useState(theme === "light");
  const onLook = (c: LookColors, w: number) => {
    const el = section.current;
    if (!el) return;
    c.c.forEach((v, i) => el.style.setProperty(`--lf-c${i}`, v));
    el.style.setProperty("--lf-accent", c.accent);
    el.style.setProperty("--lf-bg", c.bg);
    if (w > 0.5 !== lightUi) setLightUi(w > 0.5);
  };

  /* ---------------------------------------------------------- blocks */
  const [height, setHeight] = useState(blockHeight);
  const heightRef = useRef(blockHeight);
  const onBlockRef = useRef(onBlock);
  useEffect(() => {
    onBlockRef.current = onBlock;
  });
  const settle = () => {
    heightRef.current += 1;
    setHeight(heightRef.current);
    onBlockRef.current?.(heightRef.current);
  };

  /* ---------------------------------------------------------- the market pulses the light */
  const moves = useRef<[string, number][]>([]);
  const lastPulse = useRef(0);
  const onMove = (symbol: string, pct: number) => {
    if (reduced) return;
    moves.current.push([symbol, pct]);
    if (moves.current.length > 1) return;
    // Moves arrive in batches: keep the biggest, at most four pulses a second.
    queueMicrotask(() => {
      const batch = moves.current.splice(0);
      const now = performance.now();
      if (!batch.length || now - lastPulse.current < 250) return;
      lastPulse.current = now;
      const [sym, big] = batch.reduce((a, b) => (Math.abs(b[1]) > Math.abs(a[1]) ? b : a));
      canvas.current?.pulse(Math.min(1, 0.25 + Math.sqrt(Math.abs(big)) * 0.9), center + (hash01(sym) - 0.5) * colW * 0.8);
    });
  };

  /* ---------------------------------------------------------- entrance */
  const [enter, setEnter] = useState<"run" | "wait">("run");
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const cue = () => !reduced && window.setTimeout(() => canvas.current?.pulse(1), 400);
    // Below the fold at load: hold the entrance until the hero is seen (once).
    if (el.getBoundingClientRect().top < window.innerHeight * 0.8) {
      const t = cue();
      return () => clearTimeout(t || 0);
    }
    setEnter("wait");
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        setEnter("run");
        t = cue() || 0;
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  /* ---------------------------------------------------------- scroll */
  const { contentY, contentOpacity, bgY } = useScrollReact(section, scrollReact && !reduced, (p) => canvas.current?.setScroll(p));

  /* ---------------------------------------------------------- effects toggle, tilt */
  const [effects, setEffects] = useState<boolean | null>(null);
  const reduceEffects = effects ?? lowPower;
  // The tilt chip is rendered from the start (CSS shows it on touch screens only, so nothing shifts when the page
  // wakes up); it goes away if the device turns out to have no orientation sensor, or once tilt is on.
  const [tilt, setTilt] = useState<"off" | "on" | "none">(interact ? "off" : "none");
  useEffect(() => {
    if (coarse && !("DeviceOrientationEvent" in window)) {
      const id = requestAnimationFrame(() => setTilt("none"));
      return () => cancelAnimationFrame(id);
    }
  }, [coarse]);

  useImperativeHandle(
    ref,
    () => ({
      pulse: (s, x) => canvas.current?.pulse(s, x),
      setPalette: (pid, o) => pick(pid, o?.duration, false),
      block: () => canvas.current?.block(),
      pause: () => canvas.current?.pause(),
      resume: () => canvas.current?.resume(),
      getFPS: () => canvas.current?.getFPS() ?? 0,
      getRenderScale: () => canvas.current?.getRenderScale() ?? 0,
      getGpuMs: () => canvas.current?.getGpuMs() ?? 0,
      setScroll: (p) => canvas.current?.setScroll(p),
      enableTilt: () => canvas.current?.enableTilt() ?? Promise.resolve(false),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pick reads the latest props through state
    [propId],
  );

  const Heading = headingAs;
  const d = (ms: number) => ({ "--lf-d": `${ms}ms` }) as CSSProperties;

  return (
    <section
      ref={section}
      id={id}
      className={`lf${className ? ` ${className}` : ""}`}
      data-lf-theme={theme}
      data-align={align}
      data-lf-enter={enter}
      aria-labelledby={headingId}
      style={vars}
    >
      <motion.div className="lf-bgwrap" style={{ y: bgY }}>
        <LightfallCanvas
          ref={canvas}
          palette={active}
          palettes={list}
          paletteTransition={chosen?.duration ?? 900}
          theme={theme}
          intensity={intensity}
          density={density}
          speed={speed}
          horizon={horizon}
          columnWidth={colW}
          center={center}
          interact={interact}
          grid={grid}
          quality={quality}
          blockInterval={blockInterval}
          reduceEffects={reduceEffects}
          poster={poster}
          pointerTarget={section}
          maskTarget={copy}
          onBlock={settle}
          onLook={onLook}
        />
      </motion.div>
      <div className="lf-scrim" aria-hidden="true" />
      {nav && <div className="lf-nav">{nav}</div>}

      <div className="lf-main">
        <motion.div className="lf-grid" style={{ y: contentY, opacity: contentOpacity }}>
          <div ref={copy} className="lf-copy">
            <p className="lf-eyebrow lf-enter" style={d(0)}>
              <span className="lf-live" aria-hidden="true" />
              {eyebrow ?? (
                <span>
                  Live · <FlipText value={formatNumber(height)} animate={!reduced} /> blocks
                </span>
              )}
            </p>
            <Heading id={headingId} className="lf-headline">
              {splitWords(headline)}
            </Heading>
            {subheadline && (
              <p className="lf-sub lf-enter" style={d(250)}>
                {subheadline}
              </p>
            )}
            <div className="lf-ctas lf-enter" style={d(350)}>
              <a className="lf-btn lf-btn-primary" href={primaryCta.href} onClick={primaryCta.onClick}>
                <span>{primaryCta.label}</span>
                <Arrow />
              </a>
              {secondaryCta && (
                <a className="lf-btn lf-btn-ghost" href={secondaryCta.href}>
                  <span>{secondaryCta.label}</span>
                  <Arrow />
                </a>
              )}
            </div>
            {stats && stats.length > 0 && (
              <dl className="lf-stats lf-enter" style={d(500)}>
                {stats.map((s) => (
                  <div key={s.label} className="lf-stat">
                    <dt>{s.label}</dt>
                    <dd>
                      <StatCounter stat={s} delay={0} animate={!reduced} />
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            {trust && trust.length > 0 && (
              <ul className="lf-trust lf-enter" style={d(650)}>
                {trust.map((t) => (
                  <li key={t.label}>
                    {t.logo}
                    <span>{t.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </motion.div>
        {showHash && <HashTicker height={height} animate={!reduced} />}
        {(showPalettePicker || tilt !== "none") && (
          <div className="lf-tools">
            {tilt === "off" && (
              <button
                type="button"
                className="lf-chip lf-tilt"
                aria-label="Move the light with your phone"
                onClick={async () => setTilt((await canvas.current?.enableTilt()) ? "on" : "none")}
              >
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                  <rect x="4.5" y="1.5" width="7" height="13" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M1.5 6c-.7 1.3-.7 2.7 0 4M14.5 6c.7 1.3.7 2.7 0 4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
              </button>
            )}
            {showPalettePicker && (
              <PalettePicker
                palettes={list}
                value={active.id}
                onChange={(pid) => pick(pid)}
                compact={compact}
                light={lightUi}
                reduceEffects={reduceEffects}
                onReduceEffects={setEffects}
              />
            )}
          </div>
        )}
      </div>

      {ticker && <MarketTicker source={ticker} refreshMs={tickerRefreshMs} onMove={onMove} animate={!reduced} />}
    </section>
  );
}

export default LightfallHero;
