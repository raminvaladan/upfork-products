import type { TurnrailColours, TurnrailLabels } from './types';

/**
 * The palette: a quiet limewashed wall, a dark matte rail, wooden hangers, and graphite controls
 * (ivory in dark), so the clothes carry the colour. Dark is a dim gallery under one warm light.
 * Every text pair is at least 4.5:1 and every control 3:1, measured on the palette and on the lit wall.
 */
export const COLOURS: Record<'light' | 'dark', TurnrailColours> = {
  light: {
    surface: '#E9E5DE',
    pool: '#F7F4EF',
    ink: '#1C1B19',
    // Darker than the wall alone needs: the falloff to the floor darkens the wall behind the card.
    muted: '#58534B',
    line: 'rgba(28,27,25,0.14)',
    card: '#F4F1EC',
    rail: '#26231F',
    railLight: '#5A544D',
    wood: '#C9A982',
    woodDark: '#8E6E4E',
    hook: '#7A766F',
    shadow: '#2E2721',
    dim: 'rgba(20,18,16,0.36)',
    accent: '#1C1B19',
    onAccent: '#F7F4EF',
    tag: '#FBF9F5',
    tagInk: '#1C1B19',
    wallShade: '#7D7365',
  },
  dark: {
    surface: '#1A1917',
    pool: '#2B2824',
    ink: '#EEEAE3',
    muted: '#A7A198',
    line: 'rgba(238,234,227,0.14)',
    card: '#211F1C',
    rail: '#0B0A09',
    railLight: '#66605A',
    wood: '#A88763',
    woodDark: '#735A3F',
    hook: '#9D988F',
    shadow: '#000000',
    dim: 'rgba(0,0,0,0.55)',
    accent: '#EEEAE3',
    onAccent: '#1A1917',
    tag: '#ECE6DB',
    tagInk: '#1C1B19',
    wallShade: '#000000',
  },
};

/** The light accent, graphite; dark mode uses the theme's own (ivory). */
export const ACCENT = COLOURS.light.accent;

/**
 * The accent for a scheme. On the dark surface the deep rust is only 2.7:1, under the 3:1 a
 * control needs, so dark mode lifts it towards white (and its text turns dark).
 */
export function accentFor(accent: string, scheme: 'light' | 'dark'): string {
  if (scheme === 'light') return accent;
  return mix(accent, '#FFFFFF', 0.32);
}

export function mix(a: string, b: string, t: number): string {
  const pa = hex(a);
  const pb = hex(b);
  const c = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function hex(h: string): number[] {
  const s = h.replace('#', '');
  const full = s.length === 3 ? s.split('').map((x) => x + x).join('') : s.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
}

export const LABELS: TurnrailLabels = {
  heading: 'On the rail',
  subheading: 'New in this week.',
  hint: 'Swipe the rail',
  seePiece: 'See the piece',
  backToRail: 'Back to the rail',
  views: { front: 'Front', side: 'Side', back: 'Back', worn: 'Worn', detail: 'Up close' },
  sizeGuide: 'Size guide',
  chooseSize: 'Choose a size',
  addToBag: (price) => `Add to bag · ${price}`,
  adding: 'Adding',
  inYourBag: 'In your bag',
  addAnother: 'Add another',
  viewBag: 'View bag',
  yourBag: 'Your bag',
  checkout: 'Checkout',
  subtotal: 'Subtotal',
  taxes: 'Delivery and any taxes are worked out at the next step.',
  emptyBag: 'Nothing in your bag yet.',
  remove: 'Remove',
  undo: 'Undo',
  removed: 'Removed',
  demoLine: 'Demo store. Nothing here is for sale.',
  left: (n) => `${n} left`,
  soldOut: 'sold out',
  newMark: 'New',
  lastSizes: 'Last sizes',
  details: 'Details',
  material: 'Material',
  care: 'Care',
  fit: 'Fit',
  save: 'Save',
  saved: 'Saved',
  counter: (i, n) => `${i} / ${n}`,
  previous: 'Previous piece',
  next: 'Next piece',
  close: 'Close',
  bag: (n) => (n === 0 ? 'Bag, empty' : `Bag, ${n} ${n === 1 ? 'item' : 'items'}`),
  chart: { size: 'Size', chest: 'Chest', length: 'Length', sleeve: 'Sleeve', waist: 'Waist' },
  quantity: 'Quantity',
  increase: 'One more',
  decrease: 'One fewer',
  rail: 'Garment rail',
  onRail: (i, n, name, price, mark) => `${i} of ${n}, ${name}, ${price}${mark ? `, ${mark.toLowerCase()}` : ''}`,
  sizeName: (label) => SIZE_NAMES[label.toUpperCase()] ?? label,
  count: (n) => String(n),
};

const SIZE_NAMES: Record<string, string> = {
  XXS: 'Extra extra small',
  XS: 'Extra small',
  S: 'Small',
  M: 'Medium',
  L: 'Large',
  XL: 'Extra large',
  XXL: 'Extra extra large',
};

/** Whole amounts without decimals, others with two: "€139", "€64.50". */
export function defaultFormatPrice(amount: number, currency: string): string {
  const whole = Math.round(amount * 100) % 100 === 0;
  try {
    return new Intl.NumberFormat('en-IE', {
      style: 'currency',
      currency,
      minimumFractionDigits: whole ? 0 : 2,
      maximumFractionDigits: whole ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${whole ? amount.toFixed(0) : amount.toFixed(2)}`;
  }
}
