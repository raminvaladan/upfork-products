import { memo, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle } from 'react-native-reanimated';

import type { RailFrame } from './geometry';
import { cornerOf, useFace, useSkin } from './skin';
import type { TurnrailColours } from './types';

/**
 * The swing tags (polish §1, and Ramin's review of it): a small card on a thread from a hanger's
 * neck, above every piece, moving and swinging with its piece. At rest only the front piece shows
 * one, the full tag beside the neck (price, old price, badge). Any other piece shows its price
 * only while it is pointed at (a mouse over it, a finger resting on it): that one tag unfurls from
 * its hole with a small swing, opaque all the way (a fade was half-transparent over its neighbour
 * for a few frames), and rolls up again a moment after the pointer leaves. A tag narrows as its piece turns
 * and hands over at edge-on, as the piece does, so the front's tag changes hands unseen. All of it
 * on the UI thread.
 */

const DEG = Math.PI / 180;
const WEB = Platform.OS === 'web';
/**
 * Each tag and thread on its own compositor layer (web), as a piece's root is: without one, the 28 of
 * them moving each frame repainted the rail's layer at 3x, and the drag's p95 rose from 21 to 37 ms.
 */
const LAYER = (WEB ? { willChange: 'transform' } : {}) as object;
/** A plain View on the web (its ref is the element), animated on a phone. */
const Moving = (WEB ? View : Animated.View) as typeof View;
/** Below the hanger's neck to the tag's top. */
const THREAD = 5;
/** Between two tags, and between a tag and the screen's edge. */
const GAP = 2;
/** The front tag's gap beside the neck. */
const BESIDE = 9;
/** A tag's box: wider than any tag, its paper centred in it, so its turn narrows it about its middle. */
const BOX = 140;
/** The thread is drawn this long and scaled: an animated height re-lays the page every frame on the web. */
const THREAD_LEN = 100;

export type TagBox = {
  /** The tag's centre x and top y, in the rail's points; its width as drawn (narrowed) and height. */
  cx: number;
  y: number;
  w: number;
  h: number;
  /** 1 for the full tag, 0 for the price alone; how narrow it is turned; its swing. */
  full: number;
  sx: number;
  psi: number;
  /** The hanger's neck, where the thread starts. */
  nx: number;
  ny: number;
  /** 0 while its piece is off its hook (the flight to the detail), else 1. */
  on: number;
  /** How far it has unfurled from its hole, 0..1 (its height, from the hole down): 1 for the front's. */
  g: number;
};

/** Each tag's measured size: [compact w, compact h, full w, full h] per piece, 0 until measured. */
export type TagSizes = SharedValue<number[]>;

/** A tag's tilt in degrees: a little of its piece's swing, and the swing in while it unfurls. */
export function tilt(b: TagBox): number {
  'worklet';
  return b.psi * 0.6 + (1 - b.g) * 9;
}

/**
 * Where the tags hang this frame: the front piece's (full, beside the neck), and the one piece
 * pointed at (`hover`, unfurled by `grow`), under its own hook. `screenLeft` is the visible
 * screen's left edge in rail points.
 */
export function tagLayout(frames: RailFrame[], sizes: number[], swing: number[] | undefined, drop: number, screenLeft: number, screenWidth: number, bottom: number, dirN: number, hide: number, lo: number, hi: number, hover: number, grow: number): TagBox[] {
  'worklet';
  const out: TagBox[] = [];
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i];
    const cw = sizes[i * 4], ch = sizes[i * 4 + 1], fw = sizes[i * 4 + 2], fh = sizes[i * 4 + 3];
    // Edge-on at 45 degrees: the full tag before (the front piece), the price alone after.
    const full = f && f.theta < 45 ? 1 : 0;
    const shown = full || (i === hover && grow > 0.001);
    if (!f || i < lo || i > hi || cw === 0 || !shown) {
      out.push({ cx: 0, y: 0, w: 0, h: 0, full: 0, sx: 1, psi: 0, nx: 0, ny: 0, on: 0, g: 0 });
      continue;
    }
    // The front's narrows with its turn (the hand-over at edge-on); a pointed-at one faces you.
    const sx = full ? Math.max(0.06, Math.abs(Math.cos(2 * f.theta * DEG))) : 1;
    const w0 = full ? fw : cw;
    const h = full ? fh : ch;
    const psi = swing ? swing[i] ?? 0 : 0;
    const nx = f.x - Math.sin(psi * DEG) * drop;
    const ny = f.y + Math.cos(psi * DEG) * drop;
    // The front's beside the neck, on the reading side, so it never covers the garment's face; a
    // pointed-at piece's under its own hook.
    let cx = full ? nx + dirN * (BESIDE + w0 / 2) : nx;
    const w = w0 * sx;
    cx = Math.min(screenLeft + screenWidth - GAP - w / 2, Math.max(screenLeft + GAP + w / 2, cx));
    out.push({ cx, y: ny + THREAD, w, h, full, sx, psi, nx, ny, on: hide === i ? 0 : 1, g: full ? 1 : grow });
  }
  // Two tags at most: a pointed-at one that would lie on the front's is held below it, by the whole
  // of the overlap while they share width, easing off over 6 pt as they part (no jump). Each is
  // taken as the box of its paper as drawn, tilted (its swing, and an unfurling tag's swing in):
  // upright boxes let tilted corners touch, 1-3 pt² in a film (LESSONS 85).
  const order: number[] = [];
  for (let i = 0; i < out.length; i++) if (out[i].on && out[i].h > 0) order.push(i);
  order.sort((a, b) => Math.abs(frames[a].d) - Math.abs(frames[b].d));
  const tiltX = (t: TagBox) => t.h * Math.abs(Math.sin(tilt(t) * DEG));
  const tiltY = (t: TagBox) => (t.w / 2) * Math.abs(Math.sin(tilt(t) * DEG));
  for (let k = 0; k < order.length; k++) {
    const a = out[order[k]];
    for (let j = 0; j < k; j++) {
      const b = out[order[j]];
      const need = (a.w + b.w) / 2 + tiltX(a) + tiltX(b) + GAP;
      const dx = Math.abs(a.cx - b.cx);
      const wgt = dx < need ? 1 : dx < need + 6 ? 1 - (dx - need) / 6 : 0;
      const ya = tiltY(a);
      const yb = tiltY(b);
      if (wgt > 0 && a.y - ya < b.y + b.h + yb + GAP && a.y + a.h + ya > b.y - yb - GAP) {
        const below = b.y + b.h + yb + ya + GAP;
        a.y = a.y + (Math.max(a.y, below) - a.y) * wgt;
      }
    }
    if (a.y + a.h > bottom) a.y = bottom - a.h;
  }
  return out;
}

