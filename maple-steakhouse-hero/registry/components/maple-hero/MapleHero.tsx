"use client";

// Maple — an interactive hero for a premium steakhouse.
//
//   <MapleHero palette="banquette" />            // or "butcher", "tribeca", "gramercy", "hudson", "auto"
//   <MapleHero settings={mySettings} units="C" onReserve={({ cut, doneness }) => …} />
//
// Everything it says and shows comes from hero-settings.ts; Maple's frames come from maple-manifest.ts (made by
// `pnpm maple:frames`) and the steak photos from photo-manifest.ts (made by `pnpm photos:build`).

import "./maple-hero.css";
import { AnimatePresence, LazyMotion, m, useDragControls } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { MapleBus } from "./bus";
import {
  heroSettings,
  palettes,
  type Cut,
  type CutId,
  type Doneness,
  type HeroSettings,
  type Palette,
  type PaletteChoice,
  type PaletteKey,
  type Units,
} from "./hero-settings";
import { mapleManifest } from "./maple-manifest";
import { Atmosphere } from "./parts/Atmosphere";
import { Board } from "./parts/Board";
import { Cta } from "./parts/Cta";
import { DonenessCard } from "./parts/DonenessCard";
import { MapleStage } from "./parts/MapleStage";
import { Nav } from "./parts/Nav";
import { PillRing } from "./parts/PillRing";
import { photoManifest } from "./photo-manifest";

export interface MapleHeroProps {
  /** A palette key, or "auto" to follow the host's `.dark` class or prefers-color-scheme. */
  palette?: PaletteChoice;
  settings?: HeroSettings;
  /** The starting temperature units. */
  units?: Units;
  /** Called from "Book a table" and "Reserve this cut"; when given, those links do not navigate. */
  onReserve?: (selection: { cut: Cut; doneness: Doneness; units: Units }) => void;
  className?: string;
}

// --- media and theme, read without effects -------------------------------------------------------------------

function subscribeMedia(query: string) {
  return (cb: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  };
}
const noSubscribe = () => () => {};
const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = subscribeMedia(reducedQuery);
const getReduced = () => window.matchMedia(reducedQuery).matches;

/** "dark" | "light" for palette="auto": the host's .dark class wins, then the system setting. */
function subscribeScheme(cb: () => void) {
  const m = window.matchMedia("(prefers-color-scheme: dark)");
  m.addEventListener("change", cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
  return () => {
    m.removeEventListener("change", cb);
    mo.disconnect();
  };
}
function getScheme(): "dark" | "light" {
  const html = document.documentElement;
  if (html.classList.contains("dark") || html.dataset.theme === "dark") return "dark";
  if (html.classList.contains("light") || html.dataset.theme === "light") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const TOKENS: [keyof Palette["colors"], string][] = [
  ["bg", "bg"],
  ["bg2", "bg2"],
  ["pattern", "pattern"],
  ["ink", "ink"],
  ["inkMuted", "ink-muted"],
  ["accent", "accent"],
  ["onAccent", "on-accent"],
  ["card", "card"],
  ["cardEdge", "card-edge"],
  ["glow", "glow"],
  ["shadow", "shadow"],
  ["vignette", "vignette"],
  ["focus", "focus"],
];

function tokens(light: Palette, dark: Palette): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, name] of TOKENS) {
    out[`--mh-l-${name}`] = light.colors[k];
    out[`--mh-d-${name}`] = dark.colors[k];
  }
  return out;
}

// motion's animation features (hover, focus, springs, drag) arrive after first paint: the eager bundle stays small.
const loadMotionFeatures = () => import("./parts/motion-features").then((mod) => mod.default);

const AUTO_DARK: PaletteKey = "banquette";
const AUTO_LIGHT: PaletteKey = "butcher";

