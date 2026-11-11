import type { ReactNode } from "react";

export type HangerPhoto = {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  /** 0..1 of the photo: where the hanger's neck meets the drawn hook. */
  hook: [number, number];
  /** The piece's height on the rail, relative to a typical jacket (1 = about 70% of the scene's height).
   * Independent of the picture's resolution. Without it, the height in pixels over 900 is used. */
  size?: number;
  /** Blurred alpha masks, for a piece near the wall and one pulled out from it. pad: how far (share of the
   * photo's width) each mask reaches beyond the photo on every side. */
  shadow: { near: string; far: string; pad?: number };
  /** The garment's silhouette as the points of a CSS polygon() in percentages of the photo
   * ("12.5% 0%, 88% 0%, ..."). Only this shape answers the pointer, so a piece waiting beside the front one
   * can be hovered and clicked through the front photo's clear margin. Without it, the whole photo answers. */
  outline?: string;
  alt: string;
};

export type GalleryImage = {
  kind: "worn" | "back" | "detail" | "colour";
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
};

export type Size = { label: string; stock: number; variantId?: string };

export type SizeChart = {
  unit: "cm" | "in";
  rows: { size: string; chest?: number; length?: number; sleeve?: number; waist?: number }[];
  fitNote?: string;
};

export type Colourway = { name: string; swatch: string; photo: HangerPhoto; gallery: GalleryImage[]; sizes: Size[] };

export type Garment = {
  id: string;
  slug: string;
  href: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  colourways: Colourway[];
  description?: string;
  material?: string;
  care?: string;
  sizeChart?: SizeChart | null;
  /** accessory ids or slugs */
  wearWith?: string[];
};

export type Accessory = {
  id: string;
  slug: string;
  href: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  photo: { src: string; srcSet?: string; width: number; height: number; shadow: string; alt: string };
  /** On the tray: x and y 0..1 of its centre, rotation in degrees. */
  place: { x: number; y: number; rotation: number };
  gallery: GalleryImage[];
  variants?: { label: string; options: Size[] };
  description?: string;
};

export type BagLine = {
  key: string;
  kind: "garment" | "accessory";
  slug: string;
  name: string;
  price: number;
  currency: string;
  colour?: string;
  size?: string;
  quantity: number;
  thumb: { src: string; width: number; height: number };
};

export type HanglineLabels = {
  rail: string;
  previous: string;
  next: string;
  seePiece: string;
  backToRail: string;
  worn: string;
  back: string;
  upClose: string;
  sizeGuide: string;
  chooseSize: string;
  addToBag: string;
  adding: string;
  inYourBag: string;
  addFailed: string;
  yourBag: string;
  bagEmpty: string;
  subtotal: string;
  checkout: string;
  remove: string;
  quantity: string;
  clothing: string;
  accessories: string;
  colour: string;
  size: string;
  soldOut: string;
  material: string;
  care: string;
  wearItWith: string;
  save: string;
  saved: string;
  close: string;
  demoLine: string;
  trayHeading: string;
  trayLine: string;
  counter: (index: number, total: number) => string;
  live: (index: number, total: number, name: string, price: string) => string;
};

export type HanglineProps = {
  garments: Garment[];
  accessories?: Accessory[];
  wall?: { src: string };
  tray?: { src: string };
  theme?: "auto" | "light" | "dark";
  accent?: string;
  wheel?: "page" | "rail";
  /** An endless rail: next after the last piece is the first, and the queue behind the front is always full.
   * Default true. With false the rail stops at its first and last pieces. Needs three pieces or more. */
  loop?: boolean;
  openSlug?: string | null;
  defaultOpenSlug?: string | null;
  onOpenChange?: (slug: string | null) => void;
  syncUrl?: boolean | { param: string };
  category?: "clothing" | "accessories";
  onCategoryChange?: (c: "clothing" | "accessories") => void;
  heading?: ReactNode;
  eyebrow?: ReactNode;
  storeName?: ReactNode;
  detailTop?: number;
  bag?: BagLine[];
  onAddToBag?: (item: Garment | Accessory, choice: { colour?: string; size: Size }) => void | Promise<void>;
  onBagChange?: (lines: BagLine[]) => void;
  onCheckout?: () => void;
  saved?: string[];
  onSavedChange?: (slugs: string[]) => void;
  labels?: Partial<HanglineLabels>;
  formatPrice?: (amount: number, currency: string) => string;
  dir?: "ltr" | "rtl";
  className?: string;
  /** Review only: a fixed state for still pictures. */
  still?: HanglineStill;
};

export type HanglineStill = {
  index?: number;
  hover?: number | null;
  open?: boolean;
  view?: "worn" | "back" | "detail";
  category?: "clothing" | "accessories";
  chosen?: number | null;
  sizeGuide?: boolean;
  bag?: boolean;
  size?: string | null;
};
