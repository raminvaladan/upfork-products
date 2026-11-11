import { memo, useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Path } from 'react-native-svg';

import { readOutline } from './outline';
import { DEG, EDGE, perspectiveTurn, type PieceSize, type RailFrame, smooth, turnFaces } from './geometry';
import type { GarmentPhoto, TurnrailColours } from './types';

/**
 * One garment on its hook, drawn at the turn angle its frame says (geometry.ts says how).
 *
 * Default drawing: the front picture turns in perspective about its hook, with a narrow darker
 * edge drawn from it so it never reads as paper; near side-on a short wipe hands over to the
 * side photo at the same width. The wipe is two clipping boxes that slide past each other while
 * their pictures stay put (kit README: never animate a width). Every picture is opaque in every
 * frame (V10). Shading is the same picture again, tinted, so it never spills past the outline.
 * `draw: 1` is the box composite of both photos, kept only to compare on the strips.
 */

export type PieceGeometry = PieceSize & {
  /** Drawn heights of the front and side pictures, and where their hook points sit (0..1). */
  hfSide: number;
  hyFront: number;
  hySide: number;
  /** From the rail's centre line down to the photo's hook point. */
  drop: number;
};

type Props = {
  frames: SharedValue<RailFrame[]>;
  index: number;
  geo: PieceGeometry;
  front: GarmentPhoto;
  side?: GarmentPhoto;
  colours: TurnrailColours;
  scheme: 'light' | 'dark';
  tagFont?: string;
  /** Drawn larger than the rail pictures allow: use the detail pictures. */
  big?: boolean;
  /** Each piece's swing about where its hook meets the rail, in degrees (motion.ts). */
  swing?: SharedValue<number[]>;
  /** The index of the piece that is off its hook, flying to or from the detail (its copy is drawn
   *  by Turnrail): its garment is hidden in the same frame the copy appears; the hook stays. */
  hide?: SharedValue<number>;
  reduceMotion?: boolean;
  /** Shown on the silhouette that stands in for a picture that fails to load. */
  name?: string;
  /** Where the rail is on screen (its slide beside a side panel) and the screen's width. */
  screen?: { offset: SharedValue<number>; width: number };
  /** Its front picture has loaded. */
  onFrontLoad?: (index: number) => void;
  /** Each piece's picture outlines (front, side), read as they load, for the mouse (outline.ts). */
  outlines?: SharedValue<(number[] | null)[]>;
};

type Old = { src: Props['front']['source']; box: { left: number; top: number; width: number; height: number }; key: number };

const PERSPECTIVE = 900;
// A front turning to face left (as every side photo does) brings its right edge towards you and
// shows its right side beyond it: rotateY(-φ). The first strips turned it the other way, so the
// leading edge came forward and poked out past the side photo at the wipe (LESSONS 20).

