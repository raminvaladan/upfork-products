import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Counter, Price, Swatches } from './buying-card';
import { AddToBagPill, BagButton, CloseButton, Heart, type PillState, SizeChips } from './controls';
import { Gallery, type HeroBox, PageArt } from './gallery';
import type { BagLine, GalleryShot, Garment, TurnrailColours, TurnrailLabels } from './types';

type Fonts = { display?: string; text?: string };
type Common = { colours: TurnrailColours; accent: string; labels: TurnrailLabels; fonts: Fonts; formatPrice: (a: number, c: string) => string };

/**
 * A sheet over the rail: a dim layer the rail shows through (never the sheet itself, V15), and a
 * sheet sized to its content up to `max` of the height, with a grab handle (§9.3). It rises with
 * everything on it already laid out: the container moves, not its contents (L-KEX9, V16).
 * `progress` runs 0 (below the screen) to 1 (up); `dismiss` is a pull-down in points that it
 * follows. Under reduced motion it is up or down at once, and only the dim layer fades (§12).
 */
export function Sheet({ children, onClose, colours, height, max = 0.9, full, side, bottomInset, labels, progress, dismiss, reduceMotion, testID, live = true }: {
  children: ReactNode;
  onClose: () => void;
  colours: TurnrailColours;
  height: number;
  max?: number;
  full?: boolean;
  /** A side panel instead of a bottom sheet (landscape, tablet). */
  side?: { width: number };
  bottomInset: number;
  labels: TurnrailLabels;
  progress: SharedValue<number>;
  dismiss?: SharedValue<number>;
  reduceMotion?: boolean;
  testID?: string;
  /** False while it closes or waits to unmount: it takes no touches, so the rail is live at once. */
  live?: boolean;
}) {
  const dim = useAnimatedStyle(() => {
    const pulled = dismiss ? Math.max(0, dismiss.value) / Math.max(1, height) : 0;
    return { opacity: Math.max(0, progress.value * (1 - pulled * 1.4)) };
  });
  const sheet = useAnimatedStyle(() => {
    const t = reduceMotion ? (progress.value > 0.001 ? 1 : 0) : progress.value;
    const pull = dismiss ? Math.max(0, dismiss.value) : 0;
    if (side) return { transform: [{ translateX: (1 - t) * (side.width + 40) }] };
    return { transform: [{ translateY: (1 - t) * (height + 40) + pull }] };
  });
  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal={live} pointerEvents={live ? 'auto' : 'none'}>
      <Animated.View testID={testID ? `${testID}-dim` : undefined} style={[StyleSheet.absoluteFill, { backgroundColor: colours.dim }, dim]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={labels.close} accessibilityRole="button" />
      </Animated.View>
      <Animated.View
        testID={testID}
        style={[
          side ? [styles.side, { width: side.width, backgroundColor: colours.surface }] : [styles.sheet, { backgroundColor: colours.surface, maxHeight: height * max }],
          // A fixed top, not a height: the flight lands on the hero by the same sum (detailLayout).
          full && !side && { top: Math.round(height * (1 - max)), maxHeight: undefined },
          { paddingBottom: bottomInset },
          sheet,
        ]}
      >
        {side ? null : <View style={[styles.handle, { backgroundColor: colours.line }]} />}
        {children}
      </Animated.View>
    </View>
  );
}

function SheetHead({ title, onClose, colours, fonts, labels, right }: { title?: string; onClose: () => void; colours: TurnrailColours; fonts: Fonts; labels: TurnrailLabels; right?: ReactNode }) {
  return (
    <View style={styles.head}>
      <CloseButton onPress={onClose} colours={colours} label={labels.close} />
      {title ? <Text style={[styles.headTitle, { color: colours.ink, fontFamily: fonts.display }]}>{title}</Text> : <View />}
      <View style={styles.headRight}>{right}</View>
    </View>
  );
}

/** Where the detail's gallery sits in the component, and its box: one sum used by the sheet to
 *  lay it out and by the flight to land exactly on the hero picture. */
export function detailLayout(W: number, H: number, topInset: number, side?: { width: number }) {
  const sheetW = side ? side.width : W;
  const sheetX = side ? W - side.width : 0;
  const sheetTop = side ? 0 : Math.round(H * (1 - DETAIL_MAX));
  const contentTop = side ? topInset + HEAD : HANDLE + HEAD;
  const heroH = Math.round(Math.min(420, Math.max(230, H * 0.44)));
  return { sheetW, sheetX, sheetTop, galleryTop: sheetTop + contentTop, box: { width: sheetW, height: heroH } };
}
const HANDLE = 13;
export const DETAIL_MAX = 0.97;
const HEAD = 52;

