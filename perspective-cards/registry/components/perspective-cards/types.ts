import type { ReactNode } from "react";

export type PerspectiveCardItem = {
  id: string;
  /** Image URL (the largest size you have: the lightbox shows it). */
  src: string;
  /** Optional responsive sources, e.g. "/a-640.webp 640w, /a-1600.webp 1600w". */
  srcSet?: string;
  /** Real, descriptive alt text (not the title). */
  alt: string;
  /** Caption, e.g. "Studio Kit". */
  title: string;
  /** Optional one-liner shown on hover and in the lightbox. */
  description?: string;
  /** Optional: the lightbox shows a button linking here. */
  href?: string;
  /** Optional label for that button. Default "Open". */
  hrefLabel?: string;
  /** Intrinsic size in px: the card keeps this aspect ratio, and bigger photos get bigger cards. */
  width: number;
  height: number;
  /** Optional tiny base64 placeholder shown while the photo loads. */
  blurDataURL?: string;
};

export type PerspectiveLayout = "orbit" | "scatter" | "arc";
export type PerspectiveTheme = "light" | "dark" | "auto";

export type RenderImageProps = {
  item: PerspectiveCardItem;
  className: string;
  sizes: string;
  priority: boolean;
};

export type PerspectiveCardsProps = {
  /** 6–14 items; 10 is the designed sweet spot. */
  items: PerspectiveCardItem[];
  /** Supports line breaks and spans for emphasis. */
  headline: ReactNode;
  subheadline?: ReactNode;
  /** A small label above the headline. */
  eyebrow?: ReactNode;
  cta?: { label: string; href: string; secondary?: { label: string; href: string } };
  /** The headline's element. Default "h2"; use "h1" when this is the page's hero. */
  headingAs?: "h1" | "h2" | "h3";

  /** 0..1, overall 3D intensity (base tilts, depth spread, depth of field). Default 0.6. */
  depth?: number;
  /** 0..1, how far the cursor moves the scene. Default 0.5. */
  parallax?: number;
  /** Max degrees of cursor-driven tilt. Default 14. */
  tilt?: number;
  /** Idle breathing. Default true. */
  float?: boolean;
  /** Placement on desktop. Default "orbit". Tablets use "arc" and phones a fanned deck. */
  layout?: PerspectiveLayout;
  /** Deterministic randomness for the composition. Default 7. */
  seed?: number;
  /** Default "auto": follows prefers-color-scheme and a `.dark` / `[data-theme="dark"]` ancestor. */
  theme?: PerspectiveTheme;
  /** CSS color for the focus ring, call to action and glare tint. */
  accent?: string;
  className?: string;
  /** Accessible name of the card group. Default "Gallery". */
  galleryLabel?: string;

  /** Default true. */
  lightbox?: boolean;
  /** Return false to skip the lightbox for that click. */
  onCardClick?: (item: PerspectiveCardItem, index: number) => void | boolean;
  /** Plug in next/image or any image component. */
  renderImage?: (props: RenderImageProps) => ReactNode;
};

/** Where a layout puts one card, in stage pixels. */
export type Placement = {
  id: string;
  /** Index in `items`. */
  index: number;
  /** Centre. */
  x: number;
  y: number;
  /** Laid-out size, before the depth scale. */
  w: number;
  h: number;
  /** Depth, -1 (far) … 1 (near). */
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  /** Depth-of-field blur in px (only the farthest cards). */
  blur: number;
  opacity: number;
  zIndex: number;
  /** Reading order (left to right, top to bottom). */
  order: number;
  /** Unit vector from the headline's centre: entrance and scroll drift. */
  dx: number;
  dy: number;
};

export type Box = { x: number; y: number; w: number; h: number };

export type LayoutInput = {
  items: ReadonlyArray<Pick<PerspectiveCardItem, "id" | "width" | "height">>;
  /** Stage size. */
  stage: { w: number; h: number };
  /** The headline block, relative to the stage. Cards stay out of it (plus `pad`). */
  keepOut: Box;
  seed: number;
  /** 0..1. */
  depth: number;
  /** Padding round the keep-out. Default 48. */
  pad?: number;
  /** Safe inset from the stage edges. */
  inset?: { x: number; y: number };
  /** "arc" only: which side of the headline the arc runs. Default "above". */
  side?: "above" | "below";
};