function PieceImpl({ frames, index, geo, front, side, colours, scheme, tagFont, big = false, swing, hide, reduceMotion, name, onFrontLoad, outlines }: Props) {
  const [failed, setFailed] = useState(false);
  const two = !!side;
  // Above the rail pictures' scale (tablets) the detail pictures are drawn, so nothing is enlarged.
  const frontSrc = big ? front.source : front.rail ?? front.source;
  const sideSrc = side ? (big ? side.source : side.rail ?? side.source) : frontSrc;
  const shadowOpacity = scheme === 'dark' ? 0.55 : 0.2;
  const composite = geo.draw === 1 && two;
  const CLIP = 4 * Math.max(geo.wf, geo.ws) + 40;
  const BIGH = 2 * Math.max(geo.hf, geo.hfSide) + 80;

  // Every animated style below reads `frames.value` itself. A helper that read it for them hid the
  // shared value from Reanimated, which then never re-ran those styles: on the web the pieces slid
  // along the rail but did not turn until a re-render after the move (L-YPAV; LESSONS 25).
  const thetaOf = (f: RailFrame | undefined) => {
    'worklet';
    return f ? f.theta : geo.rest;
  };
  const liftOf = (f: RailFrame | undefined) => {
    'worklet';
    return f ? 1 - 0.35 * smooth(1 - Math.abs(f.d)) : 1; // the piece in front hangs furthest out: softer
  };

  // The numbers the styles below are made from, each a shared value of its own. Away from the front
  // they stop changing (a piece in a bunch keeps its angle while the rail moves on), and a shared
  // value set to the number it already holds tells no one, so those styles do not run again. Every
  // style that read the frames itself was worked out and written to the page on every frame for
  // every piece: about 250 style writes a frame, the slowest part of a drag (LESSONS 46).
  const thV = useDerivedValue(() => thetaOf(frames.value[index]));
  const bunchV = useDerivedValue(() => {
    const f = frames.value[index];
    return f ? Math.round(f.bunch * 200) / 200 : 0;
  });
  const liftV = useDerivedValue(() => liftOf(frames.value[index]));
  const psiV = useDerivedValue(() => (swing ? Math.round((swing.value[index] ?? 0) * 100) / 100 : 0));

  // The piece swings about where its hook meets the rail, so the hook never leaves the rail's
  // curve: placed at that point, turned by the swing, then hung down by the hook's drop.
  const root = useAnimatedStyle(() => {
    if (WEB) return {};
    const f = frames.value[index];
    if (!f) return { opacity: 0 };
    return { opacity: 1, zIndex: f.z, transform: [{ translateX: f.x }, { translateY: f.y }, { rotate: `${psiV.value}deg` }, { translateY: geo.drop }] };
  });
  // On the web the worklets run on the page's own thread, so the root writes its transform to its
  // element directly, and only when it changed: through a style mapper, React Native Web converted
  // the whole style for every piece on every frame (polish §2). A phone keeps the mapper.
  const rootRef = useRef<View>(null);
  if (WEB) {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- WEB is fixed for the app's life.
    useAnimatedReaction(
      () => {
        const f = frames.value[index];
        return f ? `translate(${f.x}px, ${f.y}px) rotate(${psiV.value}deg) translateY(${geo.drop}px)|${f.z}` : '';
      },
      (v, was) => {
        if (v === was) return;
        const el = rootRef.current as unknown as { style: Record<string, string> } | null;
        if (!el) return;
        if (!v) {
          el.style.opacity = '0';
          return;
        }
        const bar = v.indexOf('|');
        el.style.transform = v.slice(0, bar);
        el.style.zIndex = v.slice(bar + 1);
        el.style.opacity = '1';
      },
      [geo.drop],
    );
  }

  // ── The front face ─────────────────────────────────────────────────────────────────────────
  const frontT = (th: number) => {
    'worklet';
    if (composite) {
      const f = turnFaces(geo, th);
      return [{ translateX: f.frontShift }, { scaleX: Math.max(Math.cos(th * DEG), 0.0001) }];
    }
    return [{ perspective: PERSPECTIVE }, { rotateY: `${-perspectiveTurn(geo, th).phi}deg` }];
  };
  // The drawn edge: the front's own outline, turned with it and pushed back towards the receding
  // side by the garment's depth, filled with its own colour darkened, behind the front. It meets
  // the outline everywhere, and at 0° it hides exactly behind the front.
  const edgeT = (th: number) => {
    'worklet';
    const phi = perspectiveTurn(geo, th).phi;
    return [{ translateX: EDGE * geo.wf * Math.sin(phi * DEG) }, { perspective: PERSPECTIVE }, { rotateY: `${-phi}deg` }];
  };
  // The side photo: still in the default drawing, compressed by sin θ in the composite.
  const sideT = (th: number) => {
    'worklet';
    if (composite) {
      const f = turnFaces(geo, th);
      return [{ translateX: f.sideShift }, { scaleX: Math.max(Math.sin(th * DEG), 0.0001) }];
    }
    return [{ translateX: -geo.hs * geo.ws }];
  };
  const frontZ = (th: number) => {
    'worklet';
    return composite && th >= 45 ? 10 : 20;
  };
  const frontShadeOf = (th: number) => {
    'worklet';
    const phi = composite ? th : perspectiveTurn(geo, th).phi;
    return 0.26 * (1 - Math.cos(phi * DEG));
  };

  const frontStyle = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: frontZ(th), transform: frontT(th) };
  });
  const frontShade = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: frontZ(th) + 1, opacity: frontShadeOf(th), transform: frontT(th) };
  });
  const frontTone = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: frontZ(th) + 2, opacity: 0.08 * bunchV.value, transform: frontT(th) };
  });
  const edgeStyle = useAnimatedStyle(() => ({ zIndex: 5, transform: edgeT(thV.value) }));
  const edgeShade = useAnimatedStyle(() => ({ zIndex: 6, opacity: 0.4, transform: edgeT(thV.value) }));
  const sideStyle = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: 30 - frontZ(th), transform: sideT(th) };
  });
  const sideShade = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: 31 - frontZ(th), opacity: composite ? 0.2 * (1 - Math.sin(th * DEG)) : 0, transform: sideT(th) };
  });
  const sideTone = useAnimatedStyle(() => {
    const th = thV.value;
    return { zIndex: 32 - frontZ(th), opacity: 0.08 * bunchV.value, transform: sideT(th) };
  });

  // ── The wipe: two clip boxes that slide; their contents counter-slide and stay put ─────────────
  const wipeAt = (th: number) => {
    'worklet';
    const t = perspectiveTurn(geo, th);
    return t.right + 4 - t.wipe * (t.right + t.left + 8);
  };
  const frontClip = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: wipeAt(thV.value) }] }));
  const frontInner = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: CLIP - wipeAt(thV.value) }, { translateY: BIGH }] }));
  const sideClip = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: wipeAt(thV.value) }] }));
  const sideInner = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: -wipeAt(thV.value) }, { translateY: BIGH }] }));

  // ── Soft shadows from one light above and in front: down and a little behind (§6.3) ──────────
  const shadowFront = useAnimatedStyle(() => {
    const th = thV.value;
    const w = composite || !two ? 0 : perspectiveTurn(geo, th).wipe;
    return { opacity: shadowOpacity * liftV.value * (1 - w), transform: [{ translateX: 3 }, { translateY: 8 }, ...frontT(th)] };
  });
  const shadowSide = useAnimatedStyle(() => {
    const th = thV.value;
    const w = composite ? 1 : perspectiveTurn(geo, th).wipe;
    return { opacity: two ? shadowOpacity * liftV.value * w : 0, transform: [{ translateX: 3 }, { translateY: 8 }, ...sideT(th)] };
  });

  // The hook's curl is seen in full when the piece faces you and edge-on when it is side-on.
  const curl = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.16, Math.cos(thV.value * DEG)) }] }));

  const body = useAnimatedStyle(() => ({ opacity: hide && hide.value === index ? 0 : 1 }));

  const ff = { left: -geo.hx * geo.wf, top: -geo.hyFront * geo.hf, width: geo.wf, height: geo.hf };

  // A new colourway: the old front stays drawn over the new one and is wiped off once the new
  // picture has loaded, so the swap is a moving edge between two opaque pictures (§9), never a
  // crossfade and never a frame with no picture.
  const [was, setWas] = useState({ src: frontSrc, box: ff });
  const [old, setOld] = useState<Old | null>(null);
  const [ready, setReady] = useState(false);
  const swaps = useRef(0);
  if (was.src !== frontSrc) {
    swaps.current += 1;
    setOld({ src: was.src, box: was.box, key: swaps.current });
    setReady(false);
    setWas({ src: frontSrc, box: ff });
  }
  const fo = { transformOrigin: `${geo.hx * 100}% ${geo.hyFront * 100}%` } as const;
  const sf = { left: 0, top: -geo.hySide * geo.hfSide, width: geo.ws, height: geo.hfSide };
  const so = { transformOrigin: `0% ${geo.hySide * 100}%` } as const;
  const grow = (b: { left: number; top: number; width: number; height: number }) => ({
    left: b.left - 0.12 * b.width,
    top: b.top - 0.12 * b.height,
    width: 1.24 * b.width,
    height: 1.24 * b.height,
  });
  // The pictures' origins inside a shadow's box, which is grown by 12% on every side.
  const inGrown = (u: number) => `${((0.12 + u) / 1.24) * 100}%`;
  const fso = { transformOrigin: `${inGrown(geo.hx)} ${inGrown(geo.hyFront)}` } as const;
  const sso = { transformOrigin: `${inGrown(0)} ${inGrown(two ? geo.hySide : geo.hyFront)}` } as const;

  // A picture's outline, kept as it loads (the web reads it; elsewhere the box is used).
  const keep = (slot: 0 | 1) => {
    if (!outlines || Platform.OS !== 'web') return;
    const root = rootRef.current as unknown as { querySelector?: (s: string) => unknown } | null;
    readOutline(root?.querySelector?.(`[data-testid="${slot ? 'side' : 'front'}-${index}"]`)).then((grid) => {
      const next = outlines.value.slice();
      next[index * 2 + slot] = grid;
      outlines.value = next;
    });
  };
  const frontLayers = (
    <>
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, frontStyle]} onLoad={() => { setReady(true); onFrontLoad?.(index); keep(0); }} testID={`front-${index}`}
        onError={() => setFailed(true)} />
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: '#000000' }, frontShade]} />
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: colours.surface }, frontTone]} />
      {composite ? null : (
        <>
          {/* The edge is the garment's own picture, darkened, so it reads as cloth with its own
              colours and shading. A flat fill of its darkened average read as a slab of card
              beside a cream sleeve (supervisor, strip A frames 13-16; LESSONS 24). */}
          <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, edgeStyle]} />
          <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: '#000000' }, edgeShade]} />
        </>
      )}
    </>
  );
  const sideLayers = two ? (
    <>
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, sideStyle]} onLoad={() => keep(1)} testID={`side-${index}`} />
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, { tintColor: '#000000' }, sideShade]} />
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, { tintColor: colours.surface }, sideTone]} />
    </>
  ) : null;

  return (
    <Root ref={rootRef} pointerEvents="none" testID={`piece-${index}`} style={(WEB ? styles.root : [styles.root, root]) as never}>
      <Animated.View style={[styles.inner, body]}>
      {front.shadow ? (
        <Animated.Image source={front.shadow} resizeMode="stretch" style={[styles.abs, grow(ff), { tintColor: colours.shadow }, fso, shadowFront]} />
      ) : null}
      {two && side?.shadow ? (
        <Animated.Image source={side.shadow} resizeMode="stretch" style={[styles.abs, grow(sf), { tintColor: colours.shadow }, sso, shadowSide]} />
      ) : null}

      {composite ? (
        <>
          {sideLayers}
          {frontLayers}
        </>
      ) : (
        <>
          <Animated.View style={[styles.clip, { left: -CLIP, top: -BIGH, width: CLIP, height: 2 * BIGH }, frontClip]}>
            <Animated.View style={[styles.inner, frontInner]}>{frontLayers}</Animated.View>
          </Animated.View>
          {two ? (
            <Animated.View style={[styles.clip, { left: 0, top: -BIGH, width: CLIP, height: 2 * BIGH }, sideClip]}>
              <Animated.View style={[styles.inner, sideInner]}>{sideLayers}</Animated.View>
            </Animated.View>
          ) : null}
        </>
      )}
      {old ? <Wipe key={old.key} index={index} old={old} ready={ready} reduceMotion={reduceMotion} onDone={() => setOld(null)} /> : null}
      {failed ? (
        // No broken picture: the piece keeps its place as a soft shape in its own colour (§13).
        <Animated.View style={[styles.abs, ff, fo, frontStyle, styles.lost, { backgroundColor: front.average ?? colours.card, borderColor: colours.line }]}>
          {name ? <Text numberOfLines={3} style={[styles.lostName, { color: colours.ink, fontFamily: tagFont }]}>{name}</Text> : null}
        </Animated.View>
      ) : null}
      </Animated.View>

      <View style={[styles.abs, { left: -12, top: -geo.drop - 10, width: 24, height: geo.drop + 12 }]}>
        <Svg width={24} height={geo.drop + 12}>
          <Path d={`M12 ${geo.drop + 12} L12 8`} stroke={colours.hook} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      </View>
      <Animated.View style={[styles.abs, styles.curl, { left: -12, top: -geo.drop - 10, width: 24, height: 22 }, curl]}>
        <Svg width={24} height={22}>
          <Path d="M12 9 C12 1.5, 4.5 1.5, 4.5 8.5" stroke={colours.hook} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>
    </Root>
  );
}