export type DetailProps = Common & {
  garment: Garment;
  index: number;
  count: number;
  colourway: number;
  size: string | null;
  pill: PillState;
  saved: boolean;
  bagCount: number;
  width: number;
  height: number;
  topInset: number;
  bottomInset: number;
  onClose: () => void;
  onStep: (d: number) => void;
  onColourway: (i: number) => void;
  onSize: (s: string) => void;
  onAdd: () => void;
  onSave: () => void;
  onGuide: () => void;
  onBag: () => void;
  side?: { width: number };
  progress: SharedValue<number>;
  dismiss: SharedValue<number>;
  heroShown: Readonly<SharedValue<number>>;
  scrollY: SharedValue<number>;
  reduceMotion?: boolean;
  nudge?: number;
  dir: number;
  /** Written by the gallery: the page in view, -1 while zoomed. */
  view: SharedValue<number>;
  /** The hero picture is decoded: the flight can start (§8.1). */
  onHeroReady?: () => void;
  /** Open (or opening) for the shopper: closing, or down and waiting to unmount, it is not. */
  live: boolean;
  /** All the way up: only then is a new piece or colourway revealed over the old one. */
  up: boolean;
};

type Swap = { shot: GalleryShot; hook?: [number, number]; key: number; dir: number; page: number };

