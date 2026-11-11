import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { type SharedValue, useDerivedValue } from 'react-native-reanimated';

import { FRONT_ONLY_ANGLE, type RailFrame, type RailShape, railFrames, SIDE_ANGLE } from './geometry';
import { Piece, type PieceGeometry } from './piece';
import { Pool, Rail } from './rail';
import { type TagBox, TagLayer, type TagSizes } from './tags';
import type { Garment, TurnrailColours } from './types';

/** A piece's length when the data gives none, so pieces without one all hang alike. */
const DEFAULT_LENGTH = 70;
/** The rail pictures are made for 3 pt per cm at 2x; a wider rail may draw up to 5, from the detail pictures. */
export const RAIL_PICTURE_PT_PER_CM = 3;

export type RailLayout = {
  shape: RailShape;
  /** Points per cm of garment, chosen so the longest piece fits under the rail. */
  ptPerCm: number;
  drop: number;
  /** Where the longest piece's hem and shadow end: the rail needs no more height than this. */
  used: number;
};

/** The rail's shape and scale for a box: the rail across the top, the longest piece fitting below. */
export function railLayout(width: number, top: number, bottom: number, longest: number): RailLayout {
  const bracket = 14;
  const left = bracket + 6;
  const right = width - bracket - 6;
  const y = top + 24;
  const sag = 0.025 * (right - left);
  const drop0 = 16;
  const room = bottom - (y + sag + drop0) - 8;
  // At most 3 pt per cm: larger, and the three pieces with room no longer leave the bunches any
  // (and the rail pictures are made for 3 pt per cm at 2x, so nothing is enlarged).
  const cap = Math.min(5, RAIL_PICTURE_PT_PER_CM * Math.max(1, width / 430));
  const ptPerCm = Math.max(0.8, Math.min(cap, room / Math.max(1, longest)));
  const k = ptPerCm / 2.6;
  return {
    shape: { left, right, centre: width / 2, y, sag, gap: Math.max(8, 15 * k), bunchDepth: Math.max(30, 0.1 * width) },
    ptPerCm,
    drop: Math.max(11, drop0 * Math.min(1, k * 1.15)),
    used: y + sag + Math.max(11, drop0 * Math.min(1, k * 1.15)) + longest * ptPerCm + 26,
  };
}

/** Each piece's drawn sizes at the rail's scale, from its photos and its real length. */
export function pieceGeometry(g: Garment, colourway: number, layout: RailLayout, frontOnly = false, draw = 0): PieceGeometry {
  const cw = g.colourways[Math.min(colourway, g.colourways.length - 1)];
  const F = cw.front;
  const S = frontOnly ? undefined : cw.side;
  const L = g.length ?? DEFAULT_LENGTH;
  const hf = (L * layout.ptPerCm) / Math.max(0.5, 1 - F.hook[1]);
  const wf = (F.width * hf) / F.height;
  if (S) {
    const hfSide = (L * layout.ptPerCm) / Math.max(0.5, 1 - S.hook[1]);
    return { wf, hf, ws: (S.width * hfSide) / S.height, hx: F.hook[0], hs: S.hook[0], rest: SIDE_ANGLE, draw, hfSide, hyFront: F.hook[1], hySide: S.hook[1], drop: layout.drop };
  }
  return { wf, hf, ws: 0.3 * wf, hx: F.hook[0], hs: 0, rest: FRONT_ONLY_ANGLE, draw: 0, hfSide: hf, hyFront: F.hook[1], hySide: F.hook[1], drop: layout.drop };
}

