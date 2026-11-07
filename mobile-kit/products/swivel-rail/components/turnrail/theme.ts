import type { TurnrailColours, TurnrailLabels } from './types';

/** Bone paper, a dark matte rail and wooden hangers under one warm ceiling light. */
export const COLOURS: Record<'light' | 'dark', TurnrailColours> = {
  light: {
    surface: '#F2EEE7',
    pool: '#FFFBF3',
    ink: '#1B1A18',
    muted: '#615C55',
    line: 'rgba(27,26,24,0.12)',
    card: '#FAF7F2',
    rail: '#2A2623',
    railLight: '#5A534D',
    wood: '#C8A47E',
    woodDark: '#8F6C4B',
    hook: '#77726C',
    shadow: '#3B2F24',
    dim: 'rgba(24,21,18,0.34)',
    onAccent: '#FFFFFF',
  },
  dark: {
    surface: '#161514',
    pool: '#2B261F',
    ink: '#F3F0EA',
    muted: '#A7A199',
    line: 'rgba(243,240,234,0.14)',
    card: '#1F1D1A',
    rail: '#050404',
    railLight: '#6A6159',
    wood: '#A9855F',
    woodDark: '#765A3E',
    hook: '#9C978F',
    shadow: '#000000',
    dim: 'rgba(0,0,0,0.52)',
    onAccent: '#161514',
  },
};

/** The default accent, a deep rust: 5.8:1 on the light surface, 6.8:1 under white text. */
export const ACCENT = '#9A4A2A';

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
