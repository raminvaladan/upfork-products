"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BlackHole } from "@/components/infall-black-hole";
import type { BlackHoleApi } from "@/components/infall-engine";
import type { BlackHoleSettings } from "@/components/infall-settings";
import { EclipseButton, FilmButton, Headline, Hud, Nav } from "@/components/infall-hero-parts";
import type { InfallHeroProps } from "@/components/infall-hero-types";
import { INFALL_HERO_CSS } from "@/components/infall-hero-styles";

// theme="auto": the page is dark when <html> or <body> carries a .dark class or data-theme="dark"
function subscribeTheme(notify: () => void) {
  const mo = new MutationObserver(notify);
  const opts = { attributes: true, attributeFilter: ["class", "data-theme"] };
  mo.observe(document.documentElement, opts);
  if (document.body) mo.observe(document.body, opts);
  return () => mo.disconnect();
}
function pageIsDark() {
  return [document.documentElement, document.body].some(
    (el) => !!el && (el.classList.contains("dark") || el.dataset.theme === "dark"),
  );
}

export type HeroLayout = "wide" | "tall" | "phone";

export function layoutFor(width: number, height: number): HeroLayout {
  const aspect = width / Math.max(height, 1);
  if (aspect >= 1.25) return "wide";
  if (aspect >= 0.8) return "tall";
  return "phone";
}

/**
 * Where the camera puts the hole for each shape of screen: always above the words, never cut by them. The lens
 * shift moves the hole up without changing how it looks. On phones the field of view is set by the width, so the
 * arch keeps the same share of the screen however narrow it is.
 */
export function cameraFor(layout: HeroLayout, width: number, height: number): Partial<BlackHoleSettings> {
  if (layout === "wide") return { fov: 31, shiftX: 0, shiftY: 0.27, roll: -14 };
  if (layout === "tall") return { fov: 38, shiftX: 0, shiftY: 0.34, roll: -16, sparkleCount: 45000 };
  const aspect = width / Math.max(height, 1);
  const across = (25 * Math.PI) / 180;
  const fov = (2 * Math.atan(Math.tan(across / 2) / aspect) * 180) / Math.PI;
  return { fov: Math.min(fov, 72), shiftX: 0, shiftY: 0.4, roll: -18, sparkleCount: 30000 };
}

