import type { TurnrailFonts, TurnrailSkin } from './skin';
import type { ImageSourcePropType, StyleProp, ViewStyle } from 'react-native';

/** A cut-out photo of a garment on its hanger, with the photo's own hook already removed. */
export type GarmentPhoto = {
  /** The detail-size picture (give it 1x and @2x files and the phone picks). */
  source: ImageSourcePropType;
  /** A smaller picture for the rail; the detail one is used if there is none. */
  rail?: ImageSourcePropType;
  /** The picture's size in points (its 1x pixels). */
  width: number;
  height: number;
  /** 0..1 within the picture: where the hanger's neck meets the drawn hook. */
  hook: [number, number];
  /** A blurred alpha mask, tinted per scheme. It covers the picture's box grown by 12% on every side. */
  shadow?: ImageSourcePropType;
  /** A placeholder colour, shown if the picture fails. */
  average?: string;
};

export type GalleryShot = {
  kind: 'front' | 'side' | 'back' | 'worn' | 'detail';
  source: ImageSourcePropType;
  width: number;
  height: number;
  alt: string;
};

export type Size = { label: string; stock: number; variantId?: string };

export type SizeChart = {
  unit: 'cm' | 'in';
  rows: { size: string; chest?: number; length?: number; sleeve?: number; waist?: number }[];
  fitNote?: string;
};

export type Colourway = {
  name: string;
  swatch: string;
  front: GarmentPhoto;
  /** The same piece turned on its hook. Without it the piece uses the front-only turn. */
  side?: GarmentPhoto;
  gallery: GalleryShot[];
  sizes: Size[];
};

export type Garment = {
  id: string;
  name: string;
  kind: string;
  category?: string;
  price: number;
  compareAtPrice?: number;
  currency: string;
  badge?: 'new' | 'last-sizes';
  hanger?: 'top' | 'trousers';
  /** Hanger to hem in cm, so the rail shows real lengths. Without it every piece hangs one length. */
  length?: number;
  colourways: Colourway[];
  description?: string;
  material?: string;
  care?: string;
  sizeChart?: SizeChart;
};

export type BagLine = {
  id: string;
  garmentId: string;
  colour: string;
  size: string;
  quantity: number;
  price: number;
  currency: string;
};

export type TurnrailColours = {
  surface: string;
  pool: string;
  ink: string;
  muted: string;
  line: string;
  card: string;
  rail: string;
  railLight: string;
  wood: string;
  woodDark: string;
  hook: string;
  shadow: string;
  dim: string;
  /** The one accent: the primary button, the chosen size, the bag's count. */
  accent: string;
  onAccent: string;
  /** A swing tag's paper and its print. */
  tag: string;
  tagInk: string;
  /** What the wall falls off to, at its edges and towards the floor. */
  wallShade: string;
};

export type TurnrailLabels = {
  heading: string;
  subheading: string;
  hint: string;
  seePiece: string;
  backToRail: string;
  views: Record<GalleryShot['kind'], string>;
  sizeGuide: string;
  chooseSize: string;
  addToBag: (price: string) => string;
  adding: string;
  inYourBag: string;
  addAnother: string;
  viewBag: string;
  yourBag: string;
  checkout: string;
  subtotal: string;
  taxes: string;
  emptyBag: string;
  remove: string;
  undo: string;
  removed: string;
  demoLine: string;
  left: (n: number) => string;
  soldOut: string;
  newMark: string;
  lastSizes: string;
  details: string;
  material: string;
  care: string;
  fit: string;
  save: string;
  saved: string;
  counter: (i: number, n: number) => string;
  previous: string;
  next: string;
  close: string;
  bag: (n: number) => string;
  chart: { size: string; chest: string; length: string; sleeve: string; waist: string };
  quantity: string;
  increase: string;
  decrease: string;
  /** The rail as a screen reader names it, and its value: "4 of 12, Halde field jacket, €128, new". */
  rail: string;
  onRail: (i: number, n: number, name: string, price: string, mark?: string) => string;
  /** A size as it is spoken: "M" as "Medium". */
  sizeName: (label: string) => string;
  /** A count as shown: the bag's badge and a line's quantity (Persian digits, say). */
  count: (n: number) => string;
};

export type TurnrailProps = {
  garments: Garment[];
  scheme?: 'light' | 'dark';
  theme?: Partial<TurnrailColours>;
  /** The accent for both schemes, lifted in dark; leave it out to use the theme's own (`accent`). */
  accent?: string;
  /** Families already loaded: the display serif, and the interface face with a family per weight. */
  fonts?: TurnrailFonts;
  /** How the controls and the wall are drawn (`SKIN` has the defaults). */
  skin?: Partial<TurnrailSkin>;
  chrome?: 'full' | 'none';
  storeName?: string;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (i: number) => void;
  openId?: string | null;
  onOpenChange?: (id: string | null) => void;
  bag?: BagLine[];
  onBagChange?: (lines: BagLine[]) => void;
  onAddToBag?: (g: Garment, choice: { colour: string; size: Size }) => void | Promise<void>;
  onCheckout?: () => void;
  /** The bag sheet, controlled: for a host's own `<BagButton>` with `chrome="none"`. */
  bagOpen?: boolean;
  onBagOpenChange?: (open: boolean) => void;
  saved?: string[];
  onSavedChange?: (ids: string[]) => void;
  insets?: { top: number; bottom: number; left: number; right: number };
  haptics?: boolean;
  labels?: Partial<TurnrailLabels>;
  formatPrice?: (amount: number, currency: string) => string;
  dir?: 'ltr' | 'rtl';
  style?: StyleProp<ViewStyle>;
};
