import type { ReactNode } from "react";

/** Four colour stops, dark → bright, plus an optional rare contrasting streak colour. */
export type LightfallPalette = {
  id: string;
  name: string;
  /** Used along a streak's length (tail → head) and to vary streaks. Dark → bright. */
  colors: [string, string, string, string];
  /** The rare contrasting streak (Tidewater's orange, Ledger's amber "filled order"). */
  accent?: string;
  /** Share of streaks drawn in the accent, 0..1. Default 0.04. */
  accentShare?: number;
  /** Background behind the light. Default "#030406". */
  bg?: string;
  /**
   * The light theme draws the same streaks as ink on paper. Its inks are derived from `colors` (OKLab: same hues,
   * lightness turned around so heads are the deepest stroke); set them here to choose them yourself.
   */
  light?: { colors?: [string, string, string, string]; accent?: string; bg?: string };
};

export type MarketTick = {
  symbol: string;
  name?: string;
  price: number;
  /** Percent, e.g. 2.4 for +2.4%. */
  change24h: number;
  /** Recent prices, oldest first. Kept for you from the updates when you leave it out. */
  sparkline?: number[];
  /** An image URL or any node (e.g. an SVG). A monogram is drawn when there is none. */
  icon?: string | ReactNode;
};

export type TickerSource = MarketTick[] | AsyncIterable<MarketTick[]> | (() => Promise<MarketTick[]>);

export type LightfallStat = {
  label: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
};

export type LightfallTheme = "dark" | "light" | "auto";
export type LightfallQuality = "auto" | "low" | "medium" | "high";

/** What `ref` gives you on <LightfallHero> and <LightfallCanvas>. */
export type LightfallHandle = {
  /** A bright burst falls down the column and ripples the floor. Call it when a real trade arrives. x: 0..1 of the width. */
  pulse(strength?: number, x?: number): void;
  setPalette(id: string, options?: { duration?: number }): void;
  /** Settle a block now (the heartbeat), whatever the interval. */
  block(): void;
  pause(): void;
  resume(): void;
  /** Frames per second over the last 60 frames (0 before the first frames or without WebGL). */
  getFPS(): number;
  /** The fraction of the canvas resolution being drawn (adaptive quality), 0 without WebGL. */
  getRenderScale(): number;
  /** GPU milliseconds per frame, where the browser can measure it (EXT_disjoint_timer_query); else 0. */
  getGpuMs(): number;
  /** The scroll reaction, 0..1 (LightfallHero drives it for you). */
  setScroll(progress: number): void;
  /** Starts device-orientation parallax; asks for permission where the browser requires it (iOS). */
  enableTilt(): Promise<boolean>;
};

export type LightfallCta = { label: string; href: string; onClick?: () => void };

export type LightfallHeroProps = {
  /* Content */
  /** Text in the glass pill above the headline. Defaults to "Live · {height} blocks" with a ticking counter. */
  eyebrow?: ReactNode;
  /** Wrap words in <span data-accent> to fill them with the palette's gradient. */
  headline: ReactNode;
  subheadline?: ReactNode;
  primaryCta: LightfallCta;
  secondaryCta?: { label: string; href: string };
  stats?: LightfallStat[];
  /** A static list, a stream (e.g. a websocket adapter) or a fetcher polled every `tickerRefreshMs`. */
  ticker?: TickerSource;
  tickerRefreshMs?: number;
  trust?: { label: string; logo?: ReactNode }[];
  /** Rendered above the hero content (your site's navigation). */
  nav?: ReactNode;
  /** Content block on the left with the light right of centre, or everything centred. */
  align?: "left" | "center";
  /** The block height the counters start from. */
  blockHeight?: number;
  showHash?: boolean;
  headingAs?: "h1" | "h2";

  /* Shader */
  palette?: string | LightfallPalette;
  palettes?: LightfallPalette[];
  showPalettePicker?: boolean;
  /** 0..1 overall brightness and bloom. */
  intensity?: number;
  /** 0..1 how many streaks. */
  density?: number;
  /** 0.25..2 */
  speed?: number;
  /** 0.4..0.7 of the height, from the top. */
  horizon?: number;
  /** 0.2..0.6 of the width. */
  columnWidth?: number;
  /** Pointer parallax, lamp glow and click pulses. */
  interact?: boolean;
  /** Camera tilt, faster floor and fading content as the hero scrolls away. */
  scrollReact?: boolean;
  /** Seconds between "block settled" heartbeats. 0 turns them off. */
  blockInterval?: number;
  quality?: LightfallQuality;
  /** A faint perspective grid on the floor. */
  grid?: boolean;
  /**
   * Shown when WebGL2 is unavailable (with a slow CSS shimmer). "{palette}" and "{theme}" in it are replaced, e.g.
   * "/lightfall/poster-{palette}-{theme}.webp".
   */
  poster?: string;

  /* Hooks */
  onBlock?: (height: number) => void;
  /** The viewer picked a palette (or one was set through the handle). */
  onPaletteChange?: (id: string) => void;
  /** "dark" by design; "light" draws the light as ink on paper; "auto" follows the page (.dark / prefers-color-scheme). */
  theme?: LightfallTheme;
  className?: string;
  id?: string;
};
