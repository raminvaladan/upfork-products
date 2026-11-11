import * as Haptics from 'expo-haptics';
import { type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, type AccessibilityActionEvent, BackHandler, Image, type ImageSourcePropType, type LayoutChangeEvent, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector, PointerType } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

import { useScheme } from '../../lib/use-scheme';
import { BuyingCard } from './buying-card';
import { BagButton, type BagTarget, findBagTarget, focusOn, type PillState, useInert } from './controls';
import { Direction } from './direction';
import { shotRect } from './gallery';
import { DEG, extents, perspectiveTurn, railFrames, smooth, stepWidth } from './geometry';
import { OUTLINE_COLS, OUTLINE_ROWS } from './outline';
import { FLICK_CARRY, REDUCED, RESTING_MS, RUBBER, SNAP, swingState, swingStep, trackedSpeed } from './motion';
import { Pool } from './rail';
import { type TagBox, tagAt, tagLayout } from './tags';
import { pieceGeometry, railLayout, RailView } from './rail-view';
import { BagSheet, DetailSheet, detailLayout, SizeGuideSheet } from './sheets';
import { face, Fonts, Skin, SKIN } from './skin';
import { accentFor, COLOURS, defaultFormatPrice, LABELS } from './theme';
import type { BagLine, Garment, TurnrailProps } from './types';

const SYSTEM_SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
const ZERO = { top: 0, bottom: 0, left: 0, right: 0 };
const CAN_BUZZ = Platform.OS !== 'web';
/** Cards mounted either side of the piece in front, so a move changes the card with no render. */
const CARD_REACH = 3;
/** The flight to the detail and back, and the other sheets (§8.1, §9.3). */
const OPEN_MS = 460;
const CLOSE_MS = 380;
const SHEET_IN_MS = 320;
const SHEET_OUT_MS = 260;
/** How far the flight's path bows upwards at its middle, in points: a short arc. */
const ARC = 22;
/** The rail steps back to 0.94 while the detail is up (§8.1). */
const STEP_BACK = 0.06;
/**
 * The rail screen is its own layer on the web, so its step back is scaled by the compositor. Left
 * to itself Chrome drew the whole rail again at each new scale: flight frames ran 35-60 ms (p95
 * 33-69 ms), against 17 ms with no step back (LESSONS 27).
 */
const LAYER = Platform.OS === 'web' ? ({ willChange: 'transform' } as object) : null;

/** The flight to the bag (§9.2): its length, and how long "View bag" stays in the pill. */
const BAG_MS = 640;
const VIEW_BAG_MS = 4000;
/** Sheets keep their timing under reduced motion: the sheet steps, and only the dim fades (§12). */
const SHEET_TIMING = { reduceMotion: ReduceMotion.Never };
/** Pieces either side of the front kept mounted: what shows and about eight in each bunch (§13). */
const MOUNT_PHONE = 2 + 8;
const MOUNT_TABLET = 4 + 8;
/** Each Turnrail names its own bag buttons, so two on one page never land in each other's. */
let turnrails = 0;

/** In and out, clamped (L-78XY). */
function inOutCubic(x: number) {
  'worklet';
  const u = Math.min(1, Math.max(0, x));
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
}

/** Clamped, so a first web frame at a negative time cannot overshoot (L-78XY). */
function outCubic(x: number) {
  'worklet';
  const u = Math.min(1, Math.max(0, x));
  return 1 - (1 - u) ** 3;
}
/** A pointed-at tag: unfurls in 170 ms, goes 220 ms after the pointer leaves, in 140 ms. Below
 * outCubic: a worklet function is made a const, not hoisted (a constant above it threw). */
const HOVER_IN = { duration: 170, easing: outCubic };
const HOVER_OUT = { duration: 140 };
const HOVER_GRACE = 220;

/** The standard ease: a gentle start, a long landing. */
const STANDARD = Easing.bezierFn(0.4, 0, 0.2, 1);
/**
 * Where the copy is along its path (0 on the hook, 1 on the hero) for the sheet's `rise`, from the
 * same time. The sheet decelerates (outCubic), which moved the copy 12% of its way in one frame;
 * smoothstep left it half way when the sheet was up, so it grew in a second step (strip p3/1). The
 * standard ease starts gently and keeps up with the sheet.
 */
