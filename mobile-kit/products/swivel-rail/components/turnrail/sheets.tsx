import { type ReactNode, type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, PixelRatio, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Counter, Price, Swatches } from './buying-card';
import { AddToBagPill, BagButton, CloseButton, focusOn, Heart, type PillState, SizeChips, useInert } from './controls';
import { cornerOf, labelOf, ring, useFace, useSkin } from './skin';
import { nameSize, spaceKey } from './direction';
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
export function Sheet({ children, head, onClose, colours, height, max = 0.9, full, side, bottomInset, labels, progress, dismiss, reduceMotion, testID, live = true }: {
  children: ReactNode;
  /** The sheet's head: with the handle it is the grab area a swipe down closes the sheet from. */
  head?: ReactNode;
  onClose: () => void;
  colours: TurnrailColours;
  height: number;
  max?: number;
  full?: boolean;
  /** A side panel instead of a bottom sheet (landscape, tablet); `start` puts it at the left (right to left). */
  side?: { width: number; start?: boolean };
  bottomInset: number;
  labels: TurnrailLabels;
  progress: SharedValue<number>;
  dismiss?: SharedValue<number>;
  reduceMotion?: boolean;
  testID?: string;
  /** False while it closes or waits to unmount: it takes no touches, so the rail is live at once. */
  live?: boolean;
}) {
  // A pull down on the grab area: the sheet follows the finger, and past 90 pt (or a quick swipe)
  // it closes from where it is; short of that it springs back (§9.3). From absoluteY, not from
  // the pan's translation, which on the web starts at activation (L-S7AS).
  const grabbed = useSharedValue(0);
  const startY = useSharedValue(0);
  const grab = Gesture.Pan()
    .enabled(!!head && !side)
    .activeOffsetY(8)
    .failOffsetY(-8)
    .failOffsetX([-20, 20])
    .onBegin((e) => {
      startY.value = e.absoluteY;
    })
    .onUpdate((e) => {
      grabbed.value = Math.max(0, e.absoluteY - startY.value);
    })
    .onEnd((e) => {
      if (grabbed.value > 90 || e.velocityY > 700) scheduleOnRN(onClose);
      else grabbed.value = withSpring(0, { stiffness: 260, damping: 26, mass: 1 });
    });
  const dim = useAnimatedStyle(() => {
    const pulled = (dismiss ? Math.max(0, dismiss.value) : 0) + grabbed.value;
    return { opacity: Math.max(0, progress.value * (side ? 0.45 : 1) * (1 - (pulled / Math.max(1, height)) * 1.4)) };
  });
  const sheet = useAnimatedStyle(() => {
    const t = reduceMotion ? (progress.value > 0.001 ? 1 : 0) : progress.value;
    const pull = (dismiss ? Math.max(0, dismiss.value) : 0) + grabbed.value;
    if (side) return { transform: [{ translateX: (side.start ? -1 : 1) * (1 - t) * (side.width + 40) }] };
    return { transform: [{ translateY: (1 - t) * (height + 40) + pull }] };
  });
  // A panel's corner follows the controls' family, larger: square for square controls, 22 pt for
  // rounded ones, 12 pt otherwise (a 4 pt corner reads as a mistake on a sheet).
  const skin = useSkin();
  const panel = skin.radius === 'pill' ? 22 : skin.radius === 0 ? 0 : 12;
  const handle = side ? null : <View style={[styles.handle, { backgroundColor: colours.line }]} />;
  // A closing sheet is inert on the web too: its disabled steppers would take taps through 'none' (useInert).
  const inertRef = useInert(!live);
  return (
    // Beside a side panel (tablet, landscape) the rail stays live (§11): the dim is lighter, takes no
    // touches, and the panel is not modal. Over a phone's rail the sheet is modal (§12).
    <View ref={inertRef} style={StyleSheet.absoluteFill} accessibilityViewIsModal={live && !side} pointerEvents={!live ? 'none' : side ? 'box-none' : 'auto'}
      // The web knows a modal sheet only by these: accessibilityViewIsModal sets nothing there.
      role={live && !side ? 'dialog' : undefined} aria-modal={live && !side ? true : undefined}>
      {/* Inherits from the sheet otherwise: an explicit 'auto' here overrode the closed sheet's
          'none' on the web, and the transparent dim took every tap until the sheet unmounted. */}
      <Animated.View testID={testID ? `${testID}-dim` : undefined} pointerEvents={side ? 'none' : undefined} style={[StyleSheet.absoluteFill, { backgroundColor: colours.dim }, dim]}>
        {side ? null : <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={labels.close} accessibilityRole="button" />}
      </Animated.View>
      <Animated.View
        testID={testID}
        style={[
          side
            ? [side.start ? styles.sideStart : styles.side, { width: side.width, backgroundColor: colours.surface }, side.start ? { borderTopRightRadius: panel, borderBottomRightRadius: panel } : { borderTopLeftRadius: panel, borderBottomLeftRadius: panel }]
            : [styles.sheet, { backgroundColor: colours.surface, maxHeight: height * max, borderTopLeftRadius: panel, borderTopRightRadius: panel }],
          // A fixed top, not a height: the flight lands on the hero by the same sum (detailLayout).
          full && !side && { top: Math.round(height * (1 - max)), maxHeight: undefined },
          { paddingBottom: bottomInset },
          sheet,
        ]}
      >
        {head ? (
          <GestureDetector gesture={grab}>
            <View>
              {handle}
              {head}
            </View>
          </GestureDetector>
        ) : handle}
        {children}
      </Animated.View>
    </View>
  );
}