/** A piece up close: the hero hanging from its rod, the gallery, buying and the details (§8.2). */
export function DetailSheet(p: DetailProps) {
  const { garment: g, colours, labels, fonts, accent } = p;
  const cw = g.colourways[Math.min(p.colourway, g.colourways.length - 1)];
  // The same objects from render to render, so the memoised gallery does not render with the sheet.
  const sideW = p.side?.width;
  const L = useMemo(() => detailLayout(p.width, p.height, p.topInset, sideW ? { width: sideW } : undefined), [p.width, p.height, p.topInset, sideW]);
  const hooks = useMemo<Partial<Record<GalleryShot['kind'], [number, number]>>>(() => ({ front: cw.front.hook, side: cw.side?.hook }), [cw]);
  // A new piece (the counter) or colourway: the old page stays drawn over the gallery and is wiped
  // away once the new picture under it has loaded, so two opaque pictures meet at a moving edge and
  // nothing is ever see-through or blank (§9). Worked out during render, so no frame shows the new
  // picture before the old one is laid over it.
  const pageRef = useRef(0);
  const notePage = (v: number) => {
    pageRef.current = v;
  };
  useAnimatedReaction(() => p.view.value, (v) => scheduleOnRN(notePage, v));
  const [was, setWas] = useState({ id: g.id, way: cw.name, shots: cw.gallery, front: cw.front.hook, side: cw.side?.hook, index: p.index });
  const [swap, setSwap] = useState<Swap | null>(null);
  const [loaded, setLoaded] = useState<number>(-1);
  const swaps = useRef(0);
  // Only while it is open: a piece changed while it is down flies in fresh, with nothing over it.
  if (was.id !== g.id || was.way !== cw.name) {
    const page = pageRef.current;
    const old = page >= 0 ? was.shots[page] : undefined;
    const other = was.id !== g.id;
    const hook = old?.kind === 'front' ? was.front : old?.kind === 'side' ? was.side : undefined;
    setWas({ id: g.id, way: cw.name, shots: cw.gallery, front: cw.front.hook, side: cw.side?.hook, index: p.index });
    setLoaded(-1);
    swaps.current += 1;
    setSwap(old && p.up ? { shot: old, hook, key: swaps.current, dir: other ? Math.sign(p.index - was.index) || 1 : 1, page: other ? 0 : Math.min(page, cw.gallery.length - 1) } : null);
  }
  const heroReady = useRef(p.onHeroReady);
  heroReady.current = p.onHeroReady;
  const onLoaded = useCallback((i: number) => {
    setLoaded(i);
    if (i === 0) heroReady.current?.();
  }, []);
  // "Choose a size" with the sizes below the fold: they are scrolled up into view as they light.
  const scroller = useAnimatedRef<Animated.ScrollView>();
  const chipsY = useRef(0);
  const viewH = useRef(0);
  useEffect(() => {
    if (!p.nudge) return;
    const want = chipsY.current - viewH.current * 0.45;
    if (chipsY.current > viewH.current + p.scrollY.value - 60 || chipsY.current < p.scrollY.value) scroller.current?.scrollTo({ y: Math.max(0, want), animated: !p.reduceMotion });
  }, [p.nudge, p.scrollY, p.reduceMotion, scroller]);
  const onScroll = useAnimatedScrollHandler((e) => {
    p.scrollY.value = e.contentOffset.y;
  });
  // The hero shrinks a little as the sheet scrolls (§8.2), from its top centre.
  const shrink = useAnimatedStyle(() => {
    const s = 1 - Math.min(0.18, Math.max(0, p.scrollY.value) / 900);
    return { transform: [{ scale: s }], transformOrigin: 'top' };
  });
  return (
    <Sheet onClose={p.onClose} colours={colours} height={p.height} max={p.side ? 1 : DETAIL_MAX} full side={p.side} bottomInset={0} labels={labels}
      progress={p.progress} dismiss={p.dismiss} reduceMotion={p.reduceMotion} testID="sheet-detail" live={p.live}>
      <View style={{ paddingTop: p.side ? p.topInset : 0, flex: 1 }}>
        <SheetHead onClose={p.onClose} colours={colours} fonts={fonts} labels={{ ...labels, close: labels.backToRail }}
          right={<BagButton count={p.bagCount} onPress={p.onBag} colours={colours} labels={labels} accent={accent} textFont={fonts.text} />} />
        <Animated.ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} onScroll={onScroll} scrollEventThrottle={16}
          onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; }}>
          <Animated.View style={shrink}>
            <Gallery key={g.id} shots={cw.gallery} hooks={hooks} box={L.box} colours={colours} accent={accent} labels={labels} textFont={fonts.text}
              dismiss={p.dismiss} onDismiss={p.onClose} heroShown={p.heroShown} dir={p.dir} view={p.view} onLoaded={onLoaded} />
            {swap ? (
              <Reveal key={swap.key} swap={swap} box={L.box} colours={colours} ready={loaded === swap.page} reduceMotion={p.reduceMotion} onDone={() => setSwap(null)} />
            ) : null}
          </Animated.View>
          <View style={styles.body}>
            <View style={styles.rowBetween}>
              <Counter index={p.index} count={p.count} onStep={p.onStep} colours={colours} labels={labels} fonts={fonts} />
              <Price g={g} colours={colours} formatPrice={p.formatPrice} fonts={fonts} big />
            </View>
            <Text style={[styles.dName, { color: colours.ink, fontFamily: fonts.display }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.7}>{g.name}</Text>
            <Text style={[styles.dKind, { color: colours.muted, fontFamily: fonts.text }]}>{`${g.kind} · ${cw.name}`}</Text>
            {g.colourways.length > 1 ? <Swatches g={g} colourway={p.colourway} onColourway={p.onColourway} colours={colours} accent={accent} fonts={fonts} names /> : null}
            <View style={styles.rowBetween}>
              <Text style={[styles.label, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart.size}</Text>
              {g.sizeChart ? (
                <Pressable onPress={p.onGuide} accessibilityRole="button" hitSlop={6} style={({ pressed }) => [styles.link, pressed && { backgroundColor: colours.line }]}>
                  <Text style={[styles.linkText, { color: colours.ink, fontFamily: fonts.text }]}>{labels.sizeGuide}</Text>
                </Pressable>
              ) : null}
            </View>
            <View onLayout={(e) => { chipsY.current = L.box.height + 60 + e.nativeEvent.layout.y; }}>
              <SizeChips sizes={cw.sizes} value={p.size} onChange={p.onSize} colours={colours} accent={accent} labels={labels} textFont={fonts.text} nudge={p.nudge} />
            </View>
            {g.description || g.material || g.care ? (
              <View style={[styles.details, { borderTopColor: colours.line }]}>
                <Text style={[styles.detailsTitle, { color: colours.ink, fontFamily: fonts.text }]}>{labels.details}</Text>
                {g.description ? <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text }]}>{g.description}</Text> : null}
                {g.material ? <Fact k={labels.material} v={g.material} colours={colours} fonts={fonts} /> : null}
                {g.care ? <Fact k={labels.care} v={g.care} colours={colours} fonts={fonts} /> : null}
                {g.sizeChart?.fitNote ? <Fact k={labels.fit} v={g.sizeChart.fitNote} colours={colours} fonts={fonts} /> : null}
              </View>
            ) : null}
          </View>
        </Animated.ScrollView>
        <View style={[styles.buyBar, { borderTopColor: colours.line, paddingBottom: 12 + p.bottomInset }]}>
          <View style={{ flex: 1 }}>
            <AddToBagPill state={p.pill} price={p.formatPrice(g.price, g.currency)} onPress={p.onAdd} colours={colours} accent={accent} labels={labels} textFont={fonts.text} />
          </View>
          <Heart on={p.saved} onPress={p.onSave} colours={colours} accent={accent} labels={labels} />
        </View>
      </View>
    </Sheet>
  );
}

