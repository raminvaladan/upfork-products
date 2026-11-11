import { useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { RailShape } from './geometry';
import { useSkin } from './skin';
import type { TurnrailColours } from './types';

const NOISE = require('../../assets/noise.png');

/** Points along the rail's sag, as an SVG path. */
function railPath(shape: RailShape, dy = 0): string {
  const steps = 24;
  const half = (shape.right - shape.left) / 2;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const x = shape.left + ((shape.right - shape.left) * i) / steps;
    const u = (x - shape.centre) / half;
    const y = shape.y + shape.sag * (1 - u * u) + dy;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)} `;
  }
  return d;
}

const WALLS = {
  limewash: { shade: require('../../assets/walls/limewash-shade.webp'), light: require('../../assets/walls/limewash-light.webp') },
  linen: { shade: require('../../assets/walls/linen-shade.webp'), light: require('../../assets/walls/linen-light.webp') },
  plaster: { shade: require('../../assets/walls/plaster-shade.webp'), light: require('../../assets/walls/plaster-light.webp') },
};

/**
 * The wall behind the rail, from the bottom up: its material (limewash, linen or plaster, at a few
 * per cent: shade on a light wall, light on a dark one), a warm pool under one ceiling light that
 * falls off downwards, a faint tiled grain so no gradient bands, and the falloff to the wall's
 * edges and down to the floor. Every layer covers the whole box, so nothing can end in a seam.
 */
export function Pool({ width, height, colours, reach, dark }: { width: number; height: number; colours: TurnrailColours; reach?: number; dark?: boolean }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const skin = useSkin();
  // The light's reach is in points, not a share of the box, and the box is the whole component:
  // drawn inside the rail's own box, the pool and its grain ended in a visible seam at its foot.
  const ry = reach ?? height * 0.78;
  const rx = Math.max(width * 0.62, ry * 0.9);
  // The falloff: from the light's centre to the corners and the floor. A dim gallery falls off
  // further than a day-lit wall.
  const far = Math.hypot(width / 2, height);
  const edge = dark ? 0.5 : 0.17;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { width, height }]}>
      <Image source={WALLS[skin.wall][dark ? 'light' : 'shade']} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width, height }]} />
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`pool${id}`} cx={width / 2} cy={0} rx={rx} ry={ry} fx={width / 2} fy={0} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colours.pool} stopOpacity={1} />
            <Stop offset="0.55" stopColor={colours.pool} stopOpacity={0.45} />
            <Stop offset="1" stopColor={colours.pool} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#pool${id})`} />
      </Svg>
      <Image source={NOISE} resizeMode="repeat" style={[StyleSheet.absoluteFill, { width, height, opacity: 1 }]} />
      {/* Its own defs: on a phone a gradient is only seen by the Svg that defines it. */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={`fall${id}`} cx={width / 2} cy={Math.min(ry * 0.35, height * 0.3)} rx={far} ry={far} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={colours.wallShade} stopOpacity={0} />
            <Stop offset="0.45" stopColor={colours.wallShade} stopOpacity={0} />
            <Stop offset="0.8" stopColor={colours.wallShade} stopOpacity={edge * 0.55} />
            <Stop offset="1" stopColor={colours.wallShade} stopOpacity={edge} />
          </RadialGradient>
        </Defs>
        <Rect x={0} y={0} width={width} height={height} fill={`url(#fall${id})`} />
      </Svg>
    </View>
  );
}

/** A dark matte tube with a bracket at each end, fixed to the surface, and a thin soft shadow. */
export function Rail({ shape, width, height, colours }: { shape: RailShape; width: number; height: number; colours: TurnrailColours }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tube = 5.5;
  const plate = { w: 9, h: 26 };
  const bracket = (x: number, side: 1 | -1) => {
    const px = side === -1 ? x - plate.w - 3 : x + 3;
    return (
      <>
        <Ellipse cx={px + plate.w / 2 + 1.5} cy={shape.y + 3 + 11} rx={plate.w * 0.75} ry={plate.h * 0.55} fill={colours.shadow} opacity={0.12} />
        <Rect x={px} y={shape.y - plate.h / 2} width={plate.w} height={plate.h} rx={2.5} fill={`url(#rail${id})`} />
        <Rect x={side === -1 ? px + plate.w - 1 : x - 1} y={shape.y - 2.2} width={4 + 1} height={4.4} rx={1.6} fill={colours.rail} />
      </>
    );
  };
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { width, height }]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={`rail${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={colours.railLight} />
            <Stop offset="0.45" stopColor={colours.rail} />
            <Stop offset="1" stopColor={colours.rail} />
          </LinearGradient>
        </Defs>
        <Path d={railPath(shape, 7)} stroke={colours.shadow} strokeOpacity={0.07} strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path d={railPath(shape, 4)} stroke={colours.shadow} strokeOpacity={0.08} strokeWidth={5} strokeLinecap="round" fill="none" />
        <Path d={railPath(shape)} stroke={colours.rail} strokeWidth={tube} strokeLinecap="butt" fill="none" />
        <Path d={railPath(shape, -1.3)} stroke={colours.railLight} strokeOpacity={0.55} strokeWidth={1.1} strokeLinecap="butt" fill="none" />
        {bracket(shape.left, -1)}
        {bracket(shape.right, 1)}
      </Svg>
    </View>
  );
}