/** Focus moves into a sheet as it opens: to its close control (§12). */
function useFocusIn(when: boolean) {
  const ref = useRef<View>(null);
  useEffect(() => {
    if (!when) return undefined;
    const t = setTimeout(() => focusOn(ref.current), 360);
    return () => clearTimeout(t);
  }, [when]);
  return ref;
}

function SheetHead({ title, onClose, colours, fonts, labels, right, focusRef }: { title?: string; onClose: () => void; colours: TurnrailColours; fonts: Fonts; labels: TurnrailLabels; right?: ReactNode; focusRef?: RefObject<View | null> }) {
  return (
    <View style={styles.head}>
      <CloseButton onPress={onClose} colours={colours} label={labels.close} focusRef={focusRef} />
      {title ? <Text style={[styles.headTitle, { color: colours.ink, fontFamily: fonts.display }]}>{title}</Text> : <View />}
      <View style={styles.headRight}>{right}</View>
    </View>
  );
}

/** Where the detail's gallery sits in the component, and its box: one sum used by the sheet to
 *  lay it out and by the flight to land exactly on the hero picture. */
export function detailLayout(W: number, H: number, topInset: number, side?: { width: number; start?: boolean }) {
  const sheetW = side ? side.width : W;
  const sheetX = side ? (side.start ? 0 : W - side.width) : 0;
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
  side?: { width: number; start?: boolean };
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
  /** The Turnrail this sheet belongs to: its bag button is where an add from here lands. */
  owner: number;
  onViewBag?: () => void;
};

type Swap = { shot: GalleryShot; hook?: [number, number]; key: number; dir: number; page: number };