/** The old page, drawn still over the gallery and wiped off in the direction of travel. The clip
 *  box slides and its picture slides back by as much, so the picture stays put (no width moves). */
function Reveal({ swap, box, colours, ready, reduceMotion, onDone }: {
  swap: Swap; box: HeroBox; colours: TurnrailColours; ready: boolean; reduceMotion?: boolean; onDone: () => void;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    // A picture that never reports its load is revealed anyway, a little later.
    const start = () => {
      t.value = withTiming(1, { duration: reduceMotion ? 0 : 300, easing: outCubic }, (done) => {
        if (done) scheduleOnRN(onDone);
      });
    };
    if (ready) {
      start();
      return undefined;
    }
    const late = setTimeout(start, 450);
    return () => clearTimeout(late);
  }, [ready, reduceMotion, t, onDone]);
  const W = box.width;
  const clip = useAnimatedStyle(() => ({ transform: [{ translateX: -swap.dir * t.value * W }] }));
  const art = useAnimatedStyle(() => ({ transform: [{ translateX: swap.dir * t.value * W }] }));
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: W, height: box.height, overflow: 'hidden' }}>
      <Animated.View testID="reveal-clip" style={[{ position: 'absolute', left: 0, top: 0, width: W, height: box.height, overflow: 'hidden' }, clip]}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: box.height, backgroundColor: colours.surface }, art]}>
          <PageArt shot={swap.shot} hook={swap.hook} box={box} colours={colours} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** Clamped, so a first web frame at a negative time cannot overshoot (L-78XY). */
function outCubic(x: number) {
  'worklet';
  const u = Math.min(1, Math.max(0, x));
  return 1 - (1 - u) ** 3;
}

function Fact({ k, v, colours, fonts }: { k: string; v: string; colours: TurnrailColours; fonts: Fonts }) {
  return (
    <View style={styles.fact}>
      <Text style={[styles.factK, { color: colours.muted, fontFamily: fonts.text }]}>{k}</Text>
      <Text style={[styles.factV, { color: colours.ink, fontFamily: fonts.text }]}>{v}</Text>
    </View>
  );
}

/** Measurements in cm or inches, with the shopper's chosen size marked (§9). */
export function SizeGuideSheet({ garment: g, size, onClose, colours, accent, labels, fonts, height, bottomInset, progress, reduceMotion }: Common & {
  garment: Garment; size: string | null; onClose: () => void; height: number; bottomInset: number; progress: SharedValue<number>; reduceMotion?: boolean;
}) {
  const chart = g.sizeChart;
  const [unit, setUnit] = useState<'cm' | 'in'>(chart?.unit ?? 'cm');
  if (!chart) return null;
  const cols = (['chest', 'length', 'sleeve', 'waist'] as const).filter((c) => chart.rows.some((r) => r[c] != null));
  const show = (v: number | undefined) => {
    if (v == null) return '–';
    if (unit === chart.unit) return String(v);
    const x = chart.unit === 'cm' ? v / 2.54 : v * 2.54;
    return unit === 'in' ? (Math.round(x * 2) / 2).toFixed(1).replace(/\.0$/, '') : String(Math.round(x));
  };
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels} progress={progress} reduceMotion={reduceMotion} testID="sheet-guide">
      <SheetHead title={labels.sizeGuide} onClose={onClose} colours={colours} fonts={fonts} labels={labels}
        right={
          <View style={[styles.units, { borderColor: colours.line }]} accessibilityRole="radiogroup">
            {(['cm', 'in'] as const).map((u) => (
              <Pressable key={u} onPress={() => setUnit(u)} accessibilityRole="radio" accessibilityState={{ selected: unit === u }} accessibilityLabel={u === 'cm' ? 'Centimetres' : 'Inches'}
                style={[styles.unit, unit === u && { backgroundColor: colours.ink }]}>
                <Text style={[styles.unitText, { color: unit === u ? colours.surface : colours.ink, fontFamily: fonts.text }]}>{u}</Text>
              </Pressable>
            ))}
          </View>
        } />
      <View style={styles.guide}>
        <Text style={[styles.guideName, { color: colours.muted, fontFamily: fonts.text }]}>{`${g.name} · ${unit === 'cm' ? 'centimetres' : 'inches'}`}</Text>
        <View style={[styles.tr, { borderBottomColor: colours.line }]}>
          <Text style={[styles.th, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart.size}</Text>
          {cols.map((c) => <Text key={c} style={[styles.th, styles.num, { color: colours.muted, fontFamily: fonts.text }]}>{labels.chart[c]}</Text>)}
        </View>
        {chart.rows.map((r) => {
          const on = r.size === size;
          return (
            <View key={r.size} style={[styles.tr, { borderBottomColor: colours.line }, on && { backgroundColor: accent }]} accessibilityState={{ selected: on }}>
              <Text style={[styles.td, { color: on ? colours.onAccent : colours.ink, fontFamily: fonts.text, fontWeight: '600' }]}>{r.size}</Text>
              {cols.map((c) => (
                <Text key={c} style={[styles.td, styles.num, { color: on ? colours.onAccent : colours.ink, fontFamily: fonts.text }]}>{show(r[c])}</Text>
              ))}
            </View>
          );
        })}
        {chart.fitNote ? <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text, marginTop: 14 }]}>{chart.fitNote}</Text> : null}
      </View>
    </Sheet>
  );
}

