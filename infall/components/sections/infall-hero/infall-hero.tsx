"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BlackHole } from "@/components/black-hole/BlackHole";
import type { BlackHoleApi } from "@/components/black-hole/engine/engine";
import type { BlackHoleSettings } from "@/components/black-hole/engine/settings";
import { EclipseButton, FilmButton } from "./eclipse-button";
import { Headline } from "./headline";
import { Hud } from "./hud";
import { cameraFor, layoutFor } from "./layouts";
import { Nav } from "./nav";
import type { InfallHeroProps } from "./types";
import "./infall-hero.css";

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

/**
 * A hero built round a black hole ray-traced live behind the words: the navigation over it, a line above the
 * headline, the headline with its gradient italic, a line under it, the eclipse button (which makes the black hole
 * flare) and a glass one, and live readouts in the corners. The black hole is lit by its opening, leans toward
 * the pointer and bends a word painted on the sky behind it. Light, dark, or auto (following your site).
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
  blackHole,
  headingAs = "h1",
  className = "",
}: InfallHeroProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [api, setApi] = useState<BlackHoleApi | null>(null);
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const autoDark = useSyncExternalStore(subscribeTheme, pageIsDark, () => true);
  const dark = theme === "auto" ? autoDark : theme === "dark";

  useEffect(() => {
    const el = sectionRef.current;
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

  const onReady = useCallback((engine: BlackHoleApi) => {
    setApi(engine);
    // the word on the sky uses the hero's own sans-serif, once that font is known
    const family = sectionRef.current ? getComputedStyle(sectionRef.current).fontFamily : "";
    if (family) engine.setSettings({ wordFont: family });
  }, []);
  const onCtaHover = useCallback((on: boolean) => api?.setBoost(on ? 1 : 0), [api]);

  const EyebrowTag = eyebrow?.href ? "a" : "p";

  return (
    <section ref={sectionRef} data-ifh-theme={theme} className={`ifh ${className}`}>
      {/* the sky wakes once the words are in (about two seconds), so the two entrances never fight for frames */}
      {settings && <BlackHole className="ifh-sky" settings={settings} startAfter={2100} onReady={onReady} />}
      <Nav brand={brand} links={nav} signIn={signIn} getStarted={getStarted} />

      <div className="ifh-copy">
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

      {hud !== false && <Hud label={hud?.label} scrollCue={hud?.scrollCue} api={api} />}
    </section>
  );
}