/** A piece up close: the hero hanging from its rod, the gallery, buying and the details (§8.2). */
export function DetailSheet(p: DetailProps) {
  const skin = useSkin();
  const face = useFace();
  const { garment: g, colours, labels, fonts, accent } = p;
  const cw = g.colourways[Math.min(p.colourway, g.colourways.length - 1)];
  // The same objects from render to render, so the memoised gallery does not render with the sheet.
  const sideW = p.side?.width;
  const sideStart = p.side?.start;
  const L = useMemo(() => detailLayout(p.width, p.height, p.topInset, sideW ? { width: sideW, start: sideStart } : undefined), [p.width, p.height, p.topInset, sideW, sideStart]);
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
  const focusIn = useFocusIn(p.up);
  const nameAt = nameSize(g.name, Math.max(160, L.sheetW - 40), 34, PixelRatio.getFontScale());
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
        <SheetHead onClose={p.onClose} colours={colours} fonts={fonts} labels={{ ...labels, close: labels.backToRail }} focusRef={focusIn}
          right={<BagButton count={p.bagCount} onPress={p.onBag} colours={colours} labels={labels} accent={accent} owner={p.owner} role="detail" />} />
        <Animated.ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 12 }} onScroll={onScroll} scrollEventThrottle={16}
          onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; }}>
          <Animated.View style={shrink}>
            <Gallery key={g.id} shots={cw.gallery} hooks={hooks} box={L.box} colours={colours} accent={accent} labels={labels}
              dismiss={p.dismiss} onDismiss={p.onClose} heroShown={p.heroShown} dir={p.dir} view={p.view} onLoaded={onLoaded} settled={p.up} />
            {swap ? (
              <Reveal key={swap.key} swap={swap} box={L.box} colours={colours} ready={loaded === swap.page} reduceMotion={p.reduceMotion} onDone={() => setSwap(null)} />
            ) : null}
          </Animated.View>
          <View style={styles.body}>
            <View style={styles.rowBetween}>
              <Counter index={p.index} count={p.count} onStep={p.onStep} colours={colours} labels={labels} fonts={fonts} />
              <Price g={g} colours={colours} formatPrice={p.formatPrice} fonts={fonts} big />
            </View>
            <Text style={[styles.dName, { fontSize: nameAt, lineHeight: Math.round(nameAt * 1.12), color: colours.ink, fontFamily: fonts.display }]} accessibilityRole="header">{g.name}</Text>
            <Text style={[styles.dKind, face('400'), { color: colours.muted}]}>{`${g.kind} · ${cw.name}`}</Text>
            {g.colourways.length > 1 ? <Swatches g={g} colourway={p.colourway} onColourway={p.onColourway} colours={colours} accent={accent} fonts={fonts} names /> : null}
            <View style={styles.rowBetween}>
              <Text style={[styles.label, face('500'), { color: colours.muted}]}>{labels.chart.size}</Text>
              {g.sizeChart ? (
                <Pressable onPress={p.onGuide} accessibilityRole="button" hitSlop={6} {...ring(colours.ink)} style={({ pressed }) => [styles.link, { borderRadius: cornerOf(skin, 44) }, pressed && { backgroundColor: colours.line }]}>
                  <Text style={[styles.linkText, labelOf(skin, 15), face('500'), { color: colours.ink}]}>{labels.sizeGuide}</Text>
                </Pressable>
              ) : null}
            </View>
            <View onLayout={(e) => { chipsY.current = L.box.height + 60 + e.nativeEvent.layout.y; }}>
              <SizeChips sizes={cw.sizes} value={p.size} onChange={p.onSize} colours={colours} accent={accent} labels={labels} nudge={p.nudge} />
            </View>
            {g.description || g.material || g.care ? (
              <View style={[styles.details, { borderTopColor: colours.line }]}>
                <Text style={[styles.detailsTitle, face('600'), { color: colours.ink}]}>{labels.details}</Text>
                {g.description ? <Text style={[styles.para, face('400'), { color: colours.ink}]}>{g.description}</Text> : null}
                {g.material ? <Fact k={labels.material} v={g.material} colours={colours} fonts={fonts} /> : null}
                {g.care ? <Fact k={labels.care} v={g.care} colours={colours} fonts={fonts} /> : null}
                {g.sizeChart?.fitNote ? <Fact k={labels.fit} v={g.sizeChart.fitNote} colours={colours} fonts={fonts} /> : null}
              </View>
            ) : null}
          </View>
        </Animated.ScrollView>
        <View style={[styles.buyBar, { borderTopColor: colours.line, paddingBottom: 12 + p.bottomInset }]}>
          <View style={{ flex: 1 }}>
            <AddToBagPill state={p.pill} price={p.formatPrice(g.price, g.currency)} onPress={p.onAdd} onViewBag={p.onViewBag} colours={colours} accent={accent} labels={labels} />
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

