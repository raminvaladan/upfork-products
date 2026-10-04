"use client";

import {
  Fragment,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type PointerEvent as ReactPointerEvent,
  type Ref,
} from "react";
import type { BlackHoleApi } from "@/components/infall-engine";
import type { HeroLink } from "@/components/infall-hero-types";

// The hero's parts: the mark, the bar over it, the headline, the two calls to action and the corner readouts.

/** The mark: a black hole seen almost edge on, its photon ring and the disk crossing in front. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 26 26" className={className} aria-hidden>
      <defs>
        <linearGradient id="ifh-mark-disk" x1="0" x2="1">
          <stop offset="0" stopColor="var(--ifh-mark-a)" />
          <stop offset="0.5" stopColor="var(--ifh-mark-b)" />
          <stop offset="1" stopColor="var(--ifh-mark-a)" />
        </linearGradient>
      </defs>
      <circle cx="13" cy="13" r="7.4" fill="none" stroke="var(--ifh-mark-a)" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="13" cy="13" r="6" fill="var(--ifh-mark-void)" />
      <ellipse
        cx="13"
        cy="13"
        rx="12"
        ry="3.1"
        fill="none"
        stroke="url(#ifh-mark-disk)"
        strokeWidth="1.5"
        transform="rotate(-18 13 13)"
      />
    </svg>
  );
}

type NavProps = {
  brand: { name: string; href: string };
  links?: HeroLink[];
  signIn?: HeroLink;
  getStarted?: HeroLink;
};

/**
 * The bar over the hero: the mark and name, the links, sign in and a small call to action. On narrow screens the
 * links fold into a menu that closes on Escape, on a click outside it, and when a link is chosen.
 */
export function Nav({ brand, links = [], signIn, getStarted }: NavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onWide = () => window.innerWidth >= 900 && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWide);
    panelRef.current?.querySelector("a")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWide);
    };
  }, [open]);

  return (
    <header className="ifh-nav">
      <a href={brand.href} className="ifh-brand">
        <LogoMark className="ifh-brand-mark" />
        {brand.name}
      </a>
      {links.length > 0 && (
        <nav aria-label="Main" className="ifh-links">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
      )}
      <div className="ifh-nav-end">
        {signIn && (
          <a href={signIn.href} className="ifh-signin">
            {signIn.label}
          </a>
        )}
        {getStarted && (
          <a href={getStarted.href} className="ifh-pill">
            {getStarted.label}
          </a>
        )}
        {links.length > 0 && (
          <button
            ref={buttonRef}
            type="button"
            className="ifh-menu-button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Close the menu" : "Open the menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden />
            <span aria-hidden />
          </button>
        )}
      </div>
      {open && (
        <div id={panelId} ref={panelRef} className="ifh-menu">
          <nav aria-label="Main">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ifh-menu-end">
            {signIn && (
              <a href={signIn.href} onClick={() => setOpen(false)}>
                {signIn.label}
              </a>
            )}
            {getStarted && (
              <a href={getStarted.href} className="ifh-pill" onClick={() => setOpen(false)}>
                {getStarted.label}
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/**
 * The headline, word by word: a CSS entrance that starts at once (the text is in the server HTML, so the page's
 * largest paint never waits for JavaScript), with the highlight in a warm gradient italic.
 */
export function Headline({ title, highlight, as: Tag = "h1" }: { title: string; highlight?: string; as?: ElementType }) {
  const words = title.trim().split(/\s+/);
  const lit = (highlight ?? words.slice(-2).join(" ")).trim().split(/\s+/);
  const start = findSequence(words, lit);
  const before = start < 0 ? words : words.slice(0, start);
  const after = start < 0 ? [] : words.slice(start + lit.length);
  let i = 0;
  const delay = () => ({ "--ifh-i": i++ }) as CSSProperties;

  return (
    <Tag className="ifh-title">
      {/* spaces sit between the word boxes: inside an inline-block a trailing space would collapse */}
      {before.map((word, k) => (
        <Fragment key={`b${k}`}>
          <span className="ifh-word" style={delay()}>
            {word}
          </span>{" "}
        </Fragment>
      ))}
      {start >= 0 &&
        lit.map((word, k) => (
          <Fragment key={`h${k}`}>
            <span className="ifh-word ifh-highlight" style={delay()}>
              {words[start + k]}
            </span>
            {k < lit.length - 1 ? " " : null}
          </Fragment>
        ))}
      {after.map((word, k) => (
        <Fragment key={`a${k}`}>
          {" "}
          <span className="ifh-word" style={delay()}>
            {word}
          </span>
        </Fragment>
      ))}
    </Tag>
  );
}

function findSequence(words: string[], seq: string[]) {
  const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (let s = 0; s + seq.length <= words.length; s++) {
    if (seq.every((w, k) => norm(words[s + k]) === norm(w))) return s;
  }
  return -1;
}

/**
 * The main call to action. At rest it is the brightest thing on the page; hovered (or focused), a black disc
 * opens from where the pointer came in and the button becomes a little black hole: a golden photon ring round it
 * and the warm glow of a crescent from below. The big black hole flares at the same time (onHoverChange).
 */
export function EclipseButton({ label, href, onHoverChange }: HeroLink & { onHoverChange?: (on: boolean) => void }) {
  const origin = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ifh-x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--ifh-y", `${e.clientY - r.top}px`);
  };
  return (
    <a
      href={href}
      className="ifh-eclipse"
      onPointerEnter={(e) => {
        origin(e);
        onHoverChange?.(true);
      }}
      onPointerLeave={(e) => {
        origin(e);
        onHoverChange?.(false);
      }}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <span className="ifh-eclipse-void" aria-hidden />
      <span className="ifh-eclipse-label">
        {label}
        <svg viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </a>
  );
}

/** The quieter call to action: glass, with a gold dot orbiting its play mark. */
export function FilmButton({ label, href }: HeroLink) {
  return (
    <a href={href} className="ifh-film">
      <span className="ifh-film-mark" aria-hidden>
        <svg viewBox="0 0 9 10">
          <path d="M1 1.2v7.6L8 5z" fill="currentColor" />
        </svg>
        <span className="ifh-film-orbit">
          <i />
        </span>
      </span>
      {label}
    </a>
  );
}

/**
 * The readouts in the bottom corners. The left one is live: the camera's distance falls as the hero scrolls into
 * its dive, its inclination follows the pointer swing, and the disk's rotation rises while the main button is
 * hovered. It writes straight into the DOM a few times a second, so React never re-renders for it.
 */
export function Hud({
  label,
  scrollCue,
  api,
  cueRef,
}: {
  label?: string;
  scrollCue?: string;
  api: BlackHoleApi | null;
  cueRef?: Ref<HTMLParagraphElement>;
}) {
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!api) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 120 || !valueRef.current) return;
      last = now;
      const v = api.getView();
      valueRef.current.textContent = `Distance ${v.distance.toFixed(1)} Rs · Inclination ${v.inclination.toFixed(1)}° · Rotation ×${(1 + 1.4 * v.boost).toFixed(2)}`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [api]);

  return (
    <>
      <p className="ifh-hud ifh-hud-left" aria-hidden>
        {label && <span>{label}</span>}
        <span ref={valueRef}>Distance 34.0 Rs · Inclination 84.5° · Rotation ×1.00</span>
      </p>
      {scrollCue && (
        <p ref={cueRef} className="ifh-hud ifh-hud-right" aria-hidden>
          {scrollCue}
          <i />
        </p>
      )}
    </>
  );
}
