import type { CSSProperties, ReactNode } from "react";

/** Fields every card the detail view can show may carry beyond the spec'd ones. */
type DetailFields = {
  /** Longer text for the detail view (the card itself never shows it). */
  description?: string;
  /** Label of the detail view's link to `href`. Default "Open". */
  cta?: string;
};

export type ImageSlide = DetailFields & {
  kind: "image";
  id: string;
  src: string;
  alt: string;
  title?: string;
  caption?: string;
  tag?: string;
  href?: string;
  width: number;
  height: number;
  blurDataURL?: string;
  /** Responsive sources for the built-in <img>; ignored when `renderImage` draws the picture. */
  srcSet?: string;
};

export type VideoSlide = DetailFields & {
  kind: "video";
  id: string;
  src: string;
  poster: string;
  alt: string;
  title?: string;
  caption?: string;
  tag?: string;
  href?: string;
  /** Starts muted (always true until the viewer turns the sound on). */
  muted?: boolean;
  /** Set false for clips without sound: the sound button is left out. Default true. */
  sound?: boolean;
  blurDataURL?: string;
};

export type StatementSlide = DetailFields & {
  kind: "statement";
  id: string;
  bg: string;
  fg: string;
  word: string;
  subtitle?: string;
  align?: "top" | "bottom";
  href?: string;
};

export type TextSlide = DetailFields & {
  kind: "text";
  id: string;
  bg: string;
  fg: string;
  title: string;
  titleFont?: "script" | "serif" | "sans";
  body: string;
  href?: string;
};

export type StatSlide = DetailFields & {
  kind: "stat";
  id: string;
  bg: string;
  fg: string;
  value: string;
  label: string;
  delta?: string;
  href?: string;
};

export type CustomSlide = {
  kind: "custom";
  id: string;
  render: () => ReactNode;
  /** What screen readers announce for this card. Default "Slide". */
  label?: string;
};

export type CarouselSlide = ImageSlide | VideoSlide | StatementSlide | TextSlide | StatSlide | CustomSlide;

export type RenderImage = (p: { slide: ImageSlide; className: string; sizes: string; priority: boolean }) => ReactNode;

export type AutoplayOptions = { interval: number; pauseOnHover?: boolean };

export type DynamicCarouselProps = {
  /** 5–30 slides; 9 is the designed sweet spot. */
  slides: CarouselSlide[];
  /** Width / height of a card. Default 8 / 11. */
  aspect?: number;
  /** Card width on wide screens, px. Default 400; narrower screens derive their own. */
  cardWidth?: number;
  /** Space between cards, px. Default 24 (14 on phones). */
  gap?: number;
  /** Endless track. Default true. */
  loop?: boolean;
  /** Default { interval: 4500, pauseOnHover: true }; off for viewers who ask for reduced motion. */
  autoplay?: false | AutoplayOptions;
  /** 0–1: how strongly the cards curve away on the arc. Default 0.55. */
  depth?: number;
  /** 0–1: how far cards lean into fast motion. Default 0.6. */
  tilt?: number;
  /** 0–1: how far pictures slide inside their frames. Default 0.5. */
  parallax?: number;
  /** Which card is the active one. Default "center". */
  align?: "center" | "start";
  showProgress?: boolean;
  showArrows?: boolean;
  /** The "Drag" pill that follows the pointer (wide screens with a mouse). Default "drag-pill". */
  cursor?: "drag-pill" | "native";
  /** Clicking the active card opens it in the detail view. Default true. */
  expandOnClick?: boolean;
  /** Vertical mouse wheel and trackpad scrolling over the cards moves them. Default "hijack". */
  wheel?: "hijack" | "native";
  theme?: "light" | "dark" | "auto";
  accent?: string;
  className?: string;
  /** On the root element: the place for CSS variables such as --dc-bg or --dc-font-sans. */
  style?: CSSProperties;
  /** Name of the carousel for screen readers. Default "Carousel". */
  label?: string;
  initialIndex?: number;
  onChange?: (index: number, slide: CarouselSlide) => void;
  /** Return false to stop the default (opening the detail view or following `href`). */
  onSlideClick?: (slide: CarouselSlide, index: number) => void | false;
  renderImage?: RenderImage;
  /** The nearest three pictures load eagerly with fetchpriority="high". Set false below the fold. Default true. */
  priority?: boolean;
};

export type DynamicCarouselHandle = {
  next: () => void;
  prev: () => void;
  goTo: (index: number) => void;
  pause: () => void;
  play: () => void;
  getIndex: () => number;
};
