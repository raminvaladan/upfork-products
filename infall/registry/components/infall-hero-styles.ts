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
  --ifh-btn-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.06), 0 14px 34px -16px rgb(60 30 10 / 0.6);
  --ifh-btn-shadow-sm: inset 0 0 0 1px rgb(255 255 255 / 0.06), 0 8px 22px -12px rgb(60 30 10 / 0.55);
  --ifh-shadow: 0 1px 18px rgb(243 238 230 / 0.9);
  --ifh-glow: drop-shadow(0 1px 14px rgb(243 238 230 / 0.85));
  --ifh-mark-a: color-mix(in oklab, #a24f16, #ff8a3d calc(var(--ifh-night) * 100%));
  --ifh-mark-b: color-mix(in oklab, #3a1606, #fff1d6 calc(var(--ifh-night) * 100%));
  --ifh-mark-void: #0a0706;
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
  --ifh-btn-shadow: inset 0 0 0 1px rgb(255 232 205 / 0.55), 0 10px 40px -12px rgb(255 150 60 / 0.75);
  --ifh-btn-shadow-sm: inset 0 0 0 1px rgb(255 230 200 / 0.5), 0 6px 24px -10px rgb(255 150 60 / 0.6);
  --ifh-shadow: 0 2px 22px rgb(0 0 0 / 0.7);
  --ifh-glow: drop-shadow(0 2px 16px rgb(0 0 0 / 0.6));
  --ifh-mark-a: #ff8a3d;
  --ifh-mark-b: #fff1d6;
  --ifh-mark-void: #000;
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
  width: 26px;
  height: 26px;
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
  display: inline-flex;
  align-items: center;
  height: 36px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 500;
  color: var(--ifh-btn-text);
  background: linear-gradient(180deg, var(--ifh-btn-a), var(--ifh-btn-b));
  box-shadow: var(--ifh-btn-shadow-sm);
  text-decoration: none;
  transition: transform 0.2s;
}
.ifh-pill:active {
  transform: scale(0.97);
}
.ifh-nav a:focus-visible,
.ifh-menu a:focus-visible,
.ifh-menu-button:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 3px;
  border-radius: 8px;
}
.ifh-menu-button {
  display: none;
  place-items: center;
  align-content: center;
  gap: 5px;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: 999px;
  background: var(--ifh-glass);
  box-shadow: inset 0 0 0 1px var(--ifh-line);
  color: var(--ifh-text);
  cursor: pointer;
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

/* ---- The eclipse button ------------------------------------------------------ */

.ifh-eclipse {
  --ifh-x: 50%;
  --ifh-y: 50%;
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
  color: var(--ifh-btn-text);
  background: linear-gradient(180deg, var(--ifh-btn-a), var(--ifh-btn-b));
  box-shadow: var(--ifh-btn-shadow);
  text-decoration: none;
  transition:
    box-shadow 0.55s cubic-bezier(0.2, 0.8, 0.2, 1),
    color 0.35s 0.05s,
    transform 0.2s;
}
/* the black disc that opens from where the pointer came in, with a crescent's glow from below */
.ifh-eclipse-void {
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background:
    radial-gradient(120% 90% at 50% 135%, rgb(255 140 60 / 0.55), rgb(255 140 60 / 0) 60%),
    radial-gradient(100% 140% at 50% 50%, #0b0705 55%, #1a0d06);
  clip-path: circle(0px at var(--ifh-x) var(--ifh-y));
  transition: clip-path 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.ifh-eclipse:hover,
.ifh-eclipse:focus-visible {
  color: #f6eee4;
  box-shadow:
    inset 0 0 0 1px rgb(255 196 130 / 0.85),
    0 0 0 1px rgb(255 150 70 / 0.22),
    0 0 26px -2px rgb(255 150 60 / 0.55),
    0 0 70px -10px rgb(255 120 40 / 0.5);
}
.ifh-eclipse:hover .ifh-eclipse-void,
.ifh-eclipse:focus-visible .ifh-eclipse-void {
  clip-path: circle(170px at var(--ifh-x) var(--ifh-y));
}
.ifh-eclipse:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 4px;
}
.ifh-eclipse:active {
  transform: scale(0.98);
}
.ifh-eclipse-label {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}
.ifh-eclipse-label svg {
  width: 16px;
  height: 16px;
  transition: transform 0.35s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.ifh-eclipse:hover .ifh-eclipse-label svg {
  transform: translateX(3px);
}

/* ---- The film button ------------------------------------------------------- */

.ifh-film {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 22px 0 14px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 500;
  color: var(--ifh-text);
  background: var(--ifh-glass);
  box-shadow: inset 0 0 0 1px var(--ifh-line);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  text-decoration: none;
  transition:
    background 0.3s,
    box-shadow 0.3s;
}
.ifh-film:hover {
  background: var(--ifh-glass-hover);
  box-shadow: inset 0 0 0 1px var(--ifh-line-strong);
}
.ifh-film:focus-visible {
  outline: 2px solid var(--ifh-gold);
  outline-offset: 4px;
}
.ifh-film-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px var(--ifh-line-strong);
}
.ifh-film-mark svg {
  width: 9px;
  height: 10px;
  margin-left: 2px;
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
  box-shadow: 0 0 6px var(--ifh-gold);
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
  .ifh-eclipse-void {
    transition: none;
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
