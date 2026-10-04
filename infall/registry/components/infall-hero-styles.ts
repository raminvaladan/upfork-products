// The hero's styles, rendered by the hero in a <style> element. Every class, custom property and keyframe starts
// with ifh-, so nothing collides with your own CSS.
export const INFALL_HERO_CSS = `/* ============================================================================
   Infall hero: tokens and effects.
   Every class and keyframe starts with ifh- so nothing collides with your CSS.
   theme="auto" follows a .dark class or data-theme="dark" on any ancestor.
   ========================================================================== */

.ifh {
  /* light: the same picture in ink on paper. While the dive is in the dark, the hero sets --ifh-night (0 to 1) and
     the bar's and the readouts' ink turns to the dark theme's, so they stay readable on the black */
  --ifh-night: 0;
  --ifh-bg: #f3eee6;
  --ifh-text: color-mix(in oklab, #17110b, #f6eee4 calc(var(--ifh-night) * 100%));
  --ifh-text-2: color-mix(in oklab, rgb(23 17 11 / 0.7), rgb(240 228 214 / 0.76) calc(var(--ifh-night) * 100%));
  --ifh-text-3: color-mix(in oklab, rgb(23 17 11 / 0.5), rgb(240 228 214 / 0.5) calc(var(--ifh-night) * 100%));
  --ifh-line: color-mix(in oklab, rgb(23 17 11 / 0.14), rgb(255 226 196 / 0.16) calc(var(--ifh-night) * 100%));
  --ifh-line-strong: rgb(23 17 11 / 0.3);
  --ifh-glass: color-mix(in oklab, rgb(255 255 255 / 0.42), rgb(255 245 235 / 0.05) calc(var(--ifh-night) * 100%));
  --ifh-glass-hover: rgb(255 255 255 / 0.7);
  --ifh-menu-bg: rgb(247 243 236 / 0.82);
  --ifh-gold: #a24f16;
  --ifh-ember: #c4581c;
  --ifh-hl-a: #3a1606;
  --ifh-hl-b: #7a3410;
  --ifh-hl-c: #b8571c;
  --ifh-hl-d: #d97a2c;
  --ifh-btn-a: color-mix(in oklab, #1d140d, #fffaf2 calc(var(--ifh-night) * 100%));
  --ifh-btn-b: color-mix(in oklab, #0b0705, #f0e3d0 calc(var(--ifh-night) * 100%));
  --ifh-btn-text: color-mix(in oklab, #f6eee4, #140d07 calc(var(--ifh-night) * 100%));
  --ifh-btn-ring: linear-gradient(180deg, rgb(255 255 255 / 0.32), rgb(255 255 255 / 0.06) 55%, rgb(255 196 140 / 0.26));
  --ifh-btn-glow: 0 1px 1px rgb(60 30 10 / 0.12), 0 10px 26px -12px rgb(60 30 10 / 0.6);
  --ifh-btn-glow-hover: 0 1px 1px rgb(60 30 10 / 0.12), 0 0 22px -6px rgb(214 110 40 / 0.5), 0 16px 34px -14px rgb(90 40 10 / 0.7);
  --ifh-sheen: rgb(255 236 214 / 0.32);
  --ifh-glass-ring: linear-gradient(180deg, rgb(255 255 255 / 0.95), rgb(23 17 11 / 0.1) 55%, rgb(23 17 11 / 0.2));
  --ifh-glass-light: rgb(196 88 28 / 0.1);
  --ifh-glass-rim: rgb(196 88 28 / 0.8);
  --ifh-ease: cubic-bezier(0.22, 1, 0.36, 1);
  --ifh-shadow: 0 1px 18px rgb(243 238 230 / 0.9);
  --ifh-glow: drop-shadow(0 1px 14px rgb(243 238 230 / 0.85));
  --ifh-pad: clamp(16px, 3.4vw, 48px);
  --ifh-copy-bottom: clamp(56px, 8.5vh, 110px);
  --ifh-min-height: 620px;

  color-scheme: light;
  /* the scroll track; the stage inside it is what you see. clip, not hidden, so the stage can stick */
  position: relative;
  overflow: clip;
  height: max(100svh, var(--ifh-min-height));
  background: var(--ifh-bg);
  color: var(--ifh-text);
  font-family: var(--font-geist, "Geist"), ui-sans-serif, system-ui, sans-serif;
}

.ifh[data-ifh-theme="dark"],
:where(.dark, [data-theme="dark"]) .ifh[data-ifh-theme="auto"] {
  --ifh-bg: #020203;
  --ifh-text: #f6eee4;
  --ifh-text-2: rgb(240 228 214 / 0.76);
  --ifh-text-3: rgb(240 228 214 / 0.5);
  --ifh-line: rgb(255 226 196 / 0.16);
  --ifh-line-strong: rgb(255 220 185 / 0.38);
  --ifh-glass: rgb(255 245 235 / 0.05);
  --ifh-glass-hover: rgb(255 245 235 / 0.1);
  --ifh-menu-bg: rgb(12 9 7 / 0.78);
  --ifh-gold: #ffc37a;
  --ifh-ember: #ff8a3d;
  --ifh-hl-a: #fff4de;
  --ifh-hl-b: #ffd08a;
  --ifh-hl-c: #ff9a4a;
  --ifh-hl-d: #ff7a2e;
  --ifh-btn-a: #fffaf2;
  --ifh-btn-b: #f0e3d0;
  --ifh-btn-text: #140d07;
  --ifh-btn-ring: linear-gradient(180deg, rgb(255 255 255 / 0.95), rgb(255 222 186 / 0.5) 50%, rgb(226 150 86 / 0.7));
  --ifh-btn-glow: 0 0 0 1px rgb(255 205 150 / 0.06), 0 10px 32px -12px rgb(255 140 50 / 0.55);
  --ifh-btn-glow-hover: 0 0 0 1px rgb(255 170 90 / 0.2), 0 0 28px -4px rgb(255 150 60 / 0.6), 0 16px 44px -14px rgb(255 120 40 / 0.7);
  --ifh-sheen: rgb(255 170 90 / 0.5);
  --ifh-glass-ring: linear-gradient(180deg, rgb(255 240 222 / 0.44), rgb(255 240 222 / 0.08) 55%, rgb(255 240 222 / 0.2));
  --ifh-glass-light: rgb(255 214 170 / 0.14);
  --ifh-glass-rim: rgb(255 204 150 / 0.95);
  --ifh-shadow: 0 2px 22px rgb(0 0 0 / 0.7);
  --ifh-glow: drop-shadow(0 2px 16px rgb(0 0 0 / 0.6));
  color-scheme: dark;
}

/* with the dive, the track is longer than the screen by the pinned stretch the camera falls through */
.ifh[data-ifh-dive] {
  height: calc(max(100svh, var(--ifh-min-height)) + var(--ifh-dive-length, 150svh));
}
.ifh-stage {
  position: sticky;
  top: 0;
  isolation: isolate;
  overflow: hidden;
  height: 100svh;
  min-height: var(--ifh-min-height);
}

.ifh-sky {
  position: absolute;
  inset: 0;
  z-index: 0;
}
/* the end of the dive: the page's own background opens out of the dark from the middle (where the next section
   starts); --ifh-iris is set by the hero */
.ifh-veil {
  --ifh-iris: 0%;
  position: absolute;
  inset: 0;
  z-index: 1;
  background: radial-gradient(circle at 50% 50%, var(--ifh-bg) calc(var(--ifh-iris) - 25%), transparent var(--ifh-iris));
  pointer-events: none;
}

/* ---- Navigation ------------------------------------------------------------ */

.ifh-nav {
  position: absolute;
  inset: 0 0 auto;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 32px;
  height: 76px;
  padding-inline: var(--ifh-pad);
  animation: ifh-in 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.1s both;
}
.ifh-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--ifh-text);
  text-decoration: none;
}
.ifh-brand-mark {
  flex: none;
  width: auto;
  height: 20px;
  aspect-ratio: 689 / 386;
}
.ifh-links {
  display: flex;
  gap: 30px;
  margin-inline: auto;
}
.ifh-links a,
.ifh-signin {
  font-size: 14px;
  color: var(--ifh-text-2);
  text-decoration: none;
  transition: color 0.2s;
}
.ifh-links a:hover,
.ifh-signin:hover {
  color: var(--ifh-text);
}
.ifh-nav-end {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-left: auto;
}
.ifh-links + .ifh-nav-end {
  margin-left: 0;
}
.ifh-pill {
  --ifh-on: 0;
  --ifh-ring: var(--ifh-btn-ring);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  color: var(--ifh-btn-text);
  background: linear-gradient(180deg, var(--ifh-btn-a), var(--ifh-btn-b));
  box-shadow: var(--ifh-btn-glow);
  text-decoration: none;
  transform: translateY(calc(var(--ifh-on) * -1px));
  transition:
    transform 0.5s var(--ifh-ease),
    box-shadow 0.6s var(--ifh-ease);
}
/* a sheen that sweeps across once each time the pointer comes in */
.ifh-pill::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
  background: linear-gradient(105deg, transparent 32%, var(--ifh-sheen) 48%, transparent 64%);
  transform: translateX(-115%);
  pointer-events: none;
}
@media (hover: hover) {
  .ifh-pill:hover {
    --ifh-on: 1;
    box-shadow: var(--ifh-btn-glow-hover);
  }
  .ifh-pill:hover::after {
    transform: translateX(115%);
    transition: transform 0.9s var(--ifh-ease);
  }
}
.ifh-pill:active {
  transform: scale(0.97);
}
.ifh-nav a:not(.ifh-pill):focus-visible,
.ifh-menu a:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 3px;
  border-radius: 8px;
}
.ifh-menu-button:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 3px;
}
.ifh-menu-button {
  --ifh-ring: var(--ifh-glass-ring);
  position: relative;
  display: none;
  place-items: center;
  align-content: center;
  gap: 5px;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background-color: var(--ifh-glass);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  color: var(--ifh-text);
  cursor: pointer;
  transition: background-color 0.3s ease;
}
@media (hover: hover) {
  .ifh-menu-button:hover {
    background-color: var(--ifh-glass-hover);
  }
}
.ifh-pill:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 3px;
}
.ifh-menu-button span {
  display: block;
  width: 16px;
  height: 1.5px;
  border-radius: 1px;
  background: currentColor;
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.ifh-menu-button[aria-expanded="true"] span:first-child {
  transform: translateY(3.25px) rotate(45deg);
}
.ifh-menu-button[aria-expanded="true"] span:last-child {
  transform: translateY(-3.25px) rotate(-45deg);
}
.ifh-menu {
  position: absolute;
  top: 70px;
  inset-inline: var(--ifh-pad);
  z-index: 4;
  padding: 8px;
  border-radius: 18px;
  background: var(--ifh-menu-bg);
  box-shadow: inset 0 0 0 1px var(--ifh-line), 0 30px 80px -30px rgb(0 0 0 / 0.55);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  animation: ifh-menu-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}
.ifh-menu nav {
  display: flex;
  flex-direction: column;
}
.ifh-menu nav a {
  padding: 13px 12px;
  border-radius: 10px;
  font-size: 16px;
  color: var(--ifh-text);
  text-decoration: none;
}
.ifh-menu nav a:hover {
  background: var(--ifh-glass-hover);
}
.ifh-menu-end {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 6px;
  padding: 12px 12px 6px;
  border-top: 1px solid var(--ifh-line);
}
.ifh-menu-end > a:not(.ifh-pill) {
  font-size: 15px;
  color: var(--ifh-text-2);
  text-decoration: none;
}

/* ---- The words ------------------------------------------------------------- */

.ifh-copy {
  position: absolute;
  inset-inline: 0;
  bottom: var(--ifh-copy-bottom);
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-inline: var(--ifh-pad);
  text-align: center;
}
.ifh-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin: 0;
  font-family: var(--font-geist-mono, "Geist Mono"), ui-monospace, monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ifh-text-3);
  text-decoration: none;
  text-shadow: var(--ifh-shadow);
  animation: ifh-in 0.8s cubic-bezier(0.2, 0.8, 0.2, 1) 0.25s both;
}
.ifh-eyebrow b {
  font-weight: 500;
  color: var(--ifh-gold);
}
.ifh-eyebrow svg {
  width: 12px;
  height: 12px;
  transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
}
a.ifh-eyebrow:hover {
  color: var(--ifh-text-2);
}
a.ifh-eyebrow:hover svg {
  transform: translateX(3px);
}
.ifh-eyebrow-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ifh-ember);
  box-shadow: 0 0 10px 2px color-mix(in oklab, var(--ifh-ember) 65%, transparent);
  animation: ifh-pulse 2.6s ease-in-out infinite;
}
.ifh-title {
  max-width: 24ch;
  margin: 16px 0 0;
  font-family: var(--font-instrument-serif, "Instrument Serif"), ui-serif, Georgia, serif;
  font-size: clamp(2.6rem, 4.3vw + 0.7rem, 5.6rem);
  font-weight: 400;
  line-height: 1.02;
  letter-spacing: -0.012em;
  color: var(--ifh-text);
  text-wrap: balance;
  text-shadow: var(--ifh-shadow);
}
/* word by word, CSS only, so the text is in the server HTML and readable without JS */
.ifh-word {
  display: inline-block;
  animation: ifh-word 0.95s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  animation-delay: calc(0.4s + var(--ifh-i, 0) * 70ms);
}
.ifh-highlight {
  padding-right: 0.06em;
  font-style: italic;
  background: linear-gradient(100deg, var(--ifh-hl-a) 8%, var(--ifh-hl-b) 42%, var(--ifh-hl-c) 78%, var(--ifh-hl-d));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  text-shadow: none;
  filter: var(--ifh-glow);
}
.ifh-sub {
  max-width: 36rem;
  margin: 18px 0 0;
  font-size: clamp(0.98rem, 0.3vw + 0.92rem, 1.1rem);
  line-height: 1.6;
  color: var(--ifh-text-2);
  text-wrap: pretty;
  text-shadow: var(--ifh-shadow);
  animation: ifh-in 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 0.95s both;
}
.ifh-ctas {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 28px;
  animation: ifh-in 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 1.15s both;
}

/* ---- Rings -------------------------------------------------------------------
   Every button's border is a ring cut out of a gradient by a mask, not a box-shadow or a border: the same width all
   the way round, crisp on the curves at any zoom, and free to be a gradient (light from above, warmth below). Each
   button sets --ifh-ring. */

.ifh-pill::before,
.ifh-menu-button::before,
.ifh-eclipse::before,
.ifh-eclipse-ring,
.ifh-film::before,
.ifh-film::after,
.ifh-film-mark::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 2;
  padding: var(--ifh-ring-width, 1.5px);
  border-radius: inherit;
  background: var(--ifh-ring);
  pointer-events: none;
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask-composite: exclude;
}

/* ---- The eclipse button ------------------------------------------------------
   At rest the brightest thing on the page. Hovered (or focused from the keyboard), a black disc grows from its middle
   with a soft edge, a bright arc starts to orbit its rim like light round the hole, a crescent's glow wakes
   underneath, and the big black hole flares with it (onHoverChange). --ifh-on runs it all: 0 at rest, 1 hovered. */

.ifh-eclipse {
  --ifh-on: 0;
  --ifh-ring: var(--ifh-btn-ring);
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  height: 48px;
  padding: 0 22px 0 24px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: -0.005em;
  color: color-mix(in oklab, var(--ifh-btn-text), #fbefe1 calc(var(--ifh-on) * 100%));
  background: linear-gradient(180deg, var(--ifh-btn-a), var(--ifh-btn-b));
  box-shadow: var(--ifh-btn-glow);
  text-decoration: none;
  transform: translateY(calc(var(--ifh-on) * -1px));
  transition:
    transform 0.5s var(--ifh-ease),
    box-shadow 0.6s var(--ifh-ease),
    color 0.35s ease;
}
@media (hover: hover) {
  .ifh-eclipse:hover {
    --ifh-on: 1;
    box-shadow: var(--ifh-btn-glow-hover);
  }
  .ifh-eclipse:hover .ifh-eclipse-ring {
    animation-play-state: running;
  }
}
.ifh-eclipse:focus-visible {
  --ifh-on: 1;
  box-shadow: var(--ifh-btn-glow-hover);
  outline: 2px solid var(--ifh-gold);
  outline-offset: 4px;
}
.ifh-eclipse:focus-visible .ifh-eclipse-ring {
  animation-play-state: running;
}
.ifh-eclipse:active {
  transform: scale(0.98);
}
/* the resting rim gives way to the orbiting one */
.ifh-eclipse::before {
  opacity: calc(1 - var(--ifh-on));
  transition: opacity 0.5s var(--ifh-ease);
}
/* the disc: twice the button's width, so it covers every corner, feathered at the edge; it grows slower than it goes */
.ifh-eclipse-void {
  position: absolute;
  z-index: 0;
  top: 50%;
  left: 50%;
  width: 200%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: radial-gradient(closest-side, #060403 62%, #170b05 82%, rgb(23 11 5 / 0) 100%);
  transform: translate(-50%, -50%) scale(var(--ifh-on));
  transition: transform calc(0.45s + 0.3s * var(--ifh-on)) var(--ifh-ease);
  pointer-events: none;
}
/* the crescent's warm glow from below, once the disc has grown */
.ifh-eclipse::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
  background: radial-gradient(120% 95% at 50% 140%, rgb(255 140 60 / 0.6), rgb(255 140 60 / 0) 62%);
  opacity: var(--ifh-on);
  transition: opacity 0.45s ease calc(0.12s * var(--ifh-on));
  pointer-events: none;
}
/* light orbiting the rim: a bright arc running round a faint ring */
.ifh-eclipse-ring {
  --ifh-ring:
    conic-gradient(
      from var(--ifh-spin),
      rgb(255 176 92 / 0) 0deg,
      rgb(255 176 92 / 0) 40deg,
      #ffb45e 110deg,
      #fff3df 145deg,
      #ffb45e 180deg,
      rgb(255 176 92 / 0) 250deg
    ),
    linear-gradient(rgb(255 190 120 / 0.42), rgb(255 190 120 / 0.42));
  opacity: var(--ifh-on);
  transition: opacity 0.5s var(--ifh-ease);
  animation: ifh-spin 2.6s linear infinite paused;
}
.ifh-eclipse-label {
  position: relative;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.ifh-eclipse-label svg {
  width: 16px;
  height: 16px;
  transform: translateX(calc(var(--ifh-on) * 3px));
  transition: transform 0.5s var(--ifh-ease);
}

/* ---- The film button -------------------------------------------------------
   Frosted glass. Hovered, a soft light follows the pointer inside it, the rim lights up where the pointer is
   nearest, and the play mark brightens. */

.ifh-film {
  --ifh-on: 0;
  --ifh-ring: var(--ifh-glass-ring);
  --ifh-x: 50%;
  --ifh-y: 50%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 22px 0 12px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 500;
  color: var(--ifh-text);
  background-color: var(--ifh-glass);
  -webkit-backdrop-filter: blur(14px) saturate(1.4);
  backdrop-filter: blur(14px) saturate(1.4);
  box-shadow: 0 12px 30px -18px rgb(0 0 0 / 0.55);
  text-decoration: none;
  transform: translateY(calc(var(--ifh-on) * -1px));
  transition:
    transform 0.5s var(--ifh-ease),
    background-color 0.4s ease;
}
@media (hover: hover) {
  .ifh-film:hover {
    --ifh-on: 1;
    background-color: var(--ifh-glass-hover);
  }
}
.ifh-film:focus-visible {
  --ifh-on: 1;
  outline: 2px solid var(--ifh-gold);
  outline-offset: 4px;
}
.ifh-film:active {
  transform: scale(0.98);
}
.ifh-film-glow {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: radial-gradient(110px circle at var(--ifh-x) var(--ifh-y), var(--ifh-glass-light), transparent 70%);
  opacity: var(--ifh-on);
  transition: opacity 0.4s ease;
  pointer-events: none;
}
/* the rim, lit where the pointer is nearest */
.ifh-film::after {
  --ifh-ring: radial-gradient(80px circle at var(--ifh-x) var(--ifh-y), var(--ifh-glass-rim), transparent 72%);
  opacity: var(--ifh-on);
  transition: opacity 0.4s ease;
}
.ifh-film-mark {
  --ifh-ring: linear-gradient(180deg, var(--ifh-line-strong), var(--ifh-line));
  --ifh-ring-width: 1.25px;
  position: relative;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: color-mix(in oklab, var(--ifh-glass-light), transparent calc(100% - var(--ifh-on) * 100%));
  transition: background-color 0.4s ease;
}
.ifh-film-mark svg {
  width: 9px;
  height: 10px;
  margin-left: 2px;
  transform: scale(calc(1 + var(--ifh-on) * 0.12));
  transition: transform 0.5s var(--ifh-ease);
}
.ifh-film-orbit {
  position: absolute;
  inset: -3px;
  animation: ifh-orbit 6s linear infinite;
}
.ifh-film-orbit i {
  position: absolute;
  top: 0;
  left: 50%;
  width: 4px;
  height: 4px;
  margin-left: -2px;
  border-radius: 50%;
  background: var(--ifh-gold);
  box-shadow: 0 0 calc(6px + var(--ifh-on) * 6px) var(--ifh-gold);
  transition: box-shadow 0.4s ease;
}

/* ---- Readouts -------------------------------------------------------------- */

.ifh-hud {
  position: absolute;
  bottom: 24px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0;
  font-family: var(--font-geist-mono, "Geist Mono"), ui-monospace, monospace;
  font-size: 10.5px;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--ifh-text-3);
  animation: ifh-in 0.9s cubic-bezier(0.2, 0.8, 0.2, 1) 1.6s both;
}
.ifh-hud-left {
  left: var(--ifh-pad);
}
.ifh-hud-left span + span::before {
  content: "·";
  margin-right: 12px;
}
.ifh-hud-right {
  right: var(--ifh-pad);
}
.ifh-hud-right i {
  position: relative;
  display: block;
  width: 1px;
  height: 28px;
  overflow: hidden;
  background: linear-gradient(var(--ifh-text-3), transparent);
}
.ifh-hud-right i::after {
  content: "";
  position: absolute;
  top: -6px;
  left: -1px;
  width: 3px;
  height: 6px;
  border-radius: 2px;
  background: var(--ifh-gold);
  animation: ifh-fall 2.4s cubic-bezier(0.5, 0, 0.5, 1) infinite;
}

/* ---- Keyframes ------------------------------------------------------------- */

@property --ifh-spin {
  syntax: "<angle>";
  inherits: false;
  initial-value: 0deg;
}
@keyframes ifh-spin {
  to {
    --ifh-spin: 360deg;
  }
}

/* no blur in the entrances: an animated blur keeps the GPU busy just when the black hole is setting up */
@keyframes ifh-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}
@keyframes ifh-word {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
}
@keyframes ifh-menu-in {
  from {
    opacity: 0;
    transform: translateY(-6px) scale(0.98);
  }
}
@keyframes ifh-pulse {
  50% {
    opacity: 0.5;
    transform: scale(0.8);
  }
}
@keyframes ifh-orbit {
  to {
    transform: rotate(360deg);
  }
}
@keyframes ifh-fall {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  100% {
    transform: translateY(34px);
    opacity: 0;
  }
}

/* ---- Smaller screens --------------------------------------------------------- */

@media (max-width: 899px) {
  .ifh-links {
    display: none;
  }
  .ifh-links + .ifh-nav-end {
    margin-left: auto;
  }
  .ifh-menu-button {
    display: grid;
  }
}
/* the live readout needs the width; under 720 px only the scroll cue stays */
@media (max-width: 719px) {
  .ifh-hud-left {
    display: none;
  }
}
@media (max-width: 599px) {
  .ifh {
    --ifh-copy-bottom: 72px;
    --ifh-min-height: 640px;
  }
  .ifh-nav {
    height: 68px;
  }
  .ifh-nav-end {
    gap: 10px;
  }
  .ifh-nav-end > .ifh-signin,
  .ifh-nav-end > .ifh-pill {
    display: none;
  }
  /* one line on a phone: smaller, tighter, never wrapping inside its parts */
  .ifh-eyebrow {
    gap: 7px;
    font-size: 10px;
    letter-spacing: 0.12em;
    white-space: nowrap;
  }
  .ifh-title {
    font-size: clamp(2.35rem, 10vw, 3rem);
  }
  .ifh-ctas {
    gap: 10px;
  }
  .ifh-eclipse,
  .ifh-film {
    height: 46px;
  }
  .ifh-hud-right {
    inset-inline: 0;
    bottom: 22px;
    justify-content: center;
  }
}

@media (max-width: 374px) {
  .ifh-eyebrow b,
  .ifh-eyebrow b + span {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ifh-nav,
  .ifh-eyebrow,
  .ifh-word,
  .ifh-sub,
  .ifh-ctas,
  .ifh-hud,
  .ifh-menu,
  .ifh-eyebrow-dot,
  .ifh-film-orbit,
  .ifh-hud-right i::after {
    animation: none;
  }
  .ifh-eclipse-void,
  .ifh-eclipse-label svg,
  .ifh-film-mark svg {
    transition: none;
  }
  .ifh-eclipse,
  .ifh-film,
  .ifh-pill {
    transform: none;
  }
  .ifh-eclipse-ring {
    animation: none;
  }
  .ifh-pill::after {
    display: none;
  }
  /* no dive: the hero is one screen tall, and there is nothing to fall into */
  .ifh[data-ifh-dive] {
    height: max(100svh, var(--ifh-min-height));
  }
  .ifh-hud-right {
    display: none;
  }
}
`;