function flightAt(rise: number, opening: boolean) {
  'worklet';
  const r = Math.min(1, Math.max(0, rise));
  const time = opening ? 1 - Math.cbrt(1 - r) : 1 - Math.cbrt(r);
  const e = STANDARD(time);
  return opening ? e : 1 - e;
}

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
  // Counted for the test hook only: React renders during a move are a budget (§14, 0 in a drag).
  const renders = useRef(0);
  renders.current += 1;
  const { garments, chrome = 'full', storeName = 'Ostrel', dir = 'ltr', haptics = true } = props;
  const scheme = useScheme(props.scheme);
  const colours = useMemo(() => ({ ...COLOURS[scheme], ...props.theme }), [scheme, props.theme]);
  // The theme's own accent (graphite, ivory in dark), or a host's, lifted in dark.
  const accent = props.accent ? accentFor(props.accent, scheme) : colours.accent;
  const skin = useMemo(() => ({ ...SKIN, ...props.skin }), [props.skin]);
  const labels = useMemo(() => ({ ...LABELS, ...props.labels }), [props.labels]);
  const formatPrice = props.formatPrice ?? defaultFormatPrice;
  const fonts = useMemo(() => ({ ...props.fonts, display: props.fonts?.display ?? SYSTEM_SERIF }), [props.fonts]);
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
  // A host's `openId` opens that piece up close at first, already up (no flight on the first frame).
  const firstOpen = props.openId ? Math.max(0, garments.findIndex((x) => x.id === props.openId)) : -1;
  const [detailOn, setDetailOn] = useState(firstOpen >= 0);
  const [detailLive, setDetailLive] = useState(firstOpen >= 0);
  const [detailUp, setDetailUp] = useState(firstOpen >= 0);
  const [detailIndex, setDetailIndex] = useState(firstOpen >= 0 ? firstOpen : index);
  const [guideOn, setGuideOn] = useState(false);
  const [bagOn, setBagOn] = useState(false);
  // Counts presses of the pill with no size chosen; the chips light up for each (§9.1).
  const [nudge, setNudge] = useState(0);
  const owner = useRef(0);
  if (!owner.current) owner.current = ++turnrails;
  // After an add, "View bag" in that piece's pill for a few seconds; the bag never opens by itself.
  const [viewBagId, setViewBagId] = useState<string | null>(null);
  const [bagCopy, setBagCopy] = useState<{ src: ImageSourcePropType; w: number; h: number; radius: number; key: number } | null>(null);
  const rootRef = useRef<View>(null);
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
  // At the end of the line: the right, or the left right to left.
  const side = tablet || landscape ? { width: Math.min(460, Math.round(W * (landscape ? 0.5 : 0.48))), start: dir === 'rtl' } : undefined;
  // The rail steps back behind a bottom sheet. Beside a side panel it stays live (§11) and slides
  // over so the piece in front stands in the middle of the free side.
  const steps = !side && !reduceMotion;
  const freeShift = side ? Math.round((side.start ? (W + side.width) / 2 : (W - side.width) / 2) - railW / 2) : 0;

  // ── The rail's position and everything that follows from it ───────────────────────────────────
  const p = useSharedValue(index);
  const settleV = useSharedValue(1);
  const frames = useDerivedValue(() => railFrames(geos, shape, p.value, 0, settleV.value, dirN));
  const swing = useSharedValue<number[]>(new Array(n).fill(0));
  // Every garment's swing tag (tags.tsx): sizes measured once, the layout filled each frame below
  // (after the mount window exists), read by the drawing and by a tap alike.
  const tagSizes = useSharedValue<number[]>(new Array(n * 4).fill(0));
  const tagBoxes = useSharedValue<TagBox[]>([]);
  // The one piece pointed at (Ramin's review of the tags): its price unfurls while a mouse rests on
  // it, or a finger. `hoverT` is how far, `hoverP` the rail's place then, `hoverOff` 1 while it goes.
  const hoverIdx = useSharedValue(-1);
  const hoverT = useSharedValue(0);
  const hoverP = useSharedValue(0);
  const hoverOff = useSharedValue(0);
  // The latest hit test, for the QA hook below (the gesture's own is rebuilt every render).
  const pieceAtRef = useRef<(x: number, y: number) => number>(() => -1);
  // Each piece's picture outlines, front and side, as they load (the web only: outline.ts).
  const outlines = useSharedValue<(number[] | null)[]>([]);
  const swingS = useSharedValue(swingState(n, index));
  const settledRef = useRef(index);
  // Where the rail is heading: the chevrons step from here, so two presses in one move go two pieces.
  const aim = useSharedValue(index);
  // The detail: `rise` 0 (down) to 1 (up) moves its sheet, the rail's step back and the flight;
  // `flight` is 1 while it opens, -1 while it closes; `hideIdx` the piece off its hook; `flyerOn`
  // whether this move draws the flying copy (not under reduced motion, §12).
  const rise = useSharedValue(firstOpen >= 0 ? 1 : 0);
  const flight = useSharedValue(0);
  const flyerOn = useSharedValue(0);
  const hideIdx = useSharedValue(-1);
  // The piece the copy flies for. Beside a side panel it stays on its hook as well: the rail is live,
  // and a piece missing from it would pop back the moment the rail moved.
  const flyIdx = useSharedValue(-1);
  const heroFrom = useSharedValue<number[]>([0, 0, 1, 1]);
  const dismiss = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const view = useSharedValue(0);
  const guideP = useSharedValue(0);
  const bagP = useSharedValue(0);
  const bagT = useSharedValue(0);
  const copyOn = useSharedValue(0);
  const bagPath = useSharedValue<number[]>([0, 0, 1, 1, 0, 0, 0]);
  // The hero is hidden exactly while the copy flies, so the piece is drawn once in every frame:
  // from the first frame of a close (the copy takes over where the hero is) until the opening's
  // timing ends (the hero takes over where the copy lands). Not at a threshold of `rise`: the
  // sheet's easing is within 0.05% of the end while the copy still has 1.7% of its way to go.
  const heroShown = useDerivedValue<number>(() => (flyerOn.value === 1 && flight.value !== 0 ? 0 : 1));
  // Functions a worklet calls are declared before it: on a phone a worklet takes its closure when
  // it is made, and a later const is not there yet.
  const stopRef = useRef<() => void>(() => undefined);
  const stopSwing = useCallback(() => stopRef.current(), []);
  // The hint goes as soon as a swipe starts, not when it settles (§5). Once: set again at every drag
  // it rendered Turnrail in the middle of a flick.
  const movedRef = useRef(false);
  const markMoved = useCallback(() => {
    if (movedRef.current) return;
    movedRef.current = true;
    setMoved(true);
  }, []);
  const openRef = useRef<() => void>(() => undefined);
  const openDetail = useCallback(() => openRef.current(), []);

  const swingFrame = useFrameCallback((info) => {
    'worklet';
    const f = frames.value;
    const ds: number[] = [];
    const bunch: number[] = [];
    for (let i = 0; i < f.length; i++) {
      ds.push(f[i].d);
      bunch.push(f[i].bunch);
    }
    const next = swingStep(swingS.value, p.value, info.timeSincePreviousFrame ?? 16, stepWidth(geos, shape, p.value, 0, 1, dirN), dirN, ds, bunch);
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
      markMoved();
      if (haptics && CAN_BUZZ && i !== settledRef.current) Haptics.selectionAsync().catch(() => undefined);
      settledRef.current = i;
      if (props.index == null) setOwnIndex(i);
      if (i !== index) props.onIndexChange?.(i);
    },
    [haptics, props, index, markMoved],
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
      aim.value = t;
      p.value = reduceMotion ? withTiming(t, REDUCED, done) : withSpring(t, velocity === undefined ? SNAP : { ...SNAP, velocity }, done);
    },
    [last, settled, startSwing, p, reduceMotion, aim],
  );

  // For the filmstrip checks only: a test page that sets `__turnrailDebug` before loading can read
  // every frame (scripts/qa). Nothing is exposed otherwise.
  useEffect(() => {
    const g = globalThis as { __turnrailDebug?: boolean; __turnrail?: unknown };
    if (Platform.OS !== 'web' || !g.__turnrailDebug) return;
    g.__turnrail = {
      sample: () => frames.value.map((f, i) => ({ ...f, e: extents(geos[i], f.theta), wf: geos[i].wf, hf: geos[i].hf, ws: geos[i].ws })),
      p: () => p.value,
      hover: () => ({ i: hoverIdx.value, t: hoverT.value }),
      // The piece a pointer at (x, y) in the rail view's points would show the price of.
      at: (x: number, y: number) => pieceAtRef.current(x, y),
      swing: () => swing.value,
      shape,
      drop: layout.drop,
      swingActive: () => swingFrame.isActive,
      renders: () => ({ turnrail: renders.current, slots: slotRenders }),
      detail: () => ({ rise: rise.value, flight: flight.value, hide: hideIdx.value, hero: heroShown.value, flyer: flyerOn.value, dismiss: dismiss.value, from: heroFrom.value, bag: bagT.value, copy: copyOn.value }),
      // Holds the copy flying to the bag at one moment of its flight (0 to 1), for the strips.
      setBag: (t: number) => {
        cancelAnimation(bagT);
        copyOn.value = 1;
        bagT.value = t;
      },
      // Redraws a recorded moment of the flight exactly: it is a function of these and the rail.
      setDetail: (d: { rise: number; flight: number; hide: number; flyer: number; dismiss: number; from: number[] }) => {
        cancelAnimation(rise);
        flight.value = d.flight;
        hideIdx.value = d.hide;
        flyerOn.value = d.flyer;
        dismiss.value = d.dismiss;
        heroFrom.value = d.from;
        rise.value = d.rise;
      },
      // Redraws a recorded frame exactly (the rail is a function of its position and the swing).
      setFrame: (pv: number, sw: number[]) => {
        cancelAnimation(p);
        swingFrame.setActive(false);
        p.value = pv;
        swing.value = sw;
      },
    };
  }, [frames, geos, p, swing, shape, layout.drop, swingFrame, rise, flight, hideIdx, heroShown, flyerOn, dismiss, bagT, copyOn]);

  // A host that sets `index` moves the rail there.
  useEffect(() => {
    if (props.index == null) return;
    if (Math.abs(p.value - props.index) > 0.001) springTo(props.index);
  }, [props.index, springTo, p]);

  const stepBy = useCallback((d: number) => springTo(aim.value + d), [springTo, aim]);

  // ── One pan for the rail: a drag follows from the first pixel, a short touch is a tap ─────────
  const startX = useSharedValue(0);
  const lastX = useSharedValue(0);
  const startTime = useSharedValue(0);
  const lastMove = useSharedValue(0);
  const samples = useSharedValue<number[]>([]);

  // The piece under (x, y), in the rail view's points: the highest in the stack whose picture, as
  // drawn now, is cloth there (its outline, where the web could read it), or else whose box holds
  // the point, from just above its hook to its hem. A pointer is answered only at rest, so the
  // picture drawn is the front (facing) or the side (turned); a tap may catch a turn, and the nearer
  // of the two is asked then.
  const pieceAt = (x: number, y: number) => {
    'worklet';
    const f = frames.value;
    const masks = outlines.value;
    let best = -1;
    let bestZ = -1;
    for (let i = 0; i < f.length; i++) {
      if (f[i].z <= bestZ) continue;
      const g = geos[i];
      const e = extents(g, f[i].theta);
      const left = f[i].x - e[0];
      const right = f[i].x + e[1];
      if (x < left || x > right) continue;
      const side = g.rest === 90 && g.draw === 0 && perspectiveTurn(g, f[i].theta).wipe > 0.5;
      const h = side ? g.hfSide : g.hf;
      const top = f[i].y + g.drop - (side ? g.hySide : g.hyFront) * h;
      if (y < f[i].y - 14 || y > top + h) continue;
      const grid = g.draw === 0 ? masks[i * 2 + (side ? 1 : 0)] : null;
      let hit = true;
      if (grid && y < top) hit = Math.abs(x - f[i].x) < 5;
      else if (grid) {
        // The front drawn turned (a piece with no side photo) spans its picture, then its edge.
        const span = side ? right - left : Math.max(1, g.wf * Math.cos(perspectiveTurn(g, f[i].theta).phi * DEG));
        const u = (x - left) / Math.max(1, span);
        const col = Math.min(OUTLINE_COLS - 1, Math.floor(u * OUTLINE_COLS));
        const row = Math.min(OUTLINE_ROWS - 1, Math.max(0, Math.floor(((y - top) / h) * OUTLINE_ROWS)));
        hit = u > 1 || grid[row * OUTLINE_COLS + col] === 1;
      }
      if (hit) {
        best = i;
        bestZ = f[i].z;
      }
    }
    return best;
  };
  pieceAtRef.current = pieceAt;
  // The pointer is on piece i now (-1: on none). One tag at a time: moving to the next piece hands
  // the tag over in the same frame, nearly unfurled, so nothing blinks; leaving lets it go after a
  // short grace, and coming back within it keeps it. Never while the rail moves.
  const pointAt = (i: number) => {
    'worklet';
    if (i >= 0 && Math.abs(p.value - aim.value) > 0.03) return;
    if (i === hoverIdx.value) {
      if (i >= 0 && hoverOff.value === 1) {
        hoverOff.value = 0;
        hoverT.value = reduceMotion ? 1 : withTiming(1, HOVER_IN);
      }
      return;
    }
    if (i < 0) {
      if (hoverOff.value === 1) return;
      hoverOff.value = 1;
      hoverT.value = withDelay(HOVER_GRACE, withTiming(0, reduceMotion ? { duration: 0 } : HOVER_OUT, (done) => {
        if (done) hoverIdx.value = -1;
      }));
      return;
    }
    const was = hoverIdx.value;
    const shown = was >= 0 && hoverT.value > 0.5 && (frames.value[was]?.theta ?? 0) >= 45;
    hoverOff.value = 0;
    hoverIdx.value = i;
    hoverP.value = p.value;
    cancelAnimation(hoverT);
    hoverT.value = shown ? 0.75 : 0;
    hoverT.value = reduceMotion ? 1 : withTiming(1, HOVER_IN);
  };
  // A rail that moves takes the pointed-at tag away (it would ride past the pointer).
  useAnimatedReaction(
    () => p.value,
    (now) => {
      if (hoverIdx.value < 0 || hoverOff.value === 1 || Math.abs(now - hoverP.value) < 0.04) return;
      hoverOff.value = 1;
      hoverT.value = withTiming(0, HOVER_OUT, (done) => {
        if (done) hoverIdx.value = -1;
      });
    },
  );

  const tapAt = (x: number, y = -1) => {
    'worklet';
    const f = frames.value;
    // A tag first: tapping a garment's tag brings that garment to the front (polish §1). Then the
    // garment under the finger, by the same test that showed its tag while it rested there (a
    // finger that saw one piece's price brought another forward, by the column rule below).
    let best = y >= 0 ? tagAt(tagBoxes.value, x, y) : -1;
    if (best < 0 && y >= 0) best = pieceAt(x, y);
    let bestZ = -1;
    // On no garment (the wall under a short one): the highest piece in that column.
    for (let i = 0; i < f.length && best < 0; i++) {
      const e = extents(geos[i], f[i].theta);
      // The pictures are never mirrored: a piece reaches e[0] left of its hook and e[1] right.
      const lo = f[i].x - e[0];
      const hi = f[i].x + e[1];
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
      aim.value = Math.round(p.value);
      startX.value = event.absoluteX;
      lastX.value = event.absoluteX;
      startTime.value = Date.now();
      lastMove.value = Date.now();
      samples.value = [event.absoluteX, Date.now()];
      // A finger resting on a piece shows its price (a mouse has shown it already, by hovering).
      pointAt(pieceAt(event.x, event.y + topBar));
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
      const step = stepWidth(geos, shape, p.value, 0, 1, dirN);
      const beyond = p.value < 0 || p.value > last;
      p.value -= (dirN * dx * (beyond ? RUBBER : 1)) / step;
    })
    .onEnd((event) => {
      const resting = Date.now() - lastMove.value > RESTING_MS;
      const speed = Math.abs(event.velocityX) > 1 ? event.velocityX : trackedSpeed(samples.value);
      const step = stepWidth(geos, shape, p.value, 0, 1, dirN);
      const velocity = resting ? 0 : (-dirN * speed) / step;
      const from = Math.round(p.value);
      let target = Math.round(p.value + velocity * FLICK_CARRY);
      // A deliberate flick always moves at least one piece.
      if (target === from && Math.abs(velocity) > 1.4) target = from + Math.sign(velocity);
      springTo(target, velocity);
    })
    .onFinalize((event, success) => {
      // A lifted finger lets its tag go, after the grace; a mouse keeps it while it stays.
      if (event.pointerType !== PointerType.MOUSE) pointAt(-1);
      if (success) return;
      const still = Math.abs(event.absoluteX - startX.value) < 10 && Date.now() - startTime.value < 450;
      // The gesture's view starts topBar below the rail view, whose points the tags are in.
      if (still) tapAt(event.x, event.y + topBar);
      else springTo(p.value);
    });
  const tap = Gesture.Tap().enabled(n <= 1).onEnd(() => scheduleOnRN(openDetail));
  // A mouse over the rail (the web, a tablet's pointer): the piece under it shows its price.
  const hover = Gesture.Hover()
    .enabled(n > 1)
    .onBegin((e) => pointAt(pieceAt(e.x, e.y + topBar)))
    .onUpdate((e) => pointAt(pieceAt(e.x, e.y + topBar)))
    .onFinalize(() => pointAt(-1));
  const railGesture = Gesture.Simultaneous(Gesture.Race(pan, tap), hover);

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
  // Each card's measured height, kept in a ref. A render follows only when the tallest card in the
  // window changes: a new card reporting its height after a settle rendered Turnrail mid-flick.
  const cardH = useRef<Record<number, number>>({});
  const [, setTallTick] = useState(0);
  const windowRef = useRef<number[]>([]);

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

  const bagRef = useRef(bag);
  bagRef.current = bag;
  const viewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (viewTimer.current) clearTimeout(viewTimer.current); }, []);
  const flyRef = useRef<(x: Garment, colourway: number) => boolean>(() => false);
  const add = async (x: Garment) => {
    const w = x.colourways[Math.min(ways[x.id] ?? 0, x.colourways.length - 1)];
    const label = sizes[x.id] ?? (w.sizes.length === 1 ? w.sizes[0].label : null);
    if (!label) {
      setPill({ id: x.id, state: 'choose' });
      setNudge((c) => c + 1);
      if (haptics && CAN_BUZZ) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      return;
    }
    const chosen = w.sizes.find((s) => s.label === label)!;
    setPill({ id: x.id, state: 'adding' });
    try {
      await props.onAddToBag?.(x, { colour: w.name, size: chosen });
      const now = bagRef.current;
      const id = `${x.id}|${w.name}|${label}`;
      const found = now.find((l) => l.id === id);
      // The copy leaves from the picture in the same render the line is added (§9.2).
      flyRef.current(x, Math.min(ways[x.id] ?? 0, x.colourways.length - 1));
      setBag(found ? now.map((l) => (l.id === id ? { ...l, quantity: l.quantity + 1 } : l)) : [...now, { id, garmentId: x.id, colour: w.name, size: label, quantity: 1, price: x.price, currency: x.currency }]);
      setPill({ id: x.id, state: 'added' });
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(labels.inYourBag);
      setViewBagId(x.id);
      if (viewTimer.current) clearTimeout(viewTimer.current);
      viewTimer.current = setTimeout(() => setViewBagId(null), VIEW_BAG_MS);
      if (haptics && CAN_BUZZ) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      if (timer.current) clearTimeout(timer.current);
      // Only a pill still saying "In your bag" moves on: a size chosen since then reads "Add to bag".
      timer.current = setTimeout(() => setPill((q) => (q && q.id === x.id && q.state === 'added' ? { id: x.id, state: 'again' } : q)), 1600);
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setPill({ id: x.id, state: 'failed', reason });
      if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(reason);
    }
  };

  // ── Up close: the detail sheet and the piece's flight to its hero and back (§8.1) ─────────────
  const dg = garments[Math.min(last, detailIndex)];
  const dcw = dg ? dg.colourways[Math.min(ways[dg.id] ?? 0, dg.colourways.length - 1)] : undefined;
  const DL = detailLayout(Math.max(1, W), Math.max(1, H), insets.top, side);
  const heroShot = dcw?.gallery[0];
  // The copy flies only onto a front hero: the same picture the rail shows, so it lands on itself.
  const flyable = !!heroShot && heroShot.kind === 'front' && !reduceMotion;
  const hr = heroShot ? shotRect(heroShot, DL.box) : { x: 0, y: 0, w: 1, h: 1 };
  const hero = [DL.sheetX + hr.x, DL.galleryTop + hr.y, hr.w, hr.h];
  const fgeo = geos[Math.min(last, detailIndex)];
  const shadowOpacity = scheme === 'dark' ? 0.55 : 0.2;

  // Called from worklets, so declared before them (L-RK0B).
  const detailRisen = useCallback(() => setDetailUp(true), []);
  // Unmounted a moment after it is down: unmounting took 114 ms on a busy machine, and in the
  // frame the piece landed it stalled the rail's swing.
  const unmountRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeRef = useRef<() => void>(() => undefined);
  const stepRef = useRef<(d: number) => void>(() => undefined);
  const closeDetailCb = useCallback(() => closeRef.current(), []);
  const stepDetailCb = useCallback((d: number) => stepRef.current(d), []);
  const detailClosed = useCallback(() => {
    if (unmountRef.current) clearTimeout(unmountRef.current);
    unmountRef.current = setTimeout(() => setDetailOn(false), 700);
  }, []);
  const sheetGone = useCallback((which: 'guide' | 'bag') => (which === 'guide' ? setGuideOn(false) : setBagOn(false)), []);
  // The piece off its hook follows the counter (on the UI thread, with the rail's own frame).
  const hideOnly = (i: number) => {
    'worklet';
    if (hideIdx.value >= 0) hideIdx.value = i;
    if (flyIdx.value >= 0) flyIdx.value = i;
  };
  const keepOnRail = !!side;
  const openWorklet = (i: number, fly: boolean) => {
    'worklet';
    flyerOn.value = fly ? 1 : 0;
    flyIdx.value = fly ? i : -1;
    hideIdx.value = fly && !keepOnRail ? i : -1;
    dismiss.value = 0;
    flight.value = 1;
    rise.value = withTiming(1, { duration: fly ? OPEN_MS : 300, easing: outCubic, ...SHEET_TIMING }, (done) => {
      // One frame later: the frame that ends the timing draws the copy exactly on the hero, and
      // the next swaps them in place. Swapped in the same frame, the hero took over from the copy's
      // previous place, a frame's step short (up to 4 pt on a busy machine).
      if (done) requestAnimationFrame(() => {
        if (rise.value < 1) return;
        flight.value = 0;
        scheduleOnRN(detailRisen);
      });
    });
  };
  // Leaves from where the hero is drawn now: scrolled, shrunk and pulled down with the sheet.
  const closeWorklet = (fly: boolean) => {
    'worklet';
    const free = fly && view.value === 0;
    const sc = Math.max(0, scrollY.value);
    const k = 1 - Math.min(0.18, sc / 900);
    const pull = side ? 0 : Math.max(0, dismiss.value);
    const sw = DL.sheetW;
    heroFrom.value = [DL.sheetX + sw / 2 + (hr.x - sw / 2) * k, DL.galleryTop - sc + hr.y * k + pull, hr.w * k, hr.h * k];
    flyerOn.value = free ? 1 : 0;
    // With no flight the piece is back on its hook at once: it is under the opaque sheet.
    if (!free) hideIdx.value = -1;
    flight.value = -1;
    rise.value = withTiming(0, { duration: free ? CLOSE_MS : 300, easing: outCubic, ...SHEET_TIMING }, (done) => {
      if (!done) return;
      requestAnimationFrame(() => {
        if (rise.value > 0) return;
        flight.value = 0;
        hideIdx.value = -1;
        flyIdx.value = -1;
        dismiss.value = 0;
        scheduleOnRN(detailClosed);
      });
    });
  };
  const pendingOpen = useRef(false);
  const launchRef = useRef<() => void>(() => undefined);
  launchRef.current = () => {
    if (!pendingOpen.current) return;
    pendingOpen.current = false;
    scheduleOnUI(openWorklet, detailIndex, flyable);
  };
  const launch = useCallback(() => launchRef.current(), []);
  openRef.current = () => {
    const i = settledRef.current;
    props.onOpenChange?.(garments[i]?.id ?? null);
    if (unmountRef.current) clearTimeout(unmountRef.current);
    if (detailOn && detailLive && flight.value === 0 && rise.value > 0.99) {
      // Already open beside a live rail: it shows this piece.
      setDetailIndex(i);
      scheduleOnUI(hideOnly, i);
      return;
    }
    setDetailLive(true);
    setDetailUp(false);
    if (detailOn && flight.value < 0 && i === detailIndex) {
      // Opened again while it was closing: it turns round from where it is.
      pendingOpen.current = false;
      scheduleOnUI(openWorklet, i, flyable);
      return;
    }
    scrollY.value = 0;
    const same = detailOn && i === detailIndex;
    setDetailIndex(i);
    setDetailOn(true);
    // It rises with its hero decoded (L-KEX9): the gallery says when; a picture that never does
    // is not waited for long. Still mounted from a moment ago, the same piece is decoded already.
    pendingOpen.current = true;
    if (same) requestAnimationFrame(() => launchRef.current());
    else setTimeout(() => launchRef.current(), 350);
  };
  const closeDetail = () => {
    if (!detailOn || !detailLive) return;
    pendingOpen.current = false;
    setDetailLive(false);
    setDetailUp(false);
    props.onOpenChange?.(null);
    scheduleOnUI(closeWorklet, flyable);
    // Focus goes back to the rail, on the piece it now shows (§12).
    setTimeout(() => focusOn(railRef.current), reduceMotion ? 320 : CLOSE_MS + 60);
  };
  closeRef.current = closeDetail;
  // Beside a side panel the rail is live: the panel follows the piece the rail settles on.
  useEffect(() => {
    if (!side || !detailOn || !detailLive || index === detailIndex) return;
    setDetailIndex(index);
    scheduleOnUI(hideOnly, index);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  const stepDetail = (d: number) => {
    const i = Math.min(last, Math.max(0, detailIndex + d));
    if (i === detailIndex) return;
    setDetailIndex(i);
    // The rail moves behind the sheet to match, so closing returns to that piece (§8.2).
    springTo(i);
    scheduleOnUI(hideOnly, i);
    props.onOpenChange?.(garments[i]?.id ?? null);
  };
  stepRef.current = stepDetail;

  const showSheet = (which: 'guide' | 'bag') => {
    const v = which === 'guide' ? guideP : bagP;
    if (which === 'bag') props.onBagOpenChange?.(true);
    if (which === 'guide') setGuideOn(true);
    else setBagOn(true);
    // A frame later, so it rises laid out.
    requestAnimationFrame(() => {
      v.value = withTiming(1, { duration: reduceMotion ? 160 : SHEET_IN_MS, easing: outCubic, ...SHEET_TIMING });
    });
  };
  const hideSheet = (which: 'guide' | 'bag') => {
    const v = which === 'guide' ? guideP : bagP;
    if (which === 'bag') props.onBagOpenChange?.(false);
    v.value = withTiming(0, { duration: reduceMotion ? 160 : SHEET_OUT_MS, easing: outCubic, ...SHEET_TIMING }, (done) => {
      if (done) scheduleOnRN(sheetGone, which);
    });
    // Focus goes back where it came from (§12): the bag to its button.
    if (which === 'bag') setTimeout(() => findBagTarget(owner.current, detailOn && detailLive)?.focus(), reduceMotion ? 200 : SHEET_OUT_MS + 40);
  };

  // A host that controls the bag sheet (its own bag button) opens and closes it here.
  const bagWant = props.bagOpen;
  useEffect(() => {
    if (bagWant == null) return;
    if (bagWant && !bagOn) showSheet('bag');
    else if (!bagWant && bagOn) hideSheet('bag');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bagWant]);

  // Android's back button and Esc on the web close the top sheet first (§8.1).
  const closeTopRef = useRef<() => boolean>(() => false);
  closeTopRef.current = () => {
    if (bagOn) hideSheet('bag');
    else if (guideOn) hideSheet('guide');
    else if (detailOn && detailLive) closeDetail();
    else return false;
    return true;
  };
  useEffect(() => {
    if (Platform.OS === 'web') {
      const g = globalThis as { addEventListener?: (k: string, f: (e: { key?: string }) => void) => void; removeEventListener?: (k: string, f: (e: { key?: string }) => void) => void };
      const onKey = (e: { key?: string }) => {
        if (e.key === 'Escape') closeTopRef.current();
      };
      g.addEventListener?.('keydown', onKey);
      return () => g.removeEventListener?.('keydown', onKey);
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => closeTopRef.current());
    return () => sub.remove();
  }, []);

  // The rail behind steps back as the sheet rises, never fading (§8.1, V15).
  const stepStyle = useAnimatedStyle(() => ({ transform: [{ scale: steps ? 1 - STEP_BACK * rise.value : 1 }] }));
  // Beside a side panel only the rail slides over: the store's name, the heading and the card stay
  // (moved with it, they went off the left edge).
  const railOffset = useDerivedValue(() => freeShift * (reduceMotion ? (rise.value > 0.001 ? 1 : 0) : rise.value));
  const railShift = useAnimatedStyle(() => ({ transform: [{ translateX: railOffset.value }] }));
  const screenAt = useMemo(() => ({ offset: railOffset, width: W }), [railOffset, W]);
  // The copy: placed on the rail piece's own front (its frame, swing and the rail's step back) and
  // on the hero, and carried between them on a short arc, opaque all the way (V14). Its box is the
  // hero's size, scaled down at the rail end, so no width is animated.
  const BW = hr.w;
  const BH = hr.h;
  const flyerStyle = useAnimatedStyle(() => {
    const t = rise.value;
    const i = flyIdx.value;
    const geo = geos[i];
    const f = frames.value[i];
    const opening = flight.value > 0;
    if (flight.value === 0 || flyerOn.value === 0 || !geo || !f) return { opacity: 0, transform: [{ translateX: -10000 }, { translateY: 0 }, { rotate: '0deg' }, { scaleX: 1 }, { scaleY: 1 }] };
    const psi = swing.value[i] ?? 0;
    const s = steps ? 1 - STEP_BACK * t : 1;
    const a = psi * DEG;
    // The hook point: where the hook meets the rail, then down the hook, turned by the swing.
    const hx0 = f.x - Math.sin(a) * geo.drop;
    const hy0 = f.y + Math.cos(a) * geo.drop;
    const rx = W / 2 + (hx0 - W / 2) * s + freeShift * t;
    const ry = H / 2 + (hy0 - H / 2) * s;
    const to = opening ? hero : heroFrom.value;
    const tx = to[0] + geo.hx * to[2];
    const ty = to[1] + geo.hyFront * to[3];
    const e = flightAt(t, opening);
    const X = rx + (tx - rx) * e;
    const Y = ry + (ty - ry) * e - ARC * Math.sin(Math.PI * e);
    const w = geo.wf * s + (to[2] - geo.wf * s) * e;
    const h = geo.hf * s + (to[3] - geo.hf * s) * e;
    return { opacity: 1, transform: [{ translateX: X - geo.hx * BW }, { translateY: Y - geo.hyFront * BH }, { rotate: `${psi * (1 - e)}deg` }, { scaleX: w / BW }, { scaleY: h / BH }] };
  });
  // Its shadow leaves the rail with it and fades on the way: the hero hangs in the sheet's light.
  const flyerShadow = useAnimatedStyle(() => ({ opacity: shadowOpacity * 0.65 * (1 - rise.value) ** 2 }));
  const k0 = fgeo ? fgeo.wf / Math.max(1, BW) : 1;

  // ── The flight to the bag (§9.2) ──────────────────────────────────────────────────────────────
  // A copy appears exactly over the picture the shopper sees (the hero page in view, or the piece
  // in front on the rail), flies on an arc to the bag button that is showing, shrinking and turning
  // a little, and goes into it; the button bumps and its count rolls. No flight under reduced
  // motion, mid-move, on a zoomed picture or a hero scrolled away: the count simply changes.
  const landRef = useRef<BagTarget | undefined>(undefined);
  // Lands without a Turnrail render: the copy stays mounted (hidden) and only the button updates.
  const landed = useCallback(() => {
    landRef.current?.land();
    landRef.current = undefined;
  }, []);
  const bagWorklet = (path: number[]) => {
    'worklet';
    bagPath.value = path;
    copyOn.value = 1;
    bagT.value = 0;
    bagT.value = withTiming(1, { duration: BAG_MS }, (done) => {
      if (!done) return;
      copyOn.value = 0;
      scheduleOnRN(landed);
    });
  };
  const copyFrom = (x: Garment, colourway: number): { r: number[]; rot: number; src: ImageSourcePropType; radius: number } | null => {
    const cw = x.colourways[colourway];
    if (detailOn && detailLive && dg && x.id === dg.id) {
      const page = view.value;
      if (page < 0 || rise.value < 0.999 || !dcw) return null;
      const shot = dcw.gallery[page];
      if (!shot) return null;
      const r = shotRect(shot, DL.box);
      const sc = Math.max(0, scrollY.value);
      const k = 1 - Math.min(0.18, sc / 900);
      const sw = DL.sheetW;
      const rect = [DL.sheetX + sw / 2 + (r.x - sw / 2) * k, DL.galleryTop - sc + r.y * k, r.w * k, r.h * k];
      // Scrolled under the sheet's head: no picture to leave from.
      if (rect[1] + rect[3] / 2 < DL.galleryTop) return null;
      return { r: rect, rot: 0, src: shot.source, radius: r.hanging ? 0 : 10 * k };
    }
    if (detailOn || x.id !== garments[index]?.id) return null;
    const f = frames.value[index];
    const geo = geos[index];
    if (!f || !geo || Math.abs(f.d) > 0.02) return null;
    const psi = swing.value[index] ?? 0;
    const a = psi * DEG;
    // The picture's centre, turned with the swing about the hook (piece.tsx draws it so).
    const hx0 = f.x - Math.sin(a) * geo.drop;
    const hy0 = f.y + Math.cos(a) * geo.drop;
    const dx = (0.5 - geo.hx) * geo.wf;
    const dy = (0.5 - geo.hyFront) * geo.hf;
    const cx = hx0 + Math.cos(a) * dx - Math.sin(a) * dy;
    const cy = hy0 + Math.sin(a) * dx + Math.cos(a) * dy;
    return { r: [cx - geo.wf / 2, cy - geo.hf / 2, geo.wf, geo.hf], rot: psi, src: cw.front.rail ?? cw.front.source, radius: 0 };
  };
  flyRef.current = (x, colourway) => {
    if (reduceMotion) return false;
    const target = findBagTarget(owner.current, detailOn && detailLive);
    const from = target ? copyFrom(x, colourway) : null;
    const root = rootRef.current as unknown as { measureInWindow?: (cb: (x: number, y: number) => void) => void } | null;
    if (!target || !from || !root?.measureInWindow) return false;
    landRef.current?.land();
    target.hold();
    setBagCopy({ src: from.src, w: from.r[2], h: from.r[3], radius: from.radius, key: Date.now() });
    landRef.current = target;
    // Never left holding the old count if a measure does not come back.
    const late = setTimeout(() => landed(), BAG_MS + 900);
    root.measureInWindow((rx, ry) => {
      target.measure((tx, ty, tw, th) => {
        clearTimeout(late);
        scheduleOnUI(bagWorklet, [...from.r, tx - rx + tw / 2, ty - ry + th / 2, from.rot]);
      });
    });
    return true;
  };
  const bagStyle = useAnimatedStyle(() => {
    const f = bagPath.value;
    const t = bagT.value;
    if (copyOn.value === 0) return { opacity: 0, transform: [{ translateX: -10000 }, { translateY: 0 }, { rotate: '0deg' }, { scale: 1 }] };
    const e = inOutCubic(t);
    const ax = f[0] + f[2] / 2;
    const ay = f[1] + f[3] / 2;
    const bx = f[4];
    const by = f[5];
    // A short arc: up from the picture, then over and down into the button.
    const cx = ax + (bx - ax) * 0.3;
    const cy = Math.min(ay, by) - Math.max(60, Math.abs(bx - ax) * 0.25);
    const x = (1 - e) * (1 - e) * ax + 2 * (1 - e) * e * cx + e * e * bx;
    const y = (1 - e) * (1 - e) * ay + 2 * (1 - e) * e * cy + e * e * by;
    // Down to about 22 pt by the button, then into it.
    const end = 22 / Math.max(1, f[2], f[3]);
    const s = (1 + (end - 1) * Math.min(1, e * 1.08)) * (1 - smooth((t - 0.82) / 0.18));
    const rot = f[6] * (1 - e) - 10 * dirN * e;
    return { opacity: 1, transform: [{ translateX: x - f[2] / 2 }, { translateY: y - f[3] / 2 }, { rotate: `${rot}deg` }, { scale: s }] };
  });
  const bagCount = bag.reduce((n, l) => n + l.quantity, 0);

  const railRef = useRef<View>(null);
  const mark = g ? (g.badge === 'new' ? labels.newMark : g.badge === 'last-sizes' ? labels.lastSizes : undefined) : undefined;
  const railValue = g ? labels.onRail(index + 1, n, g.name, formatPrice(g.price, g.currency), mark) : undefined;
  const onRailAction = (e: AccessibilityActionEvent) => {
    const a = e.nativeEvent.actionName;
    if (a === 'increment') stepBy(1);
    else if (a === 'decrement') stepBy(-1);
    else if (a === 'activate') openDetail();
  };
  const railKeys = Platform.OS === 'web'
    ? ({
        focusable: true,
        onKeyDown: (e: { nativeEvent: { key?: string }; preventDefault?: () => void }) => {
          const k = e.nativeEvent.key;
          if (k === 'ArrowRight') stepBy(dirN);
          else if (k === 'ArrowLeft') stepBy(-dirN);
          else if (k === 'Home') springTo(0);
          else if (k === 'End') springTo(last);
          else if (k === 'Enter' || k === ' ') openDetail();
          else return;
          e.preventDefault?.();
        },
      } as object)
    : {};

  // Only the pieces near the front are mounted: with 40 on the rail, a move drew 40 pieces' layers.
  const reach = tablet ? MOUNT_TABLET : MOUNT_PHONE;
  // The window moves with the rail when it settles, a render at rest; mid-move only when the front
  // comes within four of its edge (moving it at every third piece mounted pieces mid-flick: 172 ms).
  const [center, setCenter] = useState(index);
  const centerAt = useSharedValue(index);
  const windowed = n > 2 * reach + 1;
  useEffect(() => {
    // Only when the window is in use: otherwise the extra render after each settle is wasted.
    if (!windowed) return;
    centerAt.value = index;
    setCenter(index);
  }, [index, centerAt, windowed]);
  useAnimatedReaction(
    () => Math.round(p.value),
    (now) => {
      if (Math.abs(now - centerAt.value) > reach - 4) {
        centerAt.value = now;
        scheduleOnRN(setCenter, now);
      }
    },
    [reach],
  );
  // At first only the front and two each side: their pictures are asked for first and nothing else
  // competes with them; the rest fill in once the front's picture is in (§13 loading). The first
  // render with every piece put the front's picture 0.5-0.75 s after the scripts on fast 4G.
  const [warm, setWarm] = useState(false);
  const warmUp = useCallback((i: number) => {
    if (i === settledRef.current) setWarm(true);
  }, []);
  useEffect(() => {
    if (warm) return undefined;
    const t = setTimeout(() => setWarm(true), 1500);
    return () => clearTimeout(t);
  }, [warm]);
  const lo = !warm ? Math.max(0, index - 2) : n > 2 * reach + 1 ? Math.max(0, center - reach) : 0;
  const hi = !warm ? Math.min(last, index + 2) : n > 2 * reach + 1 ? Math.min(last, center + reach) : last;
  const mount = useMemo(() => ({ lo, hi }), [lo, hi]);
  useAnimatedReaction(
    () => tagLayout(frames.value, tagSizes.value, swing.value, layout.drop, -railOffset.value, W, railBottom - 4, dirN, hideIdx.value, lo, hi, hoverIdx.value, hoverT.value),
    (b) => { tagBoxes.value = b; },
    [lo, hi, W, railBottom, layout.drop, dirN],
  );

  // Short of room, the card drops its description first, then the swatch names (§11).
  const cardW = landscape ? W - railW : tablet ? Math.min(560, W) : W;
  const cardRoom = landscape ? H - topBar - insets.bottom : H - railBottom - insets.bottom;
  const room: 0 | 1 | 2 = cardRoom < 300 ? 2 : cardRoom < 380 ? 1 : 0;

  const cards: number[] = [];
  for (let k = Math.max(0, index - CARD_REACH); k <= Math.min(last, index + CARD_REACH); k++) cards.push(k);
  const tallest = Math.max(0, ...cards.map((k) => cardH.current[k] ?? 0));
  windowRef.current = cards;
  const onCardHeight = useCallback((k: number, h: number) => {
    const before = Math.max(0, ...windowRef.current.map((c) => cardH.current[c] ?? 0));
    cardH.current[k] = h;
    const after = Math.max(0, ...windowRef.current.map((c) => cardH.current[c] ?? 0));
    if (after !== before) setTallTick((t) => t + 1);
  }, []);

  // The cards' handlers read the latest state through a ref, so the cards are built only when what
  // they show changes: opening or closing the detail re-rendered all seven, 150-240 ms in the
  // frame a close began (strip p3, frame 310).
  // A choice of size or colour ticks on a phone, as the rail does when a piece settles (§4 polish).
  const tick = () => { if (haptics && CAN_BUZZ) Haptics.selectionAsync().catch(() => undefined); };
  const act = useRef({ add, setWay: (id: string, i: number) => { tick(); setWays((m) => ({ ...m, [id]: i })); }, setSize: (id: string, v: string) => { tick(); setSizes((m) => ({ ...m, [id]: v })); setPill(null); } });
  act.current.add = add;
  const openBagRef = useRef<() => void>(() => undefined);
  openBagRef.current = () => showSheet('bag');
  const openBag = useCallback(() => openBagRef.current(), []);
  const cardFor = (k: number) => {
    const x = garments[k];
    return (
      <BuyingCard garment={x} index={k} count={n} colourway={ways[x.id] ?? 0} size={sizes[x.id] ?? null} pill={pillFor(x)} pillReason={pill?.id === x.id ? pill.reason : undefined}
        onColourway={(i) => act.current.setWay(x.id, i)} onSize={(v) => act.current.setSize(x.id, v)}
        onAdd={() => act.current.add(x)} onOpen={openDetail} onStep={stepBy} nudge={k === index ? nudge : 0}
        onViewBag={viewBagId === x.id ? openBag : undefined}
        colours={colours} accent={accent} labels={labels} formatPrice={formatPrice} fonts={fonts} tight={small} width={cardW} room={room} />
    );
  };
  // A swipe up on the buying card opens the piece (§8.1), when the card is not a scrolling list.
  const cardFits = tallest + 12 + insets.bottom <= H - railBottom;
  const swipeUp = Gesture.Pan()
    .enabled(!landscape && cardFits && n > 0)
    .activeOffsetY(-14)
    .failOffsetX([-14, 14])
    .onEnd((e) => {
      if (e.translationY < -36 || e.velocityY < -500) scheduleOnRN(openDetail);
    });
  const cardStack = useMemo(
    () => (
      <View style={{ height: tallest || undefined }}>
        {cards.map((k) => (
          <CardSlot key={garments[k].id} k={k} cur={cur} prev={prev} t={turnT} onHeight={(h) => onCardHeight(k, h)}>
            {cardFor(k)}
          </CardSlot>
        ))}
      </View>
    ),
    // cardFor is rebuilt every render; these are what it reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [index, tallest, garments, n, ways, sizes, pill, nudge, viewBagId, colours, accent, labels, formatPrice, fonts, small, cardW, room, cur, prev, turnT, openDetail, stepBy],
  );

  return (
    <Direction.Provider value={dirN}>
    <Skin.Provider value={skin}>
    <Fonts.Provider value={fonts}>
    <View ref={rootRef} style={[styles.root, { backgroundColor: colours.surface, direction: dir }, props.style]} onLayout={onLayout}>
      {W > 0 ? (
        <Animated.View testID="rail-screen" style={[StyleSheet.absoluteFill, LAYER, stepStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, railShift]} pointerEvents="box-none">
          <Pool width={W} height={H} colours={colours} reach={Math.max(260, railBottom * 1.15)} dark={scheme === 'dark'} />
          {/* A vertical drag on the rail scrolls the page around it (§11 section mode): on the web,
              touch-action pan-y lets the browser take it; sideways stays the rail's. */}
          <GestureDetector gesture={railGesture} touchAction="pan-y">
            <View ref={railRef} style={{ position: 'absolute', left: 0, top: topBar, width: railW, height: railBottom - topBar }}
              accessible accessibilityRole="adjustable" accessibilityLabel={labels.rail} accessibilityValue={railValue ? { text: railValue } : undefined}
              // The web reads the value only from aria-valuetext (accessibilityValue left it empty).
              aria-valuetext={railValue}
              accessibilityActions={n > 1 ? RAIL_ACTIONS(labels) : [{ name: 'activate', label: labels.seePiece }]} onAccessibilityAction={onRailAction} {...railKeys}>
              <View style={{ position: 'absolute', left: 0, top: -topBar, width: railW, height: railBottom }} pointerEvents="none">
                <RailView garments={garments} colourways={colourways} width={railW} height={railBottom} layout={layout} railPos={p} settle={settleV}
                  model="middle" colours={colours} scheme={scheme} dir={dir} formatPrice={formatPrice} marks={labels} tagFont={fonts.text} pool={false}
                  frames={frames} geos={geos} swing={swing} hide={hideIdx} reduceMotion={reduceMotion} mount={mount} screen={screenAt} onFrontLoad={warm ? undefined : warmUp}
                  tagBoxes={tagBoxes} tagSizes={tagSizes} outlines={outlines} />
              </View>
            </View>
          </GestureDetector>
          </Animated.View>
          {chrome === 'full' ? (
            <View style={[styles.topBar, { paddingTop: insets.top, height: topBar, width: W }]}>
              <Text style={[styles.store, { color: colours.ink, fontFamily: fonts.display }]} accessibilityRole="header">{storeName}</Text>
              <BagButton count={bagCount} onPress={openBag} colours={colours} labels={labels} accent={accent} textFont={fonts.text} owner={owner.current} role="rail" />
            </View>
          ) : null}
          <View style={[styles.heading, { top: topBar + 2 }]} pointerEvents="none">
            <Text style={[styles.headingText, { color: colours.ink, fontFamily: fonts.display }]}>{labels.heading}</Text>
            {!small ? <Text style={[styles.sub, face(fonts, '400'), { color: colours.muted }]}>{labels.subheading}</Text> : null}
          </View>
          {!moved && n > 1 && layout.used <= railBottom ? (
            <Text pointerEvents="none" style={[styles.hint, face(fonts, '400'), { top: railBottom - 22, width: railW, color: colours.muted }]}>{labels.hint}</Text>
          ) : null}
          {landscape ? (
            <ScrollView style={{ position: 'absolute', left: railW, top: topBar, width: W - railW, bottom: 0 }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 16 + insets.bottom }}>
              {cardStack}
            </ScrollView>
          ) : (
            <ScrollView style={{ position: 'absolute', left: 0, top: railBottom, width: W, bottom: 0 }} contentContainerStyle={{ paddingBottom: 12 + insets.bottom, maxWidth: tablet ? 560 : undefined, alignSelf: tablet ? 'center' : undefined, width: tablet ? Math.min(560, W) : undefined }}>
              <GestureDetector gesture={swipeUp} touchAction="pan-y">{cardStack}</GestureDetector>
            </ScrollView>
          )}
        </Animated.View>
      ) : null}

      {W > 0 && dg && detailOn ? (
        <DetailSheet garment={dg} index={detailIndex} count={n} colourway={ways[dg.id] ?? 0} size={sizes[dg.id] ?? null} pill={pillFor(dg)} saved={saved.includes(dg.id)} bagCount={bagCount} owner={owner.current} onViewBag={viewBagId === dg.id ? openBag : undefined}
          width={W} height={H} topInset={insets.top} bottomInset={insets.bottom} side={side}
          onClose={closeDetailCb} onStep={stepDetailCb}
          onColourway={(i) => { tick(); setWays({ ...ways, [dg.id]: i }); }} onSize={(s) => { tick(); setSizes({ ...sizes, [dg.id]: s }); setPill(null); }} onAdd={() => add(dg)}
          onSave={() => { const next = saved.includes(dg.id) ? saved.filter((x) => x !== dg.id) : [...saved, dg.id]; if (!props.saved) setOwnSaved(next); props.onSavedChange?.(next); }}
          onGuide={() => showSheet('guide')} onBag={openBag}
          progress={rise} dismiss={dismiss} heroShown={heroShown} scrollY={scrollY} view={view} onHeroReady={launch} reduceMotion={reduceMotion} nudge={nudge} dir={dirN} live={detailLive} up={detailUp}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && dg && dcw && fgeo && detailOn && flyable ? (
        <Animated.View testID="flyer" pointerEvents="none"
          style={[styles.flyer, { width: BW, height: BH, transformOrigin: `${fgeo.hx * 100}% ${fgeo.hyFront * 100}%` }, flyerStyle]}>
          {dcw.front.shadow ? (
            <Animated.Image source={dcw.front.shadow} resizeMode="stretch"
              style={[styles.abs, { left: -0.12 * BW + 3 / k0, top: -0.12 * BH + 8 / k0, width: 1.24 * BW, height: 1.24 * BH, tintColor: colours.shadow }, flyerShadow]} />
          ) : null}
          {/* The rail picture is decoded already, so the copy is opaque from its first frame; the
              detail picture over it takes over as it grows. Same picture, same box. */}
          <Image source={dcw.front.rail ?? dcw.front.source} resizeMode="stretch" style={[styles.abs, { left: 0, top: 0, width: BW, height: BH }]} />
          <Image source={dcw.front.source} resizeMode="stretch" style={[styles.abs, { left: 0, top: 0, width: BW, height: BH }]} />
        </Animated.View>
      ) : null}
      {bagCopy ? (
        <Animated.View key={bagCopy.key} testID="bag-copy" pointerEvents="none" style={[styles.flyer, { width: bagCopy.w, height: bagCopy.h }, bagStyle]}>
          <Image source={bagCopy.src} resizeMode="stretch" style={{ width: bagCopy.w, height: bagCopy.h, borderRadius: bagCopy.radius }} />
        </Animated.View>
      ) : null}
      {W > 0 && dg && guideOn ? (
        <SizeGuideSheet garment={dg} size={sizes[dg.id] ?? null} onClose={() => hideSheet('guide')} height={H} bottomInset={insets.bottom} progress={guideP} reduceMotion={reduceMotion}
          colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
      {W > 0 && bagOn ? (
        <BagSheet lines={bag} garments={garments} onClose={() => hideSheet('bag')} height={H} bottomInset={insets.bottom} progress={bagP} reduceMotion={reduceMotion}
          onQuantity={(id, q) => setBag(bag.map((l) => (l.id === id ? { ...l, quantity: q } : l)))} onRemove={(id) => setBag(bag.filter((l) => l.id !== id))}
          onRestore={(line, at) => { const now = bagRef.current.filter((l) => l.id !== line.id); setBag([...now.slice(0, at), line, ...now.slice(at)]); }}
          onCheckout={() => props.onCheckout?.()} colours={colours} accent={accent} labels={labels} fonts={fonts} formatPrice={formatPrice} />
      ) : null}
    </View>
    </Fonts.Provider>
    </Skin.Provider>
    </Direction.Provider>
  );
}

const RAIL_ACTIONS = (labels: { next: string; previous: string; seePiece: string }) => [
  { name: 'increment', label: labels.next },
  { name: 'decrement', label: labels.previous },
  { name: 'activate', label: labels.seePiece },
];

/**
 * One mounted card. The card of the piece in front is shown; when a move passes the middle the
 * old one leaves in 120 ms (fading, rising a few points) and only then the new one enters over
 * 180 ms: never both at once (V8). All cards share one box as tall as the tallest, so nothing
 * below moves.
 */
/** Card slot renders, for the test hook's count. */
let slotRenders = 0;

function CardSlot({ k, cur, prev, t, onHeight, children }: {
  k: number; cur: SharedValue<number>; prev: SharedValue<number>; t: SharedValue<number>; onHeight: (h: number) => void; children: ReactNode;
}) {
  slotRenders += 1;
  // It takes touches as soon as it is the card shown, mid-move, not when the move settles: until
  // then a press went to the old card, hidden under it (two chevron presses moved one piece).
  // Only this slot renders; its children are the same elements, so they do not.
  const [live, setLive] = useState(false);
  useAnimatedReaction(
    () => cur.value === k,
    (now, before) => {
      if (now !== before) scheduleOnRN(setLive, now);
    },
    [k],
  );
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
  // A hidden card is inert on the web as well: pointerEvents="none" alone let the last card's
  // disabled arrow take taps over the card shown (useInert).
  const inner = useInert(!live);
  return (
    <Animated.View testID={`card-${k}`} style={[styles.slot, style]} pointerEvents={live ? 'auto' : 'none'} onLayout={(e) => onHeight(Math.ceil(e.nativeEvent.layout.height))}
      accessibilityElementsHidden={!live} importantForAccessibility={live ? 'auto' : 'no-hide-descendants'}>
      <View ref={inner}>{children}</View>
    </Animated.View>
  );
}

export type { Garment };

const styles = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },
  flyer: { position: 'absolute', left: 0, top: 0 },
  abs: { position: 'absolute' },
  topBar: { position: 'absolute', left: 0, top: 0, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  store: { fontSize: 26, lineHeight: 30 },
  heading: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  headingText: { fontSize: 20, lineHeight: 24 },
  sub: { fontSize: 13 },
  hint: { position: 'absolute', left: 0, textAlign: 'center', fontSize: 13 },
  slot: { position: 'absolute', left: 0, right: 0, top: 0 },
});