/** The bag: a sheet sized to its lines, never an empty page (V23). */
export function BagSheet({ lines, garments, onClose, onQuantity, onRemove, onCheckout, colours, accent, labels, fonts, formatPrice, height, bottomInset, progress, reduceMotion }: Common & {
  lines: BagLine[];
  garments: Garment[];
  onClose: () => void;
  onQuantity: (id: string, q: number) => void;
  onRemove: (id: string) => void;
  onCheckout: () => void;
  height: number;
  bottomInset: number;
  progress: SharedValue<number>;
  reduceMotion?: boolean;
}) {
  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? 'EUR';
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels} progress={progress} reduceMotion={reduceMotion} testID="sheet-bag">
      <SheetHead title={labels.yourBag} onClose={onClose} colours={colours} fonts={fonts} labels={labels} />
      {lines.length === 0 ? (
        <View style={styles.empty}>
          <Text style={[styles.para, { color: colours.ink, fontFamily: fonts.text, textAlign: 'center' }]}>{labels.emptyBag}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" style={({ pressed }) => [styles.secondary, { borderColor: colours.ink }, pressed && { backgroundColor: colours.line }]}>
            <Text style={[styles.secondaryText, { color: colours.ink, fontFamily: fonts.text }]}>{labels.backToRail}</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.lines}>
          {lines.map((l) => {
            const g = garments.find((x) => x.id === l.garmentId);
            const cw = g?.colourways.find((c) => c.name === l.colour) ?? g?.colourways[0];
            const thumb = cw?.front;
            return (
              <View key={l.id} style={[styles.line, { borderBottomColor: colours.line }]}>
                <View style={[styles.thumb, { backgroundColor: colours.card }]}>
                  {thumb ? <Image source={thumb.rail ?? thumb.source} style={{ width: 52, height: 64 }} resizeMode="contain" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.lineName, { color: colours.ink, fontFamily: fonts.text }]} numberOfLines={2}>{g?.name ?? l.garmentId}</Text>
                  <Text style={[styles.lineMeta, { color: colours.muted, fontFamily: fonts.text }]}>{`${l.colour} · ${l.size}`}</Text>
                  <View style={styles.lineRow}>
                    <View style={[styles.stepper, { borderColor: colours.line }]} accessibilityLabel={`${labels.quantity} ${l.quantity}`}>
                      <Pressable onPress={() => onQuantity(l.id, Math.max(1, l.quantity - 1))} accessibilityRole="button" accessibilityLabel={labels.decrease} style={styles.step}>
                        <Text style={[styles.stepText, { color: l.quantity > 1 ? colours.ink : colours.muted }]}>−</Text>
                      </Pressable>
                      <Text style={[styles.qty, { color: colours.ink, fontFamily: fonts.text }]}>{l.quantity}</Text>
                      <Pressable onPress={() => onQuantity(l.id, l.quantity + 1)} accessibilityRole="button" accessibilityLabel={labels.increase} style={styles.step}>
                        <Text style={[styles.stepText, { color: colours.ink }]}>+</Text>
                      </Pressable>
                    </View>
                    <Pressable onPress={() => onRemove(l.id)} accessibilityRole="button" hitSlop={6} style={({ pressed }) => [styles.link, pressed && { backgroundColor: colours.line }]}>
                      <Text style={[styles.linkText, { color: colours.muted, fontFamily: fonts.text }]}>{labels.remove}</Text>
                    </Pressable>
                  </View>
                </View>
                <Text style={[styles.linePrice, { color: colours.ink, fontFamily: fonts.text }]}>{formatPrice(l.price * l.quantity, l.currency)}</Text>
              </View>
            );
          })}
          <View style={styles.totalRow}>
            <Text style={[styles.totalK, { color: colours.ink, fontFamily: fonts.text }]}>{labels.subtotal}</Text>
            <Text style={[styles.totalV, { color: colours.ink, fontFamily: fonts.text }]}>{formatPrice(total, currency)}</Text>
          </View>
          <Text style={[styles.note, { color: colours.muted, fontFamily: fonts.text }]}>{labels.taxes}</Text>
          <Pressable onPress={onCheckout} accessibilityRole="button" style={({ pressed }) => [styles.checkout, { backgroundColor: accent, opacity: pressed ? 0.88 : 1 }]}>
            <Text style={[styles.checkoutText, { color: colours.onAccent, fontFamily: fonts.text }]}>{labels.checkout}</Text>
          </Pressable>
          <Text style={[styles.note, { color: colours.muted, fontFamily: fonts.text, textAlign: 'center' }]}>{labels.demoLine}</Text>
        </ScrollView>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderBottomLeftRadius: 22, overflow: 'hidden' },
  handle: { width: 40, height: 5, borderRadius: 3, alignSelf: 'center', marginTop: 8 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, height: 52 },
  headTitle: { fontSize: 26 },
  headRight: { minWidth: 44, alignItems: 'flex-end' },
  views: { flexDirection: 'row', justifyContent: 'center', gap: 18, paddingTop: 6, paddingBottom: 4 },
  viewItem: { alignItems: 'center', minHeight: 32, justifyContent: 'center' },
  viewLabel: { fontSize: 14 },
  viewMark: { height: 2, width: 18, borderRadius: 1, marginTop: 4 },
  body: { paddingHorizontal: 20, gap: 10, paddingTop: 4 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dName: { fontSize: 34, lineHeight: 38 },
  dKind: { fontSize: 15, marginTop: -6 },
  label: { fontSize: 15 },
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8, borderRadius: 22 },
  linkText: { fontSize: 15, textDecorationLine: 'underline' },
  details: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 14, marginTop: 4, gap: 8 },
  detailsTitle: { fontSize: 16, fontWeight: '600' },
  para: { fontSize: 15, lineHeight: 22 },
  fact: { flexDirection: 'row', gap: 12 },
  factK: { fontSize: 15, width: 72 },
  factV: { fontSize: 15, flex: 1, lineHeight: 21 },
  buyBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth },
  guide: { paddingHorizontal: 20, paddingBottom: 8 },
  guideName: { fontSize: 15, marginBottom: 10 },
  tr: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 44, alignItems: 'center', borderRadius: 6, paddingHorizontal: 8 },
  th: { flex: 1, fontSize: 13 },
  td: { flex: 1, fontSize: 15, fontVariant: ['tabular-nums'] },
  num: { textAlign: 'right' },
  units: { flexDirection: 'row', borderWidth: 1, borderRadius: 18, padding: 2, marginRight: 8 },
  unit: { minWidth: 44, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  unitText: { fontSize: 14, fontWeight: '500' },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 28, paddingHorizontal: 24 },
  secondary: { minHeight: 48, borderWidth: 1, borderRadius: 24, paddingHorizontal: 22, justifyContent: 'center' },
  secondaryText: { fontSize: 16, fontWeight: '500' },
  lines: { paddingHorizontal: 20, paddingBottom: 8 },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start' },
  thumb: { width: 60, height: 72, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  lineName: { fontSize: 15, fontWeight: '600' },
  lineMeta: { fontSize: 14 },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 22, height: 40 },
  step: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18 },
  qty: { minWidth: 18, textAlign: 'center', fontSize: 15, fontVariant: ['tabular-nums'] },
  linePrice: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14 },
  totalK: { fontSize: 16, fontWeight: '600' },
  totalV: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  note: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  checkout: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  checkoutText: { fontSize: 16, fontWeight: '600' },
});
