import { useFonts } from 'expo-font';
import { useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import Turnrail, { type Garment, type TurnrailLabels } from '../components/turnrail';
import { garments } from '../lib/demo-garments';
import type { Scheme } from '../lib/use-scheme';

/**
 * The cases §11-§13 name, one per address, for checking by hand and by script (scripts/qa):
 * `?case=rtl` right to left with Persian words and prices, `many` forty pieces, `one` a single
 * piece, `long` long names, `broken` a picture that fails to load, `fail` an add the store refuses.
 * Without one it is the store. A test screen: copy it into products/swivel-rail/demos/ to run it.
 */
function which(): string {
  return Platform.OS === 'web' && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('case') ?? '' : '';
}

const FA_DIGITS = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);

const PERSIAN: Partial<TurnrailLabels> = {
  heading: 'روی رگال',
  subheading: 'تازه‌های این هفته.',
  hint: 'رگال را بکشید',
  seePiece: 'دیدن لباس',
  backToRail: 'بازگشت به رگال',
  views: { front: 'رو', side: 'پهلو', back: 'پشت', worn: 'تن‌خور', detail: 'نزدیک' },
  sizeGuide: 'راهنمای سایز',
  chooseSize: 'سایز را انتخاب کنید',
  addToBag: (price) => `افزودن به سبد · ${price}`,
  adding: 'در حال افزودن',
  inYourBag: 'در سبد شماست',
  addAnother: 'یکی دیگر',
  viewBag: 'دیدن سبد',
  yourBag: 'سبد شما',
  checkout: 'پرداخت',
  subtotal: 'جمع',
  taxes: 'هزینهٔ ارسال و مالیات در مرحلهٔ بعد حساب می‌شود.',
  emptyBag: 'سبد شما هنوز خالی است.',
  remove: 'حذف',
  undo: 'برگرداندن',
  removed: 'حذف شد',
  demoLine: 'فروشگاه نمایشی. چیزی برای فروش نیست.',
  left: (n) => `${FA_DIGITS(String(n))} عدد مانده`,
  soldOut: 'تمام شد',
  newMark: 'تازه',
  lastSizes: 'آخرین سایزها',
  details: 'جزئیات',
  material: 'جنس',
  care: 'نگهداری',
  fit: 'فرم',
  save: 'ذخیره',
  saved: 'ذخیره شد',
  counter: (i, n) => FA_DIGITS(`${i} / ${n}`),
  previous: 'لباس قبلی',
  next: 'لباس بعدی',
  close: 'بستن',
  bag: (n) => (n === 0 ? 'سبد، خالی' : `سبد، ${FA_DIGITS(String(n))} قلم`),
  chart: { size: 'سایز', chest: 'سینه', length: 'قد', sleeve: 'آستین', waist: 'کمر' },
  quantity: 'تعداد',
  increase: 'یکی بیشتر',
  decrease: 'یکی کمتر',
  rail: 'رگال لباس',
  count: (n) => FA_DIGITS(String(n)),
  onRail: (i, n, name, price, mark) => `${FA_DIGITS(String(i))} از ${FA_DIGITS(String(n))}، ${name}، ${price}${mark ? `، ${mark}` : ''}`,
};

function faPrice(amount: number, currency: string) {
  return new Intl.NumberFormat('fa-IR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

function piecesFor(c: string): Garment[] {
  if (c === 'many') return Array.from({ length: 40 }, (_, i) => ({ ...garments[i % garments.length], id: `m${i}` }));
  if (c === 'one') return [garments[3]];
  if (c === 'long') {
    return garments.map((g, i) => (i % 2 ? g : { ...g, name: `${g.name.split(' ')[0]} long-line quilted ${g.kind.toLowerCase()} with a high stand collar` }));
  }
  if (c === 'broken') {
    return garments.map((g, i) => (i !== 3 ? g : {
      ...g,
      colourways: g.colourways.map((w) => ({ ...w, front: { ...w.front, source: { uri: '/no-such-picture.webp' }, rail: { uri: '/no-such-picture-rail.webp' } } })),
    }));
  }
  return garments;
}

/** The store's request, refused after 500 ms as a server might. */
function refuse(): Promise<void> {
  return new Promise((_, no) => setTimeout(() => no(new Error('That size has just sold out')), 500));
}

export default function Cases({ scheme = 'light' }: { scheme?: Scheme }) {
  const c = which();
  const [loaded] = useFonts({ InstrumentSerif: require('../assets/fonts/InstrumentSerif-Regular.ttf') });
  const pieces = useMemo(() => piecesFor(c), [c]);
  const rtl = c === 'rtl';
  return (
    <SafeAreaProvider>
      <View style={styles.page}>
        <Turnrail garments={pieces} scheme={scheme} fonts={loaded && !rtl ? { display: 'InstrumentSerif' } : undefined} storeName={rtl ? 'اوسترل' : 'Ostrel'}
          defaultIndex={c === 'many' ? 20 : c === 'one' ? 0 : 3} dir={rtl ? 'rtl' : 'ltr'}
          onAddToBag={c === 'fail' ? refuse : undefined} labels={rtl ? PERSIAN : undefined} formatPrice={rtl ? faPrice : undefined} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ page: { flex: 1 } });
