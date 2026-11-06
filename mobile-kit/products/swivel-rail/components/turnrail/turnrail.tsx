import * as Haptics from 'expo-haptics';
import { type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { type LayoutChangeEvent, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useScheme } from '../../lib/use-scheme';
import { BuyingCard } from './buying-card';
import { BagButton, type PillState } from './controls';
import { extents, railFrames, stepWidth } from './geometry';
import { FLICK_CARRY, REDUCED, RESTING_MS, RUBBER, SNAP, swingState, swingStep, trackedSpeed } from './motion';
import { Pool } from './rail';
import { pieceGeometry, railLayout, RailView } from './rail-view';
import { BagSheet, DetailSheet, SizeGuideSheet } from './sheets';
import { ACCENT, accentFor, COLOURS, defaultFormatPrice, LABELS } from './theme';
import type { BagLine, Garment, TurnrailProps } from './types';

const SYSTEM_SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
const ZERO = { top: 0, bottom: 0, left: 0, right: 0 };
const CAN_BUZZ = Platform.OS !== 'web';
/** Cards mounted either side of the piece in front, so a move changes the card with no render. */
const CARD_REACH = 3;

type Open = { kind: 'detail' | 'guide' | 'bag' } | null;

/**
 * Turnrail: a rail of garments on hangers across the top of the screen. The piece in front faces
 * you and can be bought right under the rail; the others hang side-on and bunch at the ends.
 * Every size comes from the component's own layout, never the window (kit rule window-size).
 *
 * The rail's position `p` is the only thing a move changes: a drag writes it 1:1 with the finger,
 * a flick, a tap on a piece or the chevrons aim one critically damped spring at a piece, and each
 * piece's turn, place and swing follow from it on the UI thread. React renders when a move ends.
 */
export default function Turnrail(props: TurnrailProps) {
  const { garments, chrome = 'full', storeName = 'Ostrel', dir = 'ltr', haptics = true } = props;
  const scheme = useScheme(props.scheme);
  const colours = useMemo(() => ({ ...COLOURS[scheme], ...props.theme }), [scheme, props.theme]);
  const accent = accentFor(props.accent ?? ACCENT, scheme);
  const labels = useMemo(() => ({ ...LABELS, ...props.labels }), [props.labels]);
  const formatPrice = props.formatPrice ?? defaultFormatPrice;
  const fonts = useMemo(() => ({ display: props.fonts?.display ?? SYSTEM_SERIF, text: props.fonts?.text }), [props.fonts]);
  const safe = useContext(SafeAreaInsetsContext);
  const insets = props.insets ?? safe ?? ZERO;
  const reduceMotion = useReducedMotion();

  const [box, setBox] = useState({ w: 0, h: 0 });
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (Math.abs(width - box.w) > 0.5 || Math.abs(height - box.h) > 0.5) setBox({ w: width, h: height });
  };

  const n = garments.length;
  const last = Math.max(0, n - 1);
  const [ownIndex, setOwnIndex] = useState(Math.min(last, Math.max(0, props.defaultIndex ?? 0)));
  const index = Math.min(last, Math.max(0, props.index ?? ownIndex));
  const [ways, setWays] = useState<Record<string, number>>({});
  const [sizes, setSizes] = useState<Record<string, string | null>>({});
  const [ownBag, setOwnBag] = useState<BagLine[]>([]);
  const bag = props.bag ?? ownBag;
  const [ownSaved, setOwnSaved] = useState<string[]>([]);
  const saved = props.saved ?? ownSaved;
  const [open, setOpen] = useState<Open>(props.openId ? { kind: 'detail' } : null);
  const [pill, setPill] = useState<{ id: string; state: PillState; reason?: string } | null>(null);
  // One short hint on first view, gone once the rail has moved (§5).
  const [moved, setMoved] = useState(false);

  const W = box.w;
  const H = box.h;
  const tablet = Math.min(W, H) >= 700;
  const landscape = W > H && !tablet;
  const small = H < 640 && !landscape;
  const topBar = chrome === 'full' ? 52 + insets.top : insets.top;
  const railW = landscape ? Math.round(W * 0.6) : W;
  const railTop = topBar + (small ? 26 : 36);
  const railZone = landscape ? H - railTop - insets.bottom : Math.round(H * (small ? 0.4 : tablet ? 0.48 : 0.45));
  const longest = Math.max(1, ...garments.map((x) => x.length ?? 70));
  const layout = useMemo(() => railLayout(Math.max(1, railW), railTop, railTop + railZone, longest), [railW, railTop, railZone, longest]);
  // The card starts under the longest hem, not at a share of the height chosen for long coats.
  const railBottom = landscape ? railTop + railZone : Math.min(railTop + railZone, Math.ceil(layout.used));
  const colourways = useMemo(() => garments.map((x) => ways[x.id] ?? 0), [garments, ways]);
  const geos = useMemo(() => garments.map((x, i) => pieceGeometry(x, colourways[i], layout)), [garments, colourways, layout]);
  const shape = layout.shape;
  const dirN = dir === 'rtl' ? -1 : 1;
  const stepped = open?.kind === 'detail' && !tablet && !landscape;

  // ── The rail's position and everything that follows from it ───────────────────────────────────
  const p = useSharedValue(index);
  const settleV = useSharedValue(1);
  const frames = useDerivedValue(() => railFrames(geos, shape, p.value, 0, settleV.value, dirN));
  const swing = useSharedValue<number[]>(new Array(n).fill(0));
  const swingS = useSharedValue(swingState(n, index));
  const settledRef = useRef(index);
  // Functions a worklet calls are declared before it: on a phone a worklet takes its closure when
  // it is made, and a later const is not there yet.
  const stopRef = useRef<() => void>(() => undefined);
  const stopSwing = useCallback(() => stopRef.current(), []);
  // The hint goes as soon as a swipe starts, not when it settles (§5).
  const markMoved = useCallback(() => setMoved(true), []);
  const openDetail = useCallback(() => {
    setOpen({ kind: 'detail' });
    props.onOpenChange?.(garments[settledRef.current]?.id ?? null);
  }, [props, garments]);

  const swingFrame = useFrameCallback((info) => {
    'worklet';
    const f = frames.value;
    const ds: number[] = [];
    const bunch: number[] = [];
    for (let i = 0; i < f.length; i++) {
      ds.push(f[i].d);
      bunch.push(f[i].bunch);
    }
    const next = swingStep(swingS.value, p.value, info.timeSincePreviousFrame ?? 16, stepWidth(geos, shape, p.value, 0, 1), dirN, ds, bunch);
    swingS.value = next;
    swing.value = next.psi;
    if (next.quiet >= 120) scheduleOnRN(stopSwing);
  }, false);
  stopRef.current = () => swingFrame.setActive(false);
  const startSwing = useCallback(() => {
    if (reduceMotion || swingFrame.isActive) return;
    swingS.value = { ...swingS.value, lastP: p.value, lastV: 0, quiet: 0 };
    swingFrame.setActive(true);
  }, [reduceMotion, swingFrame, swingS, p]);
  useEffect(() => {
    // A new set of garments: fresh pendulums, at rest.
    swingS.value = swingState(n, p.value);
    swing.value = new Array(n).fill(0);
  }, [n, swing, swingS, p]);

  const settled = useCallback(
    (i: number) => {
      setMoved(true);
      if (haptics && CAN_BUZZ && i !== settledRef.current) Haptics.selectionAsync().catch(() => undefined);
      settledRef.current = i;
      if (props.index == null) setOwnIndex(i);
      if (i !== index) props.onIndexChange?.(i);
    },
    [haptics, props, index],
  );

  /** Aims the one spring at a piece; a move under way carries on from its speed. */
  const springTo = useCallback(
    (target: number, velocity?: number) => {
      'worklet';
      const t = Math.min(last, Math.max(0, Math.round(target)));
      const done = (finished?: boolean) => {
        'worklet';
        if (finished) scheduleOnRN(settled, t);
      };
      scheduleOnRN(startSwing);
      p.value = reduceMotion ? withTiming(t, REDUCED, done) : withSpring(t, velocity === undefined ? SNAP : { ...SNAP, velocity }, done);
    },
    [last, settled, startSwing, p, reduceMotion],
  );

  // For the filmstrip checks only: a test page that sets `__turnrailDebug` before loading can read
  // every frame (scripts/qa). Nothing is exposed otherwise.
  useEffect(() => {
    const g = globalThis as { __turnrailDebug?: boolean; __turnrail?: unknown };
    if (Platform.OS !== 'web' || !g.__turnrailDebug) return;
    g.__turnrail = {
      sample: () => frames.value.map((f, i) => ({ ...f, e: extents(geos[i], f.theta), wf: geos[i].wf, hf: geos[i].hf, ws: geos[i].ws })),
      p: () => p.value,
      swing: () => swing.value,
      shape,
      drop: layout.drop,
      swingActive: () => swingFrame.isActive,
      // Redraws a recorded frame exactly (the rail is a function of its position and the swing).
      setFrame: (pv: number, sw: number[]) => {
        cancelAnimation(p);
        swingFrame.setActive(false);
        p.value = pv;
        swing.value = sw;
      },
    };
  }, [frames, geos, p, swing, shape, layout.drop, swingFrame]);

  // A host that sets `index` moves the rail there.
  useEffect(() => {
    if (props.index == null) return;
    if (Math.abs(p.value - props.index) > 0.001) springTo(props.index);
  }, [props.index, springTo, p]);

  const goTo = useCallback((i: number) => springTo(i), [springTo]);

  // ── One pan for the rail: a drag follows from the first pixel, a short touch is a tap ─────────
  const startX = useSharedValue(0);
  const lastX = useSharedValue(0);
  const startTime = useSharedValue(0);
  const lastMove = useSharedValue(0);
  const samples = useSharedValue<number[]>([]);

  const tapAt = (x: number) => {
    'worklet';
    const f = frames.value;
    let best = -1;
    let bestZ = -1;
    for (let i = 0; i < f.length; i++) {
      const e = extents(geos[i], f[i].theta);
      const lo = f[i].x - (dirN > 0 ? e[0] : e[1]);
      const hi = f[i].x + (dirN > 0 ? e[1] : e[0]);
      if (x >= lo && x <= hi && f[i].z > bestZ) {
        best = i;
        bestZ = f[i].z;
      }
    }
    if (best < 0) {
      springTo(p.value);
      return;
    }
    if (best === Math.round(p.value) && Math.abs(p.value - best) < 0.05) {
      scheduleOnRN(openDetail);
      return;
    }
    springTo(best);
  };

  const pan = Gesture.Pan()
    .enabled(n > 1)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    .onBegin((event) => {
      // A hand on a moving rail catches it, where it is.
      cancelAnimation(p);
      startX.value = event.absoluteX;
      lastX.value = event.absoluteX;
      startTime.value = Date.now();
      lastMove.value = Date.now();
      samples.value = [event.absoluteX, Date.now()];
    })
    .onStart(() => {
      scheduleOnRN(startSwing);
      scheduleOnRN(markMoved);
    })
    .onUpdate((event) => {
      // Measured from pointer-down, not from activation, so the first pixels count (L-S7AS).
      const dx = event.absoluteX - lastX.value;
      lastX.value = event.absoluteX;
      if (dx !== 0) {
        lastMove.value = Date.now();
        samples.value = [...samples.value.slice(-12), event.absoluteX, Date.now()];
      }
      const step = stepWidth(geos, shape, p.value, 0, 1);
      const beyond = p.value < 0 || p.value > last;
      p.value -= (dirN * dx * (beyond ? RUBBER : 1)) / step;
    })
    .onEnd((event) => {
      const resting = Date.now() - lastMove.value > RESTING_MS;
      const speed = Math.abs(event.velocityX) > 1 ? event.velocityX : trackedSpeed(samples.value);
      const step = stepWidth(geos, shape, p.value, 0, 1);
      const velocity = resting ? 0 : (-dirN * speed) / step;
      const from = Math.round(p.value);
      let target = Math.round(p.value + velocity * FLICK_CARRY);
      // A deliberate flick always moves at least one piece.
      if (target === from && Math.abs(velocity) > 1.4) target = from + Math.sign(velocity);
      springTo(target, velocity);
    })
    .onFinalize((event, success) => {
      if (success) return;
      const still = Math.abs(event.absoluteX - startX.value) < 10 && Date.now() - startTime.value < 450;
      if (still) tapAt(event.x);
      else springTo(p.value);
    });
  const tap = Gesture.Tap().enabled(n <= 1).onEnd(() => scheduleOnRN(openDetail));
  const railGesture = Gesture.Race(pan, tap);

  // ── The card under the rail changes when a move passes the middle: out, then in (§7.4) ────────
  const cur = useSharedValue(index);
  const prev = useSharedValue(index);
  const turnT = useSharedValue(1);
  useAnimatedReaction(
    () => Math.min(last, Math.max(0, Math.round(p.value))),
    (now, before) => {
      if (before == null || now === before) return;
      prev.value = cur.value;
      cur.value = now;
      turnT.value = 0;
      turnT.value = withTiming(1, { duration: reduceMotion ? 120 : 300 });
    },
    [last, reduceMotion],
  );
  const [cardH, setCardH] = useState<Record<number, number>>({});

  const g = garments[index];
  const setBag = (lines: BagLine[]) => {
    if (!props.bag) setOwnBag(lines);
    props.onBagChange?.(lines);
  };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const pillFor = (x: Garment): PillState => {
    const w = x.colourways[Math.min(ways[x.id] ?? 0, x.colourways.length - 1)];
    if (pill && pill.id === x.id) return pill.state;
    return sizes[x.id] || w.sizes.length === 1 ? 'ready' : 'choose';
  };

  const add = async (x: Garment) => {
    const w = x.colourways[Math.min(ways[x.id] ?? 0, x.colourways.length - 1)];
    const label = sizes[x.id] ?? (w.sizes.length === 1 ? w.sizes[0].label : null);
    if (!label) {
      setPill({ id: x.id, state: 'choose' });
      return;
    }
    const chosen = w.sizes.find((s) => s.label === label)!;
    setPill({ id: x.id, state: 'adding' });
    try {
      await props.onAddToBag?.(x, { colour: w.name, size: chosen });
      const id = `${x.id}|${w.name}|${label}`;
      const found = bag.find((l) => l.id === id);
      setBag(found ? bag.map((l) => (l.id === id ? { ...l, quantity: l.quantity + 1 } : l)) : [...bag, { id, garmentId: x.id, colour: w.name, size: label, quantity: 1, price: x.price, currency: x.currency }]);
      setPill({ id: x.id, state: 'added' });
      if (haptics && CAN_BUZZ) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setPill({ id: x.id, state: 'again' }), 1600);
    } catch (e) {
      setPill({ id: x.id, state: 'failed', reason: e instanceof Error ? e.message : String(e) });
    }
  };

  const cards: number[] = [];
  for (let k = Math.max(0, index - CARD_REACH); k <= Math.min(last, index + CARD_REACH); k++) cards.push(k);
  const tallest = Math.max(0, ...cards.map((k) => cardH[k] ?? 0));

  const cardFor = (k: number) => {
    const x = garments[k];
    return (
      <BuyingCard garment={x} index={k} count={n} colourway={ways[x.id] ?? 0} size={sizes[x.id] ?? null} pill={pillFor(x)} pillReason={pill?.id === x.id ? pill.reason : undefined}
        onColourway={(i) => setWays({ ...ways, [x.id]: i })} onSize={(s) => { setSizes({ ...sizes, [x.id]: s }); setPill(null); }}
        onAdd={() => add(x)} onOpen={openDetail} onStep={(d) => goTo(k + d)}
        colours={colours} accent={accent} labels={labels} formatPrice={formatPrice} fonts={fonts} tight={small} />
    );
  };
  const cardStack = (
    <View style={{ height: tallest || undefined }}>
      {cards.map((k) => (
        <CardSlot key={garments[k].id} k={k} cur={cur} prev={prev} t={turnT} live={k === index} onHeight={(h) => setCardH((m) => (m[k] === h ? m : { ...m, [k]: h }))}>
          {cardFor(k)}
        </CardSlot>
      ))}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: colours.surface }, props.style]} onLayout={onLayout}>
      {W > 0 ? (
        <View style={[StyleSheet.absoluteFill, stepped && styles.stepped]}>
          <Pool width={W} height={H} colours={colours} reach={Math.max(260, railBottom * 1.15)} />
          <GestureDetector gesture={railGesture}>
            <View style={{ position: 'absolute', left: 0, top: topBar, width: railW, height: railBottom - topBar }} accessibilityRole="adjustable" accessibilityLabel={g ? `${labels.counter(index + 1, n)}, ${g.name}` : undefined}>
              <View style={{ position: 'absolute', left: 0, top: -topBar, width: railW, height: railBottom }} pointerEvents="none">
                <RailView garments={garments} colourways={colourways} width={railW} height={railBottom} layout={layout} railPos={p} settle={settleV}
                  model="middle" colours={colours} scheme={scheme} dir={dir} formatPrice={formatPrice} marks={labels} tagFont={fonts.text} pool={false}
                  frames={frames} geos={geos} swing={swing} />
              </View>
            </View>
          </GestureDetector>
          {chrome === 'full' ? (
            <View style={[styles.topBar, { paddingTop: insets.top, height: topBar, width: W }]}>
              <Text style={[styles.store, { color: colours.ink, fontFamily: fonts.display }]} accessibilityRole="header">{storeName}</Text>
              <BagButton count={bag.reduce((s, l) => s + l.quantity, 0)} onPress={() => setOpen({ kind: 'bag' })} colours={colours} labels={labels} accent={accent} textFont={fonts.text} />
            </View>
          ) : null}
          <View style={[styles.heading, { top: topBar + 2 }]} pointerEvents="none">
            <Text style={[styles.headingText, { color: colours.ink, fontFamily: fonts.display }]}>{labels.heading}</Text>
            {!small ? <Text style={[styles.sub, { color: colours.muted, fontFamily: fonts.text }]}>{labels.subheading}</Text> : null}
          </View>
          {!moved && n > 1 && layout.used <= railBottom ? (
            <Text pointerEvents="none" style={[styles.hint, { top: railBottom - 22, width: railW, color: colours.muted, fontFamily: fonts.text }]}>{labels.hint}</Text>
          ) : null}
          {landscape ? (
            <ScrollView style={{ position: 'absolute', left: railW, top: topBar, width: W - railW, bottom: 0 }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 + insets.bottom }}>
              {cardStack}
            </ScrollView>
          ) : (
            <ScrollView style={{ position: 'absolute', left: 0, top: railBottom, width: W, bottom: 0 }} contentContainerStyle={{ paddingBottom: 12 + insets.bottom, maxWidth: tablet ? 560 : undefined, alignSelf: tablet ? 'center' : undefined, width: tablet ? Math.min(560, W) : undefined }}>
              {cardStack}
            </ScrollView>
          )}
        </View>
      ) : null}

      {W > 0 && g && open?.kind === 'detail' ? (
        <DetailSheet garment={g} index={index} count={n} colourway={ways[g.id] ?? 0} size={sizes[g.id] ?? null} pill={pillFor(g)} saved={saved.includes(g.id)} bagCount={bag.reduce((s, l) => s + l.quantity, 0)}
          width={W} height={H} topInset={insets.top} bottomInset={insets.bottom} side={tablet || landscape ? { width: Math.min(460, Math.round(W * (landscape ? 0.5 : 0.48))) } : undefined}
          onClose={() => { setOpen(null); props.onOpenChange?.(null); }} onStep={(d) => goTo(index + d)}
          onColourway={(i) => setWays({ ...ways, [g.id]: i })} onSize={(s) => { setSizes({ ...sizes, [g.id]: s }); setPill(null); }} onAdd={() => add(g)}
          onSave={() => { const next = saved.includes(g.id) ? saved.filter((x) => x !== g.id) : [...saved, g.id]; if (!props.saved) setOwnSaved(next); props.onSavedChange?.(next); }}
          onGuide={() => setOpen({ kind: 'guide' })} onBag={() => setOpen({ kind: 'bag' })}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && g && open?.kind === 'guide' ? (
        <SizeGuideSheet garment={g} size={sizes[g.id] ?? null} onClose={() => setOpen({ kind: 'detail' })} height={H} bottomInset={insets.bottom}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && open?.kind === 'bag' ? (
        <BagSheet lines={bag} garments={garments} onClose={() => setOpen(null)} height={H} bottomInset={insets.bottom}
          onQuantity={(id, q) => setBag(bag.map((l) => (l.id === id ? { ...l, quantity: q } : l)))} onRemove={(id) => setBag(bag.filter((l) => l.id !== id))}
          onCheckout={() => props.onCheckout?.()} colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
    </View>
  );
}

/**
 * One mounted card. The card of the piece in front is shown; when a move passes the middle the
 * old one leaves in 120 ms (fading, rising a few points) and only then the new one enters over
 * 180 ms: never both at once (V8). All cards share one box as tall as the tallest, so nothing
 * below moves.
 */
function CardSlot({ k, cur, prev, t, live, onHeight, children }: {
  k: number; cur: SharedValue<number>; prev: SharedValue<number>; t: SharedValue<number>; live: boolean; onHeight: (h: number) => void; children: ReactNode;
}) {
  const style = useAnimatedStyle(() => {
    const u = t.value;
    if (k === cur.value) {
      const e = Math.min(1, Math.max(0, (u - 0.4) / 0.6));
      return { opacity: e, transform: [{ translateY: 6 * (1 - e) }] };
    }
    if (k === prev.value && u < 0.4) {
      const e = u / 0.4;
      return { opacity: 1 - e, transform: [{ translateY: -6 * e }] };
    }
    return { opacity: 0, transform: [{ translateY: 0 }] };
  });
  return (
    <Animated.View testID={`card-${k}`} style={[styles.slot, style]} pointerEvents={live ? 'auto' : 'none'} onLayout={(e) => onHeight(Math.ceil(e.nativeEvent.layout.height))}
      accessibilityElementsHidden={!live} importantForAccessibility={live ? 'auto' : 'no-hide-descendants'}>
      {children}
    </Animated.View>
  );
}

export type { Garment };

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  stepped: { transform: [{ scale: 0.94 }] },
  topBar: { position: 'absolute', left: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  store: { fontSize: 26, lineHeight: 30 },
  heading: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  headingText: { fontSize: 20, lineHeight: 24 },
  sub: { fontSize: 13 },
  hint: { position: 'absolute', left: 0, textAlign: 'center', fontSize: 13 },
  slot: { position: 'absolute', left: 0, right: 0, top: 0 },
});
