import { smoothstep, wrapSigned } from "../math";
import type { LayoutFn, LayoutParams } from "../types";
import { createTransform } from "./transform";

/** Cards past this angle from the front start fading (they are turning edge-on to the camera). */
const ARC_FADE_START = Math.PI * 0.42;
/** …and are gone here, before they face away. Past it they are hidden, so a long finite list never wraps round. */
const ARC_FADE_END = Math.PI * 0.56;
/** Extra cards kept on either side of the edge-on point when sizing an endless ring, so its seam stays out of view. */
const ARC_SEAM_MARGIN = 1;

/**
 * The angle one card takes on the arc: its own width as arc length on a circle of `radius`, plus the gap.
 * With the defaults (1.6 wide, radius 4.2, gap 0.08) that is 0.461 rad, about 26°.
 */
export function arcPitch(radius: number, cardWidth: number, gap: number) {
  return cardWidth / radius + gap;
}

/**
 * How many slots an endless ring needs so that its wrap point is never on screen: a card is visible until it turns
 * edge-on (90° from the front), so the ring must reach past 90° on both sides by a margin. With the defaults: 9.
 * Fewer items than this are repeated round the ring.
 */
export function arcRingSlots(radius: number, cardWidth: number, gap: number) {
  const pitch = arcPitch(radius, cardWidth, gap);
  return Math.ceil(2 * (Math.PI / 2 / pitch + ARC_SEAM_MARGIN));
}

/** A card's position relative to the front of the arc, in cards (0 = the active card). */
export function arcOffset(i: number, n: number, params: Pick<LayoutParams, "position" | "infinite" | "ring">) {
  const relative = i - params.position;
  return params.infinite ? wrapSigned(relative, params.ring ?? n) : relative;
}

/**
 * Cards on the outside of a vertical cylinder, facing out, like a carousel ring seen from the front. The cylinder's
 * axis sits `radius` behind the stage plane, so the active card is always at the origin whatever the radius:
 *
 *   angle θ = offset × pitch,   x = R sin θ,   z = R cos θ − R,   rotation.y = θ
 *
 * The camera rig frames the origin; the layout never needs to know where the camera is.
 */
export const arcLayout: LayoutFn = (i, n, params, out = createTransform()) => {
  const offset = arcOffset(i, n, params);
  const theta = offset * arcPitch(params.radius, params.cardWidth, params.gap);
  const r = params.radius;
  out.position[0] = r * Math.sin(theta);
  out.position[1] = 0;
  out.position[2] = r * Math.cos(theta) - r;
  out.rotation[0] = 0;
  out.rotation[1] = theta;
  out.rotation[2] = 0;
  out.scale[0] = out.scale[1] = out.scale[2] = 1;
  out.bend = 1;
  out.opacity = 1 - smoothstep(ARC_FADE_START, ARC_FADE_END, Math.abs(theta));
  return out;
};