/** The piece whose tag is under (x, y), or -1: a tag is a target as large as the tag plus 8 pt. */
export function tagAt(boxes: TagBox[], x: number, y: number): number {
  'worklet';
  let best = -1;
  let bestD = 1e9;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (!b.on || b.w < 6) continue;
    if (x >= b.cx - b.w / 2 - 8 && x <= b.cx + b.w / 2 + 8 && y >= b.y - 8 && y <= b.y + b.h + 8) {
      const d = Math.abs(x - b.cx) + Math.abs(y - (b.y + b.h / 2));
      if (d < bestD) {
        best = i;
        bestD = d;
      }
    }
  }
  return best;
}

type Words = { price: string; was?: string; mark?: string };

/** The tags of the pieces mounted, drawn from the layout, above every piece. */
export const TagLayer = memo(function TagLayer({ words, boxes, sizes, lo, hi, colours, maxScale }: {
  words: Words[];
  boxes: SharedValue<TagBox[]>;
  sizes: TagSizes;
  lo: number;
  hi: number;
  colours: TurnrailColours;
  maxScale: number;
}) {
  return (
    // Above every piece: a piece's own zIndex is its rank (up to the number of pieces).
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]}>
      {words.map((w, i) => (i < lo || i > hi ? null : <Tag key={i} i={i} words={w} boxes={boxes} sizes={sizes} colours={colours} maxScale={maxScale} />))}
    </View>
  );
});