function Fact({ k, v, colours }: { k: string; v: string; colours: TurnrailColours; fonts?: Fonts }) {
  const face = useFace();
  return (
    <View style={styles.fact}>
      <Text style={[styles.factK, face('500'), { color: colours.muted}]}>{k}</Text>
      <Text style={[styles.factV, face('400'), { color: colours.ink}]}>{v}</Text>
    </View>
  );
}

/** Measurements in cm or inches, with the shopper's chosen size marked (§9). */
export function SizeGuideSheet({ garment: g, size, onClose, colours, accent, labels, fonts, height, bottomInset, progress, reduceMotion }: Common & {
  garment: Garment; size: string | null; onClose: () => void; height: number; bottomInset: number; progress: SharedValue<number>; reduceMotion?: boolean;
}) {
  const skin = useSkin();
  const face = useFace();
  const chart = g.sizeChart;
  const [unit, setUnit] = useState<'cm' | 'in'>(chart?.unit ?? 'cm');
  const focusIn = useFocusIn(true);
  if (!chart) return null;
  const cols = (['chest', 'length', 'sleeve', 'waist'] as const).filter((c) => chart.rows.some((r) => r[c] != null));
  const show = (v: number | undefined) => {
    if (v == null) return '–';
    if (unit === chart.unit) return String(v);
    const x = chart.unit === 'cm' ? v / 2.54 : v * 2.54;
    return unit === 'in' ? (Math.round(x * 2) / 2).toFixed(1).replace(/\.0$/, '') : String(Math.round(x));
  };
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels} progress={progress} reduceMotion={reduceMotion} testID="sheet-guide"
      head={<SheetHead title={labels.sizeGuide} onClose={onClose} colours={colours} fonts={fonts} labels={labels} focusRef={focusIn}
        right={
          <View style={[styles.units, { borderColor: colours.line, borderRadius: cornerOf(skin, 36) }]} accessibilityRole="radiogroup">
            {(['cm', 'in'] as const).map((u) => (
              <Pressable key={u} onPress={() => setUnit(u)} accessibilityRole="radio" accessibilityState={{ selected: unit === u }} aria-checked={unit === u} accessibilityLabel={u === 'cm' ? 'Centimetres' : 'Inches'} {...spaceKey(() => setUnit(u))}
                {...ring(colours.ink)} style={[styles.unit, { borderRadius: cornerOf(skin, 32) }, unit === u && { backgroundColor: colours.ink }]}>
                <Text style={[styles.unitText, labelOf(skin, 13), face('500'), { color: unit === u ? colours.surface : colours.ink}]}>{u}</Text>
              </Pressable>
            ))}
          </View>
        } />}>
      <View style={styles.guide}>
        <Text style={[styles.guideName, face('500'), { color: colours.muted}]}>{`${g.name} · ${unit === 'cm' ? 'centimetres' : 'inches'}`}</Text>
        <View style={[styles.tr, { borderBottomColor: colours.line }]}>
          <Text style={[styles.th, face('600'), { color: colours.muted}]}>{labels.chart.size}</Text>
          {cols.map((c) => <Text key={c} style={[styles.th, styles.num, face('600'), { color: colours.muted }]}>{labels.chart[c]}</Text>)}
        </View>
        {chart.rows.map((r) => {
          const on = r.size === size;
          return (
            <View key={r.size} style={[styles.tr, { borderBottomColor: colours.line }, on && { backgroundColor: accent }]} accessibilityState={{ selected: on }}>
              <Text style={[styles.td, face('400'), { color: on ? colours.onAccent : colours.ink}]}>{r.size}</Text>
              {cols.map((c) => (
                <Text key={c} style={[styles.td, styles.num, face('400'), { color: on ? colours.onAccent : colours.ink }]}>{show(r[c])}</Text>
              ))}
            </View>
          );
        })}
        {chart.fitNote ? <Text style={[styles.para, face('400'), { color: colours.ink, marginTop: 14 }]}>{chart.fitNote}</Text> : null}
      </View>
    </Sheet>
  );
}

