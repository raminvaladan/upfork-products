import type { BlackHoleSettings } from "@/components/black-hole/engine/settings";

/** "auto" follows a .dark class or data-theme="dark" on any ancestor. */
export type HeroTheme = "auto" | "light" | "dark";

export type HeroLink = { label: string; href: string };

export type InfallHeroProps = {
  /** The product's name and where the logo links. */
  brand: { name: string; href: string };
  /** Links in the middle of the navigation bar (a menu on phones). */
  nav?: HeroLink[];
  signIn?: HeroLink;
  /** The small button at the right of the navigation bar. */
  getStarted?: HeroLink;
  /** The line above the headline: a short tag (e.g. a version) and a phrase, optionally a link. */
  eyebrow?: { tag?: string; text: string; href?: string };
  /** The headline. */
  title: string;
  /** The words of the title set in the gradient italic (default: its last two words). */
  highlight?: string;
  /** The line under the headline. */
  description?: string;
  /** The ivory button that turns into a little black hole when hovered. */
  primaryCta: HeroLink;
  /** The glass button with the orbiting dot. */
  secondaryCta?: HeroLink;
  /** The readouts in the bottom corners: a label for the live camera readout, and the scroll cue. */
  hud?: { label?: string; scrollCue?: string } | false;
  /** Optional: a word painted far behind the hole and bent round it by gravity (default: none). */
  backdropWord?: string;
  /** "dark" (the default: the black hole at night), "light" (sepia ink on paper), or "auto" to follow the page's theme. */
  theme?: HeroTheme;
  /**
   * Scrolling on, the hero stays pinned while the camera falls into the hole, and the page carries on out of the dark
   * (default true). The pinned stretch is 150svh; set --ifh-dive-length on the hero to change it. Off with
   * prefers-reduced-motion.
   */
  dive?: boolean;
  /** Overrides for the black hole (see components/black-hole/engine/settings.ts). */
  blackHole?: Partial<BlackHoleSettings>;
  /** The headline's element: h1 on a landing page, h2 if the page already has one. */
  headingAs?: "h1" | "h2";
  className?: string;
};