function Tag({ i, words, boxes, sizes, colours, maxScale }: { i: number; words: Words; boxes: SharedValue<TagBox[]>; sizes: TagSizes; colours: TurnrailColours; maxScale: number }) {
  const skin = useSkin();
  const face = useFace();
  const corner = Math.min(3, cornerOf(skin, 20));
  const measure = (slot: 0 | 2) => (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = e.nativeEvent.layout;
    const next = sizes.value.slice();
    next[i * 4 + slot] = Math.ceil(width);
    next[i * 4 + slot + 1] = Math.ceil(height);
    sizes.value = next;
  };
  // The tag: placed with its top at the layout's point, swung a little with its piece, narrowed by
  // its turn about its own centre.
  const tag = useAnimatedStyle(() => {
    if (WEB) return {};
    const b = boxes.value[i];
    if (!b || !b.on || b.h === 0) return { opacity: 0, transform: [{ translateX: -999 }] };
    return { opacity: 1, transform: [{ translateX: b.cx - BOX / 2 }, { translateY: b.y }, { rotate: `${tilt(b)}deg` }, { scaleX: b.sx }, { scaleY: b.g }] };
  });
  const fullOn = useAnimatedStyle(() => ({ opacity: boxes.value[i]?.full ? 1 : 0 }));
  const compactOn = useAnimatedStyle(() => ({ opacity: boxes.value[i]?.full ? 0 : 1 }));
  // The thread: from the hanger's neck to the tag's hole.
  const thread = useAnimatedStyle(() => {
    if (WEB) return {};
    const b = boxes.value[i];
    if (!b || !b.on || b.h === 0) return { opacity: 0, transform: [{ translateX: -999 }] };
    const dx = b.cx - b.nx;
    const dy = b.y + 4 - b.ny;
    const len = Math.max(0, Math.sqrt(dx * dx + dy * dy));
    return { opacity: 0.45, transform: [{ translateX: b.nx }, { translateY: b.ny }, { rotate: `${-Math.atan2(dx, dy)}rad` }, { scaleY: len / THREAD_LEN }] };
  });
  // On the web, the tag and its thread write their transforms to their elements directly, and only
  // when they changed (as a piece's root does: piece.tsx). A phone keeps the mappers above.
  const tagRef = useRef<View>(null);
  const threadRef = useRef<View>(null);
  if (WEB) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- WEB is fixed for the app's life.
    useAnimatedReaction(
      () => {
        const b = boxes.value[i];
        if (!b || !b.on || b.h === 0) return '';
        const dx = b.cx - b.nx;
        const dy = b.y + 4 - b.ny;
        const len = Math.sqrt(dx * dx + dy * dy);
        return `translate(${b.cx - BOX / 2}px, ${b.y}px) rotate(${tilt(b)}deg) scaleX(${b.sx}) scaleY(${b.g})|translate(${b.nx}px, ${b.ny}px) rotate(${-Math.atan2(dx, dy)}rad) scaleY(${len / THREAD_LEN})`;
      },
      (v, was) => {
        if (v === was) return;
        const t = tagRef.current as unknown as { style: Record<string, string> } | null;
        const h = threadRef.current as unknown as { style: Record<string, string> } | null;
        if (!t || !h) return;
        if (!v) {
          t.style.opacity = '0';
          h.style.opacity = '0';
          return;
        }
        const bar = v.indexOf('|');
        t.style.transform = v.slice(0, bar);
        h.style.transform = v.slice(bar + 1);
        t.style.opacity = '1';
        h.style.opacity = '0.45';
      },
    );
  }
  const paper = { backgroundColor: colours.tag, borderColor: colours.line, borderRadius: corner };
  const ink = { color: colours.tagInk };
  return (
    <>
      <Moving ref={threadRef} style={(WEB ? [styles.thread, { backgroundColor: colours.tagInk }] : [styles.thread, { backgroundColor: colours.tagInk }, thread]) as never} />
      <Moving ref={tagRef} style={(WEB ? styles.tag : [styles.tag, tag]) as never}>
        <Animated.View style={[styles.side, compactOn]}>
          <View testID={`tag-${i}`} style={[styles.paper, paper]} onLayout={measure(0)}>
            <View style={[styles.hole, { backgroundColor: colours.surface, borderColor: colours.line }]} />
            <Text maxFontSizeMultiplier={maxScale} style={[styles.price, face('600'), ink]}>{words.price}</Text>
          </View>
        </Animated.View>
        <Animated.View style={[styles.side, fullOn]}>
          <View testID={`tag-${i}`} style={[styles.paper, styles.paperFull, paper]} onLayout={measure(2)}>
            <View style={[styles.hole, { backgroundColor: colours.surface, borderColor: colours.line }]} />
            <Text maxFontSizeMultiplier={maxScale} style={[styles.priceBig, face('600'), ink]}>{words.price}</Text>
            {words.was ? <Text maxFontSizeMultiplier={maxScale} style={[styles.was, face('400'), ink]}>{words.was}</Text> : null}
            {words.mark ? <Text maxFontSizeMultiplier={maxScale} style={[styles.mark, face('500'), ink]}>{words.mark}</Text> : null}
          </View>
        </Animated.View>
      </Moving>
    </>
  );
}

const styles = StyleSheet.create({
  layer: { zIndex: 1000 },
  // A fine cotton thread: drawn faint, so a long one reads as a string, not a line across the clothes.
  thread: { position: 'absolute', left: 0, top: 0, width: 0.75, height: THREAD_LEN, opacity: 0, transformOrigin: 'top', ...LAYER },
  // Hidden until placed: a tag mounted after the warm-up showed at the top left for its first frames.
  tag: { position: 'absolute', left: 0, top: 0, width: BOX, opacity: 0, transformOrigin: 'top', ...LAYER },
  side: { position: 'absolute', left: 0, right: 0, top: 0, alignItems: 'center' },
  paper: { borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 6, paddingTop: 4, paddingBottom: 2, alignItems: 'center' },
  paperFull: { paddingHorizontal: 8, paddingTop: 7, paddingBottom: 4, alignItems: 'flex-start' },
  hole: { position: 'absolute', top: 1, alignSelf: 'center', left: '50%', marginLeft: -1.5, width: 3, height: 3, borderRadius: 1.5, borderWidth: StyleSheet.hairlineWidth },
  price: { fontSize: 11.5, lineHeight: 14, fontVariant: ['tabular-nums'] },
  priceBig: { fontSize: 13, lineHeight: 16, fontVariant: ['tabular-nums'] },
  was: { fontSize: 11, lineHeight: 14, textDecorationLine: 'line-through', fontVariant: ['tabular-nums'], opacity: 0.72 },
  mark: { fontSize: 11, lineHeight: 14 },
});
