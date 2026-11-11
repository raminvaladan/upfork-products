import { memo, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { RESTING_MS, trackedSpeed } from './motion';
import { useFace } from './skin';
import type { GalleryShot, TurnrailColours, TurnrailLabels } from './types';

/**
 * The detail's gallery: Front, Side, Back, Worn and Up close, whatever the data has (§8.2).
 *
 * One pan does it all, as in Filmstrip's viewer: sideways it pages; downwards on the first page it
 * pulls the whole sheet down to close (the caller's `dismiss`); on a zoomed picture it looks
 * around. Double-tap (double-click) zooms 2.5x about that point and back; a pinch zooms about its
 * focus. Hanging views hang from a short drawn rod, never from a hook running off the screen (V20).
 * Pages are placed by transforms from one shared position, so nothing re-renders while it moves.
 */

const ZOOM = 2.5;
const PAGE = { stiffness: 220, damping: 26, mass: 1 };
const ZOOM_SPRING = { stiffness: 240, damping: 26, mass: 1 };

export type HeroBox = { width: number; height: number };

/** Where a shot's picture sits on its page: centred, a rod above a hanging view. */
export function shotRect(shot: GalleryShot, box: HeroBox) {
  const hanging = shot.kind === 'front' || shot.kind === 'side' || shot.kind === 'back';
  const top = hanging ? ROD + STUB : 0;
  const k = Math.min(box.width / shot.width, (box.height - top) / shot.height);
  const w = shot.width * k;
  const h = shot.height * k;
  return { x: (box.width - w) / 2, y: hanging ? top : (box.height - h) / 2, w, h, hanging };
}
export const ROD = 18;
export const STUB = 8;

function clamp(v: number, lo: number, hi: number) {
  'worklet';
  return Math.min(hi, Math.max(lo, v));
}

type Props = {
  shots: GalleryShot[];
  hooks: Partial<Record<GalleryShot['kind'], [number, number]>>;
  box: HeroBox;
  colours: TurnrailColours;
  accent: string;
  labels: TurnrailLabels;
  textFont?: string;
  /** The sheet's pull-down, in points, which this gallery writes while a swipe down closes it. */
  dismiss: SharedValue<number>;
  onDismiss: () => void;
  /** Hidden while the flight lands on the first picture, so the piece is drawn once (V12). */
  heroShown: Readonly<SharedValue<number>>;
  dir: number;
  /** Written here: the page in view, or -1 while a picture is zoomed (the flight back needs page 0). */
  view?: SharedValue<number>;
  /** A page's picture has loaded (decoded on the web), so a reveal over it can start. */
  onLoaded?: (page: number) => void;
  /** False while the sheet rises: only the first page is mounted until then. */
  settled?: boolean;
};

function GalleryImpl({ shots, hooks, box, colours, accent, labels, textFont, dismiss, onDismiss, heroShown, dir, view, onLoaded, settled = true }: Props) {
  // The other views wait until the sheet is up: mounting all five in the tap that opened it made
  // that frame 138 ms, and the flight started one long frame late (LESSONS 46).
  const [all, setAll] = useState(settled);
  if (settled && !all) setAll(true);
  const n = shots.length;
  const last = Math.max(0, n - 1);
  const pos = useSharedValue(0);
  const scale = useSharedValue(1);
  const panX = useSharedValue(0);
  const panY = useSharedValue(0);
  const zoomed = useSharedValue(-1);
  const mode = useSharedValue(0); // 0 undecided, 1 paging, 2 closing, 3 looking around, 4 pinching
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);
  const startPos = useSharedValue(0);
  const startPanX = useSharedValue(0);
  const startPanY = useSharedValue(0);
  const samples = useSharedValue<number[]>([]);
  const lastMove = useSharedValue(0);
  const pinchStart = useSharedValue(1);
  const current = useSharedValue(0);
  const W = box.width;
  const H = box.height;

  const unzoom = (animated: boolean) => {
    'worklet';
    if (animated) {
      scale.value = withSpring(1, ZOOM_SPRING);
      panX.value = withSpring(0, ZOOM_SPRING);
      panY.value = withSpring(0, ZOOM_SPRING);
    } else {
      cancelAnimation(scale);
      cancelAnimation(panX);
      cancelAnimation(panY);
      scale.value = 1;
      panX.value = 0;
      panY.value = 0;
    }
  };
  const limitFor = (s: number) => {
    'worklet';
    return { x: Math.max(0, (W * s - W) / 2), y: Math.max(0, (H * s - H) / 2) };
  };
  const zoomAt = (x: number, y: number) => {
    'worklet';
    if (scale.value > 1.01) {
      unzoom(true);
      return;
    }
    zoomed.value = Math.round(pos.value);
    const limit = limitFor(ZOOM);
    // The point under the finger stays put: pan = focus × (1 − scale), kept inside the picture.
    scale.value = withSpring(ZOOM, ZOOM_SPRING);
    panX.value = withSpring(clamp((x - W / 2) * (1 - ZOOM), -limit.x, limit.x), ZOOM_SPRING);
    panY.value = withSpring(clamp((y - H / 2) * (1 - ZOOM), -limit.y, limit.y), ZOOM_SPRING);
  };
  const goTo = (target: number, velocity = 0) => {
    'worklet';
    if (zoomed.value !== target) unzoom(false);
    pos.value = withSpring(clamp(target, 0, last), { ...PAGE, velocity });
  };

  useAnimatedReaction(
    () => Math.round(clamp(pos.value, 0, last)),
    (now) => {
      current.value = now;
    },
  );
  useAnimatedReaction(
    () => (scale.value > 1.01 ? -1 : Math.abs(pos.value - Math.round(pos.value)) < 0.02 ? Math.round(clamp(pos.value, 0, last)) : -1),
    (now) => {
      if (view) view.value = now;
    },
  );

  const pan = Gesture.Pan()
    .minDistance(6)
    .onBegin((e) => {
      startX.value = e.absoluteX;
      startY.value = e.absoluteY;
      startPos.value = pos.value;
      startPanX.value = panX.value;
      startPanY.value = panY.value;
      samples.value = [e.absoluteX, Date.now()];
      lastMove.value = Date.now();
      mode.value = 0;
    })
    .onStart((e) => {
      const dx = e.absoluteX - startX.value;
      const dy = e.absoluteY - startY.value;
      if (scale.value > 1.01) mode.value = 3;
      else if (dy > 0 && Math.abs(dy) > Math.abs(dx) * 1.2) mode.value = 2;
      else if (n > 1 && Math.abs(dx) >= Math.abs(dy)) mode.value = 1;
      else mode.value = 0;
      if (mode.value === 1) {
        cancelAnimation(pos);
        startPos.value = pos.value;
      }
      if (mode.value === 3) {
        cancelAnimation(panX);
        cancelAnimation(panY);
        startPanX.value = panX.value;
        startPanY.value = panY.value;
      }
    })
    .onUpdate((e) => {
      const dx = e.absoluteX - startX.value;
      const dy = e.absoluteY - startY.value;
      if (e.absoluteX !== samples.value[samples.value.length - 2]) {
        lastMove.value = Date.now();
        samples.value = [...samples.value.slice(-12), e.absoluteX, Date.now()];
      }
      if (mode.value === 1) {
        const raw = startPos.value - (dir * dx) / W;
        pos.value = raw < 0 ? raw * 0.3 : raw > last ? last + (raw - last) * 0.3 : raw;
      } else if (mode.value === 2) {
        // The sheet follows the finger down (and resists a little upwards).
        dismiss.value = dy > 0 ? dy : dy * 0.2;
      } else if (mode.value === 3) {
        const limit = limitFor(scale.value);
        panX.value = clamp(startPanX.value + dx, -limit.x, limit.x);
        panY.value = clamp(startPanY.value + dy, -limit.y, limit.y);
      }
    })
    .onEnd((e) => {
      if (mode.value === 1) {
        const resting = Date.now() - lastMove.value > RESTING_MS;
        const speed = Math.abs(e.velocityX) > 1 ? e.velocityX : trackedSpeed(samples.value);
        const velocity = resting ? 0 : (-dir * speed) / W;
        const from = clamp(Math.round(startPos.value), 0, last);
        const moved = pos.value - startPos.value;
        let target = from;
        if (moved > 0.3 || velocity > 0.6) target = from + 1;
        else if (moved < -0.3 || velocity < -0.6) target = from - 1;
        goTo(target, velocity);
      } else if (mode.value === 2) {
        if (dismiss.value > 110 || e.velocityY > 800) scheduleOnRN(onDismiss);
        else dismiss.value = withSpring(0, PAGE);
      } else if (mode.value === 3) {
        const limit = limitFor(scale.value);
        panX.value = withDecay({ velocity: e.velocityX, clamp: [-limit.x, limit.x], deceleration: 0.994 });
        panY.value = withDecay({ velocity: e.velocityY, clamp: [-limit.y, limit.y], deceleration: 0.994 });
      }
    });

  const pinch = Gesture.Pinch()
    .onBegin(() => {
      pinchStart.value = scale.value;
      zoomed.value = Math.round(pos.value);
      mode.value = 4;
    })
    .onUpdate((e) => {
      const s = clamp(pinchStart.value * e.scale, 1, 4);
      scale.value = s;
      const limit = limitFor(s);
      // About the pinch's focus: the point between the fingers stays under them.
      panX.value = clamp((e.focalX - W / 2) * (1 - s), -limit.x, limit.x);
      panY.value = clamp((e.focalY - H / 2) * (1 - s), -limit.y, limit.y);
    })
    .onEnd(() => {
      if (scale.value < 1.15) unzoom(true);
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDelay(280)
    .onEnd((e, success) => {
      if (success) zoomAt(e.x, e.y);
    });

  const gesture = Gesture.Simultaneous(pinch, Gesture.Race(pan, doubleTap));

  const onKeyDown = (event: { nativeEvent: { key: string }; preventDefault?: () => void }) => {
    const key = event.nativeEvent.key;
    const r = Math.round(pos.value);
    if (key === (dir > 0 ? 'ArrowRight' : 'ArrowLeft')) goTo(r + 1);
    else if (key === (dir > 0 ? 'ArrowLeft' : 'ArrowRight')) goTo(r - 1);
    else if (key === 'Enter' || key === ' ') zoomAt(W / 2, H / 2);
    else return;
    event.preventDefault?.();
  };
  const webProps = Platform.OS === 'web' ? ({ onKeyDown, focusable: true } as Record<string, unknown>) : {};

  return (
    <View>
      <GestureDetector gesture={gesture}>
        <View style={{ width: W, height: H, overflow: 'hidden' }} accessibilityRole="adjustable" accessibilityLabel={shots[0]?.alt} {...webProps}>
          {shots.map((shot, i) => (i > 0 && !all ? null : (
            <Page key={shot.kind + i} i={i} shot={shot} hook={hooks[shot.kind]} box={box} pos={pos} scale={scale} panX={panX} panY={panY}
              zoomed={zoomed} colours={colours} dir={dir} heroShown={i === 0 ? heroShown : undefined} onLoaded={onLoaded} />
          )))}
        </View>
      </GestureDetector>
      <View style={styles.views}>
        {shots.map((shot, i) => (
          <ViewLabel key={shot.kind + i} i={i} current={current} label={labels.views[shot.kind]} colours={colours} accent={accent} textFont={textFont}
            onPress={() => goTo(i)} />
        ))}
      </View>
    </View>
  );
}

export const Gallery = memo(GalleryImpl);

function ViewLabel({ i, current, label, colours, accent, onPress }: {
  i: number; current: SharedValue<number>; label: string; colours: TurnrailColours; accent: string; textFont?: string; onPress: () => void;
}) {
  const face = useFace();
  const mark = useAnimatedStyle(() => ({ opacity: withTiming(current.value === i ? 1 : 0, { duration: 160 }) }));
  const dim = useAnimatedStyle(() => ({ opacity: withTiming(current.value === i ? 1 : 0.72, { duration: 160 }) }));
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityLabel={label} hitSlop={6} style={styles.viewItem}>
      <Animated.Text style={[styles.viewLabel, face('500'), { color: colours.ink }, dim]}>{label}</Animated.Text>
      <Animated.View style={[styles.viewMark, { backgroundColor: accent }, mark]} />
    </Pressable>
  );
}

function Page({ i, shot, hook, box, pos, scale, panX, panY, zoomed, colours, dir, heroShown, onLoaded }: {
  i: number; shot: GalleryShot; hook?: [number, number]; box: HeroBox; pos: SharedValue<number>; scale: SharedValue<number>;
  panX: SharedValue<number>; panY: SharedValue<number>; zoomed: SharedValue<number>; colours: TurnrailColours; dir: number; heroShown?: Readonly<SharedValue<number>>;
  onLoaded?: (page: number) => void;
}) {
  const page = useAnimatedStyle(() => ({ transform: [{ translateX: dir * (i - pos.value) * box.width }] }));
  const zoom = useAnimatedStyle(() => {
    const mine = zoomed.value === i;
    return { transform: [{ translateX: mine ? panX.value : 0 }, { translateY: mine ? panY.value : 0 }, { scale: mine ? scale.value : 1 }] };
  });
  const shown = useAnimatedStyle(() => ({ opacity: heroShown ? heroShown.value : 1 }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, page]}>
      <Animated.View style={[StyleSheet.absoluteFill, zoom]}>
        <PageArt shot={shot} hook={hook} box={box} colours={colours} shown={shown} onLoad={onLoaded ? () => onLoaded(i) : undefined} testID={`page-${i}`} />
      </Animated.View>
    </Animated.View>
  );
}

