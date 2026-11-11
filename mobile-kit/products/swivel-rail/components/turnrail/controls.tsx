import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, findNodeHandle, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { spaceKey, useDirection } from './direction';
import { cornerOf, labelOf, ring, useFace, usePress, useSkin } from './skin';
import type { Size, TurnrailColours, TurnrailLabels } from './types';

type Common = { colours: TurnrailColours; accent: string; labels: TurnrailLabels; textFont?: string };

/**
 * Size chips in the data's own order (V18). None is chosen until the shopper chooses one, unless
 * the piece has a single size (V17). The chosen fill is one mark that slides from the old chip to
 * the new, so exactly one looks chosen in every frame (V19). Low stock says "2 left" under the
 * chip; a sold-out size is struck through but still focusable and announced. `nudge` (a count)
 * lights the row briefly when someone presses the pill before choosing: no shaking (§9.1).
 */
export function SizeChips({ sizes, value, onChange, colours, accent, labels, textFont, compact, nudge = 0 }: Common & {
  sizes: Size[];
  value: string | null;
  onChange: (label: string) => void;
  compact?: boolean;
  nudge?: number;
}) {
  const skin = useSkin();
  const face = useFace();
  const only = sizes.length === 1 ? sizes[0].label : null;
  const chosen = value ?? only;
  // Each chip's box in the row: its column's place plus the chip's place in the column. (Measured
  // on the chip alone it was its column's, x 0 for every chip, and the mark never left the first.)
  const [cols, setCols] = useState<Record<string, { x: number; y: number }>>({});
  const [chips, setChips] = useState<Record<string, { x: number; y: number; w: number; h: number }>>({});
  const boxOf = (label: string) => {
    const c = cols[label];
    const b = chips[label];
    return c && b ? { x: c.x + b.x, y: c.y + b.y, w: b.w, h: b.h } : undefined;
  };
  const at = chosen ? boxOf(chosen) : undefined;
  const markX = useSharedValue(at?.x ?? 0);
  const markY = useSharedValue(at?.y ?? 0);
  const markW = useSharedValue(at?.w ?? 0);
  const markO = useSharedValue(at ? 1 : 0);
  const glow = useSharedValue(0);
  useEffect(() => {
    if (!at) {
      markO.value = 0;
      return;
    }
    const first = markO.value < 0.5;
    const t = { duration: first ? 0 : 200, easing: outCubic };
    markX.value = withTiming(at.x, t);
    markY.value = withTiming(at.y, t);
    markW.value = withTiming(at.w, t);
    markO.value = 1;
  }, [at?.x, at?.y, at?.w, at, markX, markY, markW, markO]);
  useEffect(() => {
    if (nudge > 0) glow.value = withSequence(withTiming(1, { duration: 140 }), withTiming(0, { duration: 520 }));
  }, [nudge, glow]);
  // The mark is a window onto a second row of labels in the on-accent colour, slid back by as much
  // as the mark moves, so a label is light exactly where the mark covers it: during the slide no
  // label is light on the pale chip it is leaving or reaching (V19).
  const mark = useAnimatedStyle(() => ({ opacity: markO.value, width: markW.value, transform: [{ translateX: markX.value }, { translateY: markY.value }] }));
  const inside = useAnimatedStyle(() => ({ transform: [{ translateX: -markX.value }, { translateY: -markY.value }] }));
  const row = useAnimatedStyle(() => ({ backgroundColor: accent, opacity: glow.value * 0.14 }));
  const h = compact ? 40 : 44;
  const corner = cornerOf(skin, h);
  const label = [labelOf(skin, 15), face('500')];
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.glow, { borderRadius: cornerOf(skin, 28) }, row]} />
      {sizes.map((s) => {
        const on = s.label === chosen;
        const out = s.stock <= 0;
        const low = !out && s.stock <= 2;
        // Spoken in words: "Medium, 2 left", "Large, sold out" (§12).
        const spoken = labels.sizeName(s.label);
        const a11y = out ? `${spoken}, ${labels.soldOut}` : low ? `${spoken}, ${labels.left(s.stock)}` : spoken;
        return (
          <View key={s.label} style={styles.chipCol}
            onLayout={(e) => {
              const { x, y } = e.nativeEvent.layout;
              setCols((m) => (m[s.label]?.x === x && m[s.label]?.y === y ? m : { ...m, [s.label]: { x, y } }));
            }}>
            <Pressable
              onPress={() => onChange(s.label)}
              {...spaceKey(() => onChange(s.label))}
              onLayout={(e) => {
                const { x, y, width, height } = e.nativeEvent.layout;
                setChips((m) => (m[s.label]?.x === x && m[s.label]?.y === y && m[s.label]?.w === width ? m : { ...m, [s.label]: { x, y, w: width, h: height } }));
              }}
              accessibilityRole="radio"
              accessibilityState={{ selected: on, disabled: false }}
              // The web needs it said: React Native Web sets nothing for a radio's selected state.
              aria-checked={on}
              accessibilityLabel={a11y}
              {...ring(colours.ink)}
              // Sold out: struck, and its edge dashed, still focusable and announced.
              style={({ pressed }) => [styles.chip, compact && styles.chipCompact, { borderColor: colours.line, borderRadius: corner }, out && styles.chipOut, pressed && !on && { backgroundColor: colours.line }]}
            >
              <Text style={[styles.chipText, ...label, { color: out ? colours.muted : colours.ink }, textFont ? { fontFamily: textFont } : null, out && styles.struck]}>{s.label}</Text>
            </Pressable>
            <Text style={[styles.under, face('400'), { color: colours.muted }]}>{low ? labels.left(s.stock) : ' '}</Text>
          </View>
        );
      })}
      <Animated.View pointerEvents="none" style={[styles.mark, { height: h, borderRadius: corner, backgroundColor: accent }, mark]}
        accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Animated.View style={[styles.markInside, inside]}>
          {sizes.map((s) => {
            const b = boxOf(s.label);
            if (!b) return null;
            return (
              <View key={s.label} style={[styles.markLabel, { left: b.x, top: b.y, width: b.w, height: b.h }]}>
                <Text style={[styles.chipText, ...label, { color: colours.onAccent }, textFont ? { fontFamily: textFont } : null, s.stock <= 0 && styles.struck]}>{s.label}</Text>
              </View>
            );
          })}
        </Animated.View>
      </Animated.View>
    </View>
  );
}

