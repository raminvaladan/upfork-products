import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DEG, EDGE, perspectiveTurn, type PieceSize, type RailFrame, smooth, turnFaces } from './geometry';
import { mix } from './theme';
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
  /** The price tag's words: the price, and a calm mark or the old price. */
  tag?: { price: string; mark?: string; was?: string };
  tagFont?: string;
  /** Hide the tag on the piece in front (the card below shows the price). */
  hideFrontTag?: boolean;
  /** Drawn larger than the rail pictures allow: use the detail pictures. */
  big?: boolean;
  /** The rail's ends, which a tag may not cross. */
  bounds?: [number, number];
};

const PERSPECTIVE = 900;
// A front turning to face left (as every side photo does) brings its right edge towards you and
// shows its right side beyond it: rotateY(-φ). The first strips turned it the other way, so the
// leading edge came forward and poked out past the side photo at the wipe (LESSONS 20).

function PieceImpl({ frames, index, geo, front, side, colours, scheme, tag, tagFont, hideFrontTag = true, big = false, bounds = [-1e6, 1e6] }: Props) {
  const two = !!side;
  // Above the rail pictures' scale (tablets) the detail pictures are drawn, so nothing is enlarged.
  const frontSrc = big ? front.source : front.rail ?? front.source;
  const sideSrc = side ? (big ? side.source : side.rail ?? side.source) : frontSrc;
  const shadowOpacity = scheme === 'dark' ? 0.55 : 0.2;
  const composite = geo.draw === 1 && two;
  const tagW = useSharedValue(48);
  const edgeColour = mix(front.average ?? colours.shadow, '#000000', 0.3);
  const CLIP = 4 * Math.max(geo.wf, geo.ws) + 40;
  const BIGH = 2 * Math.max(geo.hf, geo.hfSide) + 80;

  const angle = () => {
    'worklet';
    const f = frames.value[index];
    return f ? f.theta : geo.rest;
  };
  const lift = () => {
    'worklet';
    const f = frames.value[index];
    return f ? 1 - 0.35 * smooth(1 - Math.abs(f.d)) : 1; // the piece in front hangs furthest out: softer
  };

  const root = useAnimatedStyle(() => {
    const f = frames.value[index];
    if (!f) return { opacity: 0 };
    return { opacity: 1, zIndex: f.z, transform: [{ translateX: f.x }, { translateY: f.y + geo.drop }] };
  });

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

  const frontStyle = useAnimatedStyle(() => ({ zIndex: frontZ(angle()), transform: frontT(angle()) }));
  const frontShade = useAnimatedStyle(() => ({ zIndex: frontZ(angle()) + 1, opacity: frontShadeOf(angle()), transform: frontT(angle()) }));
  const frontTone = useAnimatedStyle(() => {
    const f = frames.value[index];
    return { zIndex: frontZ(angle()) + 2, opacity: f ? 0.08 * f.bunch : 0, transform: frontT(angle()) };
  });
  const edgeStyle = useAnimatedStyle(() => ({ zIndex: 5, transform: edgeT(angle()) }));
  const sideStyle = useAnimatedStyle(() => ({ zIndex: 30 - frontZ(angle()), transform: sideT(angle()) }));
  const sideShade = useAnimatedStyle(() => {
    const th = angle();
    return { zIndex: 31 - frontZ(th), opacity: composite ? 0.2 * (1 - Math.sin(th * DEG)) : 0, transform: sideT(th) };
  });
  const sideTone = useAnimatedStyle(() => {
    const f = frames.value[index];
    return { zIndex: 32 - frontZ(angle()), opacity: f ? 0.08 * f.bunch : 0, transform: sideT(angle()) };
  });

  // ── The wipe: two clip boxes that slide; their contents counter-slide and stay put ─────────────
  const wipeLine = () => {
    'worklet';
    const t = perspectiveTurn(geo, angle());
    return t.right + 4 - t.wipe * (t.right + t.left + 8);
  };
  const frontClip = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: wipeLine() }] }));
  const frontInner = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: CLIP - wipeLine() }, { translateY: BIGH }] }));
  const sideClip = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: wipeLine() }] }));
  const sideInner = useAnimatedStyle(() => (composite ? {} : { transform: [{ translateX: -wipeLine() }, { translateY: BIGH }] }));

  // ── Soft shadows from one light above and in front: down and a little behind (§6.3) ──────────
  const shadowFront = useAnimatedStyle(() => {
    const th = angle();
    const w = composite || !two ? 0 : perspectiveTurn(geo, th).wipe;
    return { opacity: shadowOpacity * lift() * (1 - w), transform: [{ translateX: 3 }, { translateY: 8 }, ...frontT(th)] };
  });
  const shadowSide = useAnimatedStyle(() => {
    const th = angle();
    const w = composite ? 1 : perspectiveTurn(geo, th).wipe;
    return { opacity: two ? shadowOpacity * lift() * w : 0, transform: [{ translateX: 3 }, { translateY: 8 }, ...sideT(th)] };
  });

  // The hook's curl is seen in full when the piece faces you and edge-on when it is side-on.
  const curl = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.16, Math.cos(angle() * DEG)) }] }));

  const tagStyle = useAnimatedStyle(() => {
    const f = frames.value[index];
    if (!f) return { opacity: 0 };
    const away = hideFrontTag ? smooth((Math.abs(f.d) - 0.35) * 2.5) : 1;
    const c = Math.cos(f.theta * DEG);
    // The tag swings with its piece: out at the shoulder when it faces you, by the hook side-on.
    // Only the front's neighbours show a tag; further out they tuck behind their pieces. A rule by
    // depth in the bunch left a neighbour's tag half faded when it stood at the bunch's edge.
    const near = 1 - smooth((Math.abs(f.d) - 1.15) * 4);
    // Tags hang on the outer side of their hook, so the piece in front never covers one; they
    // change sides near the middle, where they are hidden (320 pt: "Last sizes" was half covered).
    const out = 5 + 0.25 * geo.wf * c;
    // Where the outer side has no room before the rail's end, the tag stays hidden: on the inner
    // side it lay over the sleeve of the piece in front (320 pt), and the card shows the price.
    const left = f.d < 0;
    const fits = left ? f.x - out - tagW.value > bounds[0] - 6 : f.x + out + tagW.value < bounds[1] + 6;
    return { opacity: fits ? away * near : 0, transform: [{ translateX: left ? -out - tagW.value : out }, { rotate: `${left ? -6 + 3 * c : 6 - 3 * c}deg` }] };
  });

  const ff = { left: -geo.hx * geo.wf, top: -geo.hyFront * geo.hf, width: geo.wf, height: geo.hf };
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

  const frontLayers = (
    <>
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, frontStyle]} />
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: '#000000' }, frontShade]} />
      <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: colours.surface }, frontTone]} />
      {composite ? null : (
        <Animated.Image source={frontSrc} resizeMode="stretch" style={[styles.abs, ff, fo, { tintColor: edgeColour }, edgeStyle]} />
      )}
    </>
  );
  const sideLayers = two ? (
    <>
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, sideStyle]} />
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, { tintColor: '#000000' }, sideShade]} />
      <Animated.Image source={sideSrc} resizeMode="stretch" style={[styles.abs, sf, so, { tintColor: colours.surface }, sideTone]} />
    </>
  ) : null;

  return (
    <Animated.View pointerEvents="none" style={[styles.root, root]}>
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

      <View style={[styles.abs, { left: -12, top: -geo.drop - 10, width: 24, height: geo.drop + 12 }]}>
        <Svg width={24} height={geo.drop + 12}>
          <Path d={`M12 ${geo.drop + 12} L12 8`} stroke={colours.hook} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      </View>
      <Animated.View style={[styles.abs, { left: -12, top: -geo.drop - 10, width: 24, height: 22 }, curl]}>
        <Svg width={24} height={22}>
          <Path d="M12 9 C12 1.5, 4.5 1.5, 4.5 8.5" stroke={colours.hook} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </Svg>
      </Animated.View>

      {tag ? (
        <Animated.View style={[styles.abs, styles.tagWrap, tagStyle]}>
          <View style={[styles.string, { backgroundColor: colours.muted }]} />
          <View onLayout={(e) => { tagW.value = e.nativeEvent.layout.width; }} style={[styles.tag, { backgroundColor: colours.card, borderColor: colours.line }]}>
            <Text style={[styles.tagPrice, { color: colours.ink, fontFamily: tagFont }]}>{tag.price}</Text>
            {tag.was ? <Text style={[styles.tagWas, { color: colours.muted, fontFamily: tagFont }]}>{tag.was}</Text> : null}
            {tag.mark ? <Text numberOfLines={1} style={[styles.tagMark, { color: colours.muted, fontFamily: tagFont }]}>{tag.mark}</Text> : null}
          </View>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

export const Piece = memo(PieceImpl);

const styles = StyleSheet.create({
  root: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  abs: { position: 'absolute' },
  clip: { position: 'absolute', overflow: 'hidden' },
  inner: { position: 'absolute', left: 0, top: 0, width: 0, height: 0 },
  // A box of its own width: inside the piece's zero-width root, a tag's words wrapped one per line.
  tagWrap: { left: 0, top: 4, width: 120, alignItems: 'flex-start', transformOrigin: '0% 0%' },
  string: { width: 1, height: 9, marginLeft: 3, opacity: 0.6 },
  tag: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 3, minWidth: 40 },
  tagPrice: { fontSize: 12, lineHeight: 15, fontWeight: '600', fontVariant: ['tabular-nums'] },
  tagWas: { fontSize: 12, lineHeight: 15, textDecorationLine: 'line-through', fontVariant: ['tabular-nums'] },
  tagMark: { fontSize: 12, lineHeight: 15 },
});