/** What a page draws: the rod and stub for a hanging view, and the picture. Also drawn still, over
 *  the gallery, while a new piece or colourway is revealed under it (sheets.tsx). */
export function PageArt({ shot, hook, box, colours, shown, onLoad, testID }: {
  shot: GalleryShot; hook?: [number, number]; box: HeroBox; colours: TurnrailColours; shown?: object; onLoad?: () => void; testID?: string;
}) {
  const r = shotRect(shot, box);
  const hx = hook ? hook[0] : 0.5;
  const [failed, setFailed] = useState(false);
  return (
    <>
      {r.hanging ? (
        <>
          <View style={{ position: 'absolute', left: r.x + hx * r.w - 75, top: 0, width: 150, height: ROD }}>
            <Svg width={150} height={ROD}>
              <Path d={`M8 7 L142 7`} stroke={colours.rail} strokeWidth={5} strokeLinecap="round" />
              <Path d={`M10 5.6 L140 5.6`} stroke={colours.railLight} strokeOpacity={0.5} strokeWidth={1} strokeLinecap="round" />
            </Svg>
          </View>
          <View style={{ position: 'absolute', left: r.x + hx * r.w - 1, top: ROD - 6, width: 2, height: STUB + 6, borderRadius: 1, backgroundColor: colours.hook }} />
        </>
      ) : null}
      <Animated.View testID={testID} style={[{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h }, shown]}>
        {failed ? (
          <View style={{ width: r.w, height: r.h, borderRadius: 14, backgroundColor: colours.card, borderColor: colours.line, borderWidth: StyleSheet.hairlineWidth }} accessibilityLabel={shot.alt} />
        ) : (
          <Image source={shot.source} style={{ width: r.w, height: r.h, borderRadius: r.hanging ? 0 : 10 }} resizeMode="cover" accessibilityLabel={shot.alt} onLoad={onLoad}
            onError={() => setFailed(true)} />
        )}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  views: { flexDirection: 'row', justifyContent: 'center', gap: 14, paddingTop: 4, paddingBottom: 2 },
  viewItem: { alignItems: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 },
  viewLabel: { fontSize: 14 },
  viewMark: { height: 2, width: 18, borderRadius: 1, marginTop: 4 },
});