/** 0 below a, 1 above b, smooth between. */
function smooth(a: number, b: number, x: number) {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * A hero built round a black hole ray-traced live behind the words: the navigation over it, a line above the
 * headline, the headline with its gradient italic, a line under it, the eclipse button (which makes the black hole
 * flare) and a glass one, and live readouts in the corners. The black hole is lit by its opening, leans toward
 * the pointer and bends a word painted on the sky behind it. Scrolling on, the hero stays pinned while the camera
 * falls into the hole, and the page carries on out of the dark. Light, dark, or auto (following your site).
 */
export function InfallHero({
  brand,
  nav,
  signIn,
  getStarted,
  eyebrow,
  title,
  highlight,
  description,
  primaryCta,
  secondaryCta,
  hud,
  backdropWord,
  theme = "auto",
  dive = true,
  blackHole,
  headingAs = "h1",
  className = "",
}: InfallHeroProps) {
  const trackRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const cueRef = useRef<HTMLParagraphElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<BlackHoleApi | null>(null);
  const diveRef = useRef(0);
  const [api, setApi] = useState<BlackHoleApi | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const autoDark = useSyncExternalStore(subscribeTheme, pageIsDark, () => true);
  const dark = theme === "auto" ? autoDark : theme === "dark";

  // the camera is framed for the stage (the pinned, screen-sized part), not the taller scroll track
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const settings = useMemo<Partial<BlackHoleSettings> | null>(() => {
    if (!box) return null;
    return {
      ...cameraFor(layoutFor(box.w, box.h), box.w, box.h),
      theme: dark ? "dark" : "light",
      word: backdropWord ?? brand.name.toUpperCase(),
      ...blackHole,
    };
  }, [box, dark, backdropWord, brand.name, blackHole]);

  // The dive: how far the page has scrolled through the pinned stretch, eased so a wheel's steps never jump. The
  // words rise and fade first, the camera falls in (the black hole's own part), and at the end the page's
  // background opens out of the dark from the middle, and the next section starts from it.
  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!dive || !track || !stage || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    let eased = -1;
    const apply = (p: number) => {
      diveRef.current = p;
      const out = smooth(0, 0.3, p);
      const copy = copyRef.current;
      if (copy) {
        copy.style.opacity = out > 0 ? String(1 - out) : "";
        copy.style.transform = out > 0 ? `translate3d(0, ${(-64 * out).toFixed(2)}px, 0)` : "";
        // gone: out of the tab order and the pointer's way too
        copy.style.visibility = out >= 0.999 ? "hidden" : "";
      }
      if (cueRef.current) cueRef.current.style.opacity = p > 0 ? String(1 - smooth(0, 0.08, p)) : "";
      const iris = smooth(0.9, 1, p);
      veilRef.current?.style.setProperty("--ifh-iris", `${(iris * 125).toFixed(2)}%`);
      // on paper, the bar and the readouts take the dark theme's ink while the dark is behind them
      const night = dark ? 0 : smooth(0.6, 0.78, p) * (1 - smooth(0.95, 1, p));
      track.style.setProperty("--ifh-night", night.toFixed(3));
      // the black hole's drawing, when it stands in for the live picture, follows the dive too
      stage.style.setProperty("--bh-dive", p.toFixed(4));
      apiRef.current?.setDive(p);
    };
    const frame = (now: number) => {
      raf = 0;
      const rect = track.getBoundingClientRect();
      const span = rect.height - stage.offsetHeight;
      const target = span > 1 ? Math.min(Math.max(-rect.top / span, 0), 1) : 0;
      if (eased < 0) eased = target;
      else {
        const dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60;
        eased += (target - eased) * (1 - Math.exp(-dt * 7));
        if (Math.abs(target - eased) < 4e-4) eased = target;
      }
      apply(eased);
      if (eased !== target) {
        last = now;
        raf = requestAnimationFrame(frame);
      } else last = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    // caught on the way down, so the page's scroll and any scrolling box the hero sits in both count
    const opts = { capture: true, passive: true };
    document.addEventListener("scroll", kick, opts);
    addEventListener("resize", kick);
    kick();
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("scroll", kick, opts);
      removeEventListener("resize", kick);
    };
  }, [dive, dark]);

  const onReady = useCallback((engine: BlackHoleApi) => {
    apiRef.current = engine;
    setApi(engine);
    engine.setDive(diveRef.current);
    // the word on the sky uses the hero's own sans-serif, once that font is known
    const family = trackRef.current ? getComputedStyle(trackRef.current).fontFamily : "";
    if (family) engine.setSettings({ wordFont: family });
  }, []);
  const onCtaHover = useCallback((on: boolean) => api?.setBoost(on ? 1 : 0), [api]);

  const EyebrowTag = eyebrow?.href ? "a" : "p";

  return (
    <section
      ref={trackRef}
      data-ifh-theme={theme}
      data-ifh-dive={dive ? "" : undefined}
      className={`ifh ${className}`}
    >
      <style>{INFALL_HERO_CSS}</style>
      <div ref={stageRef} className="ifh-stage">
        {/* the sky wakes once the words are in (about two seconds), so the two entrances never fight for frames */}
        {settings && <BlackHole className="ifh-sky" settings={settings} startAfter={2100} onReady={onReady} />}
        <div ref={veilRef} className="ifh-veil" aria-hidden />
        <Nav brand={brand} links={nav} signIn={signIn} getStarted={getStarted} />

        <div ref={copyRef} className="ifh-copy">
          {eyebrow && (
            <EyebrowTag href={eyebrow.href} className="ifh-eyebrow">
              <span className="ifh-eyebrow-dot" aria-hidden />
              {eyebrow.tag && <b>{eyebrow.tag}</b>}
              {eyebrow.tag && <span aria-hidden>·</span>}
              <span>{eyebrow.text}</span>
              {eyebrow.href && (
                <svg viewBox="0 0 16 16" fill="none" aria-hidden>
                  <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </EyebrowTag>
          )}
          <Headline title={title} highlight={highlight} as={headingAs} />
          {description && <p className="ifh-sub">{description}</p>}
          <div className="ifh-ctas">
            <EclipseButton {...primaryCta} onHoverChange={onCtaHover} />
            {secondaryCta && <FilmButton {...secondaryCta} />}
          </div>
        </div>

        {hud !== false && <Hud label={hud?.label} scrollCue={dive ? hud?.scrollCue : undefined} api={api} cueRef={cueRef} />}
      </div>
    </section>
  );
}