/** The old colourway's front, wiped off left to right; its clip slides and the picture slides back. */
function Wipe({ index, old, ready, reduceMotion, onDone }: { index: number; old: Old; ready: boolean; reduceMotion?: boolean; onDone: () => void }) {
  const t = useSharedValue(0);
  useEffect(() => {
    const start = () => {
      t.value = withTiming(1, { duration: reduceMotion ? 0 : 280 }, (done) => {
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
  const w = old.box.width;
  const clip = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * w }] }));
  const art = useAnimatedStyle(() => ({ transform: [{ translateX: -t.value * w }] }));
  return (
    <Animated.View testID={`wipe-${index}`} style={[styles.clip, old.box, clip]}>
      <Animated.Image source={old.src} resizeMode="stretch" style={[styles.abs, { left: 0, top: 0, width: w, height: old.box.height }, art]} />
    </Animated.View>
  );
}

export const Piece = memo(PieceImpl);
// Transform and opacity both, so Chrome updates a moving box's layer directly instead of laying
// the rail's layers out again (LESSONS 46).
const LAYER = (Platform.OS === 'web' ? { willChange: 'transform, opacity' } : {}) as object;
const WEB = Platform.OS === 'web';
/** The root: a plain View on the web (its ref is the element), animated on a phone. */
const Root = (WEB ? View : Animated.View) as typeof View;

const styles = StyleSheet.create({
  // On the web each moving box is its own layer, so moving it is the compositor's work: left to
  // Chrome, every frame of a drag repainted the rail and re-layered it, 4.7 ms a frame (LESSONS 46).
  root: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, ...LAYER },
  abs: { position: 'absolute' },
  clip: { position: 'absolute', overflow: 'hidden', ...LAYER },
  inner: { position: 'absolute', left: 0, top: 0, width: 0, height: 0, ...LAYER },
  curl: { ...LAYER },
  measure: { position: 'absolute', left: 0, top: 0, opacity: 0 },
  lost: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center', padding: 10, zIndex: 40 },
  lostName: { fontSize: 13, lineHeight: 17, textAlign: 'center', opacity: 0.8 },
});