export function MapleHero({ palette: paletteProp, settings = heroSettings, units: unitsProp, onReserve, className }: MapleHeroProps) {
  const choice = paletteProp ?? settings.palette;
  const isAuto = choice === "auto";
  const reduced = useSyncExternalStore(subscribeReduced, getReduced, () => false);
  // True on the client: a page rendered only in the browser (no server HTML, no inline script run) is scripted too.
  const scripted = useSyncExternalStore(noSubscribe, () => true, () => false);
  const scheme = useSyncExternalStore(subscribeScheme, getScheme, () => null);
  const resolvedKey: PaletteKey | null = isAuto ? (scheme ? (scheme === "dark" ? AUTO_DARK : AUTO_LIGHT) : null) : choice;
  const palette = resolvedKey ? palettes[resolvedKey] : null;
  const light = isAuto ? palettes[AUTO_LIGHT] : palettes[choice];
  const dark = isAuto ? palettes[AUTO_DARK] : palettes[choice];

  const [bus] = useState(() => new MapleBus());
  const id = useId().replace(/:/g, "");
  const heroRef = useRef<HTMLElement | null>(null);
  const boardRef = useRef<HTMLElement | null>(null);
  const lastPlate = useRef<HTMLElement | null>(null);

  const cuts = settings.cuts;
  const [selected, setSelected] = useState<CutId>(settings.defaultCut);
  const cut = cuts.find((c) => c.id === selected) ?? cuts[0];
  const stops = settings.doneness;
  const [committed, setCommitted] = useState(() => Math.max(0, stops.findIndex((s) => s.key === cut.chefsDoneness)));
  const [shown, setShown] = useState(committed);
  const [units, setUnits] = useState<Units>(unitsProp ?? settings.units);
  const [stampKey, setStampKey] = useState(0);
  const [sheet, setSheet] = useState(false);
  const [pickCount, setPickCount] = useState(0);

  // With reduced motion there is no engine and no intro: her first line still comes, a beat after load.
  useEffect(() => {
    if (!reduced) return;
    const t = setTimeout(() => bus.say(settings.maple.lines.intro, false), 700);
    return () => clearTimeout(t);
  }, [reduced, bus, settings.maple.lines.intro]);

  const onSelect = useCallback(
    (c: Cut, el: HTMLElement, via: "pointer" | "scroll") => {
      bus.setSelected(el);
      lastPlate.current = el;
      if (c.id !== selected) {
        setSelected(c.id);
        setPickCount((n) => n + 1);
      }
      // Every click on a plate, the one already chosen too: she lifts her head into the smile and has her say. A
      // plate scrolled into place on a phone is only looked at.
      if (via === "pointer" && bus.hasRuntime) bus.approve(settings.maple.lines.cuts[c.id], el);
      else if (c.id !== selected) bus.say(settings.maple.lines.cuts[c.id], via === "pointer");
      if (via === "pointer" && window.matchMedia("(max-width: 767px)").matches) setSheet(true);
    },
    [bus, selected, settings.maple.lines.cuts],
  );

  const onCommit = useCallback(
    (i: number) => {
      setShown(i);
      setCommitted(i);
      setStampKey((k) => k + 1);
      const d = stops[i];
      const line = d.key === cut.chefsDoneness ? settings.maple.lines.chefsPick : settings.maple.lines.doneness[d.key];
      if (bus.hasRuntime) bus.approve(line);
      else bus.say(line, true);
    },
    [bus, cut.chefsDoneness, settings.maple.lines, stops],
  );

  const reserve = (e: React.MouseEvent) => {
    if (!onReserve) return;
    e.preventDefault();
    onReserve({ cut, doneness: stops[committed], units });
  };

  // The selected plate's element, for Maple's gaze while the card is in use (and after a reload of the layout).
  const boardCallback = useCallback(
    (el: HTMLElement | null) => {
      boardRef.current = el;
      const plate = el?.querySelector<HTMLElement>(`.mh-plate[data-cut="${selected}"]`) ?? null;
      if (plate) bus.setSelected(plate);
    },
    [bus, selected],
  );

  const m = mapleManifest;
  const fig = m.figure;
  const style = {
    ...tokens(light, dark),
    "--mh-aspect": (m.tiers.desktop.frame.width / m.tiers.desktop.frame.height).toFixed(4),
    // The left of her head in the resting smile, as a fraction of the stage: the short layout leaves her speech room there.
    "--mh-head-l": m.head.smile[1],
    "--mh-fig-top": fig.top,
    "--mh-fig-feet": fig.feet,
    "--mh-hoof-left": Math.max(0, fig.stanceX - fig.stanceWidth / 2 - 0.02).toFixed(4),
    "--mh-fade-ms": `${settings.timings.paletteFadeMs}ms`,
  } as CSSProperties;

  const card = (prefix: string) => (
    <DonenessCard
      settings={settings}
      cut={cut}
      shown={shown}
      committed={committed}
      units={units}
      photos={photoManifest.slices}
      bus={bus}
      reduced={reduced}
      stampKey={stampKey}
      idPrefix={prefix}
      onUnits={setUnits}
      onPreview={setShown}
      onCommit={onCommit}
    />
  );

  return (
    <section
      ref={heroRef}
      className={`mh${className ? ` ${className}` : ""}`}
      data-palette={choice}
      data-auto={isAuto ? "" : undefined}
      data-mode={palette ? palette.mode : undefined}
      data-reduced={reduced ? "" : undefined}
      data-js={scripted ? "" : undefined}
      style={style}
      aria-labelledby={`${id}-h1`}
      suppressHydrationWarning
    >
      {/* Marks the hero as scripted before first paint, so the board's entrance and the card are there from the start. */}
      <script dangerouslySetInnerHTML={{ __html: "document.currentScript.parentElement.setAttribute('data-js','')" }} />
      <LazyMotion features={loadMotionFeatures} strict>
      <Atmosphere active={resolvedKey ? [resolvedKey] : [AUTO_LIGHT, AUTO_DARK]} />
      <div className="mh-frame">
        <Nav settings={settings} idPrefix={id} />
        <div className="mh-copy">
          <p className="mh-eyebrow">{settings.brand.eyebrow}</p>
          <h1 className="mh-h1" id={`${id}-h1`}>
            {settings.copy.h1}
          </h1>
          <div className="mh-lede">
            <p className="mh-sub">{settings.copy.sub}</p>
            <div className="mh-ctas">
              <Cta href={settings.reservationsUrl} variant="brass" onClick={reserve}>
                {settings.copy.primaryCta}
              </Cta>
              <Cta href={settings.menuUrl} variant="line">
                {settings.copy.secondaryCta}
              </Cta>
            </div>
          </div>
          <div className="mh-card-slot">{card(`${id}-card`)}</div>
        </div>
        <MapleStage
          manifest={m}
          settings={settings}
          bus={bus}
          palette={palette}
          autoPair={isAuto && !palette ? { light: palettes[AUTO_LIGHT], dark: palettes[AUTO_DARK] } : null}
          reduced={reduced}
          heroRef={heroRef}
          boardRef={boardRef}
          onIntroLine={() => bus.say(settings.maple.lines.intro, false)}
        />
        <Board
          cuts={cuts}
          selected={selected}
          photos={photoManifest.plates}
          menuUrl={settings.menuUrl}
          bus={bus}
          title={settings.copy.boardTitle}
          hint={settings.copy.boardHint}
          labels={{ yourCut: settings.copy.yourCut, left: (n) => `${n} left tonight` }}
          reduced={reduced}
          staggerMs={settings.timings.boardStaggerMs}
          embers={settings.timings.embers}
          pick={pickCount}
          onSelect={onSelect}
          boardRef={boardCallback}
        />
        <p className="mh-sr">{settings.copy.srMaple}</p>
      </div>
      <AnimatePresence>
        {sheet && (
          <Sheet
            title={cut.name}
            meta={`${cut.weight} · $${cut.price}`}
            onClose={() => {
              setSheet(false);
              lastPlate.current?.focus();
            }}
            reduced={reduced}
          >
            {card(`${id}-sheet`)}
          </Sheet>
        )}
      </AnimatePresence>
      </LazyMotion>
    </section>
  );
}

