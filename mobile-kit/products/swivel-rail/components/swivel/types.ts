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

export type SwivelColours = {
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
  onAccent: string;
};

export type SwivelLabels = {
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
};

export type SwivelProps = {
  garments: Garment[];
  scheme?: 'light' | 'dark';
  theme?: Partial<SwivelColours>;
  accent?: string;
  fonts?: { display?: string; text?: string };
  chrome?: 'full' | 'none';
  storeName?: string;
  filters?: boolean;
  index?: number;
  defaultIndex?: number;
  onIndexChange?: (i: number) => void;
  openId?: string | null;
  onOpenChange?: (id: string | null) => void;
  bag?: BagLine[];
  onBagChange?: (lines: BagLine[]) => void;
  onAddToBag?: (g: Garment, choice: { colour: string; size: Size }) => void | Promise<void>;
  onCheckout?: () => void;
  saved?: string[];
  onSavedChange?: (ids: string[]) => void;
  insets?: { top: number; bottom: number; left: number; right: number };
  haptics?: boolean;
  labels?: Partial<SwivelLabels>;
  formatPrice?: (amount: number, currency: string) => string;
  dir?: 'ltr' | 'rtl';
  /** The turn model chosen at P1 (both are built so Ramin can choose). */
  turn?: 'swivel' | 'settle';
  style?: StyleProp<ViewStyle>;
};