type Props = {
  garments: Garment[];
  colourways?: number[];
  width: number;
  height: number;
  layout: RailLayout;
  railPos: SharedValue<number>;
  settle: SharedValue<number>;
  /** Model A (`middle`, shipped) or B (`settle`, kept for the strips only). */
  model: 'middle' | 'settle';
  colours: TurnrailColours;
  scheme: 'light' | 'dark';
  dir?: 'ltr' | 'rtl';
  frontOnly?: boolean;
  formatPrice: (amount: number, currency: string) => string;
  marks: { newMark: string; lastSizes: string };
  tagFont?: string;
  hideFrontTag?: boolean;
  /** Draw the light pool here (strips); Turnrail draws one under the whole component instead. */
  pool?: boolean;
  /** Each piece's swing in degrees, written by Turnrail's pendulums. */
  swing?: SharedValue<number[]>;
  /** Frames from outside (Turnrail derives them once, for its gestures too). */
  frames?: SharedValue<RailFrame[]>;
  geos?: PieceGeometry[];
  /** The piece off its hook while it flies to or from the detail. */
  hide?: SharedValue<number>;
  reduceMotion?: boolean;
  /** Mount only these pieces (inclusive): what shows, and up to about eight deep in each bunch. */
  mount?: { lo: number; hi: number };
  screen?: { offset: SharedValue<number>; width: number };
  onFrontLoad?: (index: number) => void;
  /** Filled with each piece's picture outlines as they load (outline.ts). */
  outlines?: SharedValue<(number[] | null)[]>;
  /** Every garment's swing tag, laid out by Turnrail (tags.tsx); without them no piece shows a tag. */
  tagBoxes?: SharedValue<TagBox[]>;
  tagSizes?: TagSizes;
};

/** The rail with every piece on it, placed by one function of the rail's position (geometry.ts). */
export const RailView = memo(RailViewImpl);

function RailViewImpl({ garments, colourways, width, height, layout, railPos, settle, model, colours, scheme, dir = 'ltr', frontOnly, formatPrice, marks, tagFont, pool = true, swing, frames: given, geos: givenGeos, hide, reduceMotion, mount, screen, onFrontLoad, tagBoxes, tagSizes, outlines }: Props) {
  const ownGeos = useMemo(
    () => givenGeos ?? garments.map((g, i) => pieceGeometry(g, colourways?.[i] ?? 0, layout, frontOnly)),
    [givenGeos, garments, colourways, layout, frontOnly],
  );
  const geos = ownGeos;
  const modelN = model === 'middle' ? 0 : 1;
  const dirN = dir === 'rtl' ? -1 : 1;
  const shape = layout.shape;
  const own = useDerivedValue(() => (given ? [] : railFrames(geos, shape, railPos.value, modelN, settle.value, dirN)));
  const frames = given ?? own;
  // Made once per change, not per render: a new tag object each render defeated Piece's memo, and
  // every piece's fifteen animated styles were rebuilt whenever Turnrail rendered.
  const tags = useMemo(
    () => garments.map((g) => {
      const mark = g.badge === 'new' ? marks.newMark : g.badge === 'last-sizes' ? marks.lastSizes : undefined;
      return { price: formatPrice(g.price, g.currency), was: g.compareAtPrice ? formatPrice(g.compareAtPrice, g.currency) : undefined, mark };
    }),
    [garments, formatPrice, marks.newMark, marks.lastSizes],
  );

  return (
    <View testID="rail-view" pointerEvents="none" style={[styles.box, { width, height }]}>
      {pool ? <Pool width={width} height={height} colours={colours} /> : null}
      <Rail shape={shape} width={width} height={height} colours={colours} />
      {garments.map((g, i) => {
        if (mount && (i < mount.lo || i > mount.hi)) return null;
        const cw = g.colourways[Math.min(colourways?.[i] ?? 0, g.colourways.length - 1)];
        return (
          <Piece
            key={g.id}
            frames={frames}
            index={i}
            geo={geos[i]}
            front={cw.front}
            side={frontOnly ? undefined : cw.side}
            colours={colours}
            scheme={scheme}
            tagFont={tagFont}
            big={layout.ptPerCm > RAIL_PICTURE_PT_PER_CM + 0.01}
            swing={swing}
            hide={hide}
            reduceMotion={reduceMotion}
            name={g.name}
            screen={screen}
            onFrontLoad={onFrontLoad}
            outlines={outlines}
          />
        );
      })}
      {tagBoxes && tagSizes ? (
        <TagLayer words={tags} boxes={tagBoxes} sizes={tagSizes} lo={mount?.lo ?? 0} hi={mount?.hi ?? garments.length - 1} colours={colours} maxScale={1.15} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { position: 'relative', overflow: 'visible' },
});