/** The phone's bottom sheet: the doneness card for the plate just tapped. Esc, the backdrop or a swipe close it. */
function Sheet({ title, meta, onClose, reduced, children }: { title: string; meta: string; onClose: () => void; reduced: boolean; children: React.ReactNode }) {
  const panel = useRef<HTMLDivElement | null>(null);
  const titleId = useId();
  const drag = useDragControls();
  useEffect(() => {
    const el = panel.current;
    el?.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const f = [...el.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), [tabindex='0']")];
        if (!f.length) return;
        const first = f[0];
        const lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  const t = reduced ? { duration: 0.15 } : { type: "spring" as const, stiffness: 380, damping: 36 };
  return (
    <div className="mh-sheet-wrap">
      <m.div className="mh-sheet-backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <m.div
        className="mh-sheet"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1 } : { y: 0 }}
        exit={reduced ? { opacity: 0 } : { y: "100%" }}
        transition={t}
        drag={reduced ? false : "y"}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 90 || info.velocity.y > 600) onClose();
        }}
      >
        {/* Only the handle drags the sheet: the probe rail inside needs horizontal drags of its own. */}
        <span className="mh-sheet-handle" aria-hidden="true" onPointerDown={(e) => drag.start(e)} />
        <div className="mh-sheet-head">
          <div>
            <h2 className="mh-sheet-title" id={titleId}>
              {title}
            </h2>
            <p className="mh-sheet-meta">{meta}</p>
          </div>
          <button type="button" className="mh-sheet-close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
            <PillRing />
          </button>
        </div>
        {children}
      </m.div>
    </div>
  );
}