/**
 * The bag: a sheet sized to its lines, never an empty page (V23). A removed line leaves an "Undo"
 * row of its own height for five seconds (a timer, so the same under reduced motion), then folds
 * away; the subtotal leaves it out at once. A quantity goes no higher than that size's stock.
 */
export function BagSheet({ lines, garments, onClose, onQuantity, onRemove, onRestore, onCheckout, colours, accent, labels, fonts, formatPrice, height, bottomInset, progress, reduceMotion }: Common & {
  lines: BagLine[];
  garments: Garment[];
  onClose: () => void;
  onQuantity: (id: string, q: number) => void;
  onRemove: (id: string) => void;
  /** Puts a removed line back where it was. */
  onRestore: (line: BagLine, at: number) => void;
  onCheckout: () => void;
  height: number;
  bottomInset: number;
  progress: SharedValue<number>;
  reduceMotion?: boolean;
}) {
  const skin = useSkin();
  const face = useFace();
  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const currency = lines[0]?.currency ?? 'EUR';
  const heights = useRef<Record<string, number>>({});
  const [gone, setGone] = useState<Gone[]>([]);
  const keys = useRef(0);
  const remove = (l: BagLine, at: number) => {
    keys.current += 1;
    const g = garments.find((x) => x.id === l.garmentId);
    setGone((list) => [...list, { line: l, at, key: keys.current, h: heights.current[l.id] ?? 89, name: g?.name ?? l.garmentId }]);
    onRemove(l.id);
  };
  const restore = (g: Gone) => {
    setGone((list) => list.filter((x) => x.key !== g.key));
    onRestore(g.line, g.at);
  };
  const expire = useCallback((key: number) => setGone((list) => list.filter((x) => x.key !== key)), []);
  // The lines in order, each removed one still in its place as an undo row.
  const rows: ({ kind: 'line'; l: BagLine; i: number } | { kind: 'gone'; g: Gone })[] = lines.map((l, i) => ({ kind: 'line', l, i }));
  for (const g of [...gone].sort((a, b) => a.at - b.at)) rows.splice(Math.min(g.at, rows.length), 0, { kind: 'gone', g });
  const undoRows = rows.filter((r) => r.kind === 'gone');
  const focusIn = useFocusIn(true);
  const head = <SheetHead title={labels.yourBag} onClose={onClose} colours={colours} fonts={fonts} labels={labels} focusRef={focusIn} />;
  return (
    <Sheet onClose={onClose} colours={colours} height={height} bottomInset={bottomInset + 16} labels={labels} progress={progress} reduceMotion={reduceMotion} testID="sheet-bag" head={head}>
      {lines.length === 0 ? (
        <View>
          {undoRows.length ? (
            <View style={styles.lines}>
              {undoRows.map((r) => (r.kind === 'gone' ? <UndoRow key={r.g.key} g={r.g} onUndo={() => restore(r.g)} onDone={expire} colours={colours} labels={labels} fonts={fonts} reduceMotion={reduceMotion} /> : null))}
            </View>
          ) : null}
          <View style={styles.empty}>
            <Text style={[styles.para, face('400'), { color: colours.ink, textAlign: 'center' }]}>{labels.emptyBag}</Text>
            <Pressable onPress={onClose} accessibilityRole="button" {...ring(colours.ink)} style={({ pressed }) => [styles.secondary, { borderRadius: cornerOf(skin, 48) }, { borderColor: colours.ink }, pressed && { backgroundColor: colours.line }]}>
              <Text style={[styles.secondaryText, labelOf(skin, 15), face('600'), { color: colours.ink}]}>{labels.backToRail}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <ScrollView style={{ flexGrow: 0 }} contentContainerStyle={styles.lines}>
          {rows.map((r) => {
            if (r.kind === 'gone') return <UndoRow key={r.g.key} g={r.g} onUndo={() => restore(r.g)} onDone={expire} colours={colours} labels={labels} fonts={fonts} reduceMotion={reduceMotion} />;
            const l = r.l;
            const g = garments.find((x) => x.id === l.garmentId);
            const cw = g?.colourways.find((c) => c.name === l.colour) ?? g?.colourways[0];
            const thumb = cw?.front;
            const stock = cw?.sizes.find((z) => z.label === l.size)?.stock ?? Infinity;
            const more = l.quantity < stock;
            return (
              <View key={l.id} testID={`line-${l.id}`} style={[styles.line, { borderBottomColor: colours.line }]}
                onLayout={(e) => { heights.current[l.id] = e.nativeEvent.layout.height; }}>
                <View style={[styles.thumb, { backgroundColor: colours.card }]}>
                  {thumb ? <Image source={thumb.rail ?? thumb.source} style={{ width: 52, height: 64 }} resizeMode="contain" /> : null}
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.lineName, face('500'), { color: colours.ink}]}>{g?.name ?? l.garmentId}</Text>
                  <Text style={[styles.lineMeta, face('400'), { color: colours.muted}]}>{`${l.colour} · ${l.size}`}</Text>
                  <View style={styles.lineRow}>
                    <View style={[styles.stepper, { borderColor: colours.line, borderRadius: cornerOf(skin, 40) }]} accessibilityLabel={`${labels.quantity} ${l.quantity}`}>
                      <Pressable onPress={() => onQuantity(l.id, Math.max(1, l.quantity - 1))} disabled={l.quantity <= 1} accessibilityRole="button" accessibilityLabel={labels.decrease}
                        accessibilityState={{ disabled: l.quantity <= 1 }} style={styles.step}>
                        <Text style={[styles.stepText, { color: l.quantity > 1 ? colours.ink : colours.muted }]}>−</Text>
                      </Pressable>
                      <Text style={[styles.qty, face('600'), { color: colours.ink}]}>{labels.count(l.quantity)}</Text>
                      <Pressable onPress={() => onQuantity(l.id, l.quantity + 1)} disabled={!more} accessibilityRole="button" accessibilityLabel={labels.increase}
                        accessibilityState={{ disabled: !more }} style={styles.step}>
                        <Text style={[styles.stepText, { color: more ? colours.ink : colours.muted }]}>+</Text>
                      </Pressable>
                    </View>
                    <Pressable onPress={() => remove(l, r.i)} accessibilityRole="button" hitSlop={6} {...ring(colours.ink)} style={({ pressed }) => [styles.link, { borderRadius: cornerOf(skin, 44) }, pressed && { backgroundColor: colours.line }]}>
                      <Text style={[styles.linkText, labelOf(skin, 15), face('500'), { color: colours.muted}]}>{labels.remove}</Text>
                    </Pressable>
                  </View>
                </View>
                <View style={styles.linePrices}>
                  <Text style={[styles.linePrice, face('600'), { color: colours.ink}]}>{formatPrice(l.price * l.quantity, l.currency)}</Text>
                  {/* A sale piece keeps its calm old price under the new one, as on the rail (§9.3). */}
                  {g?.compareAtPrice && g.compareAtPrice > l.price ? (
                    <Text style={[styles.lineWas, face('400'), { color: colours.muted}]}>{formatPrice(g.compareAtPrice * l.quantity, l.currency)}</Text>
                  ) : null}
                </View>
              </View>
            );
          })}
          <View style={styles.totalRow}>
            <Text style={[styles.totalK, face('500'), { color: colours.ink}]}>{labels.subtotal}</Text>
            <Text style={[styles.totalV, face('600'), { color: colours.ink}]}>{formatPrice(total, currency)}</Text>
          </View>
          <Text style={[styles.note, face('400'), { color: colours.muted}]}>{labels.taxes}</Text>
          <Pressable onPress={onCheckout} accessibilityRole="button" {...ring(accent)} style={({ pressed }) => [styles.checkout, { borderRadius: cornerOf(skin, 52) }, { backgroundColor: accent, opacity: pressed ? 0.88 : 1 }]}>
            <Text style={[styles.checkoutText, labelOf(skin, 16), face('600'), { color: colours.onAccent}]}>{labels.checkout}</Text>
          </Pressable>
          <Text style={[styles.note, face('400'), { color: colours.muted, textAlign: 'center' }]}>{labels.demoLine}</Text>
        </ScrollView>
      )}
    </Sheet>
  );
}

