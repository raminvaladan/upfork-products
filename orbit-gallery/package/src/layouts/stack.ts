import { smoothstep } from "../math";
import type { LayoutFn } from "../types";
import { createTransform } from "./transform";

/** Each card behind the active one sits this much further back… */
const STACK_DEPTH = 0.5;
/** …this much higher, as a share of the card height… */
const STACK_RISE = 0.13;
/** …this much to the right, as a share of the card width… */
const STACK_SHIFT = 0.2;
/** …this much smaller… */
const STACK_SHRINK = 0.035;
/** …and turned this much (radians), so the deck fans a little. */
const STACK_FAN = 0.07;
/** Cards deeper than this fade out. */
const STACK_VISIBLE = 5;
/** A card that has been passed slides left by this many card widths… */
const STACK_EXIT_X = 1.2;
/** …comes this much closer to the camera… */
const STACK_EXIT_Z = 0.4;
/** …turns away by this angle (radians)… */
const STACK_EXIT_TURN = 0.6;
/** …and has faded out after this many cards. */
const STACK_EXIT_FADE = 1.15;
/** The whole deck sits this share of a card width to the left, so the deck (not just its front card) is centred. */
const STACK_CENTRE = 0.24;
/** A slight bend reads as paper rather than glass. */
const STACK_BEND = 0.25;

/**
 * A deck: the active card in front, the next ones behind it, rising and receding to the upper right. Cards already
 * passed swing out to the left and fade, as if dealt off the top.
 */
export const stackLayout: LayoutFn = (i, _n, params, out = createTransform()) => {
  const r = i - params.position;
  if (r >= 0) {
    out.position[0] = r * STACK_SHIFT * params.cardWidth;
    out.position[1] = r * STACK_RISE * params.cardHeight;
    out.position[2] = -r * STACK_DEPTH;
    out.rotation[0] = 0;
    out.rotation[1] = -r * STACK_FAN;
    out.rotation[2] = 0;
    const s = Math.max(0.2, 1 - r * STACK_SHRINK);
    out.scale[0] = out.scale[1] = out.scale[2] = s;
    out.opacity = 1 - smoothstep(STACK_VISIBLE - 1, STACK_VISIBLE, r);
  } else {
    out.position[0] = r * STACK_EXIT_X * params.cardWidth;
    out.position[1] = 0;
    out.position[2] = -r * STACK_EXIT_Z;
    out.rotation[0] = 0;
    out.rotation[1] = r * STACK_EXIT_TURN;
    out.rotation[2] = 0;
    out.scale[0] = out.scale[1] = out.scale[2] = 1;
    out.opacity = 1 - smoothstep(0, STACK_EXIT_FADE, -r);
  }
  out.position[0] -= STACK_CENTRE * params.cardWidth;
  out.bend = STACK_BEND;
  return out;
};