/** Clamped, so a first web frame at a negative time cannot overshoot (L-78XY). */
function outCubic(t: number) {
  'worklet';
  const x = Math.min(1, Math.max(0, t));
  return 1 - (1 - x) ** 3;
}

export type PillState = 'choose' | 'ready' | 'adding' | 'added' | 'again' | 'failed';

/**
 * The add-to-bag pill: it keeps its colour and width in every state (V21). After an add, "View bag"
 * comes in at its right end for a few seconds (§9.2): inside the pill, so nothing around it moves,
 * and the label slides over by half the segment instead of jumping to a new centre.
 */
export function AddToBagPill({ state, price, reason, onPress, onViewBag, colours, accent, labels, textFont }: Common & {
  state: PillState;
  price: string;
  reason?: string;
  onPress: () => void;
  /** Shown while set: the bag is one tap away, and never opens by itself (V23). */
  onViewBag?: () => void;
}) {
  const text =
    state === 'choose' ? labels.chooseSize
    : state === 'adding' ? labels.adding
    : state === 'added' ? labels.inYourBag
    : state === 'again' ? labels.addAnother
    : state === 'failed' ? reason ?? ''
    : labels.addToBag(price);
  const view = !!onViewBag;
  const flow = useDirection();
  const skin = useSkin();
  const face = useFace();
  const press = usePress(0.98);
  const [segW, setSegW] = useState(104);
  const [segOn, setSegOn] = useState(view);
  if (view && !segOn) setSegOn(true);
  const shift = useSharedValue(view ? -segW / 2 : 0);
  const segO = useSharedValue(view ? 1 : 0);
  const keep = useRef(onViewBag);
  if (onViewBag) keep.current = onViewBag;
  useEffect(() => {
    shift.value = withTiming(view ? (-flow * segW) / 2 : 0, { duration: 220, easing: outCubic });
    segO.value = withTiming(view ? 1 : 0, { duration: 200 }, (done) => {
      if (done && !view) scheduleOnRN(setSegOn, false);
    });
  }, [view, segW, shift, segO, flow]);
  const label = useAnimatedStyle(() => ({ transform: [{ translateX: shift.value }] }));
  const seg = useAnimatedStyle(() => ({ opacity: segO.value }));
  return (
    <Animated.View style={[styles.pill, { backgroundColor: accent, borderRadius: cornerOf(skin, 52) }, press.style]}>
      {/* Its words are announced as they change: "In your bag", or a failure's reason (§12). */}
      <Pressable onPress={onPress} onPressIn={press.onPressIn} onPressOut={press.onPressOut} accessibilityRole="button" accessibilityLabel={text} accessibilityLiveRegion="polite"
        {...ring(accent)} style={({ pressed }) => [styles.pillHit, { borderRadius: cornerOf(skin, 52) }, pressed && styles.pillPressed]}>
        <Animated.View style={[styles.pillRow, label]}>
          {state === 'adding' ? <Working colour={colours.onAccent} /> : null}
          {state === 'added' ? (
            <View style={styles.check}>
              <Svg width={16} height={16} viewBox="0 0 16 16">
                <Path d="M3 8.5 L6.5 12 L13 4.5" stroke={colours.onAccent} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            </View>
          ) : null}
          <Text style={[styles.pillText, labelOf(skin, 16), face('600'), { color: colours.onAccent }, textFont ? { fontFamily: textFont } : null]} numberOfLines={1}>{text}</Text>
        </Animated.View>
      </Pressable>
      {segOn ? (
        <Animated.View style={[styles.seg, flow < 0 ? styles.segStart : styles.segEnd, seg]} pointerEvents={view ? 'auto' : 'none'}
          onLayout={(e) => { const w = Math.round(e.nativeEvent.layout.width); if (w !== segW) setSegW(w); }}>
          <View style={[styles.segLine, { backgroundColor: colours.onAccent }]} />
          <Pressable onPress={() => keep.current?.()} accessibilityRole="button" accessibilityLabel={labels.viewBag}
            {...ring(colours.onAccent)} style={({ pressed }) => [styles.segHit, pressed && styles.pillPressed]}>
            <Text style={[styles.segText, labelOf(skin, 15), face('600'), { color: colours.onAccent }, textFont ? { fontFamily: textFont } : null]} numberOfLines={1}>{labels.viewBag}</Text>
          </Pressable>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** Progress inside the pill while `onAddToBag` runs: an arc going round, in the pill's own space. */
function Working({ colour }: { colour: string }) {
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.value = withRepeat(withTiming(360, { duration: 900, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(turn);
  }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={[styles.check, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={16} height={16} viewBox="0 0 16 16">
        <Path d="M8 2 A6 6 0 1 1 2.8 5" stroke={colour} strokeWidth={2} fill="none" strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
}

/**
 * Where the flight to the bag can land. Every bag button registers itself while mounted: Turnrail's
 * own (its top bar, the detail's), and a host's placed anywhere with `chrome="none"` (§10). The
 * flight measures the one it picks in the window, so a host's button outside Turnrail works too.
 */
export type BagTarget = {
  owner?: number;
  role: 'rail' | 'detail' | 'host';
  at: number;
  measure: (done: (x: number, y: number, w: number, h: number) => void) => void;
  /** A copy is on its way: go on showing the count from before. */
  hold: () => void;
  /** It has landed: the count rolls to the new number and the button bumps once. */
  land: () => void;
  /** Takes focus back when the bag closes (§12). */
  focus: () => void;
};
const targets = new Set<BagTarget>();
let mounted = 0;

/** The detail's button while the detail is up, else this Turnrail's top bar, else the host's newest. */
export function findBagTarget(owner: number, detailUp: boolean): BagTarget | undefined {
  const all = [...targets].sort((a, b) => b.at - a.at);
  const mine = (role: BagTarget['role']) => all.find((t) => t.owner === owner && t.role === role);
  return (detailUp ? mine('detail') : undefined) ?? mine('rail') ?? all.find((t) => t.role === 'host');
}

/**
 * The bag button with its count. The flight to the bag lands here (§9.2): it bumps once (a spring
 * to about 1.12x) and the count rolls to the new number. A host passes `count` and `onPress`.
 */
export function BagButton({ count, onPress, colours, labels, textFont, accent, owner, role = 'host' }: Common & {
  count: number;
  onPress: () => void;
  /** Turnrail's own buttons name their Turnrail and place; a host's button leaves both out. */
  owner?: number;
  role?: BagTarget['role'];
}) {
  const ref = useRef<View>(null);
  const size = useSharedValue(1);
  const skin = useSkin();
  const face = useFace();
  // Held by the button itself while a copy flies, so a landing renders this button and nothing
  // else: released from Turnrail's state, the landing frame took 56 ms.
  const [heldAt, setHeldAt] = useState<number | null>(null);
  const shownRef = useRef(count);
  useEffect(() => {
    mounted += 1;
    const target: BagTarget = {
      owner,
      role,
      at: mounted,
      measure: (done) => {
        const v = ref.current as unknown as { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void } | null;
        if (v?.measureInWindow) v.measureInWindow(done);
      },
      hold: () => setHeldAt(shownRef.current),
      focus: () => focusOn(ref.current),
      land: () => {
        setHeldAt(null);
        // Once: up to 1.12 and back with a spring damped enough not to dip below 1 (at damping 15
        // it fell to 0.968 and swung back, which read as a wobble).
        size.value = withSequence(withTiming(1.12, { duration: 110, easing: outCubic }), withSpring(1, { stiffness: 380, damping: 27, mass: 1 }));
      },
    };
    targets.add(target);
    return () => {
      targets.delete(target);
    };
  }, [owner, role, size]);
  const bumped = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  // The count rolls from the old number to the new, up for more and down for fewer.
  const want = heldAt ?? count;
  const [shown, setShown] = useState(want);
  const [was, setWas] = useState(want);
  if (want !== shown) {
    setWas(shown);
    setShown(want);
  }
  shownRef.current = shown;
  return (
    <Pressable ref={ref} onPress={onPress} accessibilityRole="button" accessibilityLabel={labels.bag(shown)} hitSlop={6} {...ring(colours.ink)}
      style={({ pressed }) => [styles.bag, { borderRadius: cornerOf(skin, 44) }, pressed && { backgroundColor: colours.line }]}>
      <Animated.View style={[styles.bagInner, bumped]}>
        <View>
          <Svg width={24} height={24} viewBox="0 0 24 24">
            <Path d="M5.5 8.5 h13 l-1 11.5 h-11 z" stroke={colours.ink} strokeWidth={1.6} fill="none" strokeLinejoin="round" />
            <Path d="M9 8.5 V7 a3 3 0 0 1 6 0 v1.5" stroke={colours.ink} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          </Svg>
        </View>
        {shown > 0 ? (
          <View style={[styles.count, { backgroundColor: accent, borderRadius: cornerOf(skin, 18) }]}>
            <View style={styles.countClip}>
              <Text style={[styles.countText, face('600'), styles.countSpace, textFont ? { fontFamily: textFont } : null]}>{labels.count(Math.max(was, shown))}</Text>
              {was > 0 && was !== shown ? (
                <Roll key={shown} from={was} to={shown} show={labels.count} colour={colours.onAccent} textFont={textFont} face={face('600')} />
              ) : (
                <Text style={[styles.countText, face('600'), styles.countAt, { color: colours.onAccent }, textFont ? { fontFamily: textFont } : null]}>{labels.count(shown)}</Text>
              )}
            </View>
          </View>
        ) : null}
      </Animated.View>
    </Pressable>
  );
}

/**
 * A subtree that must take no touches and no focus, on the web too. pointerEvents="none" is not
 * enough there: React Native Web gives a disabled Pressable `pointer-events: box-none`, which sets
 * `pointer-events: auto` on its children, and they take touches through any parent's "none". A
 * hidden card's disabled arrow took every tap meant for the card shown under it (2026-11-11). The
 * browser's own `inert` takes the whole subtree out of hit-testing, focus and the accessibility
 * tree. On a phone, pointerEvents="none" already covers the subtree.
 */
export function useInert(inert: boolean) {
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    if (Platform.OS !== 'web') return;
    const node = ref.current as unknown as { inert?: boolean } | null;
    if (node) node.inert = inert;
  }, [inert]);
  return ref;
}

/** Moves focus to a view: the element on the web, the screen reader's focus on a phone. */
export function focusOn(node: unknown) {
  if (!node) return;
  const el = node as { focus?: () => void };
  if (Platform.OS === 'web') {
    el.focus?.();
    return;
  }
  const tag = findNodeHandle(node as Parameters<typeof findNodeHandle>[0]);
  if (tag != null) AccessibilityInfo.setAccessibilityFocus(tag);
}

function Roll({ from, to, show, colour, textFont, face }: { from: number; to: number; show: (n: number) => string; colour: string; textFont?: string; face: object }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 260, easing: outCubic });
  }, [t]);
  const up = to > from ? 1 : -1;
  const old = useAnimatedStyle(() => ({ transform: [{ translateY: -up * ROLL * t.value }] }));
  const neu = useAnimatedStyle(() => ({ transform: [{ translateY: up * ROLL * (1 - t.value) }] }));
  return (
    <>
      <Animated.Text style={[styles.countText, face, styles.countAt, { color: colour }, textFont ? { fontFamily: textFont } : null, old]}>{show(from)}</Animated.Text>
      <Animated.Text style={[styles.countText, face, styles.countAt, { color: colour }, textFont ? { fontFamily: textFont } : null, neu]}>{show(to)}</Animated.Text>
    </>
  );
}
const ROLL = 15;

/** One close control for every sheet in the component. */
export function CloseButton({ onPress, colours, label, focusRef }: { onPress: () => void; colours: TurnrailColours; label: string; focusRef?: RefObject<View | null> }) {
  const skin = useSkin();
  return (
    <Pressable ref={focusRef} onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} {...ring(colours.ink)}
      style={({ pressed }) => [styles.close, { borderRadius: cornerOf(skin, 44), borderColor: colours.line, backgroundColor: pressed ? colours.line : 'transparent' }]}>
      <View>
        <Svg width={20} height={20} viewBox="0 0 20 20">
          <Path d="M5 7.5 L10 12.5 L15 7.5" stroke={colours.ink} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

export function Heart({ on, onPress, colours, accent, labels }: { on: boolean; onPress: () => void; colours: TurnrailColours; accent: string; labels: TurnrailLabels }) {
  const skin = useSkin();
  return (
    <Pressable onPress={onPress} accessibilityRole="switch" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={labels.save} hitSlop={6} {...spaceKey(onPress)} {...ring(colours.ink)}
      style={({ pressed }) => [styles.heart, { borderColor: colours.line, borderRadius: cornerOf(skin, 52) }, pressed && { backgroundColor: colours.line }]}>
      <View>
        <Svg width={22} height={22} viewBox="0 0 24 24">
          <Path d="M12 20 C5 15 3 11.5 3 8.6 A4.4 4.4 0 0 1 12 6.4 A4.4 4.4 0 0 1 21 8.6 C21 11.5 19 15 12 20 Z" stroke={on ? accent : colours.ink} fill={on ? accent : 'none'} strokeWidth={1.6} strokeLinejoin="round" />
        </Svg>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  glow: { borderRadius: 14, margin: -6 },
  mark: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  markInside: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  markLabel: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  chipCol: { alignItems: 'center' },
  chip: { minWidth: 52, height: 44, paddingHorizontal: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chipCompact: { minWidth: 44, height: 40 },
  chipOut: { borderStyle: 'dashed' },
  chipText: { fontSize: 15, fontWeight: '500', fontVariant: ['tabular-nums'] },
  struck: { textDecorationLine: 'line-through' },
  under: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  pill: { height: 52, alignSelf: 'stretch', overflow: 'hidden' },
  pillHit: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  pillPressed: { backgroundColor: 'rgba(127,127,127,0.16)' },
  pillRow: { flexDirection: 'row', alignItems: 'center' },
  seg: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row', alignItems: 'center' },
  segEnd: { right: 0 },
  segStart: { left: 0 },
  segLine: { width: StyleSheet.hairlineWidth * 2, height: 22, opacity: 0.45 },
  segHit: { height: 52, justifyContent: 'center', paddingHorizontal: 18 },
  segText: { fontSize: 15, fontWeight: '600', textDecorationLine: 'underline' },
  pillText: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  check: { marginRight: 8 },
  bag: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bagInner: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', top: 5, right: 4, minWidth: 18, height: 18, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  countClip: { height: ROLL, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  countText: { fontSize: 12, fontWeight: '700', lineHeight: 15, fontVariant: ['tabular-nums'] },
  countSpace: { opacity: 0 },
  countAt: { position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center' },
  close: { width: 44, height: 44, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heart: { width: 52, height: 52, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