type Gone = { line: BagLine; at: number; key: number; h: number; name: string };

/** A removed line's place: "Removed · name" and "Undo" for five seconds, then it folds away. */
function UndoRow({ g, onUndo, onDone, colours, labels, reduceMotion }: {
  g: Gone; onUndo: () => void; onDone: (key: number) => void; colours: TurnrailColours; labels: TurnrailLabels; fonts?: Fonts; reduceMotion?: boolean;
}) {
  const skin = useSkin();
  const face = useFace();
  const h = useSharedValue(g.h);
  useEffect(() => {
    const t = setTimeout(() => {
      h.value = withTiming(0, { duration: reduceMotion ? 0 : 220 }, (done) => {
        if (done) scheduleOnRN(onDone, g.key);
      });
    }, UNDO_MS);
    return () => clearTimeout(t);
  }, [g.key, h, onDone, reduceMotion]);
  // Only its height folds: the rows below rise with it, and the sheet with them.
  const fold = useAnimatedStyle(() => ({ height: h.value, opacity: Math.min(1, h.value / Math.max(1, g.h) * 1.6) }));
  return (
    <Animated.View testID={`undo-${g.line.id}`} style={[styles.undo, { borderBottomColor: colours.line }, fold]}>
      <Text style={[styles.lineMeta, face('400'), { color: colours.muted, flex: 1 }]} numberOfLines={2}>{`${labels.removed} · ${g.name}`}</Text>
      <Pressable onPress={onUndo} accessibilityRole="button" accessibilityLabel={`${labels.undo}, ${g.name}`} hitSlop={6}
        {...ring(colours.ink)} style={({ pressed }) => [styles.link, { borderRadius: cornerOf(skin, 44) }, pressed && { backgroundColor: colours.line }]}>
        <Text style={[styles.linkText, labelOf(skin, 15), face('500'), { color: colours.ink}]}>{labels.undo}</Text>
      </Pressable>
    </Animated.View>
  );
}
/** The undo window: five seconds (§9.3), not motion, so the same under reduced motion. */
const UNDO_MS = 5000;

