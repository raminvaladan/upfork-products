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

/** The mark: a black hole, its ring and the disk sweeping through it, in the colour of the text round it. */
const MARK = "M458.79 186.76 L458.38 186.15 L457.50 185.99 L456.54 186.38 L455.97 187.26 L456.00 197.00 L455.76 200.88 L455.16 205.00 L454.90 208.50 L452.93 218.50 L451.93 222.38 L449.76 229.25 L445.71 239.25 L443.13 244.38 L439.22 251.25 L433.39 259.75 L430.27 263.75 L426.55 268.00 L420.88 273.75 L414.25 279.55 L407.62 284.45 L401.62 288.24 L394.50 292.23 L383.88 296.80 L376.00 299.45 L366.25 301.85 L360.38 302.90 L349.38 304.00 L339.50 304.00 L328.75 302.88 L323.12 301.85 L314.88 299.89 L310.88 298.74 L305.62 296.85 L295.00 292.23 L289.62 289.29 L281.62 284.27 L275.88 280.07 L268.00 273.25 L261.04 266.00 L254.67 258.00 L248.87 249.32 L247.88 248.89 L246.63 249.09 L246.05 249.51 L245.99 250.25 L250.37 257.25 L253.65 261.88 L256.84 265.88 L261.75 271.38 L266.12 275.75 L270.12 279.37 L274.75 283.12 L278.75 286.07 L284.88 290.07 L288.88 292.43 L292.62 294.37 L301.50 298.54 L310.50 301.76 L320.88 304.58 L326.00 305.51 L337.62 306.82 L346.50 307.12 L357.38 306.31 L363.38 305.49 L367.62 304.68 L376.00 302.60 L385.62 299.40 L390.00 297.63 L395.50 295.11 L401.38 291.99 L406.25 289.07 L410.25 286.40 L415.12 282.82 L422.00 276.99 L425.88 273.25 L429.46 269.50 L433.85 264.25 L438.26 258.38 L443.28 250.50 L448.14 241.25 L451.50 233.38 L454.69 223.75 L456.69 215.75 L458.20 206.00 L458.82 199.38 L458.83 195.25 L459.07 193.12Z M529.09 164.38 L528.82 163.86 L528.42 163.61 L527.25 163.79 L484.38 177.62 L466.50 183.15 L464.24 184.21 L463.83 185.25 L464.00 195.25 L463.82 201.12 L462.80 210.00 L461.82 215.38 L460.03 223.00 L458.30 229.00 L456.67 233.75 L452.65 243.25 L449.24 250.00 L443.29 259.75 L436.47 268.88 L432.06 273.88 L425.79 280.18 L421.25 284.15 L415.88 288.40 L408.88 293.26 L400.38 298.20 L395.00 300.87 L388.12 303.80 L379.50 306.77 L367.50 309.86 L361.88 310.85 L352.62 311.88 L349.12 312.00 L337.00 311.88 L327.88 310.90 L317.50 308.86 L309.88 306.79 L301.00 303.69 L293.50 300.36 L285.50 296.23 L278.75 292.06 L275.00 289.43 L267.12 283.29 L260.23 276.85 L254.47 270.62 L250.55 265.88 L246.60 260.50 L241.10 251.76 L240.64 251.30 L240.11 251.09 L213.38 258.63 L203.25 261.30 L191.12 264.86 L177.62 268.43 L175.32 269.22 L174.96 269.69 L174.97 270.38 L179.26 279.25 L183.74 287.38 L191.71 299.75 L194.59 303.75 L200.85 311.75 L206.69 318.50 L213.07 325.12 L218.12 329.98 L225.25 336.21 L234.12 343.11 L241.12 348.02 L249.00 352.99 L256.12 357.04 L260.88 359.51 L269.62 363.61 L274.88 365.85 L285.62 369.83 L294.62 372.60 L307.75 375.72 L318.50 377.60 L326.62 378.57 L335.62 379.21 L346.12 379.50 L362.50 378.65 L370.88 377.60 L381.75 375.70 L390.12 373.76 L398.12 371.59 L407.00 368.69 L416.88 364.87 L422.12 362.60 L431.12 358.23 L438.00 354.43 L445.00 350.24 L450.88 346.32 L457.88 341.26 L464.75 335.77 L474.96 326.55 L481.29 320.00 L485.15 315.75 L493.07 306.00 L498.14 299.00 L502.20 292.88 L505.15 288.12 L509.24 280.88 L513.60 272.12 L518.14 261.75 L520.87 254.38 L523.53 246.38 L525.46 239.25 L527.70 229.62 L529.65 218.50 L530.67 209.50 L531.25 199.88 L531.25 185.75 L530.67 175.88 L529.60 166.75Z M682.79 91.51 L682.21 90.74 L681.12 90.40 L675.88 91.00 L661.75 94.27 L647.88 97.77 L633.12 100.93 L612.12 104.77 L593.88 107.18 L576.25 108.90 L561.62 109.00 L558.25 108.84 L550.50 108.04 L544.12 107.08 L537.50 105.69 L530.50 103.74 L524.75 101.62 L516.62 97.91 L510.50 94.37 L507.25 92.21 L501.50 87.69 L496.40 82.93 L493.59 79.88 L487.76 72.75 L481.98 66.12 L476.00 60.00 L468.25 52.81 L459.88 45.78 L454.62 41.84 L447.38 36.85 L440.25 32.37 L432.12 27.80 L421.12 22.42 L411.50 18.44 L399.62 14.29 L391.38 12.00 L383.25 10.08 L373.00 8.13 L370.12 7.87 L366.88 7.29 L356.75 6.39 L353.12 6.25 L336.50 6.20 L322.75 7.29 L316.12 8.24 L306.00 10.15 L297.62 12.12 L289.88 14.31 L280.62 17.42 L273.12 20.34 L261.12 25.79 L248.62 32.65 L243.50 35.82 L236.00 40.91 L227.25 47.59 L221.01 52.85 L215.25 58.12 L209.45 64.00 L202.72 71.50 L198.60 76.50 L193.79 82.88 L189.71 88.62 L183.49 98.62 L178.88 107.00 L176.47 111.88 L172.43 120.88 L167.25 134.75 L164.11 145.50 L161.21 158.25 L160.79 161.25 L160.21 163.75 L159.29 170.50 L158.84 176.12 L158.12 181.88 L156.82 188.62 L154.79 195.75 L152.63 201.25 L148.98 209.00 L144.21 216.75 L138.74 223.88 L134.94 228.25 L132.06 231.18 L125.00 237.43 L117.25 243.21 L112.62 246.24 L103.75 251.20 L88.88 258.17 L71.50 265.71 L54.25 272.85 L32.00 281.46 L13.75 288.87 L10.25 290.55 L8.00 292.01 L6.79 293.13 L6.58 294.10 L6.88 294.60 L7.38 294.99 L9.25 295.59 L13.88 295.75 L23.75 294.75 L31.88 293.52 L43.25 291.55 L71.62 285.57 L109.50 276.62 L156.88 264.56 L203.50 251.65 L212.25 248.98 L228.00 244.63 L236.50 242.04 L272.75 231.70 L331.38 214.27 L340.88 211.60 L354.75 207.26 L364.50 204.49 L375.12 201.12 L407.12 191.57 L493.75 164.69 L533.38 151.89 L575.38 137.47 L594.62 130.62 L624.25 119.71 L642.75 112.51 L659.38 105.56 L673.50 98.87 L678.12 96.24 L680.38 94.72 L681.99 93.36 L682.69 92.38Z M444.49 143.75 L444.41 144.78 L443.38 145.46 L415.75 153.35 L401.00 157.81 L392.00 160.26 L377.00 164.78 L364.62 168.21 L352.88 171.78 L337.50 176.15 L236.38 207.50 L235.15 207.62 L234.68 207.29 L234.32 206.62 L233.93 203.88 L233.50 196.62 L233.54 187.25 L233.92 181.50 L234.96 174.25 L236.96 165.00 L238.72 158.88 L239.99 155.25 L242.21 149.62 L244.18 145.25 L247.51 138.75 L253.18 129.62 L258.32 122.75 L263.38 116.88 L269.75 110.56 L278.12 103.62 L282.38 100.59 L287.25 97.50 L295.25 93.10 L304.25 89.17 L309.75 87.15 L314.50 85.71 L321.50 83.95 L326.38 83.01 L333.75 81.93 L341.50 81.50 L348.12 81.50 L356.00 81.93 L364.25 83.18 L368.75 84.14 L376.88 86.25 L384.88 89.06 L390.62 91.51 L398.75 95.59 L402.25 97.62 L408.38 101.60 L414.15 105.93 L417.25 108.49 L421.85 112.69 L425.29 116.08 L428.61 119.75 L432.23 124.12 L435.12 128.00 L440.51 136.25Z M452.33 141.50 L452.32 142.41 L451.62 142.97 L449.12 143.79 L448.51 143.74 L447.86 143.32 L442.08 132.88 L436.08 124.00 L432.10 119.01 L428.07 114.51 L423.75 110.12 L419.00 105.84 L411.38 99.90 L403.88 94.99 L394.12 89.74 L386.38 86.32 L380.62 84.23 L373.88 82.20 L366.00 80.40 L355.38 78.95 L344.88 78.38 L334.38 78.94 L325.00 80.15 L318.88 81.38 L312.00 83.25 L304.50 85.76 L300.00 87.57 L293.50 90.54 L285.75 94.77 L277.00 100.62 L273.00 103.70 L268.01 107.89 L261.65 114.12 L255.70 121.00 L250.71 127.75 L246.74 133.88 L244.69 137.38 L239.87 147.25 L237.12 154.12 L234.24 163.25 L232.49 170.75 L231.38 177.62 L230.90 182.00 L230.40 189.88 L230.38 194.50 L230.75 201.50 L231.45 208.00 L231.20 208.66 L230.74 209.09 L228.38 210.00 L227.20 209.85 L226.58 209.00 L226.05 205.62 L225.38 196.12 L225.38 188.38 L226.15 178.88 L227.08 172.50 L229.10 163.38 L231.54 155.12 L235.04 145.88 L239.57 136.50 L245.54 126.50 L251.98 117.75 L258.20 110.75 L263.50 105.46 L267.75 101.63 L274.50 96.37 L280.12 92.49 L288.50 87.55 L298.00 83.01 L305.12 80.22 L309.88 78.68 L319.88 76.04 L331.12 74.14 L340.25 73.42 L349.50 73.43 L358.38 74.13 L364.25 74.98 L369.50 76.03 L380.38 78.97 L386.38 81.01 L390.88 82.82 L400.75 87.52 L409.38 92.56 L418.88 99.41 L422.88 102.70 L426.50 106.00 L431.48 111.00 L435.12 115.00 L438.31 118.88 L444.33 127.25 L448.33 133.75Z";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 689 386" className={className} aria-hidden>
      <path fill="currentColor" fillRule="evenodd" d={MARK} />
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
 * The main call to action. At rest it is the brightest thing on the page; hovered, or focused from the keyboard, it
 * becomes a little black hole: a dark disc grows from its middle, a bright arc orbits its rim and a crescent's glow
 * wakes underneath, while the big black hole flares with it (onHoverChange). The motion is all CSS.
 */
export function EclipseButton({ label, href, onHoverChange }: HeroLink & { onHoverChange?: (on: boolean) => void }) {
  return (
    <a
      href={href}
      className="ifh-eclipse"
      onPointerEnter={(e) => e.pointerType !== "touch" && onHoverChange?.(true)}
      onPointerLeave={() => onHoverChange?.(false)}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
    >
      <span className="ifh-eclipse-void" aria-hidden />
      <span className="ifh-eclipse-ring" aria-hidden />
      <span className="ifh-eclipse-label">
        {label}
        <svg viewBox="0 0 16 16" fill="none" aria-hidden>
          <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </a>
  );
}

/** The quieter call to action: frosted glass whose light follows the pointer, and a gold dot orbiting its play mark. */
export function FilmButton({ label, href }: HeroLink) {
  const follow = (e: ReactPointerEvent<HTMLAnchorElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ifh-x", `${(e.clientX - r.left).toFixed(1)}px`);
    e.currentTarget.style.setProperty("--ifh-y", `${(e.clientY - r.top).toFixed(1)}px`);
  };
  return (
    <a href={href} className="ifh-film" onPointerEnter={follow} onPointerMove={follow}>
      <span className="ifh-film-glow" aria-hidden />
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
