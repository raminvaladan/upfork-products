
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import type { CSSProperties, ReactNode, Ref } from "react";

// ── from package/src/types.ts ────────────────────────────────────────────────────────────────────────────────────────
/** One project in the gallery. */
export type OrbitItem = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  /** Poster image (required). Up to 2048 px on the long side is plenty. */
  image: string;
  /** Optional muted loop, played on the active card only. Its first frame should match `image`. */
  video?: string;
  href?: string;
  tags?: string[];
  featured?: boolean;
  /** Glow colour. Extracted from the image (a 16 × 16 downsample) when omitted. */
  accent?: string;
  /** Blur-up placeholder: a tiny data URI (24 px wide is enough) or a CSS colour. */
  placeholder?: string;
};

export type ThemeTokens = {
  background: string;
  foreground: string;
  muted: string;
  accent: string;
  gridLine: string;
  cardBorder: string;
  fontDisplay: string;
  fontMono: string;
};

export type ThemeName = "dark" | "light" | "auto";
/** Your own tokens over one of the presets. `mode` picks the preset ("auto" follows the page); without it, the
 * preset follows the background you give (dark when there is none). */
export type ThemeOverrides = Partial<ThemeTokens> & { mode?: ThemeName };
export type LayoutName = "arc" | "grid" | "stack";
export type FloorMode = "grid" | "reflective" | "none";
export type EffectsPreset = "cinematic" | "balanced" | "off";
export type QualityMode = "auto" | "high" | "low";
/** What the wheel does over the stage: rotate on both axes, only on the horizontal one, or nothing. */
export type WheelMode = "all" | "horizontal" | "off";

export type OrbitLabels = {
  drag?: string;
  open?: string;
  close?: string;
  featured?: string;
  full?: string;
  visit?: string;
  view?: string;
  /** The carousel's accessible name. */
  carousel?: string;
};

/** Imperative handle, for buttons of your own or a scroll binding. */
export type OrbitGalleryHandle = {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  open: (index?: number) => void;
  close: () => void;
  /** Adds velocity in cards per second (positive moves forward). */
  nudge: (velocity: number) => void;
};

export type OrbitGalleryProps = {
  items: OrbitItem[];
  layout?: LayoutName;
  /** Arc radius in world units. */
  radius?: number;
  /** Card bend, 0 (flat) to 1 (follows the arc). */
  curvature?: number;
  cardAspect?: number;
  /** Angular gap between cards, in radians. */
  gap?: number;
  /** Endless arc. Only the arc can be endless. */
  infinite?: boolean;
  /** Seconds per card, or false. Pauses on hover, focus, any input and in hidden tabs. */
  autoplay?: number | false;
  snap?: boolean;
  theme?: ThemeName | ThemeOverrides;
  floor?: FloorMode;
  effects?: EffectsPreset;
  quality?: QualityMode;
  /** The "Featured" set. When given, a Featured / Full toggle appears bottom-left. */
  filter?: (item: OrbitItem) => boolean;
  initialIndex?: number;
  onSelect?: (item: OrbitItem, index: number) => void;
  onChange?: (index: number) => void;
  renderDetail?: (item: OrbitItem, close: () => void) => ReactNode;
  labels?: OrbitLabels;
  /** Top-left corner. */
  brand?: ReactNode;
  /** Top-right corner. */
  nav?: ReactNode;
  /** Bottom-right corner. */
  cta?: ReactNode;
  wheel?: WheelMode;
  /** Page-scroll binding (see `fromLenis`): every delta it reports turns the arc like a wheel would. */
  scrollSource?: ScrollSource;
  /** Remember Featured / Full in the URL hash (#featured, #full). */
  persistFilter?: boolean;
  className?: string;
  style?: CSSProperties;
  ref?: Ref<OrbitGalleryHandle>;
};

/** Anything that reports scroll deltas in pixels: Lenis through `fromLenis`, or your own. */
export type ScrollSource = {
  subscribe: (listener: (deltaPixels: number) => void) => () => void;
};

/** Where a layout puts one card. Rotation is Euler XYZ in radians. */
export type CardTransform = {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  /** How much of the arc's curvature the card follows, 0..1. */
  bend: number;
  /** 0..1; a layout fades cards it has no room for. */
  opacity: number;
};

export type LayoutParams = {
  /** Carousel position in cards (fractional, unwrapped). */
  position: number;
  /** Endless (arc only): positions wrap modulo `ring`. */
  infinite: boolean;
  /** Number of slots the endless ring has (items × copies). Defaults to n. */
  ring?: number;
  radius: number;
  gap: number;
  cardWidth: number;
  cardHeight: number;
  /** Visible size of the stage plane (z = 0) in world units, so a layout can fit the viewport. */
  viewWidth: number;
  viewHeight: number;
  /** Highest and lowest visible y on the stage plane (the camera looks down a little, so they aren't ±height/2). */
  viewTop?: number;
  viewBottom?: number;
  /** Cards must stay above this y (the floor). */
  floorY?: number;
};

export type LayoutFn = (i: number, n: number, params: LayoutParams, out?: CardTransform) => CardTransform;