const styles = StyleSheet.create({
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' },
  side: { position: 'absolute', top: 0, right: 0, bottom: 0, borderTopLeftRadius: 22, borderBottomLeftRadius: 22, overflow: 'hidden' },
  sideStart: { position: 'absolute', top: 0, left: 0, bottom: 0, borderTopRightRadius: 22, borderBottomRightRadius: 22, overflow: 'hidden' },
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
  link: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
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
  units: { flexDirection: 'row', borderWidth: 1, padding: 2, marginRight: 8 },
  unit: { minWidth: 44, height: 32, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  unitText: { fontSize: 14, fontWeight: '500' },
  empty: { alignItems: 'center', gap: 16, paddingVertical: 28, paddingHorizontal: 24 },
  secondary: { minHeight: 48, borderWidth: 1, paddingHorizontal: 22, justifyContent: 'center' },
  secondaryText: { fontSize: 16, fontWeight: '500' },
  lines: { paddingHorizontal: 20, paddingBottom: 8 },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, alignItems: 'flex-start' },
  undo: { flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  thumb: { width: 60, height: 72, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  lineName: { fontSize: 15, fontWeight: '600' },
  lineMeta: { fontSize: 14 },
  lineRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, height: 40 },
  step: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 18 },
  qty: { minWidth: 18, textAlign: 'center', fontSize: 15, fontVariant: ['tabular-nums'] },
  linePrice: { fontSize: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  linePrices: { alignItems: 'flex-end', gap: 2 },
  lineWas: { fontSize: 13, textDecorationLine: 'line-through', fontVariant: ['tabular-nums'] },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14 },
  totalK: { fontSize: 16, fontWeight: '600' },
  totalV: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  note: { fontSize: 13, lineHeight: 18, marginTop: 6 },
  checkout: { height: 52, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  checkoutText: { fontSize: 16, fontWeight: '600' },
});
